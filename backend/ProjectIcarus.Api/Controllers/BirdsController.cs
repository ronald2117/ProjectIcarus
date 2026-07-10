using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIcarus.Api.Models;
using ProjectIcarus.Api.Services;

namespace ProjectIcarus.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BirdsController : ControllerBase
{
    private readonly IBirdService _birdService;
    private readonly ILogger<BirdsController> _logger;

    public BirdsController(IBirdService birdService, ILogger<BirdsController> logger)
    {
        _birdService = birdService;
        _logger = logger;
    }

    // ── Column Schema ─────────────────────────────────────────────────────────────

    /// <summary>Get the current column definitions (read from bird-columns.json).</summary>
    [HttpGet("columns")]
    [ProducesResponseType(typeof(List<BirdColumnDefinition>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetColumns()
    {
        var columns = await _birdService.GetColumnsAsync();
        return Ok(columns);
    }

    /// <summary>
    /// Update column definitions. Any columns removed from the list will have
    /// their data immediately deleted from ALL bird records.
    /// </summary>
    [HttpPut("columns")]
    [ProducesResponseType(typeof(List<BirdColumnDefinition>), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateColumns([FromBody] List<BirdColumnDefinition> columns)
    {
        if (columns == null || columns.Count == 0)
            return BadRequest(new { message = "Column list cannot be empty." });

        var result = await _birdService.SaveColumnsAsync(columns);
        return Ok(result);
    }

    // ── Bird CRUD ─────────────────────────────────────────────────────────────────

    /// <summary>Get all rescued birds.</summary>
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll()
    {
        var birds = await _birdService.GetAllBirdsAsync();
        return Ok(birds);
    }

    /// <summary>Create a new bird record.</summary>
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] Dictionary<string, string?> data)
    {
        if (data == null)
            return BadRequest(new { message = "Bird data is required." });

        var bird = await _birdService.CreateBirdAsync(data);
        _logger.LogInformation("Bird created: {BirdId} by {Username}", bird.Id, User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value);
        return CreatedAtAction(nameof(GetAll), new { id = bird.Id }, bird);
    }

    /// <summary>Update an existing bird record.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(int id, [FromBody] Dictionary<string, string?> data)
    {
        if (data == null)
            return BadRequest(new { message = "Bird data is required." });

        try
        {
            var bird = await _birdService.UpdateBirdAsync(id, data);
            _logger.LogInformation("Bird updated: {BirdId} by {Username}", bird.Id, User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value);
            return Ok(bird);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    /// <summary>Delete a bird record.</summary>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            await _birdService.DeleteBirdAsync(id);
            _logger.LogInformation("Bird deleted: {BirdId} by {Username}", id, User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value);
            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }
}
