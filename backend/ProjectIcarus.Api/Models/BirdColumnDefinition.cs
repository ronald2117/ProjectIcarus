
namespace ProjectIcarus.Api.Models;

public class BirdColumnDefinition
{
    public int Id { get; set; }
    public string Title { get; set; } = "Default Title";
    public string Width { get; set; } = "1fr";

    public List<BirdSubColumnDefinition> SubColumns { get; set; } = new List<BirdSubColumnDefinition>();

    public BirdColumnDefinition()
    {
        // Initialize with a default sub-column
        SubColumns.Add(new BirdSubColumnDefinition());
    }

    public BirdColumnDefinition(string title, string width, List<BirdSubColumnDefinition> subColumns)
    {
        Title = title;
        this.Width = Width;
        SubColumns = subColumns ?? new List<BirdSubColumnDefinition>();
    }
}