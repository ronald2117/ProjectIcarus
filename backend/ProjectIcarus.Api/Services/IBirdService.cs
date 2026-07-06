using ProjectIcarus.Api.DTOs;
using ProjectIcarus.Api.Models;

namespace ProjectIcarus.Api.Services;

public interface IBirdService
{
    // ── Column schema (now DB-backed) ─────────────────────────────────────────
    Task<List<BirdColumnDefinition>> GetColumnsAsync();
    Task<List<BirdColumnDefinition>> SaveColumnsAsync(List<BirdColumnDefinition> newColumns);
    Task<List<BirdSubColumnDefinition>> GetSubColumnsAsync(int columnId);
    Task<BirdSubColumnDefinition?> GetSubColumnByIdAsync(int subColumnId);

    /// <summary>
    /// Called on startup: seeds column definitions from bird-columns.json (if it
    /// exists) or from hardcoded defaults when the SuperColumns table is empty.
    /// </summary>
    Task EnsureDefaultColumnsAsync();

    // ── Bird CRUD ─────────────────────────────────────────────────────────────
    Task<List<BirdDto>> GetAllBirdsAsync();
    Task<BirdDto> CreateBirdAsync(Dictionary<string, string?> data);
    Task<BirdDto> UpdateBirdAsync(int id, Dictionary<string, string?> data);
    Task DeleteBirdAsync(int id);
}
