// Album World: Bicho de Pé — "Com o pé nas nuvens", #90 "Nosso Xote" (223 s).
// Cover 090: a forró sleeve framed in sand, shells and coral — rope border, deep
// blue star-field panel, a yellow brush-script logo, a yellow ribbon banner.
//
// Concept: BELLOWS. The accordion dominates a warm parlor: rosewood boards with
// brass fretwork, pearlescent buttons, stitched leather, and a pleated bellows
// built from real slats — the folds gather and open with the beat and with the
// harmony band, and the lyric line is PRINTED ON THE FOLDS, squeezed by them.
//
// Palette (from the cover): shell cream, sand, honey wood, brushed brass, the
// logo yellow, coral leather, deep indigo for the ink/trim, white paper.
// Type: Caveat brush logo, Fraunces for the sung line + engraved brass plate.
//
// Interaction: drag toward the instrument to squeeze the bellows closed (the
// line changes on the squeeze); hover a pearl button and it presses with a
// visual blip; click to squeeze hard and puff a little dust.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import {
  injectStyle,
  makeScope,
  makePointer,
  fitCanvas,
  drawGrain,
  mountTransport,
} from "./album_kit.js";

const STYLE_ID = "style-view-bicho-de-pe";
const CREAM = "#F7EEDC";
const SHELL = "#F1E2CE";
const SHELL_HI = "#FBF3E4";
const SAND = "#D9C08D";
const SAND_DEEP = "#B08E58";
const WOOD = "#8A5A34";
const WOOD_DEEP = "#4A2A18";
const WOOD_HI = "#B57B4A";
const BRASS = "#D9A64A";
const BRASS_HI = "#F6DF9E";
const BRASS_DEEP = "#8A5F1E";
const YELLOW = "#F5D024";
const CORAL = "#C8482C";
const CORAL_DEEP = "#8C2A18";
const INDIGO = "#22347A";
const INK = "#3A2416";

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .bd-world { position:absolute; inset:0; overflow:hidden; background:${SAND};
      font-family:"Fraunces", "Cormorant Garamond", Georgia, serif; color:${INK};
      user-select:none; cursor:grab; }
    .bd-world.is-squeezing { cursor:grabbing; }
    .bd-cv { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:1; }

    /* brush logo, transposed from the cover's yellow lettering */
    .bd-logo { position:absolute; z-index:8; left:24px; top:14px; pointer-events:none;
      transform:rotate(-2.4deg); }
    .bd-logo .name { font-family:"Caveat", "Fraunces", cursive; font-weight:700;
      font-size:clamp(38px, 5.4vw, 62px); line-height:.86; color:${YELLOW};
      -webkit-text-stroke:1.7px ${INDIGO}; paint-order:stroke fill;
      text-shadow:3px 4px 0 rgba(34,52,122,.28); letter-spacing:.01em; }
    .bd-logo .ribbon { position:relative; display:inline-block; margin-top:3px;
      background:${YELLOW}; color:${INDIGO}; padding:3px 20px 4px 14px;
      font-family:"Fraunces", serif; font-style:italic; font-weight:600; font-size:14px;
      letter-spacing:.02em; transform:rotate(1.1deg);
      clip-path:polygon(0 0, 100% 0, 96% 50%, 100% 100%, 0 100%, 3% 50%); }
    .bd-logo .recap { margin-top:6px; font-family:"JetBrains Mono", monospace; font-size:8px;
      letter-spacing:.3em; text-transform:uppercase; color:rgba(58,36,22,.6); }

    /* the invitation card, resting against the baseboard */
    .bd-card { position:absolute; z-index:8; left:20px; bottom:22px; width:196px;
      background:${SHELL_HI}; padding:11px 13px 10px; transform:rotate(-2.8deg);
      box-shadow:5px 7px 0 rgba(58,36,22,.2), inset 0 0 0 1px rgba(58,36,22,.16);
      clip-path:polygon(0 2%, 100% 0, 99% 98%, 1% 100%); pointer-events:none; }
    .bd-card .k { font-family:"JetBrains Mono", monospace; font-size:7.5px; letter-spacing:.26em;
      text-transform:uppercase; color:${CORAL}; }
    .bd-card .t { font-family:"Fraunces", serif; font-weight:600; font-size:19px;
      line-height:1.06; margin:3px 0 6px; color:${INK}; }
    .bd-card .row { display:flex; justify-content:space-between; gap:8px;
      font-family:"JetBrains Mono", monospace; font-size:8.5px; letter-spacing:.08em;
      text-transform:uppercase; color:#6B4B30;
      border-top:1px dotted rgba(58,36,22,.32); padding-top:3px; margin-top:3px; }
    .bd-card a { display:inline-block; margin-top:7px; font-family:"JetBrains Mono", monospace;
      font-size:7.5px; letter-spacing:.16em; text-transform:uppercase; color:${CORAL};
      text-decoration:none; border-bottom:1px solid rgba(200,72,44,.45); pointer-events:auto; }

    /* the two ghost lines, clickable to step through the song */
    .bd-ghost { position:absolute; z-index:7; font-family:"Fraunces", serif; font-style:italic;
      font-size:16px; line-height:1.25; color:rgba(58,36,22,.42); cursor:pointer;
      max-width:min(34vw, 340px); transition:color .18s ease; }
    .bd-ghost:hover { color:${INDIGO}; }
    .bd-ghost::before { display:block; font-family:"JetBrains Mono", monospace; font-style:normal;
      font-size:7px; letter-spacing:.24em; text-transform:uppercase;
      color:rgba(58,36,22,.34); margin-bottom:2px; }
    .bd-prev { left:26px; bottom:198px; }
    .bd-prev::before { content:"antes"; }
    .bd-next { right:26px; top:186px; text-align:right; }
    .bd-next::before { content:"depois"; }

    .bd-hint { position:absolute; z-index:7; left:50%; bottom:16px; transform:translateX(-50%);
      font-family:"JetBrains Mono", monospace; font-size:8px; letter-spacing:.24em;
      text-transform:uppercase; color:rgba(58,36,22,.4); pointer-events:none; }

    @media (max-width: 1080px) {
      .bd-card { width:168px; }
      .bd-card .t { font-size:16px; }
      .bd-ghost { max-width:min(52vw, 300px); font-size:14px; }
      .bd-hint { display:none; }
    }
  `
  );
}

/* ------------------------------------------------------------- primitives */

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/* ---------------------------------------------------------- baked textures */

function makePearl(r) {
  const size = Math.ceil(r * 4);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const cx = size / 2;
  const cy = size / 2;
  // barrel shadow
  g.fillStyle = "rgba(46,26,12,.4)";
  g.beginPath();
  g.arc(cx + r * 0.18, cy + r * 0.28, r * 1.02, 0, Math.PI * 2);
  g.fill();
  // grommet
  g.fillStyle = "#2E1B0E";
  g.beginPath();
  g.arc(cx, cy, r * 1.06, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#8A6B3C";
  g.beginPath();
  g.arc(cx, cy, r * 0.98, 0, Math.PI * 2);
  g.fill();
  // pearl dome
  const grad = g.createRadialGradient(cx - r * 0.32, cy - r * 0.4, r * 0.1, cx, cy, r);
  grad.addColorStop(0, "#FFFFFF");
  grad.addColorStop(0.35, "#FBF0DC");
  grad.addColorStop(0.72, "#E7CFA9");
  grad.addColorStop(1, "#BFA173");
  g.fillStyle = grad;
  g.beginPath();
  g.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
  g.fill();
  // specular
  g.fillStyle = "rgba(255,255,255,.92)";
  g.beginPath();
  g.ellipse(cx - r * 0.3, cy - r * 0.38, r * 0.26, r * 0.17, -0.5, 0, Math.PI * 2);
  g.fill();
  return c;
}

function makePleat(bh, tone) {
  const w = 64;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = Math.max(4, Math.ceil(bh));
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, w, 0);
  if (tone === "base") {
    grad.addColorStop(0, "#8E7448");
    grad.addColorStop(0.1, "#C9AE7E");
    grad.addColorStop(0.32, "#F6E7C6");
    grad.addColorStop(0.55, "#FBF1D8");
    grad.addColorStop(0.8, "#DCC199");
    grad.addColorStop(1, "#8E7448");
  } else {
    grad.addColorStop(0, "rgba(46,28,12,.5)");
    grad.addColorStop(0.16, "rgba(46,28,12,.22)");
    grad.addColorStop(0.45, "rgba(255,246,226,0)");
    grad.addColorStop(0.78, "rgba(46,28,12,.14)");
    grad.addColorStop(1, "rgba(46,28,12,.46)");
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, w, c.height);
  // paper fibre streaks along the fold
  g.globalAlpha = 0.12;
  g.strokeStyle = "#6B4B2A";
  for (let i = 0; i < 9; i++) {
    const x = (i / 9) * w + seeded(i * 3.1) * 3;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + (seeded(i * 5.7) - 0.5) * 5, c.height);
    g.stroke();
  }
  g.globalAlpha = 1;
  return c;
}

function makeBrassGrille(gw, gh) {
  const c = document.createElement("canvas");
  c.width = Math.max(4, Math.ceil(gw * 2));
  c.height = Math.max(4, Math.ceil(gh * 2));
  const g = c.getContext("2d");
  g.scale(2, 2);
  const grad = g.createLinearGradient(0, 0, gw * 0.4, gh);
  grad.addColorStop(0, BRASS_HI);
  grad.addColorStop(0.35, BRASS);
  grad.addColorStop(0.62, "#B8813A");
  grad.addColorStop(1, BRASS_DEEP);
  g.fillStyle = grad;
  rr(g, 0, 0, gw, gh, 5);
  g.fill();
  g.save();
  rr(g, 2, 2, gw - 4, gh - 4, 4);
  g.clip();
  // fretwork: fan of cut-out slots over a dark interior
  g.fillStyle = "rgba(28,14,6,.86)";
  const cols = Math.max(3, Math.round(gw / 15));
  const rows = Math.max(2, Math.round(gh / 13));
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < cols; i++) {
      const x = 5 + (i + 0.5) * ((gw - 10) / cols);
      const y = 5 + (r + 0.5) * ((gh - 10) / rows);
      g.beginPath();
      g.ellipse(x, y, Math.max(2.2, gw / cols * 0.32), Math.max(2.6, gh / rows * 0.36), 0, 0, Math.PI * 2);
      g.fill();
      // the reed bars glinting inside
      g.strokeStyle = "rgba(246,223,158,.34)";
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(x - 3, y + 2.4);
      g.lineTo(x + 3, y - 2.4);
      g.stroke();
    }
  }
  // scroll ornaments top and bottom
  g.strokeStyle = "rgba(255,240,200,.5)";
  g.lineWidth = 1.1;
  for (let i = 0; i < cols; i++) {
    const x = 5 + (i + 0.5) * ((gw - 10) / cols);
    g.beginPath();
    g.arc(x, 6.5, 3.2, Math.PI * 0.15, Math.PI * 0.85, true);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = "rgba(255,244,208,.5)";
  g.lineWidth = 1;
  rr(g, 0.6, 0.6, gw - 1.2, gh - 1.2, 5);
  g.stroke();
  return c;
}

/* ------------------------------------------------------------------ world */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "bd-world";
  const canvas = document.createElement("canvas");
  canvas.className = "bd-cv";

  const logo = document.createElement("div");
  logo.className = "bd-logo";
  logo.innerHTML = `
    <div class="name">${song.artist}</div>
    <div class="ribbon">${song.album || "compacto"}</div>
    <div class="recap">2026 recap · posição #${String(song.rank).padStart(2, "0")}</div>`;

  const card = document.createElement("div");
  card.className = "bd-card";
  card.innerHTML = `
    <div class="k">xote · faixa</div>
    <div class="t"></div>
    <div class="row"><span>posição</span><span>#${String(song.rank).padStart(2, "0")}</span></div>
    <div class="row"><span>scrobbles</span><span>${song.scrobbles}×</span></div>
    <div class="row"><span>tempo</span><span>${track.bpm || 150} bpm</span></div>
    <div class="row"><span>duração</span><span>${Math.floor((track.duration || 223) / 60)}:${String(
      Math.round((track.duration || 223) % 60)
    ).padStart(2, "0")}</span></div>
    <a href="${controls.ytUrl(track, song)}" target="_blank" rel="noopener">ouvir no youtube ↗</a>`;
  card.querySelector(".t").textContent = song.title;

  const prevEl = document.createElement("div");
  prevEl.className = "bd-ghost bd-prev";
  const nextEl = document.createElement("div");
  nextEl.className = "bd-ghost bd-next";
  const hint = document.createElement("div");
  hint.className = "bd-hint";
  hint.textContent = "puxe para fechar o fole · clique para apertar";

  root.append(canvas, logo, card, prevEl, nextEl, hint);
  world.appendChild(root);

  const transport = mountTransport({
    root,
    controls,
    track,
    song,
    variant: "corner",
    theme: {
      ink: "#3A2416",
      dim: "rgba(58,36,22,.58)",
      accent: CORAL,
      accent2: INDIGO,
      bg: "rgba(247,238,220,.9)",
      border: "rgba(58,36,22,.24)",
      font: '"JetBrains Mono", ui-monospace, monospace',
    },
  });
  scope.add(() => transport.dispose());

  let width = w;
  let height = h;
  let ratio = dpr;

  /* --------------------------------------------------------------- lyrics */
  const cues = (() => {
    const src = track.lyricsMode === "synced" ? track.lyrics || [] : [];
    const out = [];
    for (const c of src) {
      const text = (c.text || "").trim();
      if (!text) continue;
      if (out.length && Math.abs(out[out.length - 1].t - c.t) < 0.3) continue;
      out.push({ t: c.t, text });
    }
    return out;
  })();
  const plain = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];

  function lineAt(t) {
    if (cues.length) {
      let idx = -1;
      for (let i = 0; i < cues.length; i++) {
        if (cues[i].t <= t + 0.12) idx = i;
        else break;
      }
      return {
        idx,
        text: idx >= 0 ? cues[idx].text : "",
        start: idx >= 0 ? cues[idx].t : 0,
        prev: idx > 0 ? cues[idx - 1].text : "",
        next: idx + 1 < cues.length ? cues[idx + 1].text : "",
        prevT: idx > 0 ? cues[idx - 1].t : 0,
        nextT: idx + 1 < cues.length ? cues[idx + 1].t : 0,
      };
    }
    if (plain.length) {
      const d = Math.max(1, track.duration || 223);
      const idx = Math.min(plain.length - 1, Math.floor((t / d) * plain.length));
      const at = (i) => (i / plain.length) * d;
      return {
        idx,
        text: plain[idx],
        start: at(idx),
        prev: idx > 0 ? plain[idx - 1] : "",
        next: idx + 1 < plain.length ? plain[idx + 1] : "",
        prevT: at(Math.max(0, idx - 1)),
        nextT: at(idx + 1),
      };
    }
    return { idx: -1, text: "", start: 0, prev: "", next: "", prevT: 0, nextT: 0 };
  }

  prevEl.addEventListener("click", () => {
    const l = lineAt(perfNow);
    controls.seek(Math.max(0, l.prevT + 0.03));
  });
  nextEl.addEventListener("click", () => {
    const l = lineAt(perfNow);
    controls.seek(Math.max(0, l.nextT + 0.03));
  });

  /* --------------------------------------------------------------- pointer */
  const drag = { active: false, sx: 0, sy: 0, sx0: 0, sy0: 0, pull: 0 };
  const pointer = makePointer(root, {
    onDown: () => {
      drag.active = true;
      drag.sx = pointer.state.x;
      drag.sy = pointer.state.y;
      drag.sx0 = 1e9;
      drag.sy0 = 1e9;
      root.classList.add("is-squeezing");
    },
    onUp: (st, e, moved) => {
      drag.active = false;
      root.classList.remove("is-squeezing");
      if (moved < 10) {
        squeezeImpulse = 1;
        puff(st.x, st.y);
      }
    },
    onLeave: () => {
      drag.active = false;
      root.classList.remove("is-squeezing");
    },
  });
  scope.add(() => pointer.dispose());

  let perfNow = 0;
  let squeezeImpulse = 0;
  let hoverKey = -1;

  /* -------------------------------------------------------------- geometry */
  const L = {};
  const pearls = [];
  let pleatBase = null;
  let pleatShade = null;
  let grilleLeft = null;
  let grilleRight = null;
  let room = null;

  function computeLayout() {
    const W = width;
    const H = height;
    const sc = clamp(H / 720, 0.6, 1.7);
    L.sc = sc;
    L.cx = W * 0.5;
    L.frontTop = H * 0.4;
    L.frontBot = H * 0.865;
    L.boardW = clamp(W * 0.152, 130, 210);
    L.bellowsW = clamp(W * 0.4, 240, 560);
    L.depth = 26 * sc;
    L.rot = -0.026;
    L.floorY = H * 0.61;

    // the bellows fold spacing
    L.pleatPx = 20 * sc;
    // lyric print area on the folds
    L.printW = L.bellowsW * 0.9;
    L.printMax = clamp(H * 0.052, 20, 40);

    // pearl buttons
    pearls.length = 0;
    const btnR = 8.4 * sc;
    const bx0 = L.cx + L.bellowsW * 0.5 + L.boardW * 0.16;
    const by0 = L.frontTop + (L.frontBot - L.frontTop) * 0.46;
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 8; i++) {
        const off = (r % 2) * 0.5;
        pearls.push({
          side: 1,
          x: bx0 + i * 19.5 * sc + off * 9 * sc,
          y: by0 + r * 21 * sc,
          r: btnR,
          row: r,
          col: i,
        });
      }
    }
    const lx0 = L.cx - L.bellowsW * 0.5 - L.boardW * 0.84;
    const ly0 = L.frontTop + (L.frontBot - L.frontTop) * 0.4;
    for (let r = 0; r < 5; r++) {
      for (let i = 0; i < 6; i++) {
        pearls.push({
          side: 0,
          x: lx0 + i * 16.5 * sc + (r % 2) * 8 * sc,
          y: ly0 + r * 18 * sc,
          r: btnR * 0.86,
          row: r,
          col: i,
        });
      }
    }

    pleatBase = null;
    pleatShade = null;
    grilleLeft = null;
    grilleRight = null;
  }
  computeLayout();

  function boardGeom(side, sq) {
    const half = (L.bellowsW * (1 - 0.24 * sq)) * 0.5;
    if (side === 0) {
      const x = L.cx - half - L.boardW;
      return { x, y: L.frontTop, w: L.boardW, h: L.frontBot - L.frontTop, d: L.depth };
    }
    const x = L.cx + half;
    return { x, y: L.frontTop, w: L.boardW, h: L.frontBot - L.frontTop, d: L.depth };
  }

  /* ------------------------------------------------------------ baked room */
  function buildRoom() {
    const c = document.createElement("canvas");
    c.width = Math.max(2, Math.floor(width * ratio));
    c.height = Math.max(2, Math.floor(height * ratio));
    const g = c.getContext("2d");
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const W = width;
    const H = height;
    const sc = L.sc;

    // plaster wall
    const wall = g.createLinearGradient(0, 0, 0, L.floorY);
    wall.addColorStop(0, "#9C6A3C");
    wall.addColorStop(0.28, "#B98452");
    wall.addColorStop(0.66, "#C9965F");
    wall.addColorStop(1, "#D3A268");
    g.fillStyle = wall;
    g.fillRect(0, 0, W, L.floorY + 2);

    // wallpaper stripes
    for (let x = -20; x < W + 20; x += 58 * sc) {
      g.fillStyle = "rgba(255,238,204,.055)";
      g.fillRect(x, 0, 22 * sc, L.floorY);
      g.fillStyle = "rgba(74,44,20,.05)";
      g.fillRect(x + 30 * sc, 0, 5 * sc, L.floorY);
    }

    // warm lamp pool behind the instrument
    const pool = g.createRadialGradient(W * 0.74, H * 0.1, 20, W * 0.74, H * 0.1, H * 0.95);
    pool.addColorStop(0, "rgba(255,226,158,.5)");
    pool.addColorStop(0.4, "rgba(255,206,132,.16)");
    pool.addColorStop(1, "rgba(255,206,132,0)");
    g.fillStyle = pool;
    g.fillRect(0, 0, W, H);

    // framed sheet music on the wall
    const fx = W * 0.4;
    const fy = H * 0.075;
    const fw = Math.min(W * 0.19, 250);
    const fh = fw * 0.72;
    g.save();
    g.translate(fx + fw * 0.5, fy + fh * 0.5);
    g.rotate(-0.012);
    g.fillStyle = "rgba(60,34,16,.28)";
    g.fillRect(-fw * 0.5 + 7, -fh * 0.5 + 10, fw, fh);
    g.fillStyle = "#6A4322";
    g.fillRect(-fw * 0.5, -fh * 0.5, fw, fh);
    g.fillStyle = "#F4E6CC";
    g.fillRect(-fw * 0.5 + 8 * sc, -fh * 0.5 + 8 * sc, fw - 16 * sc, fh - 16 * sc);
    // staves
    g.strokeStyle = "rgba(74,46,22,.4)";
    g.lineWidth = 0.9;
    for (let s = 0; s < 4; s++) {
      const sy = -fh * 0.5 + 26 * sc + s * 22 * sc;
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.moveTo(-fw * 0.5 + 18 * sc, sy + k * 3.4 * sc);
        g.lineTo(fw * 0.5 - 18 * sc, sy + k * 3.4 * sc);
        g.stroke();
      }
      for (let k = 0; k < 7; k++) {
        const nx = -fw * 0.5 + 30 * sc + k * (fw - 60 * sc) * 0.15;
        g.fillStyle = "rgba(58,34,16,.66)";
        g.beginPath();
        g.ellipse(nx, sy + 6 * sc + (k % 3) * 3.4 * sc, 3.6 * sc, 2.6 * sc, -0.4, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "rgba(58,34,16,.6)";
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(nx + 3.4 * sc, sy + 6 * sc + (k % 3) * 3.4 * sc);
        g.lineTo(nx + 3.4 * sc, sy + 6 * sc + (k % 3) * 3.4 * sc - 15 * sc);
        g.stroke();
      }
    }
    g.restore();

    // pendant lamp
    const lampX = W * 0.815;
    const lampY = H * 0.055;
    const shadeW = 96 * sc;
    const shadeH = 54 * sc;
    g.strokeStyle = "rgba(38,22,10,.8)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(lampX, 0);
    g.lineTo(lampX, lampY - shadeH * 0.55);
    g.stroke();
    g.fillStyle = "#3C2210";
    g.beginPath();
    g.ellipse(lampX, lampY - shadeH * 0.5, shadeW * 0.2, shadeH * 0.12, 0, 0, Math.PI * 2);
    g.fill();
    // enamel shade
    const shade = g.createLinearGradient(lampX - shadeW * 0.5, lampY, lampX + shadeW * 0.5, lampY + shadeH);
    shade.addColorStop(0, "#3E2A16");
    shade.addColorStop(0.45, "#6B4A26");
    shade.addColorStop(1, "#2E1E10");
    g.fillStyle = shade;
    g.beginPath();
    g.moveTo(lampX - shadeW * 0.16, lampY - shadeH * 0.5);
    g.lineTo(lampX + shadeW * 0.16, lampY - shadeH * 0.5);
    g.lineTo(lampX + shadeW * 0.5, lampY + shadeH * 0.5);
    g.quadraticCurveTo(lampX, lampY + shadeH * 0.72, lampX - shadeW * 0.5, lampY + shadeH * 0.5);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(246,223,158,.4)";
    g.lineWidth = 1.4;
    g.stroke();

    // chair rail + baseboard
    g.fillStyle = "rgba(80,48,22,.55)";
    g.fillRect(0, L.floorY - 12 * sc, W, 12 * sc);
    g.fillStyle = "rgba(255,226,178,.16)";
    g.fillRect(0, L.floorY - 12 * sc, W, 2);
    g.fillStyle = "rgba(58,34,16,.32)";
    g.fillRect(0, L.floorY + 2 * sc, W, 8 * sc);

    // wooden floor, planks converging slightly
    const floorGrad = g.createLinearGradient(0, L.floorY, 0, H);
    floorGrad.addColorStop(0, "#8A5B30");
    floorGrad.addColorStop(0.4, "#9E6B39");
    floorGrad.addColorStop(1, "#7A4A26");
    g.fillStyle = floorGrad;
    g.fillRect(0, L.floorY + 10 * sc, W, H - L.floorY);
    const plankW = W / 9;
    for (let i = 0; i <= 9; i++) {
      const x0 = i * plankW;
      g.strokeStyle = "rgba(48,26,12,.34)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x0, L.floorY + 10 * sc);
      g.lineTo(x0 - plankW * 0.16, H);
      g.stroke();
      // grain
      g.strokeStyle = "rgba(58,32,14,.16)";
      g.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        const gx = x0 + plankW * (0.2 + k * 0.2);
        g.beginPath();
        g.moveTo(gx, L.floorY + 14 * sc);
        g.bezierCurveTo(gx + 6, (L.floorY + H) * 0.5, gx - 8, H * 0.9, gx - 16, H);
        g.stroke();
      }
    }
    // floor light pool from the lamp
    const fl = g.createRadialGradient(W * 0.74, H * 0.66, 20, W * 0.74, H * 0.66, H * 0.7);
    fl.addColorStop(0, "rgba(255,219,150,.34)");
    fl.addColorStop(0.5, "rgba(255,206,128,.1)");
    fl.addColorStop(1, "rgba(255,206,128,0)");
    g.fillStyle = fl;
    g.fillRect(0, L.floorY, W, H - L.floorY);

    // sheet music scattered on the floor
    const sheets = [
      { x: W * 0.13, y: H * 0.95, w: W * 0.15, rot: -0.28 },
      { x: W * 0.245, y: H * 0.99, w: W * 0.12, rot: 0.16 },
      { x: W * 0.86, y: H * 0.93, w: W * 0.14, rot: 0.22 },
      { x: W * 0.7, y: H * 1.0, w: W * 0.11, rot: -0.14 },
    ];
    for (const s of sheets) {
      g.save();
      g.translate(s.x, s.y);
      g.rotate(s.rot);
      const sw = s.w;
      const sh = sw * 0.66;
      g.fillStyle = "rgba(40,22,10,.28)";
      g.fillRect(-sw * 0.5 + 5, -sh * 0.5 + 6, sw, sh);
      g.fillStyle = "#F6EBD6";
      g.fillRect(-sw * 0.5, -sh * 0.5, sw, sh);
      g.strokeStyle = "rgba(74,46,22,.3)";
      g.lineWidth = 0.9;
      for (let k = 0; k < 4; k++) {
        const sy = -sh * 0.34 + k * sh * 0.19;
        for (let j = 0; j < 5; j++) {
          g.beginPath();
          g.moveTo(-sw * 0.4, sy + j * 1.5);
          g.lineTo(sw * 0.4, sy + j * 1.5);
          g.stroke();
        }
        for (let j = 0; j < 5; j++) {
          g.fillStyle = "rgba(58,34,16,.55)";
          g.beginPath();
          g.ellipse(-sw * 0.3 + j * sw * 0.14, sy + 2.4 + (j % 2) * 1.6, 1.9, 1.4, -0.4, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.fillStyle = "rgba(58,34,16,.4)";
      g.font = `${Math.max(5, sw * 0.028)}px "Fraunces", serif`;
      g.fillText("xote", -sw * 0.36, -sh * 0.4);
      g.restore();
    }

    // wall grain
    const tile = document.createElement("canvas");
    tile.width = tile.height = 128;
    const tg = tile.getContext("2d");
    const img = tg.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 130 + Math.random() * 110;
      img.data[i] = v;
      img.data[i + 1] = v * 0.9;
      img.data[i + 2] = v * 0.72;
      img.data[i + 3] = 16 + Math.random() * 22;
    }
    tg.putImageData(img, 0, 0);
    g.save();
    g.globalAlpha = 0.5;
    g.fillStyle = g.createPattern(tile, "repeat");
    g.fillRect(0, 0, W, H);
    g.restore();

    room = c;
  }
  buildRoom();

  /* -------------------------------------------------------------- particles */
  let motes = [];
  function seedMotes() {
    motes = Array.from({ length: 54 }, (_, i) => ({
      x: seeded(i * 3.3),
      y: seeded(i * 7.7),
      r: 0.6 + seeded(i * 2.2) * 1.8,
      sp: 4 + seeded(i * 5.5) * 14,
      ph: seeded(i * 9.9) * 6.28,
    }));
  }
  seedMotes();

  let puffs = [];
  function puff(x, y) {
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.6;
      puffs.push({
        x: x + (Math.random() - 0.5) * 60,
        y: y + (Math.random() - 0.5) * 30,
        vx: Math.cos(a) * (20 + Math.random() * 90),
        vy: Math.sin(a) * (16 + Math.random() * 60),
        r: 1.4 + Math.random() * 3.4,
        age: 0,
        life: 1.2 + Math.random() * 1.1,
      });
    }
  }

  let blips = [];

  /* ------------------------------------------------------------- accordion */
  function woodFace(g, b, tall) {
    const grad = g.createLinearGradient(b.x, b.y, b.x + b.w * 0.7, b.y + b.h);
    grad.addColorStop(0, "#7A4429");
    grad.addColorStop(0.18, "#8F5732");
    grad.addColorStop(0.55, "#6B3A22");
    grad.addColorStop(0.86, "#4E2816");
    grad.addColorStop(1, "#381B0E");
    g.fillStyle = grad;
    rr(g, b.x, b.y, b.w, b.h, 9);
    g.fill();
    // grain
    g.save();
    rr(g, b.x, b.y, b.w, b.h, 9);
    g.clip();
    g.strokeStyle = "rgba(34,16,6,.22)";
    for (let i = 0; i < 9; i++) {
      const gx = b.x + (i / 9) * b.w + Math.sin(i * 2.1) * 5;
      g.lineWidth = 1 + seeded(i * 3.7) * 1.4;
      g.beginPath();
      g.moveTo(gx, b.y);
      g.bezierCurveTo(gx + 8, b.y + b.h * 0.35, gx - 9, b.y + b.h * 0.7, gx + 4, b.y + b.h);
      g.stroke();
    }
    // warm sheen from the lamp side
    const sheen = g.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h * 0.6);
    sheen.addColorStop(0, "rgba(255,214,150,0)");
    sheen.addColorStop(0.72, "rgba(255,214,150,.13)");
    sheen.addColorStop(1, "rgba(255,226,174,.24)");
    g.fillStyle = sheen;
    g.fillRect(b.x, b.y, b.w, b.h);
    g.restore();
    // bevel
    g.strokeStyle = "rgba(255,206,146,.34)";
    g.lineWidth = 1.6;
    rr(g, b.x + 1, b.y + 1, b.w - 2, b.h - 2, 8);
    g.stroke();
    g.strokeStyle = "rgba(24,10,4,.55)";
    g.lineWidth = 1.4;
    rr(g, b.x + 3.5, b.y + 3.5, b.w - 7, b.h - 7, 6);
    g.stroke();
    void tall;
  }

  function board3d(g, b, side) {
    const dx = b.d * 0.45;
    const dy = -b.d;
    // top face
    const topGrad = g.createLinearGradient(b.x, b.y, b.x + b.w, b.y + dy);
    topGrad.addColorStop(0, "#A9713F");
    topGrad.addColorStop(0.5, "#C08A52");
    topGrad.addColorStop(1, "#D6A169");
    poly(g, [
      [b.x, b.y],
      [b.x + b.w, b.y],
      [b.x + b.w + dx, b.y + dy],
      [b.x + dx, b.y + dy],
    ]);
    g.fillStyle = topGrad;
    g.fill();
    g.strokeStyle = "rgba(24,10,4,.4)";
    g.lineWidth = 1;
    g.stroke();
    // side face (outer edge)
    const sx = side === 1 ? b.x + b.w : b.x;
    const sideGrad = g.createLinearGradient(sx, b.y, sx + (side === 1 ? dx : -dx), b.y + b.h);
    sideGrad.addColorStop(0, "#4B2513");
    sideGrad.addColorStop(1, "#6C3A20");
    poly(g, [
      [sx, b.y],
      [sx + (side === 1 ? dx : -dx), b.y + dy],
      [sx + (side === 1 ? dx : -dx), b.y + b.h + dy],
      [sx, b.y + b.h],
    ]);
    g.fillStyle = sideGrad;
    g.fill();
    g.strokeStyle = "rgba(20,8,2,.5)";
    g.lineWidth = 1;
    g.stroke();
    woodFace(g, b);
    // metal corner protectors
    const corner = (cx, cy, flipX, flipY) => {
      g.save();
      g.translate(cx, cy);
      g.scale(flipX, flipY);
      g.fillStyle = BRASS;
      poly(g, [
        [0, 0],
        [26, 0],
        [26, 8],
        [8, 8],
        [8, 26],
        [0, 26],
      ]);
      g.fill();
      g.strokeStyle = "rgba(60,36,10,.5)";
      g.lineWidth = 1;
      g.stroke();
      g.fillStyle = "#5B3B12";
      g.beginPath();
      g.arc(13, 13, 2.6, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    const pad = 4;
    corner(b.x + pad, b.y + pad, 1, 1);
    corner(b.x + b.w - pad, b.y + pad, -1, 1);
    corner(b.x + pad, b.y + b.h - pad, 1, -1);
    corner(b.x + b.w - pad, b.y + b.h - pad, -1, -1);
  }

  function drawBellows(g, sq, t, snd, line) {
    const half = (L.bellowsW * (1 - 0.24 * sq)) * 0.5;
    const x0 = L.cx - half;
    const x1 = L.cx + half;
    const y0 = L.frontTop + 4;
    const y1 = L.frontBot - 4;
    const bh = y1 - y0;
    const d = L.depth;
    const dx = d * 0.45;
    const dy = -d;

    const n = Math.max(9, Math.round((x1 - x0) / L.pleatPx));
    const ps = (x1 - x0) / n;

    // top face: the folds seen from above as a zigzag
    for (let i = 0; i < n; i++) {
      const xa = x0 + i * ps;
      const xb = xa + ps;
      g.fillStyle = i % 2 === 0 ? "#E4C795" : "#B8965F";
      poly(g, [
        [xa, y0],
        [xb, y0],
        [xb + dx, y0 + dy],
        [xa + dx, y0 + dy],
      ]);
      g.fill();
      g.strokeStyle = "rgba(58,36,16,.22)";
      g.lineWidth = 0.8;
      g.stroke();
    }
    // top face shading, hot near the lamp
    const topShade = g.createLinearGradient(x0, y0 + dy, x1, y0);
    topShade.addColorStop(0, "rgba(40,20,6,.3)");
    topShade.addColorStop(0.55, "rgba(40,20,6,0)");
    topShade.addColorStop(1, "rgba(255,226,168,.22)");
    g.fillStyle = topShade;
    poly(g, [
      [x0, y0],
      [x1, y0],
      [x1 + dx, y0 + dy],
      [x0 + dx, y0 + dy],
    ]);
    g.fill();

    if (!pleatBase || pleatBase.height !== Math.max(4, Math.ceil(bh)) || Math.abs(pleatBase.__bh - bh) > 0.6) {
      pleatBase = makePleat(bh, "base");
      pleatBase.__bh = bh;
      pleatShade = makePleat(bh, "shade");
    }

    // front face: pleated paper with the lyric printed on it
    for (let i = 0; i < n; i++) {
      g.drawImage(pleatBase, x0 + i * ps, y0, ps + 0.6, bh);
    }

    // ---- the printed lyric line, squeezed by the folds
    if (line.text) {
      const k = (x1 - x0) / L.bellowsW;
      const size = L.printMax;
      g.save();
      g.textAlign = "center";
      g.textBaseline = "middle";
      const cx = L.cx;
      const cy = (y0 + y1) * 0.5;
      g.translate(cx, cy);
      g.scale(k, 1);
      const maxW = L.printW / k - 34;
      const wrapped = wrapLine(g, line.text, maxW, size, 3);
      const totalH = wrapped.lines.length * wrapped.size * 1.16;
      g.fillStyle = `rgba(58,30,14,${0.62 + sq * 0.3})`;
      wrapped.lines.forEach((ln, i) => {
        const yy = (i - (wrapped.lines.length - 1) / 2) * wrapped.size * 1.16 + 1;
        g.fillText(ln, 0.6, yy);
        g.fillStyle = `rgba(58,30,14,${0.5 + sq * 0.34})`;
      });
      g.restore();
      void totalH;
    } else {
      // instrumental / intro: the folds carry the title pressed into the paper
      g.save();
      g.translate(L.cx, (y0 + y1) * 0.5);
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `italic 600 ${Math.round(L.printMax * 0.9)}px "Fraunces", serif`;
      g.fillStyle = "rgba(58,30,14,.4)";
      g.fillText("♪", 0, 0);
      g.restore();
    }

    // fold shadows over the print so the words sit inside the pleats
    for (let i = 0; i < n; i++) {
      g.globalAlpha = 0.72;
      g.drawImage(pleatShade, x0 + i * ps, y0, ps + 0.6, bh);
    }
    g.globalAlpha = 1;

    // top and bottom paper edges
    g.strokeStyle = "rgba(58,36,16,.4)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y0);
    g.moveTo(x0, y1);
    g.lineTo(x1, y1);
    g.stroke();
    // metal corner strips where the bellows meet the boards
    for (const [bx, dir] of [
      [x0, 1],
      [x1, -1],
    ]) {
      g.fillStyle = "#B8925A";
      g.fillRect(bx - (dir > 0 ? 0 : 5), y0, 5, bh);
      g.fillStyle = "rgba(255,238,200,.28)";
      g.fillRect(bx - (dir > 0 ? 0 : 5), y0, 1.6, bh);
      g.fillStyle = "rgba(40,20,6,.3)";
      g.fillRect(bx - (dir > 0 ? 4.4 : 4.4), y0, 1.2, bh);
    }
    // warm light wash across the folds
    const wash = g.createLinearGradient(x0, y0, x1, y0);
    wash.addColorStop(0, "rgba(40,20,6,.2)");
    wash.addColorStop(0.6, "rgba(255,232,180,0.04)");
    wash.addColorStop(1, "rgba(255,226,160,.16)");
    g.fillStyle = wash;
    g.fillRect(x0, y0, x1 - x0, bh);
    void t;
    void snd;
  }

  function wrapLine(g, text, maxW, size, maxLines) {
    for (let s = size; s >= Math.max(12, size * 0.5); s -= 1) {
      g.font = `italic 600 ${s.toFixed(1)}px "Fraunces", "Cormorant Garamond", serif`;
      const words = text.split(/\s+/);
      const lines = [];
      let cur = "";
      for (const wd of words) {
        const test = cur ? cur + " " + wd : wd;
        if (g.measureText(test).width <= maxW || !cur) cur = test;
        else {
          lines.push(cur);
          cur = wd;
        }
      }
      if (cur) lines.push(cur);
      if (lines.length <= maxLines) return { size: s, lines };
      if (s <= Math.max(12, size * 0.5)) return { size: s, lines: lines.slice(0, maxLines) };
    }
    return { size, lines: [text] };
  }

  function drawButtons(g, sq) {
    const pressed = hoverKey;
    pearls.forEach((p, i) => {
      const size = p.r * 4;
      const isHover = i === pressed;
      const press = isHover ? 1 : 0;
      g.save();
      // board-local shadow stays put; the button lifts or sinks
      g.translate(p.x, p.y + press * p.r * 0.3);
      g.globalAlpha = isHover ? 1 : 0.96;
      g.drawImage(pearlSprite(p.r), -size / 2, -size / 2, size, size);
      if (isHover) {
        g.globalAlpha = 0.55;
        g.fillStyle = "rgba(255,246,214,.9)";
        g.beginPath();
        g.arc(0, 0, p.r * 0.62, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
      }
      g.restore();
      void sq;
    });
  }

  const pearlCache = new Map();
  function pearlSprite(r) {
    const key = `r${r.toFixed(1)}`;
    if (!pearlCache.has(key)) pearlCache.set(key, makePearl(r));
    return pearlCache.get(key);
  }

  function drawStrap(g, b, side) {
    // leather hand strap across the board, stitched, with a buckle
    const x = side === 1 ? b.x + b.w * 0.5 : b.x + b.w * 0.32;
    const y0 = b.y + b.h * 0.1;
    const y1 = b.y + b.h * 0.94;
    const wdt = 22 * L.sc;
    g.save();
    const grad = g.createLinearGradient(x - wdt, 0, x + wdt, 0);
    grad.addColorStop(0, CORAL_DEEP);
    grad.addColorStop(0.42, CORAL);
    grad.addColorStop(0.7, "#E0704C");
    grad.addColorStop(1, "#7E2414");
    g.fillStyle = grad;
    rr(g, x - wdt * 0.5, y0, wdt, y1 - y0, 5);
    g.fill();
    g.strokeStyle = "rgba(30,12,4,.5)";
    g.lineWidth = 1;
    g.stroke();
    // stitching
    g.strokeStyle = "rgba(255,226,190,.6)";
    g.lineWidth = 1.1;
    g.setLineDash([3, 4]);
    g.beginPath();
    g.moveTo(x - wdt * 0.32, y0 + 3);
    g.lineTo(x - wdt * 0.32, y1 - 3);
    g.moveTo(x + wdt * 0.32, y0 + 3);
    g.lineTo(x + wdt * 0.32, y1 - 3);
    g.stroke();
    g.setLineDash([]);
    // buckle
    g.fillStyle = BRASS;
    rr(g, x - wdt * 0.62, b.y + b.h * 0.52, wdt * 1.24, wdt * 0.7, 3);
    g.fill();
    g.strokeStyle = BRASS_DEEP;
    g.lineWidth = 1.2;
    g.stroke();
    g.fillStyle = "rgba(40,20,6,.45)";
    rr(g, x - wdt * 0.4, b.y + b.h * 0.52 + wdt * 0.2, wdt * 0.8, wdt * 0.3, 2);
    g.fill();
    // shoulder strap rising off the top edge
    if (side === 1) {
      g.strokeStyle = CORAL_DEEP;
      g.lineWidth = wdt * 0.9;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(b.x + b.w * 0.72, b.y + 6);
      g.quadraticCurveTo(b.x + b.w * 1.1, b.y - b.h * 0.2, b.x + b.w * 1.35, -height * 0.1);
      g.stroke();
      g.strokeStyle = "rgba(224,112,76,.7)";
      g.lineWidth = wdt * 0.36;
      g.beginPath();
      g.moveTo(b.x + b.w * 0.72, b.y + 6);
      g.quadraticCurveTo(b.x + b.w * 1.12, b.y - b.h * 0.24, b.x + b.w * 1.37, -height * 0.12);
      g.stroke();
    }
    g.restore();
  }

  function drawGrilles(g, bl, br) {
    const gw = bl.w * 0.74;
    const gh = bl.h * 0.2;
    if (!grilleLeft) grilleLeft = makeBrassGrille(gw, gh);
    g.drawImage(grilleLeft, bl.x + bl.w * 0.13, bl.y + bl.h * 0.07, gw, gh);
    const rw = br.w * 0.74;
    const rh = br.h * 0.2;
    if (!grilleRight) grilleRight = makeBrassGrille(rw, rh);
    g.drawImage(grilleRight, br.x + br.w * 0.13, br.y + br.h * 0.07, rw, rh);
    // brass edge highlight
    g.strokeStyle = "rgba(255,238,196,.4)";
    g.lineWidth = 1;
    g.strokeRect(bl.x + bl.w * 0.13 + 0.5, bl.y + bl.h * 0.07 + 0.5, gw - 1, gh - 1);
    g.strokeRect(br.x + br.w * 0.13 + 0.5, br.y + br.h * 0.07 + 0.5, rw - 1, rh - 1);
  }

  function drawNameplate(g, b, title) {
    const pw = b.w * 0.82;
    const ph = b.h * 0.11;
    const px = b.x + (b.w - pw) * 0.5;
    const py = b.y + b.h * 0.325;
    const grad = g.createLinearGradient(px, py, px + pw, py + ph);
    grad.addColorStop(0, "#F1D68F");
    grad.addColorStop(0.3, "#C9992F");
    grad.addColorStop(0.62, "#EFD48C");
    grad.addColorStop(1, "#9C6F1E");
    g.fillStyle = grad;
    rr(g, px, py, pw, ph, 3);
    g.fill();
    g.strokeStyle = "rgba(60,36,10,.55)";
    g.lineWidth = 1;
    g.stroke();
    g.save();
    g.beginPath();
    g.rect(px + 2, py + 2, pw - 4, ph - 4);
    g.clip();
    g.textAlign = "center";
    g.textBaseline = "middle";
    const fs = Math.min(ph * 0.42, pw * 0.13);
    g.font = `600 ${fs.toFixed(1)}px "Fraunces", serif`;
    g.fillStyle = "rgba(255,248,220,.6)";
    g.fillText(title.toUpperCase(), px + pw * 0.5 + 0.7, py + ph * 0.56 + 0.8);
    g.fillStyle = "rgba(52,32,8,.86)";
    g.fillText(title.toUpperCase(), px + pw * 0.5, py + ph * 0.56);
    g.restore();
  }

  function drawKeyBlips(g) {
    for (let i = blips.length - 1; i >= 0; i--) {
      const b = blips[i];
      b.age += 1 / 60;
      const k = b.age / b.life;
      if (k >= 1) {
        blips.splice(i, 1);
        continue;
      }
      g.save();
      g.globalAlpha = (1 - k) * 0.7;
      g.strokeStyle = "rgba(255,238,190,.9)";
      g.lineWidth = 2 * (1 - k) + 0.6;
      g.beginPath();
      g.arc(b.x, b.y, b.r + k * 26, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = "rgba(58,30,14,.5)";
      g.beginPath();
      g.arc(b.x, b.y, b.r + k * 16, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  }

  /* ------------------------------------------------------- hit-test helpers */
  function toLocal(x, y) {
    const cx = L.cx;
    const cy = (L.frontTop + L.frontBot) * 0.5;
    const a = -L.rot;
    const dx = x - cx;
    const dy = y - cy;
    return { x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
  }

  /* ---------------------------------------------------------------- frame */
  const tracker = makeBeatTracker(4);
  let sqSmooth = 0;
  let lastLineText = null;
  let lastLineStart = -1;
  let printFlash = 0;

  function draw(dt, t, snd, dur) {
    perfNow = t;
    pointer.update(dt);
    const g = fitCanvas(canvas, width, height, ratio);
    g.clearRect(0, 0, width, height);
    const trk = tracker.step(dt, t, snd);
    const sc = L.sc;
    const line = lineAt(t);

    if (line.text !== lastLineText) {
      lastLineText = line.text;
      lastLineStart = t;
      printFlash = 1;
      prevEl.textContent = line.prev || "";
      nextEl.textContent = line.next || "";
    }
    printFlash = Math.max(0, printFlash - dt * 1.6);

    /* --- how closed are the bellows? drag + beat + click impulse */
    let pull = 0;
    if (drag.active) {
      const cxp = L.cx;
      const cyp = (L.frontTop + L.frontBot) * 0.5;
      const dStart = Math.hypot(drag.sx - cxp, drag.sy - cyp);
      const dNow = Math.hypot(pointer.state.x - cxp, pointer.state.y - cyp);
      pull = clamp((dStart - dNow) / Math.max(60, dStart * 0.42), 0, 1);
      if (dNow < 40) pull = 1;
    }
    squeezeImpulse = Math.max(0, squeezeImpulse - dt * 3.2);
    const beatSq = snd.kick * 0.16 + snd.low * 0.1 + snd.beatPulse * 0.03;
    const goal = clamp(0.16 + pull * 0.84 + beatSq + squeezeImpulse * 0.8, 0, 1);
    sqSmooth += (goal - sqSmooth) * clamp(dt * (pull > 0.02 ? 9 : 5), 0, 1);

    /* --- room */
    g.drawImage(room, 0, 0, width, height);
    // lamp glow, breathing with the song
    const lampX = width * 0.815;
    const lampY = height * 0.135;
    const glowR = height * (0.5 + snd.rms * 0.06);
    const glow = g.createRadialGradient(lampX, lampY, 6, lampX, lampY, glowR);
    glow.addColorStop(0, `rgba(255,236,186,${0.5 + snd.rms * 0.14})`);
    glow.addColorStop(0.35, "rgba(255,214,140,.14)");
    glow.addColorStop(1, "rgba(255,214,140,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, width, height);
    // the bulb
    g.fillStyle = `rgba(255,246,206,${0.9})`;
    g.beginPath();
    g.arc(lampX, lampY + height * 0.028, 7 * sc, 0, Math.PI * 2);
    g.fill();

    /* --- cast shadow of the instrument on the floor */
    const halfB = (L.bellowsW * (1 - 0.24 * sqSmooth)) * 0.5;
    const wTot = halfB * 2 + L.boardW * 2;
    const shX = L.cx;
    const shY = L.frontBot + 12 * sc;
    for (let i = 3; i >= 1; i--) {
      g.fillStyle = `rgba(38,18,6,${0.1 + i * 0.05})`;
      g.beginPath();
      g.ellipse(shX, shY + i * 3 * sc, (wTot * 0.5) * (1 + i * 0.02), 16 * sc + i * 5 * sc, 0, 0, Math.PI * 2);
      g.fill();
    }

    /* --- the accordion */
    g.save();
    g.translate(L.cx, (L.frontTop + L.frontBot) * 0.5);
    g.rotate(L.rot);
    g.translate(-L.cx, -(L.frontTop + L.frontBot) * 0.5);

    const bl = boardGeom(0, sqSmooth);
    const br = boardGeom(1, sqSmooth);

    drawBellows(g, sqSmooth, t, snd, line);
    board3d(g, bl, 0);
    board3d(g, br, 1);
    drawGrilles(g, bl, br);
    drawNameplate(g, br, song.title);
    // little model text under the plate
    g.save();
    g.textAlign = "center";
    g.font = `${Math.max(6, 7.4 * sc)}px "JetBrains Mono", monospace`;
    g.fillStyle = "rgba(255,226,178,.55)";
    g.fillText(`${track.bpm || 150} BPM · 3 ROWS`, br.x + br.w * 0.5, br.y + br.h * 0.29);
    g.restore();

    /* --- hover a pearl button */
    const loc = toLocal(pointer.state.x, pointer.state.y);
    let found = -1;
    if (pointer.state.inside) {
      let best = 1e9;
      pearls.forEach((p, i) => {
        const dd = Math.hypot(loc.x - p.x, loc.y - p.y);
        if (dd < p.r * 1.7 && dd < best) {
          best = dd;
          found = i;
        }
      });
    }
    if (found !== hoverKey) {
      hoverKey = found;
      if (found >= 0) {
        const p = pearls[found];
        blips.push({ x: p.x, y: p.y, r: p.r * 1.2, age: 0, life: 0.55 });
      }
    }
    drawButtons(g, sqSmooth);

    // key-bed felt strip and shadow under the buttons
    g.fillStyle = "rgba(40,18,8,.5)";
    g.fillRect(br.x + br.w * 0.14, br.y + br.h * 0.42, br.w * 0.72, 2);
    drawStrap(g, bl, 0);
    drawStrap(g, br, 1);

    // squeeze flash on the fold edges
    const flash = clamp(printFlash * 0.7 + Math.abs(pull - 0) * 0.0, 0, 1);
    if (flash > 0.01) {
      g.fillStyle = `rgba(255,240,200,${0.1 * flash})`;
      g.fillRect(bl.x - 6, L.frontTop - 12, wTot + 12, L.frontBot - L.frontTop + 20);
    }
    g.restore();

    /* --- dust motes in the lamplight */
    g.save();
    for (const m of motes) {
      const mx = (m.x * width + Math.sin(t * 0.24 + m.ph) * 20 + t * m.sp * 0.5) % (width + 40) - 20;
      const my = ((m.y * height - t * m.sp * 0.3 + Math.sin(t * 0.4 + m.ph) * 12) % (height + 60) + height + 60) % (height + 60) - 10;
      const d = Math.hypot(mx - lampX, my - lampY) / Math.max(1, height);
      g.globalAlpha = clamp(0.4 - d * 0.38, 0, 0.42) * (0.6 + snd.rms * 0.6);
      g.fillStyle = "#FFF1CE";
      g.beginPath();
      g.arc(mx, my, m.r * (1 + snd.rms * 0.3), 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    /* --- dust puffs from the squeeze */
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt;
      if (p.age >= p.life) {
        puffs.splice(i, 1);
        continue;
      }
      p.vy += 26 * dt;
      p.vx *= Math.exp(-dt * 1.4);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = 1 - p.age / p.life;
      g.save();
      g.globalAlpha = k * 0.5;
      g.fillStyle = "#F7E7C4";
      g.beginPath();
      g.arc(p.x, p.y, p.r * (1 + (1 - k) * 1.6), 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    /* --- blips above the pressed keys */
    drawKeyBlips(g);

    /* --- grade */
    const vg = g.createRadialGradient(width * 0.5, height * 0.46, Math.min(width, height) * 0.36, width * 0.5, height * 0.5, Math.max(width, height) * 0.84);
    vg.addColorStop(0, "rgba(40,20,8,0)");
    vg.addColorStop(1, "rgba(40,20,8,.42)");
    g.fillStyle = vg;
    g.fillRect(0, 0, width, height);
    drawGrain(g, width, height, t, 0.06, 150);
    // warm print toning
    g.save();
    g.globalCompositeOperation = "overlay";
    g.globalAlpha = 0.08;
    g.fillStyle = "#F7C978";
    g.fillRect(0, 0, width, height);
    g.restore();

    transport.update(t, dur);
    void trk;
    void lastLineStart;
  }

  return {
    onClockStatus(label, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr || ratio;
      computeLayout();
      buildRoom();
      pearlCache.clear();
      lastLineText = null;
    },
    draw(dt, t, snd, dur) {
      try {
        draw(dt, t, snd, dur);
      } catch (err) {
        console.error("bicho-de-pe frame:", err);
      }
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
