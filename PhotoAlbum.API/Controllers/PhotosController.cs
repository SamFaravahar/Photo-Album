using Microsoft.AspNetCore.Mvc;
using PhotoAlbum.API.Models;

namespace PhotoAlbum.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PhotosController : ControllerBase
{
    private readonly AlbumStore _store;

    public PhotosController(AlbumStore store)
    {
        _store = store;
    }

    /// <summary>
    /// Get all photos in the album
    /// </summary>
    [HttpGet]
    public ActionResult<IEnumerable<Photo>> GetAll()
    {
        return Ok(_store.GetPhotos());
    }

    /// <summary>
    /// Add a new photo by URL
    /// </summary>
    [HttpPost]
    public ActionResult<Photo> AddPhoto([FromBody] Photo photo)
    {
        if (string.IsNullOrWhiteSpace(photo.Url))
            return BadRequest("Photo URL is required.");

        var created = _store.AddPhoto(photo);
        return CreatedAtAction(nameof(GetAll), new { id = created.Id }, created);
    }

    /// <summary>
    /// Delete a photo by ID
    /// </summary>
    [HttpDelete("{id}")]
    public ActionResult DeletePhoto(string id)
    {
        var deleted = _store.DeletePhoto(id);
        if (!deleted) return NotFound($"Photo with id '{id}' not found.");
        return NoContent();
    }
}
