namespace ProjectIcarus.Api.Models;

public class SuperColumn
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Width { get; set; } = string.Empty;
    public int Order { get; set; } = 0;

    public List<SubColumn> SubColumns { get; set; } = new();
}
