namespace ProjectIcarus.Api.Models;

public class BirdColumnDefinition
{
    public string Key { get; set; } = string.Empty;      // camelCase identifier, e.g. "dateRescued"
    public string Label { get; set; } = string.Empty;    // Display name, e.g. "Date Rescued"
    public string Type { get; set; } = "text";           // text | date | number | select
    public bool Required { get; set; } = false;
    public List<string>? Options { get; set; }            // Only for type="select"
}
