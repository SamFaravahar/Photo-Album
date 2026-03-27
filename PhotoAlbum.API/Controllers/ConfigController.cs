using Microsoft.AspNetCore.Mvc;
using PhotoAlbum.API.Models;

namespace PhotoAlbum.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ConfigController : ControllerBase
{
    private readonly AlbumStore _store;

    public ConfigController(AlbumStore store)
    {
        _store = store;
    }

    /// <summary>
    /// Get the current album configuration
    /// </summary>
    [HttpGet]
    public ActionResult<AlbumConfig> GetConfig()
    {
        return Ok(_store.GetConfig());
    }

    /// <summary>
    /// Update the album configuration
    /// </summary>
    [HttpPut]
    public ActionResult<AlbumConfig> UpdateConfig([FromBody] AlbumConfig config)
    {
        if (string.IsNullOrWhiteSpace(config.Title))
            return BadRequest("Album title cannot be empty.");

        if (config.ParticleCount < 10 || config.ParticleCount > 300)
            return BadRequest("Particle count must be between 10 and 300.");

        var updated = _store.UpdateConfig(config);
        return Ok(updated);
    }
}
