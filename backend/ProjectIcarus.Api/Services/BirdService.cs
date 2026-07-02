using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ProjectIcarus.Api.Data;
using ProjectIcarus.Api.DTOs;
using ProjectIcarus.Api.Models;

namespace ProjectIcarus.Api.Services;

public class BirdService : IBirdService
{
    private readonly AppDbContext _context;
    private readonly string _columnsFilePath;

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        WriteIndented = true 
    };
    public BirdService(AppDbContext context, IWebHostEnvironment env)
    {
        _context = context;
        _columnsFilePath = Path.Combine(env.ContentRootPath, "bird-columns.json");

        if (!File.Exists(_columnsFilePath))
            File.WriteAllText(_columnsFilePath, JsonSerializer.Serialize(DefaultColumns(), JsonOpts));
    }

    // Columns

    public async Task<List<BirdColumnDefinition>> GetColumnsAsync()
    {
        try
        {
            var json = await File.ReadAllTextAsync(_columnsFilePath);
            return JsonSerializer.Deserialize<List<BirdColumnDefinition>>(json, JsonOpts) ?? DefaultColumns();
        }
        catch
        {
            return DefaultColumns();
        }
    }

    public async Task<List<BirdSubColumnDefinition>> GetSubColumnsAsync(int columnId)
    {
        var columns = await GetColumnsAsync();
        return columns.Where(c => c.Id == columnId).SelectMany(c => c.SubColumns).ToList();
    }

    public async Task<BirdSubColumnDefinition?> GetSubColumnByIdAsync(int subColumnId)
    {
        var columns = await GetColumnsAsync();
        return columns.SelectMany(c => c.SubColumns).FirstOrDefault(sc => sc.Id == subColumnId);
    }

    public async Task<List<BirdColumnDefinition>> SaveColumnsAsync(List<BirdColumnDefinition> newColumns)
    {
        var currentColumns = await GetColumnsAsync();

        // Collect all sub-column IDs that exist now but are absent in the new config
        var currentSubIds = currentColumns
            .SelectMany(c => c.SubColumns)
            .Select(sc => sc.Id.ToString())
            .ToHashSet();

        var newSubIds = newColumns
            .SelectMany(c => c.SubColumns)
            .Select(sc => sc.Id.ToString())
            .ToHashSet();

        var removedSubIds = currentSubIds.Except(newSubIds).ToHashSet();

        // Purge data for every removed sub-column across all bird records
        if (removedSubIds.Count > 0)
        {
            var birds = await _context.Birds.ToListAsync();
            foreach (var bird in birds)
            {
                var data = DeserializeData(bird.Data);
                foreach (var key in removedSubIds)
                    data.Remove(key);
                bird.Data = SerializeData(data);
                bird.UpdatedAt = DateTime.UtcNow;
            }
            if (birds.Count > 0)
                await _context.SaveChangesAsync();
        }

        await File.WriteAllTextAsync(_columnsFilePath,
            JsonSerializer.Serialize(newColumns, JsonOpts));

        return newColumns;
    }

    //  Bird CRUD 

    public async Task<List<BirdDto>> GetAllBirdsAsync()
    {
        var birds = await _context.Birds
            .OrderByDescending(b => b.CreatedAt)
            .ToListAsync();
        return birds.Select(ToDto).ToList();
    }

    public async Task<BirdDto> CreateBirdAsync(Dictionary<string, string?> data)
    {
        var bird = new Bird
        {
            Data = SerializeData(data),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        _context.Birds.Add(bird);
        await _context.SaveChangesAsync();
        return ToDto(bird);
    }

    public async Task<BirdDto> UpdateBirdAsync(int id, Dictionary<string, string?> data)
    {
        var bird = await _context.Birds.FindAsync(id)
            ?? throw new KeyNotFoundException($"Bird with id {id} not found.");
        bird.Data = SerializeData(data);
        bird.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return ToDto(bird);
    }

    public async Task DeleteBirdAsync(int id)
    {
        var bird = await _context.Birds.FindAsync(id)
            ?? throw new KeyNotFoundException($"Bird with id {id} not found.");
        _context.Birds.Remove(bird);
        await _context.SaveChangesAsync();
    }

    // Helpers 

    private static BirdDto ToDto(Bird bird) => new()
    {
        Id = bird.Id,
        Data = DeserializeData(bird.Data),
        CreatedAt = bird.CreatedAt,
        UpdatedAt = bird.UpdatedAt
    };

    private static string SerializeData(Dictionary<string, string?> data) =>
        JsonSerializer.Serialize(data);

    private static Dictionary<string, string?> DeserializeData(string json)
    {
        try { return JsonSerializer.Deserialize<Dictionary<string, string?>>(json) ?? new(); }
        catch { return new(); }
    }

    private static List<BirdColumnDefinition> DefaultColumns() =>
    [
        new BirdColumnDefinition
        {
            Id = 1, Title = "Key Details", Width = "1fr",
            SubColumns =
            [
                new() { Id = 1, Label = "Common Name",         Type = "text" },
                new() { Id = 2, Label = "Scientific Name",     Type = "text" },
                new() { Id = 3, Label = "Family",              Type = "text" },
                new() { Id = 4, Label = "Conservation Status", Type = "text" },
            ]
        },
        new BirdColumnDefinition
        {
            Id = 2, Title = "Physical Characteristics", Width = "1fr",
            SubColumns =
            [
                new() { Id = 5, Label = "Size",                 Type = "text" },
                new() { Id = 6, Label = "Coloration",           Type = "text" },
                new() { Id = 7, Label = "Distinctive Features", Type = "text" },
            ]
        },
    ];
}
