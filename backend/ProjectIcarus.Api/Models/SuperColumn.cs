namespace ProjectIcarus.Api.Models;

/// <summary>
/// A super-column (group) that contains one or more sub-columns.
/// IDs are user-assigned (not auto-generated) so bird data keys remain stable.
/// </summary>
public class SuperColumn
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Width { get; set; } = string.Empty;
    /// <summary>Display order among super-columns (0-based).</summary>
    public int Order { get; set; } = 0;

    public List<SubColumn> SubColumns { get; set; } = new();
}
