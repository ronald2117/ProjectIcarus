namespace ProjectIcarus.Api.Models;

/// <summary>
/// A sub-column belonging to a SuperColumn.
/// IDs are user-assigned and are the keys used inside Bird.Data JSON.
/// </summary>
public class SubColumn
{
    public int Id { get; set; }
    public string Label { get; set; } = string.Empty;
    public string Type { get; set; } = "text";   // text | date | number | select
    public bool Required { get; set; } = false;
    /// <summary>Optional CSS width for this sub-column, e.g. "120px", "10%".</summary>
    public string? Width { get; set; }
    /// <summary>JSON-serialised string array for 'select' type, e.g. '["Good","Fair"]'.</summary>
    public string? OptionsJson { get; set; }
    /// <summary>Display order within the parent super-column (0-based).</summary>
    public int Order { get; set; } = 0;

    // FK
    public int SuperColumnId { get; set; }
    public SuperColumn SuperColumn { get; set; } = null!;
}
