# 📷 Photo Album App

A web-based photo album with animated particle background, multiple layout modes,
and a live configuration panel. Built with **React** (frontend) + **C# ASP.NET** (backend).

---

## ✅ Features
- **Animated particle background** — generated entirely through code (Canvas API)
- **Any number of photos** — add via URL, delete on hover
- **No overlapping** — masonry, grid, or scattered layout modes
- **Web-based configuration system** — live controls for title, colors, particles, layout
- **6 demo photos** seeded on startup (from picsum.photos)

---

## 🏗 Project Structure

```
PhotoAlbum/
├── PhotoAlbum.API/               ← C# ASP.NET backend
│   ├── Program.cs                ← App setup, DI, seeding
│   ├── Models/AlbumModels.cs     ← Photo, AlbumConfig, AlbumStore
│   ├── Controllers/
│   │   ├── PhotosController.cs   ← GET/POST/DELETE /api/photos
│   │   └── ConfigController.cs   ← GET/PUT /api/config
│   └── PhotoAlbum.API.csproj
│
└── PhotoAlbum.Client/            ← React + Vite frontend
    ├── src/
    │   ├── App.jsx               ← All UI: canvas, layouts, modals
    │   └── main.jsx              ← React entry point
    ├── index.html
    ├── package.json
    └── vite.config.js            ← Dev server + API proxy to :5000
```

---

## 🚀 Running the App

### Backend (C# ASP.NET)

Requirements: .NET 8 SDK

```bash
cd PhotoAlbum.API
dotnet run
# Runs on http://localhost:5000
```

### Frontend (React + Vite)

Requirements: Node.js 18+

```bash
cd PhotoAlbum.Client
npm install
npm run dev
# Runs on http://localhost:3000
```

Then open **http://localhost:3000** in your browser.

> The Vite proxy forwards `/api` calls to the C# backend automatically.

---

## 🌐 API Endpoints

| Method | Endpoint       | Description              |
|--------|----------------|--------------------------|
| GET    | /api/photos    | Get all photos           |
| POST   | /api/photos    | Add a photo (JSON body)  |
| DELETE | /api/photos/id | Delete a photo by ID     |
| GET    | /api/config    | Get album configuration  |
| PUT    | /api/config    | Update configuration     |

---

## 🎨 Background Generation

The animated background is generated **100% through code** in `ParticleCanvas`:
- `<canvas>` element, full-screen, fixed behind all content
- Radial gradient for the dark background
- N particles (default 80) with random position, velocity, opacity
- Connection lines drawn between particles within 120px
- Colors driven by the `accentColor` config value
- Runs via `requestAnimationFrame` with cleanup on unmount

---

## ⚙️ Configuration Panel

Accessible via the **⚙ CONFIG** button. Controls:

| Setting       | Options                              |
|---------------|--------------------------------------|
| Album Title   | Free text                            |
| Layout        | Masonry / Grid / Scattered           |
| Accent Color  | Color picker + hex input             |
| Particle Count| Slider (10–300)                       |
| Captions      | Show / hide photo titles             |

---

## 📐 Layout Modes

- **Masonry** — responsive columns, varying photo heights (no overlap)
- **Grid** — uniform fixed-size cells (no overlap)
- **Scattered** — absolute positioning with slight rotation (photos sized to never overlap)

---

## 📝 Notes

- Photos are stored in-memory (no database needed for the workshop)
- The frontend degrades gracefully if the API is unavailable (demo mode)
- Swagger UI available at http://localhost:5000/swagger
