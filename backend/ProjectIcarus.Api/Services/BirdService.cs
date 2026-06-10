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

        // Create the default columns file if it doesn't already exist
        if (!File.Exists(_columnsFilePath))
            File.WriteAllText(_columnsFilePath,
                JsonSerializer.Serialize(DefaultColumns(), JsonOpts));
    }

    // ── Columns ──────────────────────────────────────────────────────────────────

    public async Task<List<BirdColumnDefinition>> GetColumnsAsync()
    {
        try
        {
            var json = await File.ReadAllTextAsync(_columnsFilePath);
            return JsonSerializer.Deserialize<List<BirdColumnDefinition>>(json, JsonOpts)
                   ?? DefaultColumns();
        }
        catch
        {
            return DefaultColumns();
        }
    }

    public async Task<List<BirdColumnDefinition>> SaveColumnsAsync(List<BirdColumnDefinition> newColumns)
    {
        // Determine which keys were removed
        var currentColumns = await GetColumnsAsync();
        var removedKeys = currentColumns
            .Select(c => c.Key)
            .Except(newColumns.Select(c => c.Key))
            .ToHashSet();

        // Purge removed keys from every bird record immediately
        if (removedKeys.Count > 0)
        {
            var birds = await _context.Birds.ToListAsync();
            foreach (var bird in birds)
            {
                var data = DeserializeData(bird.Data);
                foreach (var key in removedKeys)
                    data.Remove(key);
                bird.Data = SerializeData(data);
                bird.UpdatedAt = DateTime.UtcNow;
            }
            if (birds.Count > 0)
                await _context.SaveChangesAsync();
        }

        // Persist new column configuration
        await File.WriteAllTextAsync(_columnsFilePath,
            JsonSerializer.Serialize(newColumns, JsonOpts));

        return newColumns;
    }

    // ── CRUD ─────────────────────────────────────────────────────────────────────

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

    // ── Helpers ───────────────────────────────────────────────────────────────────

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
        try
        {
            return JsonSerializer.Deserialize<Dictionary<string, string?>>(json) ?? new();
        }
        catch
        {
            return new();
        }
    }

    private static List<BirdColumnDefinition> DefaultColumns() =>
    [
        new() { Key = "name",          Label = "Name",           Type = "text",   Required = true  },
        new() { Key = "species",       Label = "Species",        Type = "text"                      },
        new() { Key = "color",         Label = "Color",          Type = "text"                      },
        new() { Key = "dateRescued",   Label = "Date Rescued",   Type = "date"                      },
        new() { Key = "locationFound", Label = "Location Found", Type = "text"                      },
        new() { Key = "condition",     Label = "Condition",      Type = "select",
                Options = ["Good", "Fair", "Critical"]                                              },
        new() { Key = "status",        Label = "Status",         Type = "select",
                Options = ["In Care", "Released", "Deceased"]                                       },
    ];
}
