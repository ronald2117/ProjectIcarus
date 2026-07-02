namespace ProjectIcarus.Api.Models;

public class BirdSubColumnDefinition
{
    public int Id { get; set; } = 0;
    public string Label { get; set; } = string.Empty;
    public string Width { get; set; } = "1fr";
    public string Type { get; set; } = "text";           
    public bool Required { get; set; } = false;
    public List<string>? Options { get; set; }          
}
