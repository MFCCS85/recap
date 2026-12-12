// Album World: Iris Bilinsky — "Grayscale Art" (#74, 241 s, 133 BPM, no album tag)
//
// Concept — GRAPHITE. The real cover is a warm sepia photomontage: an enormous
// pale planet rising over a black star field, a hatched ochre desert below it,
// one long bright streak cutting the dark, and a tiny white line-figure
// standing alone in the dust. This world draws that image again, by hand, in
// pencil on toothy warm paper: the planet is bare paper with a hard graphite
// shadow band, space is dense cross-hatch scratched light with the eraser, the
// desert is a field of short pressure strokes, and the little white figure is
// drawn with the eraser. Lyrics are hand-lettered onto the page stroke by
// stroke, over construction lines the hand has not rubbed out yet.
//
// Palette: warm paper tooth + graphite only (the cover has no chroma at all —
// its "greyscale" is sepia, so the paper is warm and every mark is neutral).
//
// Interaction: drag to draw real graphite (toothy, direction-aware, it smudges
// and slowly fades); hold shift or drag with the right button to erase; hover
// the lettering and the pencil pressure sharpens.
//
// Ranks served: 74. (No album tag on this file — one world, one drawing.)

import { clamp, seeded, makeBeatTracker, smoothstep } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas } from "./album_kit.js";

const STYLE_ID = "style-view-iris";

const PAPER = "#EDE6D7";
const PAPER_HI = "#F8F2E4";
const PAPER_LO = "#DFD5C1";
const G_DEEP = "#26231D";
const G_DARK = "#3B372E";
const G_MID = "#5D5849";
const G_SOFT = "#8A8474";
const G_ASH = "#B2AB97";
const WARM = "#C9B185";

const FONT_HAND = '"Caveat", "Segoe Script", cursive';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .iri-world { position:absolute; inset:0; overflow:hidden; background:${PAPER};
      font-family:${FONT_MONO}; color:${G_DARK}; user-select:none; cursor:none;
      touch-action:none; -webkit-user-select:none; }
    .iri-cv { position:absolute; inset:0; width:100%; height:100%; display:block; }
    .iri-base  { z-index:1; }
    .iri-user  { z-index:2; }
    .iri-erase { z-index:3; }
    .iri-over  { z-index:4; pointer-events:none; }

    /* the drawing's title, hand-lettered at the top of the page */
    .iri-mast { position:absolute; z-index:8; left:5.8%; top:5.4%; pointer-events:none; }
    .iri-mast .who { font-family:${FONT_MONO}; font-size:9.5px; letter-spacing:.42em;
      text-transform:uppercase; color:${G_MID}; }
    .iri-mast .ttl { font-family:${FONT_HAND}; font-weight:700; font-size:clamp(38px,5.1vw,66px);
      line-height:.86; letter-spacing:.005em; color:${G_DEEP}; margin-top:5px;
      text-shadow:1px 1px 0 rgba(237,230,215,.55), -1px 0 1px rgba(58,55,45,.28); }
    .iri-mast .rule { width:min(34vw,330px); height:1px; margin-top:7px;
      background:linear-gradient(90deg, ${G_MID}, rgba(93,88,73,.15)); }
    .iri-mast .sub { font-family:${FONT_MONO}; font-size:8.5px; letter-spacing:.28em;
      text-transform:uppercase; color:rgba(93,88,73,.62); margin-top:5px; }

    /* bottom margin: the print's edition line + the transport, on clean paper */
    .iri-dock { position:absolute; z-index:12; left:0; right:0; bottom:0; height:46px;
      display:flex; align-items:center; gap:13px; padding:0 20px 0 22px;
      background:linear-gradient(180deg, ${PAPER_HI} 0%, ${PAPER} 68%, ${PAPER_LO} 100%);
      border-top:1px solid rgba(59,55,46,.42); cursor:default;
      font-family:${FONT_MONO}; font-size:9.5px; letter-spacing:.11em; text-transform:uppercase;
      color:${G_MID}; }
    .iri-dock::before { content:""; position:absolute; left:0; right:0; top:-4px; height:1px;
      background:rgba(59,55,46,.14); }
    .iri-cap { flex:0 0 auto; color:rgba(59,55,46,.60); white-space:nowrap; }
    .iri-cap b { color:${G_DEEP}; font-weight:600; }
    .iri-dock button { appearance:none; border:none; background:transparent; cursor:pointer;
      font:inherit; letter-spacing:inherit; text-transform:inherit; color:${G_DARK};
      padding:3px 4px; }
    .iri-dock button:hover { color:${G_DEEP}; text-decoration:underline; text-underline-offset:3px; }
    .iri-dock .iri-play { border:1px solid rgba(59,55,46,.55); padding:2px 10px 3px;
      letter-spacing:.16em; color:${G_DEEP}; }
    .iri-dock .iri-play:hover { background:rgba(59,55,46,.08); text-decoration:none; }
    .iri-railwrap { flex:1 1 auto; min-width:80px; display:flex; flex-direction:column; gap:3px;
      cursor:pointer; padding:3px 0; }
    .iri-wave { width:100%; height:12px; display:block; }
    .iri-rail { position:relative; height:1px; background:rgba(59,55,46,.4); }
    .iri-fill { position:absolute; left:0; top:0; height:100%; width:0%; background:${G_DARK}; }
    .iri-knob { position:absolute; top:50%; left:0%; width:5px; height:5px; background:${G_DEEP};
      border-radius:50%; transform:translate(-50%,-50%); }
    .iri-time { font-variant-numeric:tabular-nums; color:rgba(59,55,46,.72); white-space:nowrap; }
    .iri-vol { -webkit-appearance:none; appearance:none; width:52px; height:2px;
      background:rgba(59,55,46,.32); accent-color:${G_DARK}; cursor:pointer; }
    .iri-vol::-webkit-slider-thumb { -webkit-appearance:none; appearance:none; width:8px; height:8px;
      border-radius:50%; background:${G_DEEP}; }
    .iri-hint { position:absolute; z-index:9; right:22px; top:22px; pointer-events:none;
      font-family:${FONT_HAND}; font-size:19px; color:rgba(59,55,46,.5); transform:rotate(-1.4deg); }
    @media (max-width: 1080px) { .iri-cap { display:none; } }
    @media (max-width: 860px) { .iri-hint { display:none; } }
  `
  );
}

/* ---------------------------------------------------------------- helpers */

function mkCanvas(cls) {
  const c = document.createElement("canvas");
  c.className = `iri-cv ${cls}`;
  return c;
}

// Deterministic pencil stroke: two pressure passes, bowed, jittered, round caps.
function pencilLine(ctx, x1, y1, x2, y2, alpha, width, seed) {
  for (let p = 0; p < 2; p++) {
    const jx = (seeded(seed + p * 3.13) - 0.5) * 1.1;
    const jy = (seeded(seed + p * 7.71) - 0.5) * 1.1;
    const mx = (x1 + x2) * 0.5 + (seeded(seed + p * 1.7) - 0.5) * 3.2;
    const my = (y1 + y2) * 0.5 + (seeded(seed + p * 5.3) - 0.5) * 3.2;
    ctx.globalAlpha = alpha * (p === 0 ? 1 : 0.5);
    ctx.lineWidth = width * (p === 0 ? 1 : 0.66);
    ctx.beginPath();
    ctx.moveTo(x1 + jx, y1 + jy);
    ctx.quadraticCurveTo(mx, my, x2 + jy, y2 + jx);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Paper tooth: random-alpha speckle that nibbles graphite off the page.
function makeTooth(size = 128) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random();
    img.data[i] = 255;
    img.data[i + 1] = 255;
    img.data[i + 2] = 255;
    img.data[i + 3] = v > 0.62 ? Math.floor(v * 120) : 0;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function mkPattern(ctx, tile) {
  try {
    return ctx.createPattern(tile, "repeat");
  } catch {
    return null;
  }
}

function softDab(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("ALPHA", alpha));
  g.addColorStop(0.6, color.replace("ALPHA", alpha * 0.45));
  g.addColorStop(1, color.replace("ALPHA", 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function rgba(hex, a) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/* ------------------------------------------------------------- geometry */

function computeGeo(W, H) {
  const r = Math.min(H * 0.55, W * 0.335);
  return {
    W,
    H,
    cx: W * 0.845,
    cy: H * 0.615,
    r,
    horizon: H * 0.795,
    mastX: W * 0.058,
    mastTop: H * 0.054,
    mastW: Math.min(W * 0.34, 340),
    colX: W * 0.058,
    colW: Math.min(W * 0.395, 486),
    colTop: H * 0.315,
    colBot: H * 0.615,
    creatureX: W * 0.315,
    dockH: 46,
  };
}

/* ------------------------------------------------------------ the base */

// Everything static is drawn once into the base canvas: paper, the graphite
// night, stars, the erased streak, the planet, the desert, hand smudges.
function paintBase(canvas, g, dpr) {
  const W = g.W;
  const H = g.H;
  const ctx = fitCanvas(canvas, W, H, dpr);
  ctx.clearRect(0, 0, W, H);

  /* 1. paper ground ---------------------------------------------------- */
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  const warm = ctx.createRadialGradient(W * 0.24, H * 0.18, 0, W * 0.24, H * 0.18, Math.max(W, H) * 0.9);
  warm.addColorStop(0, rgba(PAPER_HI, 0.9));
  warm.addColorStop(0.45, rgba(PAPER_HI, 0.25));
  warm.addColorStop(1, rgba(PAPER_LO, 0.55));
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, W, H);
  // mottled paper pulp
  for (let i = 0; i < 26; i++) {
    const x = seeded(i * 3.1) * W;
    const y = seeded(i * 5.7) * H;
    const rr = 90 + seeded(i * 9.3) * 240;
    softDab(ctx, x, y, rr, `rgba(201,177,133,ALPHA)`, 0.05 + seeded(i) * 0.05);
  }

  /* 2. the graphite night ---------------------------------------------- */
  const field = document.createElement("canvas");
  field.width = Math.max(1, Math.floor(W * dpr));
  field.height = Math.max(1, Math.floor(H * dpr));
  const fctx = fitCanvas(field, W, H, dpr);
  fctx.clearRect(0, 0, W, H);
  fctx.lineCap = "round";

  const darkAt = (x, y) => {
    const d = Math.hypot(x - g.cx, y - g.cy);
    let f = 0;
    if (d > g.r * 0.99) {
      const u = (d - g.r) / (g.r * 0.66);
      f = u < 1 ? (1 - u) * (1 - u) : 0;
    }
    const horiz = smoothstep(W * 0.3, W * 0.62, x);
    const top = 0.5 + 0.9 * (1 - smoothstep(0, H * 0.66, y));
    const night = (1 - smoothstep(0, H * 0.2, y)) * smoothstep(W * 0.34, W * 0.56, x) * 0.55;
    return clamp(f * horiz * top + night, 0, 1);
  };

  // wide soft night wash first
  const wash = fctx.createRadialGradient(g.cx, g.cy, g.r * 0.97, g.cx, g.cy, g.r * 1.72);
  wash.addColorStop(0, rgba(G_DEEP, 0.5));
  wash.addColorStop(0.42, rgba(G_DEEP, 0.3));
  wash.addColorStop(1, rgba(G_DEEP, 0));
  fctx.fillStyle = wash;
  fctx.fillRect(0, 0, W, H);
  const topWash = fctx.createLinearGradient(0, 0, 0, H * 0.34);
  topWash.addColorStop(0, rgba(G_DEEP, 0.34));
  topWash.addColorStop(1, rgba(G_DEEP, 0));
  fctx.fillStyle = topWash;
  fctx.beginPath();
  fctx.moveTo(W * 0.26, 0);
  fctx.lineTo(W, 0);
  fctx.lineTo(W, H * 0.36);
  fctx.lineTo(W * 0.4, H * 0.16);
  fctx.closePath();
  fctx.fill();

  // cross-hatch, direction-aware pressure, densest against the planet limb
  const stepX = 15;
  const stepY = 8.5;
  for (let y = 4; y < H * 0.82; y += stepY) {
    for (let x = W * 0.02; x < W; x += stepX) {
      const s = seeded(x * 0.13 + y * 0.71);
      const px = x + (s - 0.5) * stepX * 1.4;
      const py = y + (seeded(x * 0.31 + y * 0.17) - 0.5) * stepY;
      const k = darkAt(px, py);
      if (k < 0.055) continue;
      const len = (12 + s * 34) * (0.55 + k);
      const ang = -0.62 + (seeded(px * 0.5) - 0.5) * 0.24;
      fctx.strokeStyle = G_DEEP;
      pencilLine(
        fctx,
        px,
        py,
        px + Math.cos(ang) * len,
        py + Math.sin(ang) * len,
        0.05 + k * 0.2,
        0.85 + k * 0.7,
        px * 0.7 + py * 1.3
      );
      // second, crossing direction where the night is deepest
      if (k > 0.5) {
        fctx.strokeStyle = G_DARK;
        const a2 = ang + 1.32;
        pencilLine(fctx, px, py, px + Math.cos(a2) * len * 0.6, py + Math.sin(a2) * len * 0.6, 0.05 + k * 0.12, 0.8, px * 1.1 + py * 0.4);
      }
    }
  }
  fctx.globalAlpha = 1;

  // keep the lettering and the masthead on clean paper: the artist left a
  // field of white for the words, then smudged the edge away
  fctx.globalCompositeOperation = "destination-out";
  const clearZone = (cx, cy, rx, ry, feather) => {
    const gr = fctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
    gr.addColorStop(0, "rgba(0,0,0,1)");
    gr.addColorStop(0.55, "rgba(0,0,0,1)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    fctx.save();
    fctx.translate(cx, cy);
    fctx.scale(1, ry / rx);
    fctx.translate(-cx, -cy);
    fctx.fillStyle = gr;
    fctx.beginPath();
    fctx.arc(cx, cy, Math.max(rx, ry) * 1.02, 0, Math.PI * 2);
    fctx.fill();
    fctx.restore();
    void feather;
  };
  clearZone(g.colX + g.colW * 0.52, g.colTop + (g.colBot - g.colTop) * 0.52, g.colW * 0.86, (g.colBot - g.colTop) * 1.15, 60);
  clearZone(g.mastX + g.mastW * 0.6, g.mastTop + 26, g.mastW * 0.92, 66, 50);
  fctx.globalCompositeOperation = "source-over";

  ctx.drawImage(field, 0, 0, W, H);

  /* 3. stars scratched out of the night --------------------------------- */
  for (let i = 0; i < 262; i++) {
    const x = W * 0.2 + seeded(i * 2.7) * W * 0.82;
    const y = seeded(i * 6.1) * H * 0.66;
    const k = darkAt(x, y);
    if (k < 0.26) continue;
    const r = 0.5 + seeded(i * 3.9) * 1.6;
    ctx.fillStyle = rgba(PAPER_HI, clamp(k * 0.9, 0, 0.94));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (i % 23 === 0 && k > 0.5) {
      ctx.strokeStyle = rgba(PAPER_HI, 0.7);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 4.4, y);
      ctx.lineTo(x + 4.4, y);
      ctx.moveTo(x, y - 4.4);
      ctx.lineTo(x, y + 4.4);
      ctx.stroke();
    }
  }

  /* 4. the long erased streak, ending exactly on the limb ---------------- */
  const beamY = H * 0.17;
  const limbX = g.cx - Math.sqrt(Math.max(0, g.r * g.r - (beamY - g.cy) * (beamY - g.cy)));
  const bx0 = W * 0.335;
  const by0 = -14;
  const glow = ctx.createLinearGradient(bx0, by0, limbX, beamY);
  glow.addColorStop(0, rgba(PAPER_HI, 0));
  glow.addColorStop(0.6, rgba(PAPER_HI, 0.35));
  glow.addColorStop(1, rgba(PAPER_HI, 0.08));
  ctx.strokeStyle = glow;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(bx0, by0);
  ctx.lineTo(limbX, beamY);
  ctx.stroke();
  const core = ctx.createLinearGradient(bx0, by0, limbX, beamY);
  core.addColorStop(0, rgba(PAPER_HI, 0.1));
  core.addColorStop(0.55, rgba(PAPER_HI, 0.95));
  core.addColorStop(1, rgba(PAPER_HI, 0.5));
  ctx.strokeStyle = core;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(bx0, by0);
  ctx.lineTo(limbX, beamY);
  ctx.stroke();
  // the twin hairline that trails it
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(bx0 + 6, by0 + 9);
  ctx.lineTo(limbX - 16, beamY - 5);
  ctx.stroke();
  ctx.globalAlpha = 1;

  /* 5. the planet ------------------------------------------------------- */
  ctx.save();
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.r, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = PAPER_HI;
  ctx.fillRect(g.cx - g.r - 4, g.cy - g.r - 4, g.r * 2 + 8, g.r * 2 + 8);

  // gentle warm modelling so the disc is not flat
  const domeShade = ctx.createRadialGradient(
    g.cx + g.r * 0.34, g.cy - g.r * 0.42, g.r * 0.1,
    g.cx + g.r * 0.2, g.cy - g.r * 0.3, g.r * 1.5
  );
  domeShade.addColorStop(0, rgba(PAPER_HI, 0));
  domeShade.addColorStop(0.62, rgba(WARM, 0.1));
  domeShade.addColorStop(1, rgba(G_SOFT, 0.3));
  ctx.fillStyle = domeShade;
  ctx.fillRect(g.cx - g.r, g.cy - g.r, g.r * 2, g.r * 2);

  // the hard shadow band across the lower-left face (the cover's terminator)
  ctx.save();
  ctx.translate(g.cx, g.cy);
  ctx.rotate(-0.4);
  const edge = g.r * 0.06;
  const band = ctx.createLinearGradient(0, edge - 30, 0, edge + 12);
  band.addColorStop(0, rgba(G_DARK, 0));
  band.addColorStop(0.55, rgba(G_DEEP, 0.42));
  band.addColorStop(1, rgba(G_DEEP, 0.68));
  ctx.fillStyle = band;
  ctx.fillRect(-g.r * 1.4, edge - 30, g.r * 2.8, 42);
  ctx.fillStyle = rgba(G_DEEP, 0.6);
  ctx.fillRect(-g.r * 1.4, edge + 12, g.r * 2.8, g.r * 1.6);
  // cross-hatch inside the shadow so it reads as graphite, not a flat fill
  ctx.lineCap = "round";
  for (let i = 0; i < 520; i++) {
    const px = -g.r * 1.2 + seeded(i * 3.7) * g.r * 2.4;
    const py = edge + 16 + seeded(i * 7.3) * g.r * 1.6;
    ctx.strokeStyle = G_DEEP;
    pencilLine(ctx, px, py, px + 16 + seeded(i) * 26, py + 9 + seeded(i * 2) * 12, 0.16 + seeded(i * 5) * 0.2, 1.05, i * 3.3);
  }
  ctx.restore();

  // a second, softer shadow sweeping the upper right
  const sweep = ctx.createLinearGradient(g.cx - g.r * 0.5, g.cy - g.r, g.cx + g.r, g.cy + g.r * 0.4);
  sweep.addColorStop(0, rgba(G_MID, 0));
  sweep.addColorStop(0.42, rgba(G_MID, 0.14));
  sweep.addColorStop(0.62, rgba(G_MID, 0.3));
  sweep.addColorStop(1, rgba(G_MID, 0.05));
  ctx.fillStyle = sweep;
  ctx.fillRect(g.cx - g.r, g.cy - g.r, g.r * 2, g.r * 2);

  // faint latitude construction arcs (a hand studying a sphere, never erased)
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 4; i++) {
    const yy = g.cy - g.r * 0.55 + i * g.r * 0.42;
    const rx = Math.sqrt(Math.max(4, g.r * g.r - (yy - g.cy) * (yy - g.cy)));
    ctx.strokeStyle = rgba(G_MID, 0.1);
    ctx.beginPath();
    ctx.ellipse(g.cx, yy, rx, rx * 0.1, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // rim pressure: the contour is worked darkest on the shadow side
  for (let i = 0; i < 74; i++) {
    const a = 0.42 + (i / 74) * Math.PI * 1.34;
    const px = g.cx + Math.cos(a) * g.r;
    const py = g.cy + Math.sin(a) * g.r;
    const press = 0.22 + (1 - Math.abs(i / 74 - 0.45) * 1.6) * 0.4;
    ctx.strokeStyle = rgba(G_DARK, clamp(press, 0.06, 0.72));
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - Math.cos(a) * (3 + seeded(i) * 7), py - Math.sin(a) * (3 + seeded(i) * 7));
    ctx.stroke();
  }
  ctx.restore();

  // the limb itself: a hard-lead contour with a break where it catches light
  for (let i = 0; i < 120; i++) {
    const a0 = -2.1 + (i / 120) * Math.PI * 1.62;
    const a1 = -2.1 + ((i + 1.2) / 120) * Math.PI * 1.62;
    const lit = Math.sin((i / 120) * Math.PI);
    ctx.strokeStyle = rgba(G_DEEP, 0.16 + (1 - lit) * 0.5);
    ctx.lineWidth = 1.1 + (1 - lit) * 1.5;
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, g.r, a0, a1);
    ctx.stroke();
  }
  // eraser highlights on the tiny speckles of light along the limb
  for (let i = 0; i < 12; i++) {
    const a = -1.9 + seeded(i * 4.3) * 2.6;
    const px = g.cx + Math.cos(a) * g.r * 0.995;
    const py = g.cy + Math.sin(a) * g.r * 0.995;
    softDab(ctx, px, py, 8 + seeded(i) * 10, rgba(PAPER_HI, "ALPHA"), 0.85);
  }

  /* 6. the desert ------------------------------------------------------- */
  const hy = g.horizon;
  // haze of pale dust along the horizon
  const haze = ctx.createLinearGradient(0, hy - 40, 0, hy + 60);
  haze.addColorStop(0, rgba(PAPER_HI, 0));
  haze.addColorStop(0.45, rgba(PAPER_HI, 0.72));
  haze.addColorStop(1, rgba(PAPER_HI, 0.1));
  ctx.fillStyle = haze;
  ctx.fillRect(0, hy - 40, W, 100);

  ctx.lineCap = "round";
  // the ground: pressure strokes, dense low down, sparse at the horizon
  for (let y = hy + 2; y < H + 6; y += 5.2) {
    const depth = clamp((y - hy) / (H - hy), 0, 1);
    for (let x = -8; x < W + 8; x += 7.5) {
      const s = seeded(x * 0.21 + y * 1.7);
      if (s < 0.12) continue;
      const px = x + (seeded(x * 0.7 + y * 0.3) - 0.5) * 7;
      const py = y + (seeded(x * 0.4 + y * 1.1) - 0.5) * 4.4;
      const jag = Math.sin(x * 0.011 + y * 0.05) * 0.5 + 0.5;
      const a = (0.035 + depth * 0.24) * (0.5 + jag * 0.8);
      ctx.strokeStyle = depth > 0.55 ? G_DEEP : G_DARK;
      pencilLine(ctx, px, py, px + 5 + s * 17, py + (s - 0.5) * 5, a, 0.85 + depth * 0.6, px * 1.7 + py);
    }
  }
  // a darker foreground shelf so the desert has depth
  const floorG = ctx.createLinearGradient(0, hy + 40, 0, H);
  floorG.addColorStop(0, rgba(G_DEEP, 0));
  floorG.addColorStop(1, rgba(G_DEEP, 0.34));
  ctx.fillStyle = floorG;
  ctx.fillRect(0, hy + 40, W, H - hy - 40);

  // the mesa cliffs on the left, lit along their tops (eraser)
  const mesa = (bx, bw, bh, seed) => {
    ctx.fillStyle = rgba(G_DEEP, 0.34);
    ctx.beginPath();
    ctx.moveTo(bx, hy + 4);
    ctx.lineTo(bx + bw * 0.08, hy - bh);
    ctx.lineTo(bx + bw * 0.5, hy - bh - 7);
    ctx.lineTo(bx + bw * 0.62, hy - bh * 0.72);
    ctx.lineTo(bx + bw, hy - bh * 0.5);
    ctx.lineTo(bx + bw, hy + 6);
    ctx.closePath();
    ctx.fill();
    // vertical strata
    for (let i = 0; i < 46; i++) {
      const px = bx + seeded(seed + i * 2.3) * bw;
      const top = hy - bh * (0.35 + seeded(seed + i * 5.1) * 0.6);
      ctx.strokeStyle = i % 3 === 0 ? G_DEEP : G_DARK;
      pencilLine(ctx, px, top, px + (seeded(seed + i) - 0.5) * 4, hy + 2, 0.14 + seeded(seed + i * 7) * 0.2, 1.2, seed + i * 3.7);
    }
    // eraser light on the rim
    ctx.strokeStyle = rgba(PAPER_HI, 0.82);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.08, hy - bh);
    ctx.lineTo(bx + bw * 0.5, hy - bh - 7);
    ctx.lineTo(bx + bw * 0.62, hy - bh * 0.72);
    ctx.stroke();
    ctx.strokeStyle = rgba(PAPER_HI, 0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.1, hy - bh + 5);
    ctx.lineTo(bx + bw * 0.52, hy - bh - 1);
    ctx.stroke();
  };
  mesa(W * 0.015, W * 0.16, H * 0.115, 21);
  mesa(W * 0.12, W * 0.085, H * 0.062, 57);

  // low rubble + a few dead shrubs on the plain
  for (let i = 0; i < 90; i++) {
    const px = W * 0.2 + seeded(i * 2.1) * W * 0.78;
    const py = hy + 6 + seeded(i * 4.7) * (H - hy - 10);
    const r = 1 + seeded(i * 6.3) * 4;
    ctx.fillStyle = rgba(G_DEEP, 0.16 + seeded(i * 3.3) * 0.24);
    ctx.beginPath();
    ctx.ellipse(px, py, r * 1.6, r * 0.6, seeded(i) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // the horizon line, drawn as one long erased scratch
  ctx.strokeStyle = rgba(PAPER_HI, 0.7);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x <= W * 0.56; x += 12) {
    const yy = hy + Math.sin(x * 0.02) * 2.2 + (seeded(x * 0.3) - 0.5) * 1.6;
    if (x === 0) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
  ctx.stroke();

  /* 7. the hand: smudges and old erasures ------------------------------- */
  for (let i = 0; i < 9; i++) {
    const x = W * (0.06 + seeded(i * 7.7) * 0.8);
    const y = H * (0.08 + seeded(i * 3.1) * 0.8);
    softDab(ctx, x, y, 60 + seeded(i * 5.5) * 120, "rgba(59,55,46,ALPHA)", 0.035 + seeded(i) * 0.03);
  }
  for (let i = 0; i < 5; i++) {
    const x = W * (0.1 + seeded(i * 9.1) * 0.7);
    const y = H * (0.1 + seeded(i * 4.3) * 0.5);
    const gw = 90 + seeded(i) * 150;
    const gh = 12 + seeded(i * 2) * 26;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((seeded(i * 8.8) - 0.5) * 0.5);
    const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, gw);
    gg.addColorStop(0, rgba(PAPER_HI, 0.55));
    gg.addColorStop(1, rgba(PAPER_HI, 0));
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(0, 0, gw, gh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // printer's registration ticks: this is a drawing pulled from a press
  ctx.strokeStyle = rgba(G_SOFT, 0.5);
  ctx.lineWidth = 1;
  const reg = (x, y, s) => {
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.lineTo(x - s * 0.3, y);
    ctx.moveTo(x + s * 0.3, y);
    ctx.lineTo(x + s, y);
    ctx.moveTo(x, y - s);
    ctx.lineTo(x, y - s * 0.3);
    ctx.moveTo(x, y + s * 0.3);
    ctx.lineTo(x, y + s);
    ctx.stroke();
  };
  reg(W - 26, 26, 9);
  reg(W - 26, H - g.dockH - 26, 7);
  reg(26, H - g.dockH - 26, 7);
}

/* -------------------------------------------------------------- drawing */

export function mount({ world, track, song, controls, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "iri-world";

  const baseCv = mkCanvas("iri-base");
  const userCv = mkCanvas("iri-user");
  const eraseCv = mkCanvas("iri-erase");
  const overCv = mkCanvas("iri-over");

  const mast = document.createElement("div");
  mast.className = "iri-mast";
  mast.innerHTML = `
    <div class="who"></div>
    <div class="ttl"></div>
    <div class="rule"></div>
    <div class="sub"></div>
  `;
  mast.querySelector(".who").textContent = song.artist;
  mast.querySelector(".ttl").textContent = song.title;
  mast.querySelector(".sub").textContent = `no. ${String(song.rank).padStart(2, "0")} · ${fmt(song.duration || track.duration || 0)} · ${track.bpm || 133} bpm · graphite on paper`;

  const hint = document.createElement("div");
  hint.className = "iri-hint";
  hint.textContent = "drag to draw · shift erases";

  const dock = document.createElement("div");
  dock.className = "iri-dock";
  dock.innerHTML = `
    <span class="iri-cap">graphite on paper · <b>${song.scrobbles}×</b> · rank ${String(song.rank).padStart(2, "0")}</span>
    <button type="button" data-act="close">← wall</button>
    <button type="button" data-act="prev">◀◀</button>
    <button type="button" class="iri-play" data-act="play">pause</button>
    <button type="button" data-act="next">▶▶</button>
    <div class="iri-railwrap" data-role="seek">
      <canvas class="iri-wave" data-role="wave"></canvas>
      <div class="iri-rail"><div class="iri-fill" data-role="fill"></div><div class="iri-knob" data-role="knob"></div></div>
    </div>
    <span class="iri-time" data-role="time">0:00 / 0:00</span>
    <button type="button" data-act="clock">audio: yt</button>
    <input class="iri-vol" type="range" min="0" max="100" value="${controls.getVolume?.() ?? 80}" data-role="vol">
  `;

  root.append(baseCv, userCv, eraseCv, overCv, mast, hint, dock);
  world.appendChild(root);

  let ctxUser = userCv.getContext("2d");
  const ctxErase = eraseCv.getContext("2d");
  let ctxOver = overCv.getContext("2d");
  const waveCv = dock.querySelector('[data-role="wave"]');
  const fillEl = dock.querySelector('[data-role="fill"]');
  const knobEl = dock.querySelector('[data-role="knob"]');
  const timeEl = dock.querySelector('[data-role="time"]');
  const playBtn = dock.querySelector('[data-act="play"]');
  const clockBtn = dock.querySelector('[data-act="clock"]');
  const seekEl = dock.querySelector('[data-role="seek"]');

  let width = w;
  let height = h;
  let ratio = Math.min(2, dpr || 1);
  let geo = computeGeo(width, height);

  const tooth = makeTooth(128);
  let toothPat = null;

  /* -------------------------------------------------------------- lyrics */
  const cues = (() => {
    const src = track.lyricsMode === "synced" ? track.lyrics || [] : [];
    const out = [];
    for (const c of src) {
      const text = (c.text || "").trim();
      if (!text) {
        out.push({ t: c.t, text: "" });
        continue;
      }
      if (out.length && Math.abs(out[out.length - 1].t - c.t) < 0.3) continue;
      out.push({ t: c.t, text });
    }
    return out;
  })();
  const plain = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];
  const dur = track.duration || 241;
  const lineAt = (tt) => {
    if (cues.length) {
      let idx = -1;
      for (let i = 0; i < cues.length; i++) if (cues[i].t <= tt + 0.12) idx = i;
      return { idx, text: idx >= 0 ? cues[idx].text : "", t: idx >= 0 ? cues[idx].t : 0 };
    }
    if (plain.length) {
      const idx = Math.min(plain.length - 1, Math.floor((tt / dur) * plain.length));
      return { idx, text: plain[idx] || "", t: (idx / plain.length) * dur };
    }
    return { idx: -1, text: "", t: 0 };
  };

  // measuring canvas + wrapped hand-lettering layout cache
  const mctx = document.createElement("canvas").getContext("2d");
  const layoutCache = new Map();
  function layoutHand(text, size, maxW) {
    const key = `${size}|${Math.round(maxW)}|${text}`;
    const hit = layoutCache.get(key);
    if (hit) return hit;
    mctx.font = `600 ${size}px ${FONT_HAND}`;
    const words = text.split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = [];
    let curW = 0;
    const spaceW = mctx.measureText(" ").width;
    for (const word of words) {
      const ww = mctx.measureText(word).width;
      const add = cur.length ? spaceW + ww : ww;
      if (curW + add > maxW && cur.length) {
        lines.push(cur.join(" "));
        cur = [word];
        curW = ww;
      } else {
        cur.push(word);
        curW += add;
      }
    }
    if (cur.length) lines.push(cur.join(" "));
    const out = lines.slice(0, 3).map((ln, li) => {
      const chars = [];
      let x = 0;
      for (let i = 0; i < ln.length; i++) {
        const ch = ln[i];
        const cw = mctx.measureText(ch).width;
        chars.push({ ch, x, w: cw });
        x += cw;
      }
      return { text: ln, chars, width: x, line: li };
    });
    layoutCache.set(key, out);
    return out;
  }

  // draw one hand-lettered line with per-character stroke-in and pencil jitter
  function drawHand(ctx, lay, x0, baseline, size, opts) {
    const { alpha = 0.9, color = G_DARK, reveal = 1, sharpen = 0, seed: sd = 1, ghost = true } = opts;
    let total = 0;
    for (const l of lay) total += l.chars.length;
    const budget = Math.floor(total * clamp(reveal, 0, 1));
    let seen = 0;
    ctx.textBaseline = "alphabetic";
    ctx.font = `600 ${size}px ${FONT_HAND}`;
    for (let li = 0; li < lay.length; li++) {
      const l = lay[li];
      const y = baseline + li * size * 1.06;
      for (let i = 0; i < l.chars.length; i++) {
        const c = l.chars[i];
        seen++;
        if (seen > budget) break;
        const s1 = seeded(sd + li * 31 + i * 7.3);
        const s2 = seeded(sd + li * 17 + i * 3.9);
        const dx = (s1 - 0.5) * (1.6 - sharpen * 0.9);
        const dy = (s2 - 0.5) * (2.1 - sharpen * 1.2);
        const rot = (s1 - 0.5) * (0.05 - sharpen * 0.035);
        const x = x0 + c.x + dx;
        const yy = y + dy;
        if (ghost) {
          ctx.globalAlpha = alpha * 0.14;
          ctx.fillStyle = G_MID;
          ctx.save();
          ctx.translate(x - 1.5, yy - 1.3);
          ctx.rotate(rot);
          ctx.fillText(c.ch, 0, 0);
          ctx.restore();
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.save();
        ctx.translate(x, yy);
        ctx.rotate(rot);
        ctx.fillText(c.ch, 0, 0);
        ctx.restore();
        if (sharpen > 0.02) {
          // harder lead: a second, tighter pass darkens the letter
          ctx.globalAlpha = alpha * 0.5 * sharpen;
          ctx.fillStyle = G_DEEP;
          ctx.save();
          ctx.translate(x - 0.4, yy - 0.35);
          ctx.rotate(rot);
          ctx.fillText(c.ch, 0, 0);
          ctx.restore();
        }
        if (seen === budget && reveal < 0.999) {
          // the pencil tip is still on the page at the reveal front
          ctx.globalAlpha = 0.5;
          softDab(ctx, x + c.w + 1, yy - size * 0.24, size * 0.17, "rgba(38,35,29,ALPHA)", 0.5);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------- pointer */
  let tool = "pencil";
  let shiftHeld = false;
  let drawing = false;
  let blocked = false;
  let lastPt = null;
  let strokeSeed = 1;
  let beatPress = 0;

  const pointer = makePointer(root, {
    onDown: (st, e) => {
      if (e.target?.closest?.(".iri-dock")) {
        blocked = true;
        return;
      }
      blocked = false;
      const right = e.button === 2;
      tool = right || shiftHeld || e.shiftKey ? "eraser" : "pencil";
      drawing = true;
      lastPt = { x: st.x, y: st.y };
      strokeSeed += 7.13;
      dab(st.x, st.y, right || shiftHeld || e.shiftKey);
    },
    onMove: (st) => {
      if (!drawing || blocked) return;
      stroke(st.x, st.y, lastPt ? lastPt.x : st.x, lastPt ? lastPt.y : st.y, st);
      lastPt = { x: st.x, y: st.y };
    },
    onUp: () => {
      drawing = false;
      blocked = false;
      lastPt = null;
    },
    onLeave: () => {
      drawing = false;
      lastPt = null;
    },
  });
  scope.add(() => pointer.dispose());

  const onKeyDown = (e) => {
    if (e.key === "Shift") shiftHeld = true;
  };
  const onKeyUp = (e) => {
    if (e.key === "Shift") shiftHeld = false;
  };
  const onCtx = (e) => e.preventDefault();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  root.addEventListener("contextmenu", onCtx);
  scope.add(() => window.removeEventListener("keydown", onKeyDown));
  scope.add(() => window.removeEventListener("keyup", onKeyUp));
  scope.add(() => root.removeEventListener("contextmenu", onCtx));

  // graphite: a fan of short directional hairs across the brush width, so the
  // paper's tooth catches the lead unevenly and the grain follows the stroke
  function stroke(x1, y1, x0, y0, st) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const d = Math.hypot(dx, dy);
    if (d < 0.01) return;
    const speed = clamp(d / 26, 0, 1);
    const press = clamp(1 - speed * 0.72, 0.16, 1) * (0.55 + beatPress * 0.5);
    const ux = dx / d;
    const uy = dy / d;
    if (tool === "eraser") {
      eraseAt(x1, y1, press);
      return;
    }
    const w = (2.6 + press * 8.5) * 1.15;
    const hairs = 7;
    ctxUser.lineCap = "round";
    for (let i = 0; i < hairs; i++) {
      const s = seeded(strokeSeed + i * 5.31 + Math.floor(x1) * 0.7);
      const off = (s - 0.5) * w;
      const px = x1 - uy * off + (seeded(strokeSeed + i * 2.7 + y1) - 0.5) * 1.5;
      const py = y1 + ux * off + (seeded(strokeSeed + i * 8.1 + x1) - 0.5) * 1.5;
      const len = 2 + s * 7 * (0.4 + press);
      ctxUser.strokeStyle = G_DEEP;
      ctxUser.globalAlpha = (0.05 + press * 0.2) * (0.5 + s * 0.9);
      ctxUser.lineWidth = 0.6 + s * 1.5;
      ctxUser.beginPath();
      ctxUser.moveTo(px, py);
      ctxUser.lineTo(px - ux * len, py - uy * len);
      ctxUser.stroke();
    }
    // one soft core stroke keeps the line continuous at speed
    ctxUser.globalAlpha = 0.1 + press * 0.16;
    ctxUser.strokeStyle = G_DARK;
    ctxUser.lineWidth = 1.4 + press * 3.4;
    ctxUser.beginPath();
    ctxUser.moveTo(x0, y0);
    ctxUser.lineTo(x1, y1);
    ctxUser.stroke();
    ctxUser.globalAlpha = 1;
    void st;
  }

  function dab(x, y, erase) {
    if (erase) {
      eraseAt(x, y, 1);
      return;
    }
    ctxUser.fillStyle = rgba(G_DEEP, 0.5);
    ctxUser.beginPath();
    ctxUser.ellipse(x, y, 1.6, 1.2, 0.4, 0, Math.PI * 2);
    ctxUser.fill();
  }

  function eraseAt(x, y, press) {
    const r = 15 + press * 13;
    ctxUser.save();
    ctxUser.globalCompositeOperation = "destination-out";
    const g = ctxUser.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(0,0,0,0.9)");
    g.addColorStop(0.55, "rgba(0,0,0,0.55)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctxUser.fillStyle = g;
    ctxUser.beginPath();
    ctxUser.arc(x, y, r, 0, Math.PI * 2);
    ctxUser.fill();
    ctxUser.restore();
    // and it lightens the drawing itself, the way rubber lifts graphite
    const g2 = ctxErase.createRadialGradient(x, y, 0, x, y, r * 1.05);
    g2.addColorStop(0, rgba(PAPER_HI, 0.5));
    g2.addColorStop(0.6, rgba(PAPER_HI, 0.2));
    g2.addColorStop(1, rgba(PAPER_HI, 0));
    ctxErase.fillStyle = g2;
    ctxErase.beginPath();
    ctxErase.arc(x, y, r * 1.05, 0, Math.PI * 2);
    ctxErase.fill();
  }

  /* --------------------------------------------------------- transport UI */
  const bindSeek = (el) => {
    let down = false;
    const go = (cx) => {
      const r = el.getBoundingClientRect();
      controls.seek(clamp((cx - r.left) / r.width, 0, 1) * controls.duration());
    };
    el.addEventListener("pointerdown", (e) => {
      down = true;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      go(e.clientX);
      e.stopPropagation();
    });
    el.addEventListener("pointermove", (e) => {
      if (down) go(e.clientX);
    });
    el.addEventListener("pointerup", () => {
      down = false;
    });
  };
  bindSeek(seekEl);
  dock.querySelector('[data-act="close"]').addEventListener("click", () => controls.close());
  dock.querySelector('[data-act="prev"]').addEventListener("click", () => controls.prev());
  dock.querySelector('[data-act="next"]').addEventListener("click", () => controls.next());
  playBtn.addEventListener("click", () => {
    playBtn.textContent = controls.togglePlay() ? "pause" : "play";
  });
  clockBtn.addEventListener("click", () => {
    clockBtn.textContent = controls.toggleClockSource() ? "audio: yt" : "audio: visual";
  });
  dock.querySelector('[data-role="vol"]').addEventListener("input", (e) => controls.setVolume(Number(e.target.value)));

  // tiny pencil heartbeat of the song, drawn once
  const waveVals = (() => {
    const rm = track?.analysis?.rms;
    if (Array.isArray(rm) && rm.length > 12) {
      const step = Math.max(1, Math.floor(rm.length / 150));
      const out = [];
      for (let i = 0; i < rm.length; i += step) out.push(clamp(Number(rm[i]) || 0, 0, 1));
      return out;
    }
    return Array.from({ length: 120 }, (_, i) => 0.35 + 0.3 * Math.sin(i * 0.21));
  })();
  let waveW = 0;
  let waveH = 12;
  function paintWave(progress) {
    const cw = waveCv.clientWidth || 300;
    if (waveCv.width !== Math.floor(cw * ratio)) waveCv.width = Math.floor(cw * ratio);
    if (waveCv.height !== Math.floor(waveH * ratio)) waveCv.height = Math.floor(waveH * ratio);
    waveW = cw;
    const c = waveCv.getContext("2d");
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, waveW, waveH);
    const split = clamp(progress, 0, 1) * waveW;
    const path = () => {
      c.beginPath();
      for (let i = 0; i < waveVals.length; i++) {
        const x = (i / (waveVals.length - 1)) * waveW;
        const y = waveH - 1 - clamp(waveVals[i], 0.05, 1) * (waveH - 3);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
    };
    c.save();
    path();
    c.strokeStyle = "rgba(59,55,46,0.26)";
    c.lineWidth = 0.9;
    c.stroke();
    c.beginPath();
    c.rect(0, 0, split, waveH);
    c.clip();
    path();
    c.strokeStyle = rgba(G_DARK, 0.85);
    c.lineWidth = 1.2;
    c.stroke();
    c.restore();
    if (split > 1) {
      c.fillStyle = G_DEEP;
      c.fillRect(split - 0.7, 0, 1.4, waveH);
    }
  }

  /* ------------------------------------------------------------ the frame */
  const tracker = makeBeatTracker(4);
  let sharpen = 0;
  let lastT = null;
  let snapNext = true;
  let lastCueIdx = -2;
  let hoverLyric = false;
  let lyricRects = [];
  let perfNow = 0;
  const motes = Array.from({ length: 54 }, (_, i) => ({
    x: seeded(i * 3.7),
    y: seeded(i * 7.3),
    r: 0.7 + seeded(i * 11.1) * 2.6,
    sp: 0.2 + seeded(i * 5.9) * 1.1,
    ph: seeded(i * 13.3) * 6.28,
    dark: i % 3 !== 0,
  }));

  function computeLayout() {
    geo = computeGeo(width, height);
    const lineH = Math.min(44, Math.max(29, width * 0.0295));
    computeLayoutResult = { lineH };
    return computeLayoutResult;
  }
  let computeLayoutResult = { lineH: 34 };

  function paint() {
    const c = fitCanvas(overCv, width, height, ratio);
    c.clearRect(0, 0, width, height);

    // rebuild the tooth pattern against this context
    if (!toothPat) toothPat = mkPattern(c, tooth);

    // 1. drifting graphite dust + the few stars that still twinkle
    c.save();
    for (const m of motes) {
      const drift = (m.x * width + Math.sin(perfNow * 0.16 * m.sp + m.ph) * 26 + perfNow * 3) % width;
      const yy = (m.y * height - perfNow * 5 * m.sp + Math.sin(perfNow * 0.4 + m.ph) * 7 + height) % height;
      c.globalAlpha = 0.1 + 0.22 * (0.5 + 0.5 * Math.sin(perfNow * 0.7 + m.ph));
      if (m.dark) {
        c.fillStyle = G_SOFT;
        c.beginPath();
        c.arc(drift, yy, m.r * 0.8, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillStyle = rgba(PAPER_HI, 0.8);
        c.beginPath();
        c.arc(drift, yy, m.r, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();

    // 2. audio: the shadow band breathes and the limb catches light
    const beatPulse = clamp(beatPress, 0, 1);
    if (beatPulse > 0.01) {
      c.save();
      c.lineCap = "round";
      for (let i = 0; i < 9; i++) {
        const a = -0.5 + seeded(i * 3.1 + Math.floor(perfNow) * 0.0001) * 1.1;
        const rr = geo.r * (0.99 + i * 0.008);
        const px = geo.cx + Math.cos(a) * rr;
        const py = geo.cy + Math.sin(a) * rr;
        c.strokeStyle = rgba(PAPER_HI, 0.1 + beatPulse * 0.5);
        c.lineWidth = 1.6 + beatPulse * 2.4;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(px + (seeded(i + 2) - 0.5) * 12, py + (seeded(i + 5) - 0.5) * 12);
        c.stroke();
      }
      c.restore();
    }
    // smudge the shadow edge with low end
    softDab(c, geo.cx - geo.r * 0.42, geo.cy + geo.r * 0.3, geo.r * 0.75, "rgba(38,35,29,ALPHA)", 0.03 + 0.05 * (0.5 + 0.5 * Math.sin(perfNow * 1.1)));

    // 3. the eraser figure: a small live line drawing that answers the kick
    drawCreature(c);

    // 4. the lettering, with its construction lines
    const s = lineAt(perfNow);
    drawLyricPage(c, s);

    // 5. paper tooth over everything drawn on this layer, then the vignette
    if (toothPat) {
      c.save();
      c.globalAlpha = 0.2;
      c.fillStyle = toothPat;
      c.fillRect(0, 0, width, height);
      c.restore();
    }
    const vg = c.createRadialGradient(width * 0.5, height * 0.44, Math.min(width, height) * 0.36, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
    vg.addColorStop(0, "rgba(38,35,29,0)");
    vg.addColorStop(1, "rgba(38,35,29,0.16)");
    c.fillStyle = vg;
    c.fillRect(0, 0, width, height);

    // 6. the tool itself
    if (pointer.state.inside) drawTool(c);
  }

  function drawCreature(c) {
    const cx = geo.creatureX;
    const baseY = geo.horizon - 3;
    const hop = Math.max(0, Math.sin(perfNow * 1.4)) * 2.2 + beatPress * 4.2;
    const h = 34;
    c.save();
    c.translate(cx, baseY - hop);
    // contact shadow, a stroke not a box
    c.globalAlpha = 0.42;
    c.fillStyle = G_DEEP;
    c.beginPath();
    c.ellipse(0, hop + 1, 11 + beatPress * 3, 2.1, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = G_DEEP;
    c.lineWidth = 3.4;
    c.lineCap = "round";
    c.lineJoin = "round";
    // outline first, then the erased body on top: white line-art with a lead edge
    const limbs = (lw) => {
      c.lineWidth = lw;
      c.beginPath();
      // body: a small leaning block
      c.moveTo(-4, -h * 0.42);
      c.lineTo(5, -h * 0.46);
      c.lineTo(4, -h * 0.12);
      c.lineTo(-5, -h * 0.1);
      c.closePath();
      // three ribbon arms
      const flap = Math.sin(perfNow * 2.6) * 0.1 + beatPress * 0.28;
      c.moveTo(0, -h * 0.44);
      c.quadraticCurveTo(-h * 0.2, -h * 0.66 + flap * 8, -h * 0.1, -h * 0.84 - flap * 4);
      c.moveTo(2, -h * 0.45);
      c.quadraticCurveTo(h * 0.16, -h * 0.72, h * 0.08, -h * 0.9 + flap * 5);
      c.moveTo(4, -h * 0.44);
      c.quadraticCurveTo(h * 0.3, -h * 0.52, h * 0.34, -h * 0.62 - flap * 6);
      // two legs
      c.moveTo(-3, -h * 0.11);
      c.lineTo(-5, 0);
      c.moveTo(2, -h * 0.1);
      c.lineTo(4, 0);
      c.stroke();
    };
    limbs(3.6);
    c.strokeStyle = rgba(PAPER_HI, 0.98);
    limbs(2.1);
    c.restore();
  }

  function drawLyricPage(c, s) {
    const { lineH } = computeLayoutResult;
    const x0 = geo.colX;
    const activeSize = lineH;
    const lay = s.text ? layoutHand(s.text, activeSize, geo.colW) : [];
    const activeH = Math.max(activeSize, lay.length * activeSize * 1.06);
    const firstBaseline = geo.colTop + (geo.colBot - geo.colTop) * 0.5 - activeH * 0.5 + activeSize * 0.82;

    // construction lines: the scaffolding of the hand-lettering
    const guide = 1 - sharpen * 0.92;
    c.save();
    c.strokeStyle = rgba(G_SOFT, 0.34 * guide);
    c.lineWidth = 0.8;
    const gx1 = x0 - 12;
    const gx2 = x0 + geo.colW + 10;
    for (let i = 0; i <= lay.length; i++) {
      const y = firstBaseline + i * activeSize * 1.06 - activeSize * 0.72;
      c.beginPath();
      c.moveTo(gx1, y);
      c.lineTo(gx2, y);
      c.stroke();
      c.beginPath();
      c.moveTo(gx1, y + activeSize * 0.24);
      c.lineTo(gx2, y + activeSize * 0.24);
      c.stroke();
    }
    const topY = firstBaseline - activeSize * 0.98;
    const botY = firstBaseline + activeH - activeSize * 0.72 + activeSize * 0.5;
    c.strokeStyle = rgba(G_SOFT, 0.18 * guide);
    c.beginPath();
    c.moveTo(gx1, topY);
    c.lineTo(gx1, botY);
    c.moveTo(gx2, topY);
    c.lineTo(gx2, botY);
    c.stroke();
    // little tick marks, as a draftsman leaves
    c.strokeStyle = rgba(G_MID, 0.4 * guide);
    for (let i = 0; i <= lay.length; i++) {
      const y = firstBaseline + i * activeSize * 1.06 - activeSize * 0.72;
      c.beginPath();
      c.moveTo(gx1 - 5, y);
      c.lineTo(gx1 + 4, y);
      c.moveTo(gx2 - 4, y);
      c.lineTo(gx2 + 5, y);
      c.stroke();
    }
    c.restore();

    lyricRects = [];

    // previous line, light
    if (s.idx > 0 && cues.length && cues[s.idx - 1] && cues[s.idx - 1].text) {
      const prevLay = layoutHand(cues[s.idx - 1].text, activeSize * 0.56, geo.colW);
      const py = firstBaseline - activeSize * 0.95;
      drawHand(c, prevLay, x0, py, activeSize * 0.56, {
        alpha: 0.3,
        color: G_MID,
        seed: 3,
        sharpen: sharpen * 0.5,
        ghost: false,
      });
      lyricRects.push({ x: x0, y: py - activeSize * 0.6, w: geo.colW, h: activeSize * 0.7, t: cues[s.idx - 1].t });
    }

    // the active line, stroke by stroke
    if (lay.length) {
      const reveal = snapNext ? 1 : clamp((perfNow - s.t) / 0.62, 0, 1);
      drawHand(c, lay, x0, firstBaseline, activeSize, {
        alpha: 0.94,
        color: sharpen > 0.5 ? G_DEEP : G_DARK,
        reveal,
        sharpen,
        seed: 7,
        ghost: true,
      });
      // a hand-ruled underline under the live line, redrawn per line
      const uy = firstBaseline + (lay.length - 1) * activeSize * 1.06 + activeSize * 0.24;
      const uw = Math.min(geo.colW, lay[lay.length - 1].width + 14);
      c.save();
      c.strokeStyle = rgba(G_DARK, 0.5 + sharpen * 0.3);
      c.lineWidth = 1.4;
      c.beginPath();
      for (let x = 0; x <= uw; x += 9) {
        const yy = uy + Math.sin(x * 0.09) * 0.9 + (seeded(x * 0.3 + s.t) - 0.5) * 0.7;
        if (x === 0) c.moveTo(x0 + x, yy);
        else c.lineTo(x0 + x, yy);
      }
      c.stroke();
      c.restore();
      lyricRects.push({ x: x0 - 6, y: firstBaseline - activeSize, w: geo.colW + 12, h: activeH + activeSize * 0.4, t: s.t });
    } else {
      // an instrumental breath: one hand-drawn rest curve, nothing else
      c.save();
      c.strokeStyle = rgba(G_MID, 0.55);
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x0 + 2, firstBaseline - activeSize * 0.3);
      c.quadraticCurveTo(x0 + 18, firstBaseline - activeSize * 0.52, x0 + 31, firstBaseline - activeSize * 0.26);
      c.stroke();
      c.globalAlpha = 0.5;
      c.beginPath();
      c.arc(x0 + 16.5, firstBaseline - activeSize * 0.44, 1.6, 0, Math.PI * 2);
      c.fillStyle = G_MID;
      c.fill();
      c.restore();
    }

    // next line, faintest
    const nextCue = cues.length ? cues[s.idx + 1] : null;
    if (nextCue && nextCue.text) {
      const nxLay = layoutHand(nextCue.text, activeSize * 0.56, geo.colW);
      const ny = firstBaseline + activeH + activeSize * 0.62;
      drawHand(c, nxLay, x0, ny, activeSize * 0.56, {
        alpha: 0.2,
        color: G_MID,
        seed: 11,
        sharpen: sharpen * 0.4,
        ghost: false,
      });
      lyricRects.push({ x: x0, y: ny - activeSize * 0.6, w: geo.colW, h: activeSize * 0.7, t: nextCue.t });
    }
  }

  function drawTool(c) {
    const st = pointer.state;
    const erasing = shiftHeld || (st.down && tool === "eraser");
    c.save();
    c.translate(st.x, st.y);
    c.rotate(-0.5);
    if (erasing) {
      c.fillStyle = rgba(PAPER_HI, 0.95);
      c.strokeStyle = rgba(G_DARK, 0.8);
      c.lineWidth = 1.1;
      c.beginPath();
      c.roundRect(-9, -6, 18, 12, 2.5);
      c.fill();
      c.stroke();
      c.fillStyle = rgba(G_SOFT, 0.6);
      c.fillRect(-9, -6, 18, 4);
    } else {
      // a pencil nib seen from above
      c.fillStyle = rgba(PAPER_HI, 0.96);
      c.strokeStyle = rgba(G_DARK, 0.85);
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(0, 2.6);
      c.lineTo(-4.6, -12);
      c.lineTo(4.6, -12);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = G_DEEP;
      c.beginPath();
      c.moveTo(0, 2.6);
      c.lineTo(-1.5, -2.4);
      c.lineTo(1.5, -2.4);
      c.closePath();
      c.fill();
      c.fillStyle = rgba(WARM, 0.8);
      c.fillRect(-4.6, -16.5, 9.2, 4.5);
    }
    c.restore();
  }

  /* -------------------------------------------------------------- resize */
  function rebuild() {
    computeLayout();
    paintBase(baseCv, geo, ratio);
    fitCanvas(userCv, width, height, ratio);
    fitCanvas(eraseCv, width, height, ratio);
    fitCanvas(overCv, width, height, ratio);
    ctxUser = userCv.getContext("2d");
    ctxOver = overCv.getContext("2d");
    toothPat = null;
    paintWave(0);
  }

  rebuild();

  return {
    onClockStatus(_label, isYt) {
      clockBtn.textContent = isYt ? "audio: yt" : "audio: visual";
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = Math.min(2, ndpr || ratio);
      geo = computeGeo(width, height);
      rebuild();
    },
    draw(dt, t, snd, d) {
      perfNow = t;
      const trk = tracker.step(dt, t, snd);
      pointer.update(dt);

      if (lastT === null || Math.abs(t - lastT) > 0.75) snapNext = true;
      lastT = t;

      // pencil pressure rides the kick
      if (trk.kickHit || trk.onDownbeat) beatPress = Math.min(1, beatPress + 0.55 + (snd.kick || 0) * 0.5);
      beatPress *= Math.exp(-dt * 5.5);

      // slight drift of the shape with the low band, as a hand would shade it
      const s = lineAt(t);
      if (s.idx !== lastCueIdx) lastCueIdx = s.idx;

      // hover the lettering: the letters sharpen
      const st = pointer.state;
      const overLyrics =
        st.inside &&
        lyricRects.some((r) => st.x > r.x - 16 && st.x < r.x + r.w + 16 && st.y > r.y - 10 && st.y < r.y + r.h + 10);
      hoverLyric = overLyrics;
      const target = overLyrics ? 1 : 0;
      sharpen += (target - sharpen) * clamp(dt * 7, 0, 1);

      // the graphite slowly exhales — strokes and erasures fade like real paper
      ctxUser.save();
      ctxUser.globalCompositeOperation = "destination-out";
      ctxUser.fillStyle = "rgba(0,0,0,0.0026)";
      ctxUser.fillRect(0, 0, width, height);
      ctxUser.restore();
      ctxErase.save();
      ctxErase.globalCompositeOperation = "destination-out";
      ctxErase.fillStyle = "rgba(0,0,0,0.0022)";
      ctxErase.fillRect(0, 0, width, height);
      ctxErase.restore();

      paint();
      snapNext = false;

      const pct = d > 0 ? clamp(t / d, 0, 1) : 0;
      fillEl.style.width = `${(pct * 100).toFixed(2)}%`;
      knobEl.style.left = `${(pct * 100).toFixed(2)}%`;
      timeEl.textContent = `${fmt(t)} / ${fmt(d)}`;
      paintWave(pct);
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}

function fmt(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
