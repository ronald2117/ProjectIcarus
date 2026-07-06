
namespace ProjectIcarus.Api.Models;

public class BirdColumnDefinition
{
    public int Id { get; set; }
    public string Title { get; set; } = "Default Title";
    public string Width { get; set; } = "1fr";
    public List<BirdSubColumnDefinition> SubColumns { get; set; } = new();
}