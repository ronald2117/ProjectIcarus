namespace ProjectIcarus.Api.Models;

public class Bird
{
    public int Id { get; set; }
    // Stores all dynamic field values as a JSON object string, e.g. {"name":"Eagle","color":"Brown"}
    public string Data { get; set; } = "{}";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
