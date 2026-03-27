namespace PhotoAlbum.API.Models;

public class Photo
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Url { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Caption { get; set; } = string.Empty;
    public DateTime AddedAt { get; set; } = DateTime.UtcNow;
}

public class AlbumConfig
{
    public string Title { get; set; } = "My Photo Album";
    public string BackgroundMode { get; set; } = "particles"; // particles | gradient | geometric
    public string AccentColor { get; set; } = "#ff6b35";
    public int ParticleCount { get; set; } = 80;
    public bool ShowCaptions { get; set; } = true;
    public string Layout { get; set; } = "masonry"; // masonry | grid | scattered
}

public class AlbumStore
{
    private readonly List<Photo> _photos = new();
    private AlbumConfig _config = new();
    private readonly object _lock = new();

    public List<Photo> GetPhotos()
    {
        lock (_lock) return _photos.ToList();
    }

    public AlbumConfig GetConfig()
    {
        lock (_lock) return _config;
    }

    public Photo AddPhoto(Photo photo)
    {
        lock (_lock)
        {
            photo.Id = Guid.NewGuid().ToString();
            photo.AddedAt = DateTime.UtcNow;
            _photos.Add(photo);
            return photo;
        }
    }

    public bool DeletePhoto(string id)
    {
        lock (_lock)
        {
            var photo = _photos.FirstOrDefault(p => p.Id == id);
            if (photo == null) return false;
            _photos.Remove(photo);
            return true;
        }
    }

    public AlbumConfig UpdateConfig(AlbumConfig config)
    {
        lock (_lock)
        {
            _config = config;
            return _config;
        }
    }

    public void SeedDemoPhotos()
    {
        var demos = new[]
        {
            new { url = "https://picsum.photos/seed/nature1/800/600", title = "Mountain Vista", caption = "A breathtaking view from the summit" },
            new { url = "https://picsum.photos/seed/city2/700/900", title = "Urban Geometry", caption = "Lines and light in the city" },
            new { url = "https://picsum.photos/seed/forest3/900/600", title = "Forest Path", caption = "Sunlight through ancient trees" },
            new { url = "https://picsum.photos/seed/ocean4/800/700", title = "Ocean Horizon", caption = "Where the sea meets the sky" },
            new { url = "https://picsum.photos/seed/desert5/900/500", title = "Desert Dunes", caption = "Sand sculpted by the wind" },
            new { url = "https://picsum.photos/seed/winter6/600/800", title = "Winter Silence", caption = "The world blanketed in snow" },
        };

        foreach (var d in demos)
        {
            AddPhoto(new Photo { Url = d.url, Title = d.title, Caption = d.caption });
        }
    }
}
