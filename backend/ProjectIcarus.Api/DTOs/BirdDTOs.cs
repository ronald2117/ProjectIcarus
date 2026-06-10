namespace ProjectIcarus.Api.DTOs;

public class BirdDto
{
    public int Id { get; set; }
    public Dictionary<string, string?> Data { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
