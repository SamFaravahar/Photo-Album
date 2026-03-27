import { useState, useEffect, useRef, useMemo, useCallback } from "react";

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const API = "http://localhost:5000/api";

// ─── THEMES DEFINITION ────────────────────────────────────────────────────────
// Each theme defines: UI colors, particle color, card decorations, AI prompt context
const THEMES = {
  none: {
    id: "none",
    label: "None",
    emoji: "🎨",
    accentColor: "#ff6b35",
    bgFrom: "#0f0f1a",
    bgTo: "#06060e",
    headerBg: "rgba(6,6,14,0.6)",
    borderColor: "rgba(255,107,53,0.3)",
    glowColor: "rgba(255,107,53,0.4)",
    badge: null,
    cardBorder: null,
    aiPromptContext: null,
  },
  avengers: {
    id: "avengers",
    label: "Avengers",
    emoji: "🦸",
    accentColor: "#c0392b",
    bgFrom: "#1a0505",
    bgTo: "#0d0000",
    headerBg: "rgba(20,0,0,0.75)",
    borderColor: "rgba(192,57,43,0.5)",
    glowColor: "rgba(192,57,43,0.6)",
    badge: "⚡",
    cardBorder: "2px solid rgba(192,57,43,0.7)",
    cornerAccent: "#c0392b",
    aiPromptContext: "You are writing in the style of the Marvel Avengers universe. Describe this photo as if it's a mission briefing, a S.H.I.E.L.D. intelligence file, or a heroic moment from the Avengers. Use dramatic, heroic language. Keep it to one punchy sentence.",
  },
  xmen: {
    id: "xmen",
    label: "X-Men",
    emoji: "🧬",
    accentColor: "#f1c40f",
    bgFrom: "#0a0a1a",
    bgTo: "#050510",
    headerBg: "rgba(5,5,16,0.8)",
    borderColor: "rgba(241,196,15,0.4)",
    glowColor: "rgba(241,196,15,0.5)",
    badge: "✕",
    cardBorder: "2px solid rgba(241,196,15,0.6)",
    cornerAccent: "#f1c40f",
    aiPromptContext: "You are writing in the style of the X-Men universe. Describe this photo as if it's from Professor X's mutant files, a mission log from the X-Mansion, or a mutant power manifestation. Use references to mutations, the Xavier Institute, or mutant abilities. Keep it to one punchy sentence.",
  },
  starwars: {
    id: "starwars",
    label: "Star Wars",
    emoji: "⚔️",
    accentColor: "#00d4ff",
    bgFrom: "#000814",
    bgTo: "#000308",
    headerBg: "rgba(0,8,20,0.8)",
    borderColor: "rgba(0,212,255,0.3)",
    glowColor: "rgba(0,212,255,0.5)",
    badge: "★",
    cardBorder: "2px solid rgba(0,212,255,0.5)",
    cornerAccent: "#00d4ff",
    aiPromptContext: "You are writing in the style of Star Wars. Describe this photo as if it's from a Jedi holocron, a rebel intelligence report, or a moment from a galaxy far, far away. Reference the Force, the Empire, the Rebellion, or Jedi/Sith as fitting. Keep it to one punchy sentence.",
  },
  nature: {
    id: "nature",
    label: "Nature",
    emoji: "🌿",
    accentColor: "#27ae60",
    bgFrom: "#041a0a",
    bgTo: "#020d05",
    headerBg: "rgba(4,26,10,0.8)",
    borderColor: "rgba(39,174,96,0.4)",
    glowColor: "rgba(39,174,96,0.5)",
    badge: "🌱",
    cardBorder: "2px solid rgba(39,174,96,0.5)",
    cornerAccent: "#27ae60",
    aiPromptContext: "You are a nature documentary narrator. Describe this photo as if David Attenborough were narrating it — evocative, poetic, full of wonder about the natural world. Keep it to one beautiful sentence.",
  },
  cyberpunk: {
    id: "cyberpunk",
    label: "Cyberpunk",
    emoji: "🤖",
    accentColor: "#ff00ff",
    bgFrom: "#0d001a",
    bgTo: "#050009",
    headerBg: "rgba(13,0,26,0.85)",
    borderColor: "rgba(255,0,255,0.35)",
    glowColor: "rgba(255,0,255,0.55)",
    badge: "◈",
    cardBorder: "2px solid rgba(255,0,255,0.5)",
    cornerAccent: "#ff00ff",
    aiPromptContext: "You are writing in a cyberpunk noir style set in a dystopian future mega-city. Describe this photo as if it's a memory implant, a hacked neural feed, or a scene from Night City. Use tech jargon, neon, rain, corporate dystopia vibes. Keep it to one punchy sentence.",
  },
};

// ─── AI CAPTION GENERATOR ─────────────────────────────────────────────────────
// Calls the Anthropic API directly from the browser to generate a themed caption
async function generateThemedCaption(photo, theme) {
  if (!theme.aiPromptContext) return photo.caption;

  const userPrompt = `Photo title: "${photo.title}". Original caption: "${photo.caption || "no caption"}". ${theme.aiPromptContext}`;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 120,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });

  if (!response.ok) throw new Error("AI API failed");
  const data = await response.json();
  return data.content?.find((b) => b.type === "text")?.text?.trim() ?? photo.caption;
}

// ─── API FETCH WRAPPER ────────────────────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
  if (res.status === 204) return null;
  return res.json();
}

// ─── PARTICLE ENGINE ──────────────────────────────────────────────────────────
function ParticleCanvas({ accentColor, particleCount, bgFrom, bgTo }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const particlesRef = useRef([]);
  const colorRef = useRef(accentColor);
  const bgRef = useRef({ from: bgFrom, to: bgTo });

  colorRef.current = accentColor;
  bgRef.current = { from: bgFrom, to: bgTo };

  const hexToRgb = useCallback((hex) => {
    const safeHex = hex?.length === 7 ? hex : "#ff6b35";
    return [
      parseInt(safeHex.slice(1, 3), 16),
      parseInt(safeHex.slice(3, 5), 16),
      parseInt(safeHex.slice(5, 7), 16),
    ].join(",");
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    const count = particleCount ?? 80;
    particlesRef.current = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.5 + 0.5,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      opacity: Math.random() * 0.6 + 0.1,
    }));

    const CELL = 120;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const bg = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 0, canvas.width / 2, canvas.height / 2, canvas.width * 0.8);
      bg.addColorStop(0, bgRef.current.from);
      bg.addColorStop(1, bgRef.current.to);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const particles = particlesRef.current;
      const rgb = hexToRgb(colorRef.current);
      const grid = new Map();
      const cellKey = (cx, cy) => cx * 10000 + cy;
      particles.forEach((p) => {
        const key = cellKey(Math.floor(p.x / CELL), Math.floor(p.y / CELL));
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(p);
      });
      particles.forEach((p) => {
        const cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          const neighbors = grid.get(cellKey(cx + dx, cy + dy));
          if (!neighbors) continue;
          neighbors.forEach((q) => {
            if (q === p) return;
            const distSq = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
            if (distSq < CELL * CELL) {
              ctx.beginPath();
              ctx.strokeStyle = `rgba(${rgb},${0.12 * (1 - Math.sqrt(distSq) / CELL)})`;
              ctx.lineWidth = 0.5;
              ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
            }
          });
        }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb},${p.opacity})`; ctx.fill();
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width; if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height; if (p.y > canvas.height) p.y = 0;
      });
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animRef.current); window.removeEventListener("resize", resize); };
  }, [particleCount, hexToRgb]);

  return <canvas ref={canvasRef} style={{ position: "fixed", inset: 0, zIndex: 0, display: "block" }} />;
}

// ─── PHOTO CARD ───────────────────────────────────────────────────────────────
function PhotoCard({ photo, onDelete, showCaption, style, theme, themedCaption }) {
  const [loaded, setLoaded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const hasTheme = theme && theme.id !== "none";

  const displayCaption = themedCaption || photo.caption;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative", borderRadius: "4px", overflow: "hidden", background: "#111",
        boxShadow: hovered
          ? `0 20px 60px rgba(0,0,0,0.8), 0 0 0 1px ${theme?.glowColor ?? "rgba(255,107,53,0.4)"}, 0 0 20px ${theme?.glowColor ?? "rgba(255,107,53,0.2)"}`
          : "0 8px 32px rgba(0,0,0,0.6)",
        transform: hovered ? "translateY(-4px) scale(1.01)" : "translateY(0) scale(1)",
        transition: "all 0.3s cubic-bezier(0.34,1.56,0.64,1)", cursor: "default",
        border: hasTheme ? theme.cardBorder : "none",
        ...style,
      }}
    >
      {/* Theme corner accent */}
      {hasTheme && (
        <div style={{
          position: "absolute", top: 0, left: 0, zIndex: 3,
          width: 0, height: 0,
          borderStyle: "solid",
          borderWidth: "36px 36px 0 0",
          borderColor: `${theme.cornerAccent} transparent transparent transparent`,
        }}>
          <span style={{ position: "absolute", top: -32, left: 2, fontSize: "13px", lineHeight: 1 }}>
            {theme.badge}
          </span>
        </div>
      )}

      {/* Themed color wash overlay */}
      {hasTheme && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 1, pointerEvents: "none",
          background: `linear-gradient(135deg, ${theme.cornerAccent}22 0%, transparent 50%)`,
          mixBlendMode: "color",
          opacity: 0.4,
        }} />
      )}

      {!loaded && (
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, #1a1a2e 25%, #22223b 50%, #1a1a2e 75%)", backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite" }} />
      )}
      <img src={photo.url} alt={photo.title} onLoad={() => setLoaded(true)}
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: loaded ? 1 : 0, transition: "opacity 0.4s ease" }} />
      <div style={{ position: "absolute", inset: 0, zIndex: 2, background: hovered ? "linear-gradient(to top, rgba(0,0,0,0.88) 0%, transparent 55%)" : "linear-gradient(to top, rgba(0,0,0,0.5) 0%, transparent 70%)", transition: "all 0.3s ease" }} />

      {showCaption && (
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "12px 14px", zIndex: 4, transform: hovered ? "translateY(0)" : "translateY(4px)", opacity: hovered ? 1 : 0.8, transition: "all 0.3s ease" }}>
          <div style={{ color: "#fff", fontSize: "13px", fontWeight: 600, fontFamily: "'Playfair Display', serif", marginBottom: 3 }}>{photo.title}</div>
          {displayCaption && (
            <div style={{ color: hasTheme ? theme.accentColor : "rgba(255,255,255,0.7)", fontSize: "11px", fontFamily: "monospace", lineHeight: 1.4, fontStyle: hasTheme ? "italic" : "normal" }}>
              {displayCaption}
            </div>
          )}
        </div>
      )}
      <button onClick={() => onDelete(photo.id)} title="Remove photo"
        style={{ position: "absolute", top: 8, right: 8, zIndex: 5, width: 28, height: 28, borderRadius: "50%", background: "rgba(220,50,50,0.85)", border: "none", color: "#fff", fontSize: "14px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", opacity: hovered ? 1 : 0, transform: hovered ? "scale(1)" : "scale(0.7)", transition: "all 0.2s ease" }}>
        ×
      </button>
    </div>
  );
}

// ─── MASONRY LAYOUT ───────────────────────────────────────────────────────────
function MasonryGrid({ photos, onDelete, showCaption, theme, themedCaptions }) {
  const [columns, setColumns] = useState(3);
  useEffect(() => {
    const calc = () => setColumns(window.innerWidth < 600 ? 1 : window.innerWidth < 900 ? 2 : window.innerWidth < 1300 ? 3 : 4);
    calc(); window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, []);
  const cols = useMemo(() => {
    const result = Array.from({ length: columns }, () => []);
    photos.forEach((photo, i) => result[i % columns].push(photo));
    return result;
  }, [photos, columns]);
  const heights = [220, 280, 200, 300, 240, 260];
  return (
    <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
      {cols.map((col, ci) => (
        <div key={ci} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
          {col.map((photo) => (
            <PhotoCard key={photo.id} photo={photo} onDelete={onDelete} showCaption={showCaption}
              theme={theme} themedCaption={themedCaptions[photo.id]}
              style={{ height: heights[photos.indexOf(photo) % heights.length] }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function ScatteredLayout({ photos, onDelete, showCaption, theme, themedCaptions }) {
  const PHOTO_W = 220, PHOTO_H = 180, PAD = 12, MAX_ATTEMPTS = 200;
  const positions = useMemo(() => {
    const placed = [];
    return photos.map((_, i) => {
      const rotation = ((i * 17) % 20) - 10;
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const left = Math.random() * Math.max(0, 100 - (PHOTO_W / window.innerWidth) * 100);
        const top = Math.random() * 200 + i * 40;
        const overlaps = placed.some((p) => Math.abs(p.left - left) * window.innerWidth / 100 < PHOTO_W + PAD && Math.abs(p.top - top) < PHOTO_H + PAD);
        if (!overlaps) { const pos = { left, top, rotation, zIndex: i }; placed.push(pos); return pos; }
      }
      const safeTop = placed.length > 0 ? Math.max(...placed.map((p) => p.top)) + PHOTO_H + PAD : i * (PHOTO_H + PAD);
      const pos = { left: 5 + (i * 23) % 60, top: safeTop, rotation, zIndex: i };
      placed.push(pos); return pos;
    });
  }, [photos]);
  const totalHeight = positions.length > 0 ? Math.max(...positions.map((p) => p.top)) + PHOTO_H + 40 : 400;
  return (
    <div style={{ position: "relative", minHeight: totalHeight }}>
      {photos.map((photo, i) => {
        const pos = positions[i];
        return (
          <div key={photo.id} style={{ position: "absolute", top: pos.top, left: `${pos.left}%`, width: PHOTO_W, height: PHOTO_H, transform: `rotate(${pos.rotation}deg)`, zIndex: pos.zIndex }}>
            <PhotoCard photo={photo} onDelete={onDelete} showCaption={showCaption}
              theme={theme} themedCaption={themedCaptions[photo.id]}
              style={{ width: "100%", height: "100%" }} />
          </div>
        );
      })}
    </div>
  );
}

function GridLayout({ photos, onDelete, showCaption, theme, themedCaptions }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
      {photos.map((photo) => (
        <PhotoCard key={photo.id} photo={photo} onDelete={onDelete} showCaption={showCaption}
          theme={theme} themedCaption={themedCaptions[photo.id]}
          style={{ height: 240 }} />
      ))}
    </div>
  );
}

// ─── THEME PICKER MODAL ───────────────────────────────────────────────────────
function ThemePickerModal({ currentThemeId, onSelect, onClose, generating }) {
  return (
    <Modal onClose={onClose}>
      <h2 style={{ color: "#fff", fontFamily: "'Playfair Display', serif", margin: "0 0 8px" }}>🎨 Choose a Theme</h2>
      <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "12px", fontFamily: "monospace", marginBottom: 24 }}>
        AI will rewrite all captions to match the selected theme
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {Object.values(THEMES).map((theme) => {
          const active = currentThemeId === theme.id;
          return (
            <button key={theme.id} onClick={() => onSelect(theme.id)}
              disabled={generating}
              style={{
                padding: "14px 12px", borderRadius: 6, cursor: generating ? "not-allowed" : "pointer",
                background: active ? theme.accentColor : "rgba(255,255,255,0.05)",
                border: `1px solid ${active ? theme.accentColor : "rgba(255,255,255,0.12)"}`,
                color: "#fff", textAlign: "left",
                transform: active ? "scale(1.03)" : "scale(1)",
                transition: "all 0.2s ease",
                opacity: generating && !active ? 0.5 : 1,
              }}>
              <div style={{ fontSize: 22, marginBottom: 4 }}>{theme.emoji}</div>
              <div style={{ fontWeight: 700, fontSize: "13px", fontFamily: "monospace" }}>{theme.label}</div>
              {active && <div style={{ fontSize: "10px", marginTop: 2, opacity: 0.8 }}>✓ active</div>}
            </button>
          );
        })}
      </div>
      {generating && (
        <div style={{ marginTop: 20, padding: "10px 14px", background: "rgba(255,255,255,0.05)", borderRadius: 6, color: "rgba(255,255,255,0.6)", fontSize: "12px", fontFamily: "monospace", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⟳</span>
          Generating AI captions for all photos…
        </div>
      )}
    </Modal>
  );
}

// ─── SHARED MODAL ─────────────────────────────────────────────────────────────
function Modal({ onClose, children }) {
  return (
    <div onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#0f0f1e", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: 32, width: 420, maxWidth: "90vw", boxShadow: "0 32px 80px rgba(0,0,0,0.8)" }}>
        {children}
      </div>
    </div>
  );
}

// ─── CONFIG PANEL ─────────────────────────────────────────────────────────────
function ConfigPanel({ config, onSave, onClose, theme }) {
  const [local, setLocal] = useState({ ...config });
  const set = (key, val) => setLocal((c) => ({ ...c, [key]: val }));
  return (
    <Modal onClose={onClose}>
      <h2 style={{ color: theme.accentColor, fontFamily: "'Playfair Display', serif", margin: "0 0 24px" }}>⚙ Album Configuration</h2>
      <Label>Album Title</Label><Input value={local.title} onChange={(e) => set("title", e.target.value)} />
      <Label>Layout</Label>
      <Select value={local.layout} onChange={(e) => set("layout", e.target.value)}>
        <option value="masonry">Masonry</option>
        <option value="grid">Uniform Grid</option>
        <option value="scattered">Scattered</option>
      </Select>
      <Label>Accent Color</Label>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <input type="color" value={local.accentColor} onChange={(e) => set("accentColor", e.target.value)} style={{ width: 48, height: 36, border: "none", borderRadius: 4, background: "none", cursor: "pointer" }} />
        <Input value={local.accentColor} onChange={(e) => set("accentColor", e.target.value)} style={{ flex: 1 }} />
      </div>
      <Label>Particle Count ({local.particleCount})</Label>
      <input type="range" min={10} max={300} value={local.particleCount} onChange={(e) => set("particleCount", parseInt(e.target.value))} style={{ width: "100%", accentColor: theme.accentColor, marginBottom: 16 }} />
      <Label><input type="checkbox" checked={local.showCaptions} onChange={(e) => set("showCaptions", e.target.checked)} style={{ marginRight: 8 }} />Show photo captions</Label>
      <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
        <button onClick={() => onSave(local)} style={btnStyle(theme.accentColor)}>Save Changes</button>
        <button onClick={onClose} style={btnStyle("#333")}>Cancel</button>
      </div>
    </Modal>
  );
}

// ─── ADD PHOTO MODAL ──────────────────────────────────────────────────────────
function AddPhotoModal({ onAdd, onClose, theme }) {
  const [url, setUrl] = useState(""), [title, setTitle] = useState(""), [caption, setCaption] = useState("");
  const submit = () => { if (!url.trim()) return; onAdd({ url, title: title || "Untitled", caption }); onClose(); };
  return (
    <Modal onClose={onClose}>
      <h2 style={{ color: theme.accentColor, fontFamily: "'Playfair Display', serif", margin: "0 0 24px" }}>+ Add Photo</h2>
      <Label>Image URL *</Label><Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
      <Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="My Photo" />
      <Label>Caption</Label><Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="A short description..." />
      <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
        <button onClick={submit} style={btnStyle(theme.accentColor)}>Add Photo</button>
        <button onClick={onClose} style={btnStyle("#333")}>Cancel</button>
      </div>
    </Modal>
  );
}

// ─── STYLE HELPERS ────────────────────────────────────────────────────────────
const Label = ({ children, ...p }) => (
  <label style={{ display: "block", color: "rgba(255,255,255,0.6)", fontSize: "12px", fontFamily: "monospace", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6, marginTop: 14 }} {...p}>{children}</label>
);
const Input = ({ style, ...p }) => (
  <input style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 4, padding: "8px 12px", color: "#fff", fontSize: "14px", outline: "none", boxSizing: "border-box", marginBottom: 4, ...style }} {...p} />
);
const Select = (p) => (
  <select style={{ width: "100%", background: "#1a1a2e", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 4, padding: "8px 12px", color: "#fff", fontSize: "14px", marginBottom: 4, cursor: "pointer" }} {...p} />
);
const btnStyle = (bg) => ({ flex: 1, padding: "10px 0", background: bg, color: "#fff", border: "none", borderRadius: 4, fontSize: "14px", fontWeight: 600, cursor: "pointer", fontFamily: "monospace", letterSpacing: "0.04em" });

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [photos, setPhotos] = useState([]);
  const [config, setConfig] = useState(null);
  const [showConfig, setShowConfig] = useState(false);
  const [showAddPhoto, setShowAddPhoto] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [activeThemeId, setActiveThemeId] = useState("none");
  const [themedCaptions, setThemedCaptions] = useState({}); // { [photoId]: string }
  const [generatingTheme, setGeneratingTheme] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const theme = THEMES[activeThemeId] ?? THEMES.none;

  useEffect(() => {
    const load = async () => {
      try {
        const [photosData, configData] = await Promise.all([apiFetch("/photos"), apiFetch("/config")]);
        setPhotos(photosData); setConfig(configData);
      } catch {
        setError("Cannot connect to API. Using demo mode.");
        setConfig({ title: "My Photo Album", accentColor: "#ff6b35", particleCount: 80, showCaptions: true, layout: "masonry" });
        setPhotos([
          { id: "1", url: "https://picsum.photos/seed/a1/800/600", title: "Mountain Vista", caption: "A breathtaking view" },
          { id: "2", url: "https://picsum.photos/seed/b2/700/900", title: "Urban Geometry", caption: "City lines" },
          { id: "3", url: "https://picsum.photos/seed/c3/900/600", title: "Forest Path", caption: "Ancient trees" },
          { id: "4", url: "https://picsum.photos/seed/d4/800/700", title: "Ocean Horizon", caption: "Sea meets sky" },
          { id: "5", url: "https://picsum.photos/seed/e5/900/500", title: "Desert Dunes", caption: "Sand and wind" },
          { id: "6", url: "https://picsum.photos/seed/f6/600/800", title: "Winter Silence", caption: "Blanketed in snow" },
        ]);
      } finally { setLoading(false); }
    };
    load();
  }, []);

  // When a theme is selected, generate AI captions for all photos in parallel
  const handleSelectTheme = async (themeId) => {
    setActiveThemeId(themeId);
    const selectedTheme = THEMES[themeId];

    if (!selectedTheme.aiPromptContext) {
      setThemedCaptions({});
      setShowThemePicker(false);
      return;
    }

    setGeneratingTheme(true);
    try {
      const results = await Promise.allSettled(
        photos.map((photo) =>
          generateThemedCaption(photo, selectedTheme).then((caption) => ({ id: photo.id, caption }))
        )
      );
      const newCaptions = {};
      results.forEach((r) => { if (r.status === "fulfilled") newCaptions[r.value.id] = r.value.caption; });
      setThemedCaptions(newCaptions);
    } catch (e) {
      console.error("Theme generation failed", e);
    } finally {
      setGeneratingTheme(false);
      setShowThemePicker(false);
    }
  };

  // When a new photo is added while a theme is active, generate its caption too
  const handleAddPhoto = async (photo) => {
    let created;
    try {
      created = await apiFetch("/photos", { method: "POST", body: JSON.stringify(photo) });
      setPhotos((p) => [...p, created]);
    } catch {
      created = { ...photo, id: Date.now().toString() };
      setPhotos((p) => [...p, created]);
    }
    // Generate themed caption for the new photo if a theme is active
    if (theme.aiPromptContext) {
      try {
        const caption = await generateThemedCaption(created, theme);
        setThemedCaptions((c) => ({ ...c, [created.id]: caption }));
      } catch { /* caption stays as original */ }
    }
  };

  const handleSaveConfig = async (newConfig) => {
    try { setConfig(await apiFetch("/config", { method: "PUT", body: JSON.stringify(newConfig) })); }
    catch { setConfig(newConfig); }
    setShowConfig(false);
  };

  const handleDeletePhoto = async (id) => {
    setPhotos((p) => p.filter((x) => x.id !== id));
    setThemedCaptions((c) => { const next = { ...c }; delete next[id]; return next; });
    try { await apiFetch(`/photos/${id}`, { method: "DELETE" }); } catch { }
  };

  // Use theme accent color for particles, falling back to config color when no theme
  const particleColor = activeThemeId !== "none" ? theme.accentColor : (config?.accentColor ?? "#ff6b35");
  const LayoutComponent = { masonry: MasonryGrid, grid: GridLayout, scattered: ScatteredLayout }[config?.layout ?? "masonry"] ?? MasonryGrid;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Space+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #06060e; color: #fff; font-family: 'Space Mono', monospace; }
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #111; }
        ::-webkit-scrollbar-thumb { background: ${theme.accentColor}; border-radius: 3px; transition: background 0.5s; }
      `}</style>

      <ParticleCanvas
        accentColor={particleColor}
        particleCount={config?.particleCount ?? 80}
        bgFrom={theme.bgFrom}
        bgTo={theme.bgTo}
      />

      <div style={{ position: "relative", zIndex: 1, minHeight: "100vh", transition: "all 0.5s ease" }}>
        <header style={{
          padding: "24px 32px", display: "flex", alignItems: "center", justifyContent: "space-between",
          borderBottom: `1px solid ${theme.borderColor}`, backdropFilter: "blur(12px)",
          background: theme.headerBg, position: "sticky", top: 0, zIndex: 10,
          transition: "all 0.5s ease",
        }}>
          <div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(20px, 4vw, 28px)", fontWeight: 700, color: "#fff", letterSpacing: "-0.01em" }}>
              {config?.title ?? "Photo Album"}
            </h1>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
              <div style={{ color: theme.accentColor, fontSize: "11px", letterSpacing: "0.1em", transition: "color 0.5s" }}>
                {photos.length} PHOTO{photos.length !== 1 ? "S" : ""}
              </div>
              {activeThemeId !== "none" && (
                <div style={{ color: theme.accentColor, fontSize: "11px", fontFamily: "monospace", background: `${theme.accentColor}22`, border: `1px solid ${theme.accentColor}44`, borderRadius: 3, padding: "1px 6px", letterSpacing: "0.06em" }}>
                  {theme.emoji} {theme.label.toUpperCase()} THEME
                </div>
              )}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setShowAddPhoto(true)} style={{ padding: "8px 16px", background: theme.accentColor, color: "#fff", border: "none", borderRadius: 4, fontSize: "13px", fontWeight: 700, cursor: "pointer", fontFamily: "monospace", letterSpacing: "0.04em", transition: "background 0.5s" }}>
              + ADD
            </button>
            <button onClick={() => setShowThemePicker(true)} style={{ padding: "8px 16px", background: activeThemeId !== "none" ? `${theme.accentColor}33` : "rgba(255,255,255,0.08)", color: activeThemeId !== "none" ? theme.accentColor : "#fff", border: `1px solid ${activeThemeId !== "none" ? theme.accentColor : "rgba(255,255,255,0.15)"}`, borderRadius: 4, fontSize: "13px", cursor: "pointer", fontFamily: "monospace", fontWeight: activeThemeId !== "none" ? 700 : 400, transition: "all 0.5s" }}>
              🎨 THEME
            </button>
            <button onClick={() => setShowConfig(true)} style={{ padding: "8px 16px", background: "rgba(255,255,255,0.06)", color: "#fff", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 4, fontSize: "13px", cursor: "pointer", fontFamily: "monospace" }}>
              ⚙
            </button>
          </div>
        </header>

        {error && <div style={{ padding: "10px 32px", background: "rgba(255,165,0,0.1)", borderBottom: "1px solid rgba(255,165,0,0.2)", color: "#ffa500", fontSize: "12px", fontFamily: "monospace" }}>⚠ {error}</div>}

        <main style={{ padding: "32px" }}>
          {loading ? (
            <div style={{ textAlign: "center", padding: "80px 0", color: "rgba(255,255,255,0.3)", fontFamily: "'Playfair Display', serif", fontSize: 20 }}>Loading your memories…</div>
          ) : photos.length === 0 ? (
            <div style={{ textAlign: "center", padding: "100px 32px", animation: "fadeIn 0.5s ease" }}>
              <div style={{ fontSize: 64, marginBottom: 16 }}>📷</div>
              <h2 style={{ fontFamily: "'Playfair Display', serif", color: "rgba(255,255,255,0.5)", marginBottom: 8 }}>No photos yet</h2>
              <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 14 }}>Click <strong>+ ADD</strong> to start your album</p>
            </div>
          ) : (
            <div style={{ animation: "fadeIn 0.4s ease" }}>
              <LayoutComponent
                photos={photos} onDelete={handleDeletePhoto}
                showCaption={config?.showCaptions ?? true}
                theme={theme} themedCaptions={themedCaptions}
              />
            </div>
          )}
        </main>
      </div>

      {showThemePicker && (
        <ThemePickerModal
          currentThemeId={activeThemeId}
          onSelect={handleSelectTheme}
          onClose={() => !generatingTheme && setShowThemePicker(false)}
          generating={generatingTheme}
        />
      )}
      {showConfig && config && <ConfigPanel config={config} onSave={handleSaveConfig} onClose={() => setShowConfig(false)} theme={theme} />}
      {showAddPhoto && <AddPhotoModal onAdd={handleAddPhoto} onClose={() => setShowAddPhoto(false)} theme={theme} />}
    </>
  );
}
