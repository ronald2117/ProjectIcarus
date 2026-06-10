using ProjectIcarus.Api.DTOs;
using ProjectIcarus.Api.Models;

namespace ProjectIcarus.Api.Services;

public interface IBirdService
{
    Task<List<BirdColumnDefinition>> GetColumnsAsync();
    Task<List<BirdColumnDefinition>> SaveColumnsAsync(List<BirdColumnDefinition> newColumns);
    Task<List<BirdDto>> GetAllBirdsAsync();
    Task<BirdDto> CreateBirdAsync(Dictionary<string, string?> data);
    Task<BirdDto> UpdateBirdAsync(int id, Dictionary<string, string?> data);
    Task DeleteBirdAsync(int id);
}
