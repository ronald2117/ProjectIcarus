using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ProjectIcarus.Api.Data;
using ProjectIcarus.Api.DTOs;
using ProjectIcarus.Api.Models;

namespace ProjectIcarus.Api.Services;

public class BirdService : IBirdService
{
    private readonly AppDbContext _context;
    private readonly string _legacyJsonPath; // used only for one-time migration seeding

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        WriteIndented = true
    };

    public BirdService(AppDbContext context, IWebHostEnvironment env)
    {
        _context = context;
        _legacyJsonPath = Path.Combine(env.ContentRootPath, "bird-columns.json");
    }

    // ── Column schema ─────────────────────────────────────────────────────────────

    public async Task<List<BirdColumnDefinition>> GetColumnsAsync()
    {
        var superCols = await _context.SuperColumns
            .Include(sc => sc.SubColumns)
            .OrderBy(sc => sc.Order).ThenBy(sc => sc.Id)
            .ToListAsync();

        return superCols.Select(ToColumnDto).ToList();
    }

    public async Task<List<BirdSubColumnDefinition>> GetSubColumnsAsync(int columnId)
    {
        var subCols = await _context.SubColumns
            .Where(s => s.SuperColumnId == columnId)
            .OrderBy(s => s.Order).ThenBy(s => s.Id)
            .ToListAsync();

        return subCols.Select(ToSubColumnDto).ToList();
    }

    public async Task<BirdSubColumnDefinition?> GetSubColumnByIdAsync(int subColumnId)
    {
        var sub = await _context.SubColumns.FindAsync(subColumnId);
        return sub is null ? null : ToSubColumnDto(sub);
    }

    public async Task<List<BirdColumnDefinition>> SaveColumnsAsync(List<BirdColumnDefinition> newColumns)
    {
        // ── 1. Find removed sub-column IDs and purge their data from Birds ──────
        var currentSubIds = (await _context.SubColumns
            .Select(s => s.Id.ToString())
            .ToListAsync())
            .ToHashSet();

        var newSubIds = newColumns
            .SelectMany(c => c.SubColumns ?? [])
            .Select(s => s.Id.ToString())
            .ToHashSet();

        var removedSubIds = currentSubIds.Except(newSubIds).ToHashSet();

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

        // ── 2. Replace all column definitions (delete-all, then re-insert) ──────
        // Raw SQL deletes are used to avoid loading the full graph and to handle
        // the fact that IDs are user-assigned (ValueGeneratedNever).
        await _context.Database.ExecuteSqlRawAsync("DELETE FROM [SubColumns]");
        await _context.Database.ExecuteSqlRawAsync("DELETE FROM [SuperColumns]");

        for (int i = 0; i < newColumns.Count; i++)
        {
            var dto = newColumns[i];
            var superEntity = new SuperColumn
            {
                Id    = dto.Id,
                Title = dto.Title,
                Width = dto.Width ?? string.Empty,
                Order = i
            };
            _context.SuperColumns.Add(superEntity);

            for (int j = 0; j < (dto.SubColumns?.Count ?? 0); j++)
            {
                var sub = dto.SubColumns![j];
                _context.SubColumns.Add(new SubColumn
                {
                    Id            = sub.Id,
                    Label         = sub.Label,
                    Type          = sub.Type,
                    Required      = sub.Required,
                    Width         = string.IsNullOrWhiteSpace(sub.Width) ? null : sub.Width,
                    OptionsJson   = sub.Options?.Count > 0
                                        ? JsonSerializer.Serialize(sub.Options)
                                        : null,
                    Order         = j,
                    SuperColumnId = dto.Id
                });
            }
        }

        await _context.SaveChangesAsync();
        return newColumns;
    }

    /// <summary>
    /// Seeds column definitions on first startup.
    /// Priority: existing bird-columns.json → hardcoded defaults.
    /// </summary>
    public async Task EnsureDefaultColumnsAsync()
    {
        if (await _context.SuperColumns.AnyAsync())
            return; // already seeded

        List<BirdColumnDefinition>? columns = null;

        // Try to read the legacy JSON file first
        if (File.Exists(_legacyJsonPath))
        {
            try
            {
                var json = await File.ReadAllTextAsync(_legacyJsonPath);
                columns = JsonSerializer.Deserialize<List<BirdColumnDefinition>>(json, JsonOpts);
            }
            catch { /* ignore – fall through to defaults */ }
        }

        columns ??= DefaultColumns();
        await SaveColumnsAsync(columns);
    }

    // ── Bird CRUD ─────────────────────────────────────────────────────────────────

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
            Data      = SerializeData(data),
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
        bird.Data      = SerializeData(data);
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

    // ── Mapping helpers ───────────────────────────────────────────────────────────

    private static BirdColumnDefinition ToColumnDto(SuperColumn sc) => new()
    {
        Id         = sc.Id,
        Title      = sc.Title,
        Width      = sc.Width,
        SubColumns = sc.SubColumns
            .OrderBy(s => s.Order).ThenBy(s => s.Id)
            .Select(ToSubColumnDto)
            .ToList()
    };

    private static BirdSubColumnDefinition ToSubColumnDto(SubColumn s) => new()
    {
        Id       = s.Id,
        Label    = s.Label,
        Type     = s.Type,
        Required = s.Required,
        Width    = s.Width,
        Options  = s.OptionsJson is not null
                       ? JsonSerializer.Deserialize<List<string>>(s.OptionsJson)
                       : null
    };

    private static BirdDto ToDto(Bird bird) => new()
    {
        Id        = bird.Id,
        Data      = DeserializeData(bird.Data),
        CreatedAt = bird.CreatedAt,
        UpdatedAt = bird.UpdatedAt
    };

    private static string SerializeData(Dictionary<string, string?> data) =>
        JsonSerializer.Serialize(data);

    private static Dictionary<string, string?> DeserializeData(string json)
    {
        try   { return JsonSerializer.Deserialize<Dictionary<string, string?>>(json) ?? new(); }
        catch { return new(); }
    }

    // ── Hardcoded defaults (used only when bird-columns.json is absent) ───────────

    private static List<BirdColumnDefinition> DefaultColumns() =>
    [
        new()
        {
            Id = 1, Title = "Key Details", Width = "1fr",
            SubColumns =
            [
                new() { Id = 1,  Label = "Common Name",         Type = "text" },
                new() { Id = 2,  Label = "Scientific Name",     Type = "text" },
                new() { Id = 3,  Label = "Family",              Type = "text" },
                new() { Id = 4,  Label = "Order",               Type = "text" },
                new() { Id = 5,  Label = "Conservation Status", Type = "text" },
                new() { Id = 6,  Label = "Habitat",             Type = "text" },
                new() { Id = 7,  Label = "Diet",                Type = "text" },
            ]
        },
        new()
        {
            Id = 2, Title = "Physical Characteristics", Width = "1fr",
            SubColumns =
            [
                new() { Id = 8,  Label = "Size",                 Type = "text" },
                new() { Id = 9,  Label = "Coloration",           Type = "text" },
                new() { Id = 10, Label = "Distinctive Features", Type = "text" },
            ]
        },
        new()
        {
            Id = 3, Title = "Behavior and Ecology", Width = "1fr",
            SubColumns =
            [
                new() { Id = 11, Label = "Behavioral Traits",   Type = "text" },
                new() { Id = 12, Label = "Migration Patterns",  Type = "text" },
                new() { Id = 13, Label = "Breeding Habits",     Type = "text" },
            ]
        },
    ];
}
