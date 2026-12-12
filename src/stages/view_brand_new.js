// Album World: Brand New — "The Devil and God Are Raging Inside Me"
// #44 Millstone · #91 Jesus Christ
//
// Concept: DARKROOM.
// The sleeve is an overcast Polaroid-grey porch: peeling white clapboard, dark
// green shutters, two figures in black robes with bone masks, a small girl on
// the steps, a rust-red berry branch at the frame edge. So the world is a light
// table seen from above: the album's own photographs lying on it as 35mm
// negative strips and a drying contact sheet. The lyrics are hand-written frame
// captions in pencil; each frame slowly develops as its line arrives. Depth is
// photographic — rebate shadows, film curl, chemical stains, squeegee drag,
// grain — never vector shapes.
//
// Palette (from the sleeve): #EFEBDF paper · #14180F ink · #2B372B shutter
// green · #A9B3A2 overcast grey-green · #8E3A22 berry rust.
//
// Interaction: drag the loupe over the table (it magnifies and inverts, so the
// negatives read as positives) · hover a frame and it lifts off the glass ·
// click a frame to seek to its line.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, drawGrain, grainTile } from "./album_kit.js";
import { wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-brand-new";

const PAPER = "#EFEBDF";
const PAPER_HI = "#F7F4EA";
const INK = "#14180F";
const SHUTTER = "#2B372B";
const GREY = "#A9B3A2";
const RUST = "#8E3A22";

const DW = 1280;
const DH = 720;

// contact sheet: design-space geometry
const SHEET = { x: 350, y: 40, w: 762, h: 514, rot: (-0.85 * Math.PI) / 180 };
const SHEET_PAD = 42;
const CELL = { w: 202, h: 134, capH: 64, gapX: 38, gapY: 18 };
const FRAMES = []; // filled at layout: 3 x 2 slots, sheet-local rects
for (let r = 0; r < 2; r++) {
  for (let c = 0; c < 3; c++) {
    FRAMES.push({
      x: SHEET_PAD + c * (CELL.w + CELL.gapX),
      y: 84 + r * (CELL.h + CELL.capH + CELL.gapY),
      w: CELL.w,
      h: CELL.h,
      capH: CELL.capH,
    });
  }
}
// strips live on the left of the table, hanging vertically
const STRIPS = [
  { x: 40, y: 78, w: 128, h: 494, rot: (-1.6 * Math.PI) / 180, tilt: -1 },
  { x: 186, y: 96, w: 128, h: 470, rot: (2.1 * Math.PI) / 180, tilt: 1 },
];

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .bn-world { position:absolute; inset:0; overflow:hidden; background:#20261F;
      color:${INK}; font-family:"JetBrains Mono", ui-monospace, monospace;
      user-select:none; cursor:crosshair; }
    .bn-cv { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:1; }

    /* a label of white tape over the top of the negatives */
    .bn-tape { position:absolute; z-index:5; left:22px; top:14px; width:290px;
      background:linear-gradient(174deg, ${PAPER_HI}, #E6E1D2);
      padding:9px 13px 11px; transform:rotate(-1.7deg);
      box-shadow:0 7px 16px rgba(10,14,9,.34), 0 1px 0 rgba(255,255,255,.5) inset;
      clip-path:polygon(0 3%, 100% 0, 99.4% 97%, 0.7% 100%); pointer-events:none; }
    .bn-tape .a { font-family:"Caveat", cursive; font-size:20px; line-height:.94; color:${INK}; }
    .bn-tape .b { font-family:"JetBrains Mono", monospace; font-size:8.5px; letter-spacing:.28em;
      text-transform:uppercase; color:rgba(20,24,15,.55); margin-top:4px; }
    .bn-tape .c { font-family:"Caveat", cursive; font-size:23px; font-weight:700; color:${RUST};
      line-height:1; margin-top:3px; }

    .bn-hint { position:absolute; z-index:5; right:20px; top:16px; text-align:right;
      font-family:"Caveat", cursive; font-size:17px; line-height:1.25;
      color:rgba(20,24,15,.44); pointer-events:none; }

    /* dark tray at the bottom: the transport lives in the chemical soup */
    .bn-tray { position:absolute; z-index:6; left:0; right:0; bottom:0; height:58px;
      background:linear-gradient(180deg, #23291F 0%, #171B14 100%);
      border-top:1px solid rgba(169,179,162,.22);
      display:flex; align-items:center; gap:12px; padding:0 18px;
      color:#DDE0D2; font-size:9.5px; letter-spacing:.16em; text-transform:uppercase; }
    .bn-tray button { appearance:none; border:none; background:transparent; cursor:pointer;
      font:inherit; letter-spacing:inherit; text-transform:inherit; color:rgba(221,224,210,.72); padding:2px 4px; }
    .bn-tray button:hover { color:#FFFFFF; }
    .bn-tray [data-act="play"] { border:1px solid rgba(221,224,210,.34); padding:2px 9px; color:#FFFFFF; }
    .bn-tray [data-act="play"]:hover { border-color:${RUST}; color:#F0B79C; }
    .bn-graphwrap { flex:0 0 210px; height:20px; cursor:pointer; opacity:.8; }
    .bn-graph { width:100%; height:20px; display:block; }
    .bn-seek { flex:1; position:relative; height:2px; background:rgba(221,224,210,.2); cursor:pointer; }
    .bn-seek [data-role="fill"] { position:absolute; left:0; top:0; height:100%; width:0%; background:${RUST}; }
    .bn-seek [data-role="knob"] { position:absolute; top:50%; left:0%; width:7px; height:7px;
      border-radius:50%; transform:translate(-50%,-50%); background:#F2EEE1; }
    .bn-time { color:rgba(221,224,210,.62); font-variant-numeric:tabular-nums; letter-spacing:.08em; }
    .bn-spacer { flex:1; }
    .bn-tray [data-role="vol"] { -webkit-appearance:none; appearance:none; width:54px; height:2px;
      background:rgba(221,224,210,.28); border-radius:99px; cursor:pointer; }
    .bn-tray [data-role="vol"]::-webkit-slider-thumb { -webkit-appearance:none; appearance:none;
      width:8px; height:8px; border-radius:50%; background:${RUST}; cursor:pointer; }
    @media (max-width: 900px) {
      .bn-tape { width:210px; }
      .bn-tape .a { font-size:16px; }
      .bn-hint { display:none; }
      .bn-graphwrap { display:none; }
    }
  `
  );
}

/* ---------------------------------------------------------------- photographs */

// Six landscape regions of the sleeve, used as contact-sheet negatives.
const CROPS = [
  [40, 40, 560, 374],
  [180, 300, 560, 374],
  [470, 30, 560, 374],
  [640, 330, 560, 374],
  [700, 20, 560, 374],
  [60, 640, 560, 374],
];
// Four portrait regions, used for the 35mm strips (frames read portrait).
const PORTRAITS = [
  [150, 250, 330, 495],
  [420, 10, 330, 495],
  [640, 300, 330, 495],
  [820, 60, 330, 495],
];

function cropCanvas(img, rect, w, h, tone) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  const [sx, sy, sw, sh] = rect;
  const scale = Math.max(w / sw, h / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  g.drawImage(img, sx, sy, sw, sh, (w - dw) / 2, (h - dh) / 2, dw, dh);
  g.globalCompositeOperation = "multiply";
  g.fillStyle = tone;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
  // a touch of development unevenness along one edge
  const e = g.createLinearGradient(0, 0, w, h);
  e.addColorStop(0, "rgba(255,255,255,0.1)");
  e.addColorStop(1, "rgba(0,0,0,0.06)");
  g.fillStyle = e;
  g.fillRect(0, 0, w, h);
  return c;
}

function invertCanvas(src) {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext("2d");
  g.drawImage(src, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    px[i] = 255 - px[i];
    px[i + 1] = 255 - px[i + 1];
    px[i + 2] = 255 - px[i + 2];
  }
  g.putImageData(data, 0, 0);
  // negative film is warm and slightly contrasty once inverted by the loupe
  g.globalCompositeOperation = "multiply";
  g.fillStyle = "#E8DEC8";
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "source-over";
  return c;
}

// one 35mm strip: black rebate, sprocket holes, four portrait negatives
function makeStripCanvas(portraits, sw, sh, inverted) {
  const scale = 2; // internal resolution for the loupe
  const c = document.createElement("canvas");
  c.width = Math.round(sw * scale);
  c.height = Math.round(sh * scale);
  const g = c.getContext("2d");
  g.scale(scale, scale);

  g.fillStyle = inverted ? "#F2EEE2" : "#191C15";
  g.fillRect(0, 0, sw, sh);

  // a film edge is never flat: mottle the rebate
  for (let i = 0; i < 260; i++) {
    const x = seeded(i * 3.3) * sw;
    const y = seeded(i * 7.9) * sh;
    g.globalAlpha = 0.06 + seeded(i * 2.7) * 0.1;
    g.fillStyle = inverted ? "#C9C2AE" : "#2C3128";
    g.fillRect(x, y, 2 + seeded(i * 4.1) * 18, 1 + seeded(i * 5.7) * 4);
  }
  g.globalAlpha = 1;

  // sprocket holes down both long edges
  const holeW = sw * 0.13;
  const holeH = sh / 30;
  for (let i = 0; i < 26; i++) {
    const y = 6 + i * (sh - 12) / 26;
    for (const x of [sw * 0.035, sw - sw * 0.035 - holeW]) {
      g.fillStyle = inverted ? "#2A2F26" : "#E9E4D6";
      g.beginPath();
      const r = 1.6;
      const w2 = holeW;
      const h2 = holeH;
      g.moveTo(x + r, y);
      g.arcTo(x + w2, y, x + w2, y + h2, r);
      g.arcTo(x + w2, y + h2, x, y + h2, r);
      g.arcTo(x, y + h2, x, y, r);
      g.arcTo(x, y, x + w2, y, r);
      g.fill();
    }
  }

  // four portrait frames
  const innerX = sw * 0.18;
  const innerW = sw * 0.64;
  const frameH = innerW * 1.5;
  const gap = (sh - 24 - frameH * 4) / 3;
  for (let i = 0; i < 4; i++) {
    const y = 12 + i * (frameH + gap);
    const p = portraits[i % portraits.length];
    const img = inverted ? p.pos : p.neg;
    g.save();
    g.beginPath();
    g.rect(innerX, y, innerW, frameH);
    g.clip();
    const sc = Math.max(innerW / img.width, frameH / img.height);
    g.drawImage(img, innerX + (innerW - img.width * sc) / 2, y + (frameH - img.height * sc) / 2, img.width * sc, img.height * sc);
    g.restore();
    g.strokeStyle = inverted ? "rgba(30,34,26,.5)" : "rgba(0,0,0,.55)";
    g.lineWidth = 0.8;
    g.strokeRect(innerX, y, innerW, frameH);
  }
  return c;
}

/* ------------------------------------------------------------------- layout */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "bn-world";
  const cv = document.createElement("canvas");
  cv.className = "bn-cv";

  const tape = document.createElement("div");
  tape.className = "bn-tape";
  tape.innerHTML = `
    <div class="a">the devil and god are raging inside me</div>
    <div class="b">brand new · 2026 recap · ${song.scrobbles}× scrobbled</div>
    <div class="c"></div>
  `;
  tape.querySelector(".c").textContent = `#${String(song.rank).padStart(2, "0")} ${song.title}`;

  const hint = document.createElement("div");
  hint.className = "bn-hint";
  hint.innerHTML = `drag the loupe to read the negative<br>click a frame to jump to its line`;

  const tray = document.createElement("div");
  tray.className = "bn-tray";
  tray.innerHTML = `
    <button type="button" data-act="close">← wall</button>
    <button type="button" data-act="prev">◀◀</button>
    <button type="button" data-act="play">pause</button>
    <button type="button" data-act="next">▶▶</button>
    <div class="bn-graphwrap" data-role="seek-area"><canvas class="bn-graph" data-role="graph"></canvas></div>
    <div class="bn-seek" data-role="rail">
      <div data-role="fill"></div><div data-role="knob"></div>
    </div>
    <span class="bn-time" data-role="time">0:00 / 0:00</span>
    <span class="bn-spacer"></span>
    <button type="button" data-act="clock">audio: yt</button>
    <input type="range" data-role="vol" min="0" max="100" value="${controls.getVolume?.() ?? 80}">
  `;

  root.append(cv, tape, hint, tray);
  world.appendChild(root);

  const transport = wireTransport(tray, controls, { pause: "pause", play: "play", yt: "audio: yt", visual: "audio: visual" });
  scope.add(() => tray.remove());

  const ctx = cv.getContext("2d");
  let width = w;
  let height = h;
  let ratio = dpr || 1;
  let S = 1;
  let OX = 0;
  let OY = 0;

  function layout() {
    S = Math.min(width / DW, height / DH);
    S = Math.max(0.55, S);
    OX = (width - DW * S) / 2;
    OY = (height - DH * S) / 2;
  }
  layout();

  /* --------------------------------------------------------- photographic set */
  let crops = []; // { pos, neg, lat } landscape
  let strips = []; // baked strip canvases

  function buildPhotos() {
    if (!coverImg) return;
    crops = CROPS.map((rect) => {
      const pos = cropCanvas(coverImg, rect, 400, 268, "#EDE9DC");
      return { pos, neg: invertCanvas(pos) };
    });
    const portraits = PORTRAITS.map((rect) => {
      const pos = cropCanvas(coverImg, rect, 280, 420, "#EDE9DC");
      return { pos, neg: invertCanvas(pos) };
    });
    strips = STRIPS.map((s) => ({
      neg: makeStripCanvas(portraits, s.w, s.h, false),
      pos: makeStripCanvas(portraits, s.w, s.h, true),
    }));
  }
  buildPhotos();
  document.fonts?.ready?.then(() => {}).catch(() => {});

  // contact-sheet ground: paper, plate edge, stains, squeegee drag
  let sheetGround = null;
  function buildSheetGround() {
    const c = document.createElement("canvas");
    c.width = SHEET.w;
    c.height = SHEET.h;
    const g = c.getContext("2d");

    const paperGrad = g.createLinearGradient(0, 0, SHEET.w, SHEET.h);
    paperGrad.addColorStop(0, "#F4F1E6");
    paperGrad.addColorStop(0.55, PAPER);
    paperGrad.addColorStop(1, "#E4DFD1");
    g.fillStyle = paperGrad;
    g.fillRect(0, 0, SHEET.w, SHEET.h);

    // fibre
    for (let i = 0; i < 9000; i++) {
      g.globalAlpha = 0.03 + seeded(i * 3.1) * 0.045;
      g.fillStyle = seeded(i * 7.7) > 0.5 ? "#FFFFFF" : "#8A8C7C";
      g.fillRect(seeded(i * 2.3) * SHEET.w, seeded(i * 5.9) * SHEET.h, 1 + seeded(i * 4.4) * 2, 1);
    }
    g.globalAlpha = 1;

    // squeegee drag: broad horizontal streaks from the print being wiped
    for (let i = 0; i < 9; i++) {
      const y = 20 + i * 55 + seeded(i * 3.7) * 22;
      const sg = g.createLinearGradient(0, y, SHEET.w, y + 10);
      sg.addColorStop(0, "rgba(255,255,255,0)");
      sg.addColorStop(0.3, `rgba(255,255,255,${0.05 + seeded(i * 5.1) * 0.06})`);
      sg.addColorStop(0.75, `rgba(120,120,104,${0.02 + seeded(i * 8.3) * 0.03})`);
      sg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = sg;
      g.fillRect(-20, y, SHEET.w + 40, 12 + seeded(i * 2.9) * 22);
    }
    // fine drag lines
    g.strokeStyle = "rgba(255,255,255,0.16)";
    for (let i = 0; i < 22; i++) {
      g.lineWidth = 0.6 + seeded(i * 6.1);
      g.beginPath();
      const y = seeded(i * 3.3) * SHEET.h;
      g.moveTo(0, y);
      g.lineTo(SHEET.w, y + (seeded(i * 9.1) - 0.5) * 8);
      g.stroke();
    }

    // chemical stains: tide rings and pools
    for (let i = 0; i < 7; i++) {
      const cx = 60 + seeded(i * 3.9) * (SHEET.w - 120);
      const cy = 40 + seeded(i * 6.7) * (SHEET.h - 80);
      const r = 26 + seeded(i * 2.1) * 96;
      const ring = g.createRadialGradient(cx, cy, r * 0.55, cx, cy, r);
      ring.addColorStop(0, "rgba(150,102,58,0)");
      ring.addColorStop(0.72, `rgba(150,102,58,${0.03 + seeded(i * 4.7) * 0.035})`);
      ring.addColorStop(0.94, `rgba(120,80,44,${0.05 + seeded(i * 8.9) * 0.04})`);
      ring.addColorStop(1, "rgba(150,102,58,0)");
      g.fillStyle = ring;
      g.beginPath();
      g.ellipse(cx, cy, r * (0.8 + seeded(i * 5.3) * 0.5), r, seeded(i * 7.1) * 3, 0, Math.PI * 2);
      g.fill();
    }

    // plate edge + paper curl shadow
    g.strokeStyle = "rgba(20,24,15,0.5)";
    g.lineWidth = 1;
    g.strokeRect(0.5, 0.5, SHEET.w - 1, SHEET.h - 1);
    const curl = g.createLinearGradient(0, SHEET.h - 40, 0, SHEET.h);
    curl.addColorStop(0, "rgba(20,24,15,0)");
    curl.addColorStop(1, "rgba(20,24,15,0.16)");
    g.fillStyle = curl;
    g.fillRect(0, SHEET.h - 40, SHEET.w, 40);

    // dry dust pressed into the paper
    for (let i = 0; i < 220; i++) {
      g.globalAlpha = 0.05 + seeded(i * 4.3) * 0.22;
      g.fillStyle = "#3E4438";
      const x = seeded(i * 2.7) * SHEET.w;
      const y = seeded(i * 8.5) * SHEET.h;
      g.beginPath();
      g.arc(x, y, 0.4 + seeded(i * 6.1) * 1.5, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    return c;
  }
  sheetGround = buildSheetGround();

  /* ------------------------------------------------------------- lyric cues */
  const cues = (() => {
    const src = track.lyricsMode === "synced" ? track.lyrics || [] : [];
    const out = [];
    for (const c of src) {
      const text = (c.text || "").trim();
      if (!text) continue;
      const prev = out[out.length - 1];
      if (prev && Math.abs(prev.t - c.t) < 0.3) continue;
      out.push({ t: c.t, text });
    }
    return out;
  })();
  const plainLines = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];
  const plainSpan = (track.duration || 180) / Math.max(1, plainLines.length);

  function activeIndex(t) {
    if (cues.length) {
      let idx = -1;
      for (let i = 0; i < cues.length; i++) {
        if (cues[i].t <= t + 0.1) idx = i;
        else break;
      }
      return idx;
    }
    if (plainLines.length) return Math.min(plainLines.length - 1, Math.floor(t / plainSpan));
    return -1;
  }
  const cueTime = (i) => (cues.length ? (cues[i] ? cues[i].t : null) : i * plainSpan);
  const cueText = (i) => (cues.length ? (cues[i] ? cues[i].text : "") : plainLines[i] || "");
  const total = () => (cues.length ? cues.length : plainLines.length);

  /* ---------------------------------------------------------------- pointer */
  const loupe = { x: 110, y: 250, tx: 110, ty: 250, r: 66, zoom: 2.15, active: false, seen: false };
  let hoverFrame = -1;
  let perfNow = 0;
  let pressAt = null;

  const pointer = makePointer(root, {
    onDown: () => {
      loupe.active = true;
      pressAt = { x: pointer.state.x, y: pointer.state.y };
    },
    onUp: (st, e, moved) => {
      loupe.active = false;
      if (moved < 10 && hoverFrame >= 0) {
        const slot = slotCue(hoverFrame);
        const ct = slot != null ? cueTime(slot) : null;
        if (ct != null && Number.isFinite(ct)) controls.seek(Math.max(0, ct + 0.05));
      }
      pressAt = null;
    },
    onLeave: () => {
      loupe.active = false;
    },
  });
  scope.add(() => pointer.dispose());

  const toDesign = (px, py) => [(px - OX) / S, (py - OY) / S];

  /* ------------------------------------------------------------ slot mapping */
  // the sheet shows a window of cues: two behind the current line, the line
  // itself third, then three coming up
  let slotIndices = [-2, -1, 0, 1, 2, 3].map(() => null);
  function slotCue(slot) {
    return slotIndices[slot] ?? null;
  }
  function buildSlots(active) {
    const n = total();
    const out = slotIndices.slice();
    for (let k = 0; k < 6; k++) {
      const idx = active - 2 + k;
      out[k] = idx >= 0 && idx < n ? idx : null;
    }
    slotIndices = out;
  }

  // sheet local ↔ design space helpers
  function sheetToDesign(lx, ly) {
    const cx = SHEET.x + SHEET.w / 2;
    const cy = SHEET.y + SHEET.h / 2;
    const c = Math.cos(SHEET.rot);
    const s = Math.sin(SHEET.rot);
    const dx = lx - SHEET.w / 2;
    const dy = ly - SHEET.h / 2;
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  }
  function designToSheet(dx, dy) {
    const cx = SHEET.x + SHEET.w / 2;
    const cy = SHEET.y + SHEET.h / 2;
    const c = Math.cos(-SHEET.rot);
    const s = Math.sin(-SHEET.rot);
    const px = dx - cx;
    const py = dy - cy;
    return [px * c - py * s + SHEET.w / 2, px * s + py * c + SHEET.h / 2];
  }

  /* ------------------------------------------------------------------ drawing */
  const tracker = makeBeatTracker(4);
  let dust = Array.from({ length: 46 }, (_, i) => ({
    x: seeded(i * 3.1),
    y: seeded(i * 7.3),
    r: 0.5 + seeded(i * 5.7) * 1.7,
    a: 0.1 + seeded(i * 2.9) * 0.4,
    vx: (seeded(i * 8.1) - 0.5) * 0.006,
    vy: (seeded(i * 4.3) - 0.5) * 0.004,
  }));

  function paintLightTable(t, snd) {
    const ctx2 = ctx;
    ctx2.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx2.clearRect(0, 0, width, height);

    // the box itself
    const base = ctx2.createLinearGradient(0, 0, width, height);
    base.addColorStop(0, "#252B22");
    base.addColorStop(1, "#1A1E17");
    ctx2.fillStyle = base;
    ctx2.fillRect(0, 0, width, height);

    // glowing glass
    const gx = width * 0.34;
    const gy = height * 0.32;
    const glow = ctx2.createRadialGradient(gx, gy, 20, gx, gy, Math.max(width, height) * 0.86);
    glow.addColorStop(0, "#FBFAF2");
    glow.addColorStop(0.34, "#F2EFE4");
    glow.addColorStop(0.66, "#DFDDD0");
    glow.addColorStop(0.88, "#C6CBBE");
    glow.addColorStop(1, "#AEB6A7");
    ctx2.fillStyle = glow;
    ctx2.fillRect(0, 0, width, height);

    // diffusion dots + a faint colour cast from the sleeve's overcast light
    ctx2.save();
    ctx2.globalAlpha = 0.5 + snd.rms * 0.06;
    const step = 7 * Math.max(0.7, S);
    ctx2.fillStyle = "rgba(255,255,255,0.34)";
    for (let y = 2; y < height; y += step) {
      for (let x = 2; x < width; x += step) {
        ctx2.fillRect(x, y, 1.2, 1.2);
      }
    }
    ctx2.restore();
    const cast = ctx2.createRadialGradient(width * 0.72, height * 0.7, 10, width * 0.72, height * 0.7, Math.max(width, height) * 0.7);
    cast.addColorStop(0, "rgba(150,164,140,0.05)");
    cast.addColorStop(1, "rgba(60,72,58,0.22)");
    ctx2.fillStyle = cast;
    ctx2.fillRect(0, 0, width, height);

    // metal rim so the lightbox reads as an object on a dark bench
    const rim = Math.max(7, 10 * S);
    const rimGrad = ctx2.createLinearGradient(0, 0, 0, rim);
    rimGrad.addColorStop(0, "#151A13");
    rimGrad.addColorStop(0.6, "#2C3328");
    rimGrad.addColorStop(1, "rgba(44,51,40,0)");
    ctx2.fillStyle = rimGrad;
    ctx2.fillRect(0, 0, width, rim);
    ctx2.fillStyle = "rgba(18,22,16,0.55)";
    ctx2.fillRect(0, 0, rim * 0.8, height);
    ctx2.fillRect(width - rim * 0.8, 0, rim * 0.8, height);
    // dark tray at the bottom
    ctx2.fillStyle = "#1B2019";
    ctx2.fillRect(0, height - 58, width, 58);
    const trayHi = ctx2.createLinearGradient(0, height - 62, 0, height - 52);
    trayHi.addColorStop(0, "rgba(200,208,190,0)");
    trayHi.addColorStop(0.5, "rgba(200,208,190,0.18)");
    trayHi.addColorStop(1, "rgba(200,208,190,0)");
    ctx2.fillStyle = trayHi;
    ctx2.fillRect(0, height - 62, width, 12);
  }

  function drawStrips(inv) {
    STRIPS.forEach((s, i) => {
      const baked = strips[i];
      if (!baked) return;
      const img = inv ? baked.pos : baked.neg;
      const cx = s.x + s.w / 2;
      const cy = s.y + s.h / 2;
      // cast shadow on the glass
      if (!inv) {
        ctx.save();
        ctx.translate(cx + 5, cy + 8);
        ctx.rotate(s.rot);
        ctx.filter = "blur(7px)";
        ctx.fillStyle = "rgba(28,34,26,0.34)";
        ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
        ctx.filter = "none";
        ctx.restore();
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.rot);
      // a slight curl: the strip never lies perfectly flat
      ctx.transform(1, 0.012 * s.tilt, -0.014 * s.tilt, 1, 0, 0);
      ctx.drawImage(img, -s.w / 2, -s.h / 2, s.w, s.h);
      if (!inv) {
        // acetate sheen
        const sheen = ctx.createLinearGradient(-s.w / 2, -s.h / 2, s.w / 2, s.h / 2);
        sheen.addColorStop(0, "rgba(255,255,255,0.1)");
        sheen.addColorStop(0.42, "rgba(255,255,255,0)");
        sheen.addColorStop(0.62, "rgba(255,255,255,0.07)");
        sheen.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = sheen;
        ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
      }
      ctx.restore();
    });
  }

  // wrap a caption to a box, shrinking until it fits
  function captionLines(text, maxW, maxLines, base) {
    for (let size = base; size >= 11; size -= 0.5) {
      ctx.font = `${size}px Caveat, cursive`;
      const words = String(text).split(/\s+/).filter(Boolean);
      const lines = [];
      let line = "";
      for (const word of words) {
        const test = line ? line + " " + word : word;
        if (ctx.measureText(test).width > maxW && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      if (lines.length <= maxLines) return { lines, size };
    }
    ctx.font = `11px Caveat, cursive`;
    return { lines: wrapPlain(text, maxW), size: 11 };
  }
  function wrapPlain(text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const word of words) {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  // the contact sheet: paper, six frames, six hand-written captions
  function drawSheet(inv, t, active, snd) {
    const cx = SHEET.x + SHEET.w / 2;
    const cy = SHEET.y + SHEET.h / 2;

    if (!inv) {
      // shadow of the paper on the glass
      ctx.save();
      ctx.translate(cx + 7, cy + 11);
      ctx.rotate(SHEET.rot);
      ctx.filter = "blur(13px)";
      ctx.fillStyle = "rgba(26,32,24,0.32)";
      ctx.fillRect(-SHEET.w / 2, -SHEET.h / 2, SHEET.w, SHEET.h);
      ctx.filter = "none";
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(SHEET.rot);
    ctx.translate(-SHEET.w / 2, -SHEET.h / 2);

    if (inv) {
      ctx.fillStyle = "#171B14";
      ctx.fillRect(0, 0, SHEET.w, SHEET.h);
      ctx.strokeStyle = "rgba(230,228,214,.6)";
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, SHEET.w - 1, SHEET.h - 1);
    } else if (sheetGround) {
      ctx.drawImage(sheetGround, 0, 0);
    }

    // grease-pencil header
    const headInk = inv ? "rgba(238,233,218,0.86)" : "rgba(38,44,34,0.72)";
    ctx.fillStyle = headInk;
    ctx.font = `8.5px "JetBrains Mono", monospace`;
    tracked(ctx, "THE DEVIL AND GOD ARE RAGING INSIDE ME", SHEET_PAD, 30, 2.5);
    ctx.fillStyle = inv ? "rgba(238,233,218,0.6)" : "rgba(38,44,34,0.46)";
    const right = `ROLL ${String(song.rank).padStart(3, "0")} · ${track.bpm || 100} BPM · ${Math.floor((track.duration || 200) / 60)}:${String(Math.round((track.duration || 200) % 60)).padStart(2, "0")}`;
    const rw = measureTracked(ctx, right, 2.2);
    tracked(ctx, right, SHEET.w - SHEET_PAD - rw, 30, 2.2);
    ctx.fillStyle = inv ? "rgba(238,233,218,0.3)" : "rgba(142,58,34,0.55)";
    ctx.fillRect(SHEET_PAD, 40, SHEET.w - SHEET_PAD * 2, 1.4);
    ctx.fillStyle = headInk;
    ctx.font = `17px Caveat, cursive`;
    ctx.fillText(song.title.toLowerCase(), SHEET_PAD, 62);
    ctx.font = `11px "JetBrains Mono", monospace`;
    ctx.fillStyle = inv ? "rgba(238,233,218,0.5)" : "rgba(38,44,34,0.44)";
    ctx.fillText(`${total() || 0} exposures · wet`, SHEET_PAD + 6 + ctx.measureText(song.title.toLowerCase()).width * 1.4, 62);

    // frames
    for (let k = 0; k < 6; k++) {
      const cell = FRAMES[k];
      const cue = slotIndices[k];
      const isActive = cue != null && cue === active;
      const isHover = k === hoverFrame;
      const lift = isHover ? -5 : 0;
      const pop = isHover ? 1.028 : 1;
      const fx = cell.x;
      const fy = cell.y + lift;

      ctx.save();
      ctx.translate(fx + cell.w / 2, fy + cell.h / 2);
      ctx.scale(pop, pop);
      ctx.translate(-cell.w / 2, -cell.h / 2);

      // print shadow
      if (!inv) {
        ctx.save();
        ctx.filter = `blur(${isHover ? 7 : 3.4}px)`;
        ctx.fillStyle = `rgba(30,36,28,${isHover ? 0.34 : 0.2})`;
        ctx.fillRect(2, isHover ? 7 : 3, cell.w, cell.h);
        ctx.restore();
      }

      // image
      if (cue != null && crops.length) {
        const crop = crops[Math.abs(cue) % crops.length];
        // development: past lines are fully developed, the current line is still
        // coming up, the future is latent
        let dev;
        if (cue < active) dev = 1;
        else if (cue === active) dev = 0.52 + 0.48 * clamp((t - cueTime(cue)) / 2.4, 0, 1);
        else dev = clamp(1 - (cue - active) * 0.26, 0.12, 0.4);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, cell.w, cell.h);
        ctx.clip();
        ctx.fillStyle = inv ? "#22271E" : "#DCD8CA";
        ctx.fillRect(0, 0, cell.w, cell.h);
        // latent state: washed, blurred, only the ghost of the picture
        ctx.filter = `blur(${(5.5 * (1 - dev)).toFixed(2)}px)`;
        ctx.globalAlpha = 0.34 + 0.1 * (1 - dev);
        ctx.drawImage(inv ? crop.neg : crop.pos, 0, 0, cell.w, cell.h);
        ctx.filter = "none";
        ctx.globalAlpha = dev;
        ctx.drawImage(inv ? crop.neg : crop.pos, 0, 0, cell.w, cell.h);
        // silver wash over the undeveloped part
        ctx.globalAlpha = (1 - dev) * 0.5;
        ctx.fillStyle = inv ? "#0F120D" : "#F6F3E9";
        ctx.fillRect(0, 0, cell.w, cell.h);
        ctx.globalAlpha = 1;
        ctx.restore();
      } else {
        ctx.fillStyle = inv ? "#2A3025" : "#B9BDAD";
        ctx.fillRect(0, 0, cell.w, cell.h);
        ctx.strokeStyle = inv ? "rgba(240,236,222,.25)" : "rgba(30,36,26,.3)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cell.w * 0.32, cell.h * 0.42);
        ctx.lineTo(cell.w * 0.68, cell.h * 0.58);
        ctx.moveTo(cell.w * 0.68, cell.h * 0.42);
        ctx.lineTo(cell.w * 0.32, cell.h * 0.58);
        ctx.stroke();
      }

      // 35mm rebate around every frame
      ctx.strokeStyle = inv ? "rgba(240,236,222,.75)" : "rgba(18,22,15,.82)";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-1.1, -1.1, cell.w + 2.2, cell.h + 2.2);

      // frame number, grease pencil on the rebate
      ctx.fillStyle = inv ? "rgba(240,236,222,.9)" : "rgba(142,58,34,0.92)";
      ctx.font = `600 9px "JetBrains Mono", monospace`;
      ctx.fillText(`${cue != null ? String((cue % 36) + 1).padStart(2, "0") + "A" : "--"}`, 3, cell.h - 4);
      ctx.restore();

      // hand-written caption under the frame
      const capW = cell.w - 8;
      const text = cue != null ? cueText(cue) : "";
      if (text) {
        const fit = captionLines(text, capW, 3, isActive ? 18 : 15.5);
        const ink = inv
          ? "rgba(240,236,222,0.92)"
          : isActive
          ? "#1D241A"
          : cue < active
          ? "rgba(29,36,26,0.5)"
          : "rgba(29,36,26,0.66)";
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, cell.y + cell.h + 2, cell.w + 6, cell.capH);
        ctx.clip();
        ctx.fillStyle = ink;
        ctx.font = `${fit.size}px Caveat, cursive`;
        const lh = fit.size * 1.16;
        fit.lines.forEach((line, i) => {
          ctx.fillText(line, fx + 4 + (isHover ? 1 : 0), cell.y + lift + cell.h + 8 + fit.size + i * lh);
        });
        ctx.restore();
        // pencil rule before the caption of the live line
        if (isActive && !inv) {
          ctx.strokeStyle = "rgba(142,58,34,0.5)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          const ly = cell.y + lift + cell.h + 7;
          ctx.moveTo(fx, ly);
          ctx.lineTo(fx + cell.w * 0.34, ly);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function tracked(c, text, x, y, sp) {
    c.save();
    c.textAlign = "left";
    let cx = x;
    for (const ch of text) {
      c.fillText(ch, cx, y);
      cx += c.measureText(ch).width + sp;
    }
    c.restore();
  }
  function measureTracked(c, text, sp) {
    let total2 = 0;
    for (const ch of text) total2 += c.measureText(ch).width + sp;
    return total2;
  }

  function drawLoupe(t, snd) {
    const [lx, ly] = [loupe.x, loupe.y];
    const R = loupe.r;
    const px = lx;
    const py = ly;

    ctx.save();
    // tool shadow
    ctx.beginPath();
    ctx.arc(px + 4, py + 8, R + 8, 0, Math.PI * 2);
    ctx.filter = "blur(9px)";
    ctx.fillStyle = "rgba(24,30,22,0.4)";
    ctx.fill();
    ctx.filter = "none";
    ctx.restore();

    // magnified, inverted view of whatever lies under the lens
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, R - 5, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(px, py);
    ctx.scale(loupe.zoom, loupe.zoom);
    ctx.translate(-px, -py);
    drawStrips(true);
    drawSheet(true, t, activeIdxCache, snd);
    ctx.restore();

    // lens shading, edge darkening and a specular sweep
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, R - 5, 0, Math.PI * 2);
    ctx.clip();
    const shade = ctx.createRadialGradient(px - R * 0.3, py - R * 0.35, R * 0.1, px, py, R);
    shade.addColorStop(0, "rgba(255,255,255,0.12)");
    shade.addColorStop(0.62, "rgba(255,255,255,0)");
    shade.addColorStop(1, "rgba(18,24,17,0.42)");
    ctx.fillStyle = shade;
    ctx.fillRect(px - R, py - R, R * 2, R * 2);
    ctx.globalCompositeOperation = "lighter";
    const sweep = ctx.createLinearGradient(px - R, py - R, px + R, py + R);
    sweep.addColorStop(0, "rgba(255,255,255,0.16)");
    sweep.addColorStop(0.28, "rgba(255,255,255,0.02)");
    sweep.addColorStop(0.52, "rgba(255,255,255,0)");
    ctx.fillStyle = sweep;
    ctx.fillRect(px - R, py - R, R * 2, R * 2);
    ctx.restore();

    // brass-black ring
    ctx.save();
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#20261D";
    ctx.beginPath();
    ctx.arc(px, py, R - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "rgba(232,236,222,0.75)";
    ctx.beginPath();
    ctx.arc(px, py, R - 5.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(20,26,18,0.85)";
    ctx.beginPath();
    ctx.arc(px, py, R + 3.6, 0, Math.PI * 2);
    ctx.stroke();
    // a knurled grip: tiny ticks around the ring
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      ctx.strokeStyle = i % 6 === 0 ? "rgba(226,230,214,0.5)" : "rgba(226,230,214,0.16)";
      ctx.lineWidth = i % 6 === 0 ? 1.4 : 0.8;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * (R + 1), py + Math.sin(a) * (R + 1));
      ctx.lineTo(px + Math.cos(a) * (R + 4.4), py + Math.sin(a) * (R + 4.4));
      ctx.stroke();
    }
    // focus knob on the crown
    const knobAngle = startAngle;
    const kx = px + Math.cos(knobAngle) * (R + 13);
    const ky = py + Math.sin(knobAngle) * (R + 13);
    ctx.fillStyle = "#2C332A";
    ctx.strokeStyle = "rgba(226,230,214,0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 11, 7, knobAngle, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  const startAngle = -2.34;

  let activeIdxCache = -1;

  function drawOverlay(t, snd) {
    // dust drifting over the glass
    ctx.save();
    for (const d of dust) {
      const x = ((d.x + t * d.vx) % 1 + 1) % 1;
      const y = ((d.y + t * d.vy) % 1 + 1) % 1;
      ctx.globalAlpha = d.a * (0.6 + snd.high * 0.5);
      ctx.fillStyle = "#3E4436";
      ctx.beginPath();
      ctx.arc(x * width, y * height, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // lens vignette + a breath of the lightbox on the beat
    const vg = ctx.createRadialGradient(width * 0.42, height * 0.36, Math.min(width, height) * 0.34, width * 0.5, height * 0.5, Math.max(width, height) * 0.82);
    vg.addColorStop(0, "rgba(24,30,22,0)");
    vg.addColorStop(1, "rgba(24,30,22,0.42)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
    drawGrain(ctx, width, height, t, 0.055, 150);
  }

  function updateHover() {
    hoverFrame = -1;
    if (!pointer.state.inside) return;
    const [dx, dy] = toDesign(pointer.state.x, pointer.state.y);
    const [lx, ly] = designToSheet(dx, dy);
    for (let k = 0; k < 6; k++) {
      const f = FRAMES[k];
      if (lx >= f.x - 4 && lx <= f.x + f.w + 4 && ly >= f.y - 8 && ly <= f.y + f.h + 26) {
        hoverFrame = k;
        return;
      }
    }
  }

  let lastActive = -99;

  return {
    onClockStatus(label, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr || ratio;
      layout();
    },
    draw(dt, t, snd, dur) {
      perfNow = t;
      const trk = tracker.step(dt, t, snd);
      pointer.update(dt);
      const st = pointer.state;

      // loupe: follows the pointer while dragging, otherwise rests where left
      const [pdx, pdy] = toDesign(st.x, st.y);
      if (loupe.active || (st.inside && !st.down && false)) {
        if (st.inside) {
          loupe.tx = pdx;
          loupe.ty = pdy;
        }
      }
      if (loupe.active) {
        loupe.tx = pdx;
        loupe.ty = pdy;
      }
      loupe.x += (loupe.tx - loupe.x) * clamp(dt * 16, 0, 1);
      loupe.y += (loupe.ty - loupe.y) * clamp(dt * 16, 0, 1);
      loupe.zoom = 2.15 + Math.sin(t * 0.7) * 0.03 + snd.high * 0.05;
      loupe.r = 62 + snd.low * 2;

      updateHover();
      const active = activeIndex(t);
      activeIdxCache = active;
      if (active !== lastActive) {
        lastActive = active;
        buildSlots(active);
      }

      // --- frame ---
      paintLightTable(t, snd);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.translate(OX, OY);
      ctx.scale(S, S);

      drawStrips(false);
      drawSheet(false, t, active, snd);

      // the lens lives on the table: clamp it into the design box
      loupe.x = clamp(loupe.x, 40, DW - 40);
      loupe.y = clamp(loupe.y, 40, DH - 90);
      drawLoupe(t, snd);

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawOverlay(t, snd);

      transport.update(track, t, dur, {
        fillPlayed: "rgba(142,58,34,0.34)",
        strokePlayed: "#E8A98C",
        fillUnplayed: "rgba(221,224,210,0.06)",
        strokeUnplayed: "rgba(221,224,210,0.34)",
      });
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
