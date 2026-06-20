import { useState, useMemo, useEffect, useRef } from "react";

const MATERIALS = ["PLA", "PETG", "ABS", "TPU", "ASA", "Nylon", "Resina"];
const BRANDS = ["Bambu Lab", "Sunlu", "eSUN", "Polymaker", "Hatchbox", "Elegoo", "Outra"];

const PRESET_COLORS = [
  { name: "Branco", hex: "#F5F5F5" }, { name: "Preto", hex: "#1A1A1A" },
  { name: "Cinza", hex: "#888888" },  { name: "Vermelho", hex: "#E63946" },
  { name: "Azul", hex: "#457B9D" },   { name: "Verde", hex: "#2D6A4F" },
  { name: "Amarelo", hex: "#F4D35E" },{ name: "Laranja", hex: "#FF6B2B" },
  { name: "Rosa", hex: "#E07A9A" },   { name: "Roxo", hex: "#7B2D8B" },
  { name: "Marrom", hex: "#8B5E3C" }, { name: "Transparente", hex: "#C8E6F5" },
];

// Find closest named color from a hex value (simple Euclidean RGB distance)
function nearestColorName(hex) {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16), g = parseInt(h.substring(2, 4), 16), b = parseInt(h.substring(4, 6), 16);
  let best = PRESET_COLORS[0], bestDist = Infinity;
  for (const c of PRESET_COLORS) {
    const ch = c.hex.replace("#", "");
    const cr = parseInt(ch.substring(0, 2), 16), cg = parseInt(ch.substring(2, 4), 16), cb = parseInt(ch.substring(4, 6), 16);
    const dist = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2;
    if (dist < bestDist) { bestDist = dist; best = c; }
  }
  return best.name;
}

// ── THEMES ───────────────────────────────────────────────────────────────────
const THEMES = {
  dark: {
    name: "🌑 Dark",
    bg: "#111318", surface: "#1A1D24", surface2: "#13151C",
    border: "#2A2D35", text: "#E8EAF0", textMuted: "#6B7280", textSub: "#AAB0C0",
    accent: "#FF6B2B", accentLight: "#FF9A5C",
    scrollThumb: "#2A2D35", headerBg: "#111318", statBg: "#1A1D24", inputBg: "#111318",
    cardHover: "rgba(255,255,255,0.03)",
    zebra: ["#1A1D24","#1E2130","#1A1F2E","#1C2028","#1F1D28","#1A2020"],
  },
  light: {
    name: "☀️ Light",
    bg: "#F0F2F7", surface: "#FFFFFF", surface2: "#F7F8FC",
    border: "#DDE1EC", text: "#1A1D2E", textMuted: "#6B7280", textSub: "#4B5563",
    accent: "#FF6B2B", accentLight: "#FF9A5C",
    scrollThumb: "#DDE1EC", headerBg: "#FFFFFF", statBg: "#FFFFFF", inputBg: "#F7F8FC",
    cardHover: "rgba(0,0,0,0.02)",
    zebra: ["#FFFFFF","#F5F0FF","#FFF5F0","#F0F8FF","#FFF8F0","#F0FFF5"],
  },
  ocean: {
    name: "🌊 Ocean",
    bg: "#0A1628", surface: "#0F2040", surface2: "#0D1A35",
    border: "#1A3A5C", text: "#C8E6FF", textMuted: "#5B8DB8", textSub: "#89B4D8",
    accent: "#00B4D8", accentLight: "#48CAE4",
    scrollThumb: "#1A3A5C", headerBg: "#0A1628", statBg: "#0F2040", inputBg: "#0A1628",
    cardHover: "rgba(0,180,216,0.04)",
    zebra: ["#0F2040","#0A2035","#102238","#0D1E3C","#0F2530","#0A1E3A"],
  },
  forest: {
    name: "🌿 Forest",
    bg: "#0D1F0F", surface: "#152318", surface2: "#101C12",
    border: "#2A4030", text: "#D4EED8", textMuted: "#5A8060", textSub: "#8AB890",
    accent: "#52B788", accentLight: "#74C69D",
    scrollThumb: "#2A4030", headerBg: "#0D1F0F", statBg: "#152318", inputBg: "#0D1F0F",
    cardHover: "rgba(82,183,136,0.04)",
    zebra: ["#152318","#0F2018","#172515","#122018","#152820","#101E15"],
  },
  sunset: {
    name: "🌅 Sunset",
    bg: "#1A0A0F", surface: "#2A1020", surface2: "#1F0C18",
    border: "#4A2030", text: "#FFE4D6", textMuted: "#8B5060", textSub: "#CC8899",
    accent: "#F77F6A", accentLight: "#FFAA90",
    scrollThumb: "#4A2030", headerBg: "#1A0A0F", statBg: "#2A1020", inputBg: "#1A0A0F",
    cardHover: "rgba(247,127,106,0.04)",
    zebra: ["#2A1020","#251520","#2D1025","#221220","#2A1528","#25101A"],
  },
  mono: {
    name: "⬜ Minimal",
    bg: "#FAFAFA", surface: "#FFFFFF", surface2: "#F5F5F5",
    border: "#E0E0E0", text: "#111111", textMuted: "#888888", textSub: "#555555",
    accent: "#111111", accentLight: "#444444",
    scrollThumb: "#CCCCCC", headerBg: "#FFFFFF", statBg: "#FFFFFF", inputBg: "#F5F5F5",
    cardHover: "rgba(0,0,0,0.02)",
    zebra: ["#FFFFFF","#F8F8F8","#F5F5F5","#F2F2F2","#EFEFEF","#EBEBEB"],
  },
};

const initialFilaments = [
  { id: 1, name: "PLA Branco", material: "PLA", brand: "Bambu Lab", color: "#F5F5F5", colorName: "Branco", weight: 1000, remaining: 780, diameter: 1.75, notes: "Uso geral" },
  { id: 2, name: "PETG Preto", material: "PETG", brand: "Sunlu", color: "#2A2A2A", colorName: "Preto", weight: 1000, remaining: 350, diameter: 1.75, notes: "Peças mecânicas" },
  { id: 3, name: "PLA Laranja", material: "PLA", brand: "Polymaker", color: "#FF6B2B", colorName: "Laranja", weight: 1000, remaining: 920, diameter: 1.75, notes: "" },
  { id: 4, name: "TPU Azul", material: "TPU", brand: "eSUN", color: "#457B9D", colorName: "Azul", weight: 800, remaining: 200, diameter: 1.75, notes: "Flexível" },
  { id: 5, name: "ABS Cinza", material: "ABS", brand: "Hatchbox", color: "#888888", colorName: "Cinza", weight: 1000, remaining: 50, diameter: 1.75, notes: "Quase acabando!" },
];

const emptyForm = { name: "", material: "PLA", brand: "Bambu Lab", color: "#FF6B2B", colorName: "Laranja", weight: 1000, remaining: 1000, diameter: 1.75, notes: "" };

// ── SpoolIcon with animated stroke ───────────────────────────────────────────
function SpoolIcon({ color, percent, size = 46, animate = false, theme, onColorChange }) {
  const r = size * 0.38, cx = size / 2, cy = size / 2, innerR = size * 0.14;
  const circ = 2 * Math.PI * r;
  const targetDash = (percent / 100) * circ;
  const [dash, setDash] = useState(animate ? 0 : targetDash);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    if (!animate) { setDash(targetDash); return; }
    const t = setTimeout(() => setDash(targetDash), 80);
    return () => clearTimeout(t);
  }, [targetDash, animate]);

  const T = theme;

  const handleClick = (e) => {
    e.stopPropagation();
    if (!onColorChange) return;
    setSpinning(true);
    setTimeout(() => setSpinning(false), 500);
    const choices = PRESET_COLORS.filter(c => c.hex.toLowerCase() !== color.toLowerCase());
    const next = choices[Math.floor(Math.random() * choices.length)];
    onColorChange(next);
  };

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
      onClick={onColorChange ? handleClick : undefined}
      style={{
        cursor: onColorChange ? "pointer" : "default",
        transform: spinning ? "rotate(340deg) scale(1.15)" : "rotate(0deg) scale(1)",
        transition: "transform 0.5s cubic-bezier(0.34,1.56,0.64,1)",
        filter: spinning ? `drop-shadow(0 0 10px ${color}aa)` : "none",
      }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={T.border} strokeWidth={size * 0.12} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={size * 0.12}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{ transition: animate ? "stroke-dasharray 0.9s cubic-bezier(0.34,1.56,0.64,1), stroke 0.4s ease" : "stroke-dasharray 0.4s ease, stroke 0.4s ease", filter: `drop-shadow(0 0 3px ${color}88)` }} />
      <circle cx={cx} cy={cy} r={innerR} fill={T.surface} stroke={T.border} strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={innerR * 0.45} fill={T.border} />
    </svg>
  );
}

// ── Animated FilamentCard ─────────────────────────────────────────────────────
function FilamentCard({ filament, onEdit, onDelete, onLogPrint, onChangeColor, theme, index }) {
  const T = theme;
  const pct = Math.round((filament.remaining / filament.weight) * 100);
  const sc = pct > 40 ? "#4CAF50" : pct > 15 ? "#F4D35E" : "#E63946";
  const [logOpen, setLogOpen] = useState(false);
  const [printG, setPrintG] = useState("");
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [barWidth, setBarWidth] = useState(0);
  const [sweeping, setSweeping] = useState(false); // color sweep animation
  const ref = useRef();

  // Entrance animation stagger
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), index * 70);
    return () => clearTimeout(t);
  }, [index]);

  // Bar fill animation on mount
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setBarWidth(pct), 150);
    return () => clearTimeout(t);
  }, [visible, pct]);

  const IS_local = { width: "100%", background: T.inputBg, border: `1px solid ${T.border}`, borderRadius: 6, color: T.text, padding: "5px 7px", fontSize: 12, boxSizing: "border-box", outline: "none", fontFamily: "Inter, sans-serif" };

  const handleLog = () => {
    const g = parseFloat(printG);
    if (!g || g <= 0) return;
    // trigger sweep before closing
    setSweeping(true);
    setTimeout(() => setSweeping(false), 700);
    onLogPrint(filament.id, g); setPrintG(""); setLogOpen(false);
  };

  const openLog = () => {
    // sweep on open too
    setSweeping(true);
    setTimeout(() => setSweeping(false), 650);
    setLogOpen(true);
  };

  return (
    <div ref={ref}
      style={{
        background: T.surface,
        border: `1px solid ${hovered ? filament.color : T.border}`,
        borderRadius: 12, padding: "11px 11px 11px 14px",
        display: "flex", flexDirection: "column", gap: 8,
        position: "relative", overflow: "hidden",
        transition: "border-color 0.25s, box-shadow 0.25s, transform 0.25s, opacity 0.35s",
        transform: visible ? (hovered ? "translateY(-2px) scale(1.01)" : "translateY(0) scale(1)") : "translateY(16px) scale(0.97)",
        opacity: visible ? 1 : 0,
        boxShadow: hovered ? `0 6px 24px ${filament.color}22` : "none",
        cursor: "default",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Color stripe with animated glow */}
      <div style={{ position: "absolute", top: 0, left: 0, width: 3, height: "100%", background: filament.color, boxShadow: hovered ? `0 0 8px ${filament.color}` : "none", transition: "box-shadow 0.3s" }} />

      {/* Color sweep overlay — slides across the card on print */}
      {sweeping && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 10, pointerEvents: "none",
          background: `linear-gradient(105deg, transparent 0%, ${filament.color}55 40%, ${filament.color}CC 50%, ${filament.color}55 60%, transparent 100%)`,
          backgroundSize: "250% 100%",
          animation: "colorSweep 0.65s cubic-bezier(0.4,0,0.2,1) forwards",
          borderRadius: 12,
        }} />
      )}
      {/* Shimmer ring on sweep */}
      {sweeping && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 11, pointerEvents: "none",
          borderRadius: 12,
          boxShadow: `inset 0 0 0 2px ${filament.color}, 0 0 24px ${filament.color}88`,
          animation: "ringPulse 0.65s ease forwards",
        }} />
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <SpoolIcon color={filament.color} percent={pct} size={46} animate={visible} theme={T}
          onColorChange={(c) => {
            setSweeping(true);
            setTimeout(() => setSweeping(false), 650);
            onChangeColor(filament.id, c);
          }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 13, color: T.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{filament.name}</div>
          <div style={{ display: "flex", gap: 4, marginTop: 3, flexWrap: "wrap" }}>
            <span style={{ background: T.surface2, color: T.textSub, fontSize: 10, padding: "1px 5px", borderRadius: 3, fontFamily: "monospace" }}>{filament.material}</span>
            <span style={{ background: T.surface2, color: T.textSub, fontSize: 10, padding: "1px 5px", borderRadius: 3 }}>⌀{filament.diameter}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 2 }}>
            <span style={{ color: T.textMuted, fontSize: 11 }}>{filament.brand}</span>
            <span style={{ color: T.textMuted, fontSize: 9, fontFamily: "monospace", opacity: 0.7 }}>· {filament.color.toUpperCase()}</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <button onClick={() => onEdit(filament)} style={{ background: "transparent", border: `1px solid ${T.border}`, color: T.textMuted, borderRadius: 5, padding: "3px 7px", fontSize: 11, cursor: "pointer", transition: "all 0.15s" }}
            onMouseEnter={e => { e.target.style.borderColor = T.accent; e.target.style.color = T.accent; }}
            onMouseLeave={e => { e.target.style.borderColor = T.border; e.target.style.color = T.textMuted; }}>✏</button>
          <button onClick={() => onDelete(filament.id)} style={{ background: "transparent", border: `1px solid ${T.border}`, color: T.textMuted, borderRadius: 5, padding: "3px 7px", fontSize: 11, cursor: "pointer", transition: "all 0.15s" }}
            onMouseEnter={e => { e.target.style.borderColor = "#E63946"; e.target.style.color = "#E63946"; }}
            onMouseLeave={e => { e.target.style.borderColor = T.border; e.target.style.color = T.textMuted; }}>✕</button>
        </div>
      </div>

      {/* Animated stock bar */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
          <span style={{ color: T.textMuted, fontSize: 10 }}>Estoque</span>
          <span style={{ color: sc, fontSize: 10, fontWeight: 700, fontFamily: "monospace" }}>{filament.remaining}g / {filament.weight}g · {pct}%{pct <= 15 && " ⚠"}</span>
        </div>
        <div style={{ background: T.surface2, borderRadius: 3, height: 5, overflow: "hidden", border: `1px solid ${T.border}` }}>
          <div style={{ width: `${barWidth}%`, height: "100%", background: `linear-gradient(90deg, ${filament.color}88, ${filament.color})`, transition: "width 1s cubic-bezier(0.34,1.2,0.64,1)", borderRadius: 3 }} />
        </div>
      </div>

      {logOpen ? (
        <div style={{ background: T.surface2, borderRadius: 6, padding: "7px 8px", display: "flex", gap: 6, alignItems: "center", animation: "fadeIn 0.15s ease" }}>
          <span style={{ fontSize: 11, color: T.textSub }}>🖨</span>
          <input autoFocus type="number" min="1" max={filament.remaining} value={printG}
            onChange={e => setPrintG(e.target.value)} placeholder="gramas"
            style={{ ...IS_local, flex: 1, padding: "4px 6px" }}
            onKeyDown={e => { if (e.key === "Enter") handleLog(); if (e.key === "Escape") setLogOpen(false); }} />
          <span style={{ color: T.textMuted, fontSize: 11 }}>g</span>
          <button onClick={handleLog} style={{ background: T.accent, border: "none", color: "#fff", borderRadius: 5, padding: "4px 8px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>✓</button>
          <button onClick={() => setLogOpen(false)} style={{ background: "transparent", border: "none", color: T.textMuted, cursor: "pointer", fontSize: 13 }}>✕</button>
        </div>
      ) : (
        <button onClick={openLog}
          style={{ background: `${T.accent}14`, border: `1px dashed ${T.accent}55`, color: T.accentLight, borderRadius: 6, padding: "5px 0", fontSize: 11, cursor: "pointer", width: "100%", transition: "all 0.15s" }}
          onMouseEnter={e => { e.target.style.background = `${T.accent}28`; e.target.style.borderColor = T.accent; }}
          onMouseLeave={e => { e.target.style.background = `${T.accent}14`; e.target.style.borderColor = `${T.accent}55`; }}>
          🖨 Registar impressão
        </button>
      )}

      {filament.notes && <div style={{ color: T.textMuted, fontSize: 10, fontStyle: "italic", borderTop: `1px solid ${T.border}`, paddingTop: 6 }}>{filament.notes}</div>}
    </div>
  );
}

// ── Photo Color Capture ───────────────────────────────────────────────────────
function PhotoColorCapture({ onClose, onDetected, theme }) {
  const T = theme;
  const cameraInputRef = useRef();
  const galleryInputRef = useRef();
  const canvasRef = useRef();
  const imgRef = useRef();
  const [imgSrc, setImgSrc] = useState(null);
  const [pickedHex, setPickedHex] = useState(null);
  const [marker, setMarker] = useState(null); // {x,y} in % for display

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setImgSrc(reader.result); setPickedHex(null); setMarker(null); };
    reader.readAsDataURL(file);
  };

  const sampleAverage = (ctx, cx, cy, w, h, radius = 6) => {
    const x0 = Math.max(0, cx - radius), y0 = Math.max(0, cy - radius);
    const ww = Math.min(radius * 2, w - x0), hh = Math.min(radius * 2, h - y0);
    const data = ctx.getImageData(x0, y0, ww, hh).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < data.length; i += 4) {
      r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
    }
    r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
    return "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("");
  };

  const handleImageClick = (e) => {
    const img = imgRef.current, canvas = canvasRef.current;
    if (!img || !canvas) return;
    const rect = img.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;

    // Draw to off-screen canvas at natural resolution once
    if (canvas.width !== img.naturalWidth) {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
    }
    const ctx = canvas.getContext("2d");
    const px = Math.floor(xPct * canvas.width);
    const py = Math.floor(yPct * canvas.height);
    const hex = sampleAverage(ctx, px, py, canvas.width, canvas.height);
    setPickedHex(hex);
    setMarker({ x: xPct * 100, y: yPct * 100 });
  };

  const confirm = () => {
    if (!pickedHex) return;
    onDetected({ hex: pickedHex, name: nearestColorName(pickedHex) });
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000d0", zIndex: 250, display: "flex", alignItems: "center", justifyContent: "center", padding: 12, animation: "fadeIn 0.15s ease" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 18, padding: 16, width: "100%", maxWidth: 380, maxHeight: "92vh", overflowY: "auto", animation: "slideUp 0.2s cubic-bezier(0.34,1.4,0.64,1)" }}>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ color: T.text, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 15 }}>📷 Foto da Bobina</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.textMuted, fontSize: 18, cursor: "pointer" }}>✕</button>
        </div>

        {!imgSrc ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ color: T.textSub, fontSize: 12, lineHeight: 1.5, marginBottom: 4 }}>
              Tira uma foto da bobina ou escolhe uma da galeria. Depois toca na cor do filamento na imagem para a identificar automaticamente.
            </div>

            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleFile} style={{ display: "none" }} />
            <button onClick={() => cameraInputRef.current.click()} style={{
              background: `linear-gradient(135deg, ${T.accent}, ${T.accentLight})`, border: "none", color: "#fff",
              borderRadius: 14, padding: "16px", fontSize: 14, fontWeight: 700, cursor: "pointer",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 6
            }}>
              <span style={{ fontSize: 26 }}>📸</span>
              Tirar foto agora
            </button>

            <input ref={galleryInputRef} type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
            <button onClick={() => galleryInputRef.current.click()} style={{
              background: T.surface2, border: `1.5px solid ${T.border}`, color: T.text,
              borderRadius: 14, padding: "14px", fontSize: 13, fontWeight: 700, cursor: "pointer",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 6
            }}>
              <span style={{ fontSize: 22 }}>🖼️</span>
              Escolher da galeria
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", border: `1px solid ${T.border}`, lineHeight: 0 }}>
              <img ref={imgRef} src={imgSrc} onClick={handleImageClick} alt="bobina" style={{ width: "100%", display: "block", cursor: "crosshair" }} />
              {marker && (
                <div style={{
                  position: "absolute", left: `${marker.x}%`, top: `${marker.y}%`,
                  width: 22, height: 22, marginLeft: -11, marginTop: -11,
                  borderRadius: "50%", border: "3px solid #fff", boxShadow: "0 0 0 1.5px #000, 0 2px 8px #00000088",
                  background: pickedHex, pointerEvents: "none",
                  animation: "ringPulse 0.5s ease",
                }} />
              )}
            </div>
            <canvas ref={canvasRef} style={{ display: "none" }} />

            <div style={{ color: T.textMuted, fontSize: 11, textAlign: "center" }}>
              👆 Toca na cor do filamento na foto
            </div>

            {pickedHex && (
              <div style={{ background: T.surface2, borderRadius: 14, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10, animation: "slideUp 0.2s ease" }}>
                <div style={{ width: 36, height: 36, borderRadius: "50%", background: pickedHex, border: `2px solid ${T.border}`, boxShadow: `0 0 12px ${pickedHex}66` }} />
                <div style={{ flex: 1 }}>
                  <div style={{ color: T.text, fontWeight: 700, fontSize: 13, fontFamily: "'Space Grotesk', sans-serif" }}>{nearestColorName(pickedHex)}</div>
                  <div style={{ color: T.accentLight, fontSize: 12, fontFamily: "monospace", fontWeight: 700, marginTop: 1 }}>{pickedHex.toUpperCase()}</div>
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => { setImgSrc(null); setPickedHex(null); setMarker(null); }} style={{ flex: 1, background: "transparent", border: `1px solid ${T.border}`, color: T.textSub, borderRadius: 10, padding: "9px", cursor: "pointer", fontSize: 12 }}>
                ↺ Nova foto
              </button>
              <button onClick={confirm} disabled={!pickedHex} style={{
                flex: 2, background: pickedHex ? `linear-gradient(135deg, ${T.accent}, ${T.accentLight})` : T.border,
                border: "none", color: pickedHex ? "#fff" : T.textMuted, borderRadius: 10, padding: "9px",
                fontWeight: 700, cursor: pickedHex ? "pointer" : "not-allowed", fontSize: 12
              }}>
                ✓ Usar esta cor
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children, theme }) {
  const T = theme;
  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000bb", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 12, animation: "fadeIn 0.15s ease" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 14, padding: 16, width: "100%", maxWidth: 420, maxHeight: "92vh", overflowY: "auto", animation: "slideUp 0.2s cubic-bezier(0.34,1.4,0.64,1)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <span style={{ color: T.text, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 15 }}>{title}</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.textMuted, fontSize: 18, cursor: "pointer" }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function F({ label, children, theme }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <label style={{ display: "block", color: theme.textSub, fontSize: 11, marginBottom: 4 }}>{label}</label>
      {children}
    </div>
  );
}

// ── Theme Picker ──────────────────────────────────────────────────────────────
function ThemePicker({ current, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <button onClick={() => setOpen(v => !v)} style={{ background: "transparent", border: "1px solid rgba(128,128,128,0.3)", borderRadius: 7, padding: "6px 10px", fontSize: 11, cursor: "pointer", color: "inherit" }}>
        {THEMES[current].name}
      </button>
      {open && (
        <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", background: THEMES[current].surface, border: `1px solid ${THEMES[current].border}`, borderRadius: 12, padding: 6, zIndex: 100, display: "flex", flexDirection: "column", gap: 3, minWidth: 140, boxShadow: "0 8px 24px #00000044", animation: "slideUp 0.15s ease" }}>
          {Object.entries(THEMES).map(([key, t]) => (
            <button key={key} onClick={() => { onChange(key); setOpen(false); }}
              style={{ background: key === current ? `${THEMES[current].accent}22` : "transparent", border: `1px solid ${key === current ? THEMES[current].accent : "transparent"}`, borderRadius: 8, padding: "6px 10px", cursor: "pointer", color: THEMES[current].text, fontSize: 12, textAlign: "left", transition: "all 0.1s", display: "flex", alignItems: "center", gap: 6 }}>
              {t.name}
              {key === current && <span style={{ marginLeft: "auto", color: THEMES[current].accent, fontSize: 10 }}>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Cost Calculator ───────────────────────────────────────────────────────────
function CostCalculator({ filaments, onClose, theme }) {
  const T = theme;
  const [hours, setHours]       = useState(2);
  const [mins, setMins]         = useState(30);
  const [filPer1k, setFilPer1k] = useState(15);
  const [watts, setWatts]       = useState(400);
  const [kwhPrice, setKwh]      = useState(0.20);
  const [profitMode, setPM]     = useState("pct");
  const [profitPct, setPP]      = useState(100);
  const [profitFixed, setPF]    = useState(5);
  const [tab, setTab]           = useState("calc");
  const [dragging, setDrag]     = useState(false);
  const [pos, setPos]           = useState({ x: 16, y: 80 });
  const [ds, setDs]             = useState(null);

  // Multi-color filament usage: [{ id, filamentId, grams }]
  const [uses, setUses] = useState([
    { id: 1, filamentId: filaments[0]?.id || "", grams: 50 },
  ]);

  const addUse = () => setUses(u => [...u, { id: Date.now(), filamentId: filaments[0]?.id || "", grams: 20 }]);
  const removeUse = (id) => setUses(u => u.length > 1 ? u.filter(x => x.id !== id) : u);
  const updateUse = (id, patch) => setUses(u => u.map(x => x.id === id ? { ...x, ...patch } : x));

  const totalH  = hours + mins / 60;
  const kWh     = (watts / 1000) * totalH;
  const eCost   = kWh * kwhPrice;
  const fCostPg = filPer1k / 1000;

  const totalGrams = uses.reduce((a, u) => a + (parseFloat(u.grams) || 0), 0);
  const fCost   = totalGrams * fCostPg;
  const total   = eCost + fCost;
  const profit  = profitMode === "pct" ? total * (profitPct / 100) : profitFixed;
  const sale    = total + profit;
  const margin  = total > 0 ? (profit / sale) * 100 : 0;

  const onMD = e => { if (e.target.closest("input,select,button")) return; setDrag(true); setDs({ mx: e.clientX, my: e.clientY, ox: pos.x, oy: pos.y }); };
  const onMM = e => { if (!dragging) return; setPos({ x: ds.ox + e.clientX - ds.mx, y: ds.oy + e.clientY - ds.my }); };
  const onMU = () => setDrag(false);

  const pill = (val, set, mn, mx, st, unit) => (
    <div style={{ display: "flex", alignItems: "center", background: T.inputBg, borderRadius: 999, padding: "3px 10px 3px 4px", gap: 5, border: `1px solid ${T.border}` }}>
      <input type="number" min={mn} max={mx} step={st} value={val}
        onChange={e => set(Math.max(mn, parseFloat(e.target.value) || mn))}
        style={{ width: 52, background: "transparent", border: "none", color: T.text, fontSize: 13, fontWeight: 700, textAlign: "center", outline: "none" }} />
      <span style={{ color: T.textMuted, fontSize: 10 }}>{unit}</span>
    </div>
  );

  const chip = (label, active, onClick, color) => (
    <button onClick={onClick} style={{ flex: 1, padding: "5px 8px", fontSize: 10, borderRadius: 999, cursor: "pointer", background: active ? `${color}22` : T.surface2, border: `1.5px solid ${active ? color : T.border}`, color: active ? color : T.textMuted, fontWeight: 700, transition: "all 0.15s" }}>{label}</button>
  );

  const statPill = (label, value, color) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: T.surface2, borderRadius: 999, padding: "5px 12px", marginBottom: 5 }}>
      <span style={{ color: T.textMuted, fontSize: 10 }}>{label}</span>
      <span style={{ color: color || T.textSub, fontFamily: "monospace", fontSize: 11, fontWeight: 600 }}>{value}</span>
    </div>
  );

  return (
    <div style={{ position: "fixed", left: pos.x, top: pos.y, zIndex: 300, width: 285, userSelect: "none", cursor: dragging ? "grabbing" : "default" }}
      onMouseMove={onMM} onMouseUp={onMU} onMouseLeave={onMU}>
      <div style={{ position: "absolute", inset: -1, borderRadius: 28, background: `linear-gradient(135deg, ${T.accent}44, ${T.accentLight}11)`, filter: "blur(8px)", zIndex: -1, pointerEvents: "none" }} />
      <div style={{ background: T.surface, borderRadius: 26, border: `1px solid ${T.border}`, boxShadow: "0 16px 48px #00000055, inset 0 1px 0 rgba(255,255,255,0.06)", overflow: "hidden" }}>

        <div onMouseDown={onMD} style={{ cursor: "grab", padding: "12px 14px 10px", background: `${T.accent}18`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 27, height: 27, borderRadius: 9, background: `linear-gradient(135deg, ${T.accent}, ${T.accentLight})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, boxShadow: `0 2px 8px ${T.accent}55` }}>🧮</div>
            <div>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 13, color: T.text }}>Calculadora</div>
              <div style={{ fontSize: 9, color: T.textMuted }}>arrasta para mover</div>
            </div>
          </div>
          <button onClick={onClose} style={{ width: 22, height: 22, borderRadius: 999, background: T.surface2, border: "none", color: T.textMuted, fontSize: 11, cursor: "pointer" }}>✕</button>
        </div>

        <div style={{ display: "flex", gap: 6, padding: "7px 12px", background: T.surface2 }}>
          {chip("⚙ Calcular", tab === "calc", () => setTab("calc"), T.accent)}
          {chip("🔧 Config", tab === "cfg", () => setTab("cfg"), T.accentLight)}
        </div>

        <div style={{ padding: "11px 12px 13px", maxHeight: "68vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 9 }}>
          {tab === "cfg" && <>
            <div style={{ background: T.surface2, borderRadius: 18, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ color: T.textMuted, fontSize: 9, marginBottom: 2 }}>🖨 IMPRESSORA</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: T.textSub, fontSize: 11 }}>Potência</span>{pill(watts, setWatts, 50, 3000, 10, "W")}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: T.textSub, fontSize: 11 }}>Custo kWh</span>{pill(kwhPrice, setKwh, 0.01, 2, 0.01, "€")}
              </div>
            </div>
            <div style={{ background: T.surface2, borderRadius: 18, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ color: T.textMuted, fontSize: 9, marginBottom: 2 }}>🧵 FILAMENTO</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: T.textSub, fontSize: 11 }}>Preço / kg</span>{pill(filPer1k, setFilPer1k, 1, 500, 0.5, "€")}
              </div>
            </div>
            <div style={{ background: T.surface2, borderRadius: 14, padding: "8px 12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                <span style={{ color: T.textMuted, fontSize: 10 }}>€ por grama</span>
                <span style={{ color: T.accent, fontFamily: "monospace", fontSize: 10 }}>{fCostPg.toFixed(4)}€</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: T.textMuted, fontSize: 10 }}>€ por hora</span>
                <span style={{ color: T.accent, fontFamily: "monospace", fontSize: 10 }}>{((watts / 1000) * kwhPrice).toFixed(4)}€</span>
              </div>
            </div>
          </>}

          {tab === "calc" && <>
            <div style={{ background: T.surface2, borderRadius: 20, padding: "10px 14px" }}>
              <div style={{ color: T.textMuted, fontSize: 9, marginBottom: 8, letterSpacing: "0.07em" }}>⏱ DURAÇÃO</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                {[["horas", hours, setHours, 999], ["minutos", mins, v => setMins(Math.min(59, v)), 59]].map(([lbl, val, set, max], i) => (
                  <div key={i} style={{ textAlign: "center" }}>
                    <input type="number" min={0} max={max} value={val} onChange={e => set(Math.max(0, parseInt(e.target.value) || 0))}
                      style={{ width: 56, background: T.inputBg, border: `1.5px solid ${T.border}`, borderRadius: 13, color: T.text, fontSize: 19, fontWeight: 800, textAlign: "center", padding: "6px 4px", outline: "none", fontFamily: "'Space Grotesk', sans-serif" }} />
                    <div style={{ color: T.textMuted, fontSize: 9, marginTop: 3 }}>{lbl}</div>
                    {i === 0 && <span style={{ position: "absolute", color: T.border, fontSize: 20, fontWeight: 800, marginTop: -32, marginLeft: 58 }}>:</span>}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: T.surface2, borderRadius: 20, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ color: T.textMuted, fontSize: 9, letterSpacing: "0.07em" }}>🧵 FILAMENTOS USADOS</div>
                <button onClick={addUse} style={{ background: `${T.accent}22`, border: `1px solid ${T.accent}`, color: T.accentLight, borderRadius: 999, padding: "2px 9px", fontSize: 10, fontWeight: 700, cursor: "pointer" }}>+ cor</button>
              </div>

              {uses.map((u, idx) => {
                const fil = filaments.find(f => f.id === Number(u.filamentId));
                return (
                  <div key={u.id} style={{ background: T.surface, borderRadius: 14, padding: "8px 9px", border: `1px solid ${T.border}`, display: "flex", flexDirection: "column", gap: 6, animation: "slideUp 0.2s ease" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {fil && <div style={{ width: 14, height: 14, borderRadius: "50%", background: fil.color, border: `1px solid ${T.border}`, flexShrink: 0 }} />}
                      <select value={u.filamentId} onChange={e => updateUse(u.id, { filamentId: e.target.value })}
                        style={{ background: T.inputBg, border: `1px solid ${T.border}`, borderRadius: 999, color: T.text, fontSize: 10, padding: "4px 10px", outline: "none", cursor: "pointer", flex: 1, minWidth: 0 }}>
                        {filaments.map(f => <option key={f.id} value={f.id}>{f.name} ({f.remaining}g)</option>)}
                        <option value="">— Sem bobina —</option>
                      </select>
                      {uses.length > 1 && (
                        <button onClick={() => removeUse(u.id)} style={{ background: "none", border: "none", color: T.textMuted, fontSize: 13, cursor: "pointer", padding: "0 2px" }}>✕</button>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {pill(u.grams, v => updateUse(u.id, { grams: Math.round(v) }), 1, 9999, 1, "g")}
                      <span style={{ color: T.textMuted, fontSize: 10 }}>{((parseFloat(u.grams) || 0) * fCostPg).toFixed(3)}€</span>
                      {fil && u.grams > fil.remaining && <span style={{ color: "#E63946", fontSize: 9, marginLeft: "auto" }}>⚠ insuf.</span>}
                    </div>
                  </div>
                );
              })}

              <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 4px" }}>
                <span style={{ color: T.textMuted, fontSize: 10 }}>Total filamento</span>
                <span style={{ color: T.text, fontSize: 11, fontFamily: "monospace", fontWeight: 700 }}>{totalGrams}g</span>
              </div>
            </div>

            <div style={{ background: T.surface2, borderRadius: 20, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 7 }}>
              <div style={{ color: T.textMuted, fontSize: 9, letterSpacing: "0.07em" }}>💰 LUCRO</div>
              <div style={{ display: "flex", gap: 5 }}>
                {chip("% Custo", profitMode === "pct", () => setPM("pct"), "#4CAF50")}
                {chip("€ Fixo", profitMode === "fixed", () => setPM("fixed"), "#4CAF50")}
              </div>
              {profitMode === "pct" ? (
                <div>{pill(profitPct, setPP, 0, 10000, 5, "%")}
                  <input type="range" min={0} max={500} step={5} value={Math.min(profitPct, 500)} onChange={e => setPP(parseInt(e.target.value))} style={{ width: "100%", accentColor: "#4CAF50", marginTop: 6 }} />
                </div>
              ) : pill(profitFixed, setPF, 0, 9999, 0.5, "€")}
            </div>

            <div style={{ background: T.surface, borderRadius: 20, padding: "11px 12px", border: `1px solid ${T.border}` }}>
              <div style={{ color: T.textMuted, fontSize: 9, marginBottom: 8 }}>📊 RESUMO</div>
              {statPill(`⚡ Energia — ${kWh.toFixed(3)} kWh`, `${eCost.toFixed(3)}€`)}
              {uses.map((u, idx) => {
                const fil = filaments.find(f => f.id === Number(u.filamentId));
                const g = parseFloat(u.grams) || 0;
                return statPill(`🧵 ${fil ? fil.colorName : `Cor ${idx + 1}`} — ${g}g`, `${(g * fCostPg).toFixed(3)}€`);
              })}
              {statPill("Custo total", `${total.toFixed(3)}€`, T.text)}
              {statPill(profitMode === "pct" ? `Lucro (${profitPct}%)` : "Lucro (fixo)", `+${profit.toFixed(3)}€`, "#4CAF50")}
              <div style={{ background: `${T.accent}22`, borderRadius: 14, padding: "9px 12px", marginTop: 6, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ color: T.textSub, fontSize: 11, fontWeight: 600 }}>Preço de venda</div>
                  <div style={{ color: T.textMuted, fontSize: 9 }}>margem {margin.toFixed(1)}% · {uses.length} {uses.length === 1 ? "cor" : "cores"}</div>
                </div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 800, fontSize: 22, color: T.accentLight, textShadow: `0 0 20px ${T.accent}55` }}>{sale.toFixed(2)}€</div>
              </div>
            </div>
          </>}
        </div>
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [filaments, setFilaments] = useState(initialFilaments);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [filterMat, setFilterMat] = useState("Todos");
  const [filterLow, setFilterLow] = useState(false);
  const [search, setSearch] = useState("");
  const [showCalc, setShowCalc] = useState(false);
  const [showPhotoCapture, setShowPhotoCapture] = useState(false);
  const [themeName, setThemeName] = useState("dark");
  const T = THEMES[themeName];

  const IS = { width: "100%", background: T.inputBg, border: `1px solid ${T.border}`, borderRadius: 6, color: T.text, padding: "6px 8px", fontSize: 12, boxSizing: "border-box", outline: "none", fontFamily: "Inter, sans-serif" };
  const SS = { ...IS, cursor: "pointer" };

  const stats = useMemo(() => ({
    total: filaments.length,
    low: filaments.filter(f => (f.remaining / f.weight) <= 0.15).length,
    totalGrams: filaments.reduce((a, f) => a + f.remaining, 0),
  }), [filaments]);

  const filtered = filaments.filter(f =>
    (filterMat === "Todos" || f.material === filterMat) &&
    (!filterLow || (f.remaining / f.weight) <= 0.15) &&
    [f.name, f.brand, f.colorName].some(s => s.toLowerCase().includes(search.toLowerCase()))
  );

  const openAdd = () => { setForm(emptyForm); setEditTarget(null); setShowModal(true); };
  const openEdit = f => { setForm({ ...f }); setEditTarget(f.id); setShowModal(true); };
  const handleSave = () => {
    if (!form.name.trim()) return;
    setFilaments(fs => editTarget ? fs.map(f => f.id === editTarget ? { ...form, id: editTarget } : f) : [...fs, { ...form, id: Date.now() }]);
    setShowModal(false);
  };
  const handleDelete = id => { if (window.confirm("Remover?")) setFilaments(fs => fs.filter(f => f.id !== id)); };
  const handleLogPrint = (id, grams) => setFilaments(fs => fs.map(f => f.id === id ? { ...f, remaining: Math.max(0, f.remaining - grams) } : f));
  const handleChangeColor = (id, colorObj) => setFilaments(fs => fs.map(f => f.id === id ? { ...f, color: colorObj.hex, colorName: colorObj.name } : f));
  const handlePhotoDetected = (colorObj) => {
    setForm({ ...emptyForm, color: colorObj.hex, colorName: colorObj.name, name: `${colorObj.name}` });
    setEditTarget(null);
    setShowPhotoCapture(false);
    setShowModal(true);
  };
  const sf = (k, v) => setForm(f => ({ ...f, [k]: v }));


  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700&family=Inter:wght@400;500&display=swap');
        * { box-sizing: border-box; } body { margin: 0; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-thumb { background: ${T.scrollThumb}; border-radius: 2px; }
        input[type=number]::-webkit-inner-spin-button { opacity: 0.3; }
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { transform: translateY(10px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        @keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:0.6 } }
        @keyframes colorSweep {
          0%   { background-position: 120% 0; opacity: 0; }
          15%  { opacity: 1; }
          85%  { opacity: 1; }
          100% { background-position: -20% 0; opacity: 0; }
        }
        @keyframes ringPulse {
          0%   { opacity: 0; box-shadow: inset 0 0 0 2px currentColor, 0 0 8px currentColor; }
          30%  { opacity: 1; box-shadow: inset 0 0 0 2px currentColor, 0 0 28px currentColor; }
          100% { opacity: 0; box-shadow: inset 0 0 0 0px currentColor, 0 0 0px currentColor; }
        }
      `}</style>

      <div style={{ minHeight: "100vh", background: T.bg, color: T.text, fontFamily: "Inter, sans-serif", transition: "background 0.3s, color 0.3s" }}>

        {/* Header */}
        <div style={{ borderBottom: `1px solid ${T.border}`, padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", background: T.headerBg, position: "sticky", top: 0, zIndex: 50, transition: "background 0.3s" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 28, height: 28, background: `linear-gradient(135deg, ${T.accent}, ${T.accentLight})`, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>🧵</div>
            <div>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 15, color: T.text }}>FilaStock</div>
              <div style={{ color: T.textMuted, fontSize: 9 }}>Organizador 3D</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
            <ThemePicker current={themeName} onChange={setThemeName} />
            <button onClick={() => setShowPhotoCapture(true)} style={{ background: "transparent", border: `1px solid ${T.border}`, color: T.textSub, borderRadius: 7, padding: "6px 9px", fontSize: 11, cursor: "pointer" }}>📷</button>
            <button onClick={() => setShowCalc(v => !v)} style={{ background: showCalc ? `${T.accent}22` : "transparent", border: `1px solid ${showCalc ? T.accent : T.border}`, color: showCalc ? T.accentLight : T.textSub, borderRadius: 7, padding: "6px 10px", fontSize: 11, cursor: "pointer" }}>🧮</button>
            <button onClick={openAdd} style={{ background: `linear-gradient(135deg, ${T.accent}, ${T.accentLight})`, border: "none", color: "#fff", borderRadius: 7, padding: "6px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>+ Bobina</button>
          </div>
        </div>

        <div style={{ padding: "12px", maxWidth: 1100, margin: "0 auto" }}>

          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginBottom: 12 }}>
            {[
              { label: "Bobinas", value: stats.total, icon: "🎡" },
              { label: "Baixo stock", value: stats.low, icon: "⚠️", warn: stats.low > 0 },
              { label: "Total", value: `${(stats.totalGrams / 1000).toFixed(1)}kg`, icon: "⚖️" },
            ].map((s, i) => (
              <div key={i} style={{ background: T.statBg, border: `1px solid ${s.warn ? "#E6394633" : T.border}`, borderRadius: 8, padding: "9px 10px", transition: "background 0.3s" }}>
                <div style={{ color: T.textMuted, fontSize: 10, marginBottom: 2 }}>{s.icon} {s.label}</div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 17, color: s.warn ? "#E63946" : T.text }}>{s.value}</div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div style={{ display: "flex", gap: 7, marginBottom: 12, flexWrap: "wrap" }}>
            <input placeholder="🔍 Buscar..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...IS, flex: 1, minWidth: 120 }} />
            <select value={filterMat} onChange={e => setFilterMat(e.target.value)} style={{ ...SS, width: "auto", fontSize: 11 }}>
              <option value="Todos">Todos</option>
              {MATERIALS.map(m => <option key={m}>{m}</option>)}
            </select>
            <button onClick={() => setFilterLow(v => !v)} style={{ background: filterLow ? "#E6394618" : "transparent", border: `1px solid ${filterLow ? "#E63946" : T.border}`, color: filterLow ? "#E63946" : T.textMuted, borderRadius: 6, padding: "6px 10px", fontSize: 11, cursor: "pointer" }}>⚠</button>
          </div>

          {/* Grid */}
          {filtered.length === 0 ? (
            <div style={{ textAlign: "center", color: T.textMuted, padding: "40px 20px" }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📦</div>
              <div style={{ fontSize: 13 }}>Nenhum filamento encontrado</div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
              {filtered.map((f, i) => <FilamentCard key={f.id} filament={f} onEdit={openEdit} onDelete={handleDelete} onLogPrint={handleLogPrint} onChangeColor={handleChangeColor} theme={T} index={i} />)}
            </div>
          )}
        </div>
      </div>

      {showCalc && <CostCalculator filaments={filaments} onClose={() => setShowCalc(false)} theme={T} />}
      {showPhotoCapture && <PhotoColorCapture onClose={() => setShowPhotoCapture(false)} onDetected={handlePhotoDetected} theme={T} />}

      {showModal && (
        <Modal title={editTarget ? "Editar Filamento" : "Novo Filamento"} onClose={() => setShowModal(false)} theme={T}>
          <F label="Nome" theme={T}><input value={form.name} onChange={e => sf("name", e.target.value)} style={IS} placeholder="Ex: PLA Silk Gold" /></F>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <F label="Material" theme={T}><select value={form.material} onChange={e => sf("material", e.target.value)} style={SS}>{MATERIALS.map(m => <option key={m}>{m}</option>)}</select></F>
            <F label="Diâmetro" theme={T}><select value={form.diameter} onChange={e => sf("diameter", parseFloat(e.target.value))} style={SS}><option value={1.75}>1.75mm</option><option value={2.85}>2.85mm</option></select></F>
          </div>
          <F label="Marca" theme={T}><select value={form.brand} onChange={e => sf("brand", e.target.value)} style={SS}>{BRANDS.map(b => <option key={b}>{b}</option>)}</select></F>
          <F label="Cor" theme={T}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 7 }}>
              {PRESET_COLORS.map(c => (
                <button key={c.hex} title={`${c.name} · ${c.hex}`} onClick={() => { sf("color", c.hex); sf("colorName", c.name); }}
                  style={{ width: 22, height: 22, borderRadius: "50%", background: c.hex, border: form.color === c.hex ? `2px solid ${T.accent}` : `2px solid ${T.border}`, cursor: "pointer", boxShadow: c.hex === "#F5F5F5" || c.hex === "#FFFFFF" ? `inset 0 0 0 1px ${T.border}` : "none" }} />
              ))}
            </div>
            <div style={{ display: "flex", gap: 7, alignItems: "center", marginBottom: 6 }}>
              <input type="color" value={form.color} onChange={e => sf("color", e.target.value)} style={{ width: 30, height: 28, border: `1px solid ${T.border}`, borderRadius: 5, background: "none", cursor: "pointer" }} />
              <input value={form.colorName} onChange={e => sf("colorName", e.target.value)} style={{ ...IS, flex: 1 }} placeholder="Nome da cor" />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <span style={{ color: T.textMuted, fontSize: 10 }}>HEX</span>
              <input value={form.color} onChange={e => { const v = e.target.value; sf("color", v); if (/^#[0-9A-Fa-f]{6}$/.test(v)) sf("colorName", nearestColorName(v)); }}
                style={{ ...IS, flex: 1, fontFamily: "monospace", textTransform: "uppercase", fontSize: 11 }} placeholder="#FFFFFF" maxLength={7} />
              <div style={{ width: 22, height: 22, borderRadius: 5, background: form.color, border: `1px solid ${T.border}`, flexShrink: 0 }} />
            </div>
          </F>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <F label={`Total: ${form.weight}g`} theme={T}><input type="range" min={100} max={3000} step={50} value={form.weight} onChange={e => { const w = parseInt(e.target.value); sf("weight", w); if (form.remaining > w) sf("remaining", w); }} style={{ width: "100%", accentColor: T.accent }} /></F>
            <F label={`Restante: ${form.remaining}g`} theme={T}><input type="range" min={0} max={form.weight} step={10} value={form.remaining} onChange={e => sf("remaining", parseInt(e.target.value))} style={{ width: "100%", accentColor: T.accent }} /></F>
          </div>
          <F label="Notas" theme={T}><input value={form.notes} onChange={e => sf("notes", e.target.value)} style={IS} placeholder="Notas..." /></F>
          <div style={{ background: T.surface2, borderRadius: 9, padding: 9, display: "flex", alignItems: "center", gap: 9, marginBottom: 12 }}>
            <SpoolIcon color={form.color} percent={Math.round((form.remaining / form.weight) * 100)} size={40} animate={false} theme={T} />
            <div>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 12, color: T.text }}>{form.name || "Nome"}</div>
              <div style={{ color: T.textMuted, fontSize: 11 }}>{form.material} · {form.brand} · {form.remaining}g</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setShowModal(false)} style={{ flex: 1, background: "transparent", border: `1px solid ${T.border}`, color: T.textSub, borderRadius: 7, padding: "8px", cursor: "pointer", fontSize: 12 }}>Cancelar</button>
            <button onClick={handleSave} disabled={!form.name.trim()} style={{ flex: 2, background: form.name.trim() ? `linear-gradient(135deg, ${T.accent}, ${T.accentLight})` : T.border, border: "none", color: form.name.trim() ? "#fff" : T.textMuted, borderRadius: 7, padding: "8px", fontWeight: 700, cursor: form.name.trim() ? "pointer" : "not-allowed", fontSize: 12 }}>
              {editTarget ? "Guardar" : "Adicionar"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
