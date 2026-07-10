namespace ProjectIcarus.Api.Models;

public class SubColumn
{
    public int Id { get; set; }
    public string Label { get; set; } = string.Empty;
    public string Type { get; set; } = "text";   
    public bool Required { get; set; } = false;
    public string? Width { get; set; }
    public string? OptionsJson { get; set; }
    public int Order { get; set; } = 0;

    // FK
    public int SuperColumnId { get; set; }
    public SuperColumn SuperColumn { get; set; } = null!;
}
