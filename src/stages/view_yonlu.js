// Album World: Yonlu — "Estrela, Estrela :'(" · #24 (single, 303 s, DIY bedroom tapes)
//
// Concept: O QUARTO — a 2.5D isometric cutaway of a teenager's bedroom, drawn in
// canvas with true stacking and occlusion, so it reads as a dollhouse rather than a
// flat diagram. The palette is lifted from the sleeve: cream ground, periwinkle
// lettering, one burnt-orange tiger blanket, black ink line. Two lights meet in the
// room and never quite agree — the warm lamp on the desk and the cold window on the
// right wall, with a single star over the rooftops.
//
// Lyrics are handwriting on the notebook page that lies in the foreground of the
// desk, and the line you are hearing is being written right now by a pen that tracks
// the wet ink.
//
// Interaction: click the cassette deck to jump ±15 s (the spools race, the tape
// jitters in the tray) · hover the lamp to brighten the room · drag to swing the
// cutaway open and show how deep the room really is.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, drawGrain, mountTransport } from "./album_kit.js";

const STYLE_ID = "style-view-yonlu-v1";

// sleeve palette
const CREAM = "#F4EFDF";
const CREAM_DEEP = "#E6DCC2";
const WALL = "#E9DCC0";
const WALL_DARK = "#CFBB97";
const FLOOR = "#C79A6E";
const FLOOR_DARK = "#A87B54";
const WOOD = "#A9713F";
const WOOD_DARK = "#7E4F2A";
const ORANGE = "#C4652A";
const ORANGE_DEEP = "#A24E1E";
const BLUE = "#7FA9C6";
const BLUE_DEEP = "#3E5B78";
const NIGHT = "#26364C";
const INK = "#2A211B";
const OLIVE = "#9B9A6B";
const LAMP = "#FFC98A";

/* ------------------------------------------------------------------ style */

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .yo-world { position:absolute; inset:0; overflow:hidden; background:${CREAM};
      color:${INK}; user-select:none; cursor:grab; font-family:"Bricolage Grotesque", sans-serif; }
    .yo-world.is-drag { cursor:grabbing; }
    .yo-cv { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:1; }
    .yo-grain { z-index:2; pointer-events:none; }

    .yo-mast { position:absolute; z-index:5; pointer-events:none; }
    .yo-mast .band { font-family:"Bricolage Grotesque", sans-serif; font-weight:800;
      font-size:clamp(17px,1.9vw,26px); letter-spacing:.14em; text-transform:lowercase;
      color:${BLUE}; line-height:1; }
    .yo-mast .sub { font-family:"JetBrains Mono", ui-monospace, monospace; font-size:9px;
      letter-spacing:.26em; text-transform:uppercase; color:rgba(42,33,27,.5); margin-top:5px; }

    /* the notebook page: foreground paper on the desk */
    .yo-note { position:absolute; z-index:6; background:${CREAM};
      padding:22px 26px 26px 34px; box-shadow:0 18px 34px -14px rgba(60,42,28,.45),
      0 2px 0 rgba(255,255,255,.6) inset; transform-origin:50% 50%;
      clip-path:polygon(0 0.6%, 100% 0, 99.6% 97%, 0.4% 100%); }
    .yo-note::before { content:""; position:absolute; inset:0; pointer-events:none;
      background:repeating-linear-gradient(to bottom, transparent 0 27px, rgba(84,110,132,.2) 27px 28px);
      background-position:0 26px; }
    .yo-note::after { content:""; position:absolute; left:26px; top:0; bottom:0; width:1.5px;
      background:rgba(176,84,84,.32); }
    .yo-note-head { position:relative; display:flex; align-items:baseline; gap:9px; padding-bottom:9px; }
    .yo-note-head b { font-family:"Bricolage Grotesque", sans-serif; font-weight:800;
      font-size:clamp(15px,1.5vw,20px); letter-spacing:.01em; color:${INK}; }
    .yo-note-head .num { font-family:"JetBrains Mono", monospace; font-size:9.5px; letter-spacing:.16em;
      color:${ORANGE}; }
    .yo-note-head .meta { margin-left:auto; font-family:"JetBrains Mono", monospace; font-size:8.5px;
      letter-spacing:.14em; text-transform:uppercase; color:rgba(42,33,27,.42); }
    .yo-tape { position:absolute; left:50%; top:-11px; width:96px; height:24px; margin-left:-48px;
      background:rgba(226,208,168,.72); transform:rotate(-2.5deg);
      box-shadow:0 1px 3px rgba(60,42,28,.18); pointer-events:none; z-index:2; }

    .yo-lines { position:relative; display:flex; flex-direction:column; }
    .yo-row { position:relative; font-family:"Caveat", cursive; line-height:1;
      padding:5px 0 4px; cursor:pointer; white-space:pre; }
    .yo-row .pencil { display:inline-block; color:rgba(42,33,27,.22); }
    .yo-row .write { position:absolute; left:0; top:5px; color:${INK};
      clip-path:inset(0 100% 0 0); }
    .yo-row.now .pencil { color:rgba(42,33,27,.14); }
    .yo-row.past .pencil { color:rgba(42,33,27,.4); }
    .yo-row.past .write { clip-path:none; color:rgba(42,33,27,.52); }
    .yo-row.next .pencil { color:rgba(42,33,27,.2); }
    .yo-row:hover .pencil { color:rgba(42,33,27,.55); }
    .yo-pen { position:absolute; left:0; top:0; width:34px; height:78px; pointer-events:none;
      transform-origin:6px 72px; will-change:transform; }
    .yo-pen canvas { display:block; width:34px; height:78px; }

    .yo-hint { position:absolute; z-index:4; font-family:"JetBrains Mono", monospace;
      font-size:8.5px; letter-spacing:.18em; text-transform:uppercase;
      color:rgba(42,33,27,.4); pointer-events:none; }
    .yo-deck-tip { position:absolute; z-index:4; font-family:"JetBrains Mono", monospace;
      font-size:8.5px; letter-spacing:.14em; text-transform:uppercase; color:${ORANGE_DEEP};
      pointer-events:none; opacity:0; transition:opacity .2s ease; white-space:nowrap; }
    .yo-deck-tip.show { opacity:1; }
  `
  );
}

/* --------------------------------------------------------------- utilities */

function hx(h) {
  const s = String(h).replace("#", "").trim();
  if (s.startsWith("rgb")) {
    const m = s.match(/(\d+)\D+(\d+)\D+(\d+)/);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
  }
  const n = parseInt(s.length === 3 ? s.split("").map((c) => c + c).join("") : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(hex, k) {
  const [r, g, b] = hx(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function mixHex(a, b, t) {
  const A = hx(a);
  const B = hx(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`;
}
function rgba(hex, a) {
  const [r, g, b] = hx(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/* ------------------------------------------------------------------ world */

export function mount({ world, track, song, controls, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "yo-world";

  const scene = document.createElement("canvas");
  scene.className = "yo-cv";
  const grain = document.createElement("canvas");
  grain.className = "yo-cv yo-grain";

  const mast = document.createElement("div");
  mast.className = "yo-mast";
  mast.innerHTML = `<div class="band"></div><div class="sub"></div>`;
  mast.querySelector(".band").textContent = (song.artist || "yonlu").toLowerCase();
  mast.querySelector(".sub").textContent = `${song.title || ""} · #${String(song.rank).padStart(2, "0")} · ${song.scrobbles || 0}× · ${track.bpm || 80} bpm`;

  const note = document.createElement("div");
  note.className = "yo-note";
  const ytHref = controls.ytUrl?.(track, song) || "#";
  note.innerHTML = `
    <div class="yo-tape"></div>
    <div class="yo-note-head">
      <span class="num">#${String(song.rank).padStart(2, "0")}</span>
      <b>${escapeHtml(song.title || "estrela, estrela")}</b>
      <span class="meta">${escapeHtml(song.artist || "yonlu")} · ${fmtDur(track.duration || 180)}</span>
    </div>
    <div class="yo-lines"></div>
  `;
  const linesEl = note.querySelector(".yo-lines");

  const pen = document.createElement("div");
  pen.className = "yo-pen";
  const penCv = document.createElement("canvas");
  penCv.width = 68;
  penCv.height = 156;
  pen.appendChild(penCv);
  linesEl.appendChild(pen);

  const hint = document.createElement("div");
  hint.className = "yo-hint";
  hint.textContent = "arraste: abrir o corte · lampada: luz · fita: ±15 s";

  const tip = document.createElement("div");
  tip.className = "yo-deck-tip";
  tip.textContent = "◀ −15 s     +15 s ▶";

  root.append(scene, grain, mast, note, hint, tip);
  world.appendChild(root);

  const ctx = scene.getContext("2d");
  const gctx = grain.getContext("2d");
  let width = w;
  let height = h;
  let ratio = dpr;

  /* ---------------------------------------------------------- pen sprite */
  (function drawPen() {
    const c = penCv.getContext("2d");
    const s = 2;
    c.setTransform(s, 0, 0, s, 0, 0);
    c.clearRect(0, 0, 34, 78);
    // barrel
    c.save();
    c.translate(6, 72);
    c.rotate(-0.42);
    c.fillStyle = "#2C2622";
    c.beginPath();
    c.moveTo(-3.4, 0);
    c.lineTo(3.4, 0);
    c.lineTo(3.4, -52);
    c.lineTo(-3.4, -52);
    c.closePath();
    c.fill();
    c.fillStyle = "#4A423B";
    c.fillRect(-1.2, -52, 1.1, 48);
    // clip
    c.fillStyle = "#B0563A";
    c.fillRect(2.6, -50, 1.8, 16);
    // nib
    c.fillStyle = "#1C1815";
    c.beginPath();
    c.moveTo(-3.2, 0);
    c.lineTo(3.2, 0);
    c.lineTo(2.2, 6.4);
    c.lineTo(0, 12);
    c.lineTo(-2.2, 6.4);
    c.closePath();
    c.fill();
    c.fillStyle = "#6E6660";
    c.fillRect(-0.7, 1.4, 1.4, 8);
    c.restore();
  })();

  /* --------------------------------------------------------------- layout */
  let L = null;
  function computeLayout() {
    const pad = Math.max(18, Math.min(40, width * 0.026));
    const noteW = Math.min(472, width * 0.375);
    const noteX = Math.round(width - pad - noteW);
    const noteY = Math.round(height * 0.115);
    const noteH = Math.round(Math.min(height * 0.72, height - noteY - 96));
    // room fits the space left of the notebook
    const roomW = Math.max(320, noteX - pad - 12);
    const roomH = Math.max(280, height - 84);
    const Rw = 6;
    const Rd = 5.4;
    const Rh = 3.15;
    const spanX = (Rw + Rd) * 0.866;
    const spanY = (Rw + Rd) * 0.5 + Rh;
    const S = Math.min(roomW / spanX, roomH / spanY);
    L = {
      pad, noteW, noteX, noteY, noteH,
      Rw, Rd, Rh, S,
      cx: (Rw - Rd) * 0.866,
      ox: Math.round(pad + roomW / 2 - ((Rw * 0.866 + -Rd * 0.866) / 2)),
      oy: Math.round(height - 42 - (Rw + Rd) * 0.5 * S),
      roomW, roomH,
    };
    note.style.left = `${noteX}px`;
    note.style.top = `${noteY}px`;
    note.style.width = `${noteW}px`;
    note.style.height = `${noteH}px`;
    note.style.transform = "perspective(1400px) rotateX(11deg) rotateZ(-1.8deg)";
    mast.style.left = `${pad + 6}px`;
    mast.style.top = `${pad + 2}px`;
    hint.style.left = `${pad + 6}px`;
    hint.style.top = `${height - 72}px`;
    penX = -1;
  }

  /* ------------------------------------------------------------ projection */
  let sway = 0;      // −1 … 1, driven by dragging
  let swayGoal = 0;
  let lampHover = 0;
  let lampGoal = 0;
  let boom = 0;      // tape transport burst after a ±15 s jump
  let boomDir = 1;
  let spool = 0;

  function P(x, y, z) {
    const S = L.S;
    const sh = sway * 3.1 * S * 0.045;
    const sx = L.ox + (x - y) * 0.866 * S + (x + y) * sh;
    const sy = L.oy + (x + y) * 0.5 * S - z * (1 + sway * 0.008) * S * 0.98;
    return [sx, sy];
  }

  function quad(pts, fill, stroke) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p = P(pts[i][0], pts[i][1], pts[i][2]);
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }

  // an isometric box: top, +x and +y faces — the three faces a cutaway can see
  function box(x1, y1, z1, x2, y2, z2, base, opts = {}) {
    const { top = 1.16, xf = 0.9, yf = 0.72, stroke = null } = opts;
    quad([[x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2]], shade(base, top), stroke);
    quad([[x2, y1, z1], [x2, y2, z1], [x2, y2, z2], [x2, y1, z2]], shade(base, xf), stroke);
    quad([[x1, y2, z1], [x2, y2, z1], [x2, y2, z2], [x1, y2, z2]], shade(base, yf), stroke);
  }

  function shadowRect(x1, y1, x2, y2, blur, off, alpha) {
    ctx.save();
    ctx.shadowColor = `rgba(56,38,24,${alpha})`;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = off;
    ctx.shadowOffsetY = off * 0.7;
    ctx.fillStyle = "rgba(56,38,24,0.02)";
    quad([[x1, y1, 0.004], [x2, y1, 0.004], [x2, y2, 0.004], [x1, y2, 0.004]], "rgba(56,38,24,0.02)");
    ctx.restore();
  }

  function topStripe(x1, y1, x2, y2, z, step, color, lw) {
    // draws stripes ON a top face by clipping to its projected quad
    const pts = [[x1, y1, z], [x2, y1, z], [x2, y2, z], [x1, y2, z]];
    ctx.save();
    ctx.beginPath();
    pts.forEach((p, i) => {
      const q = P(p[0], p[1], p[2]);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    for (let y = y1 + step * 0.5; y < y2; y += step) {
      const a = P(x1, y, z);
      const b = P(x2, y, z + (Math.sin(y * 3.1) * 0.012));
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.5, b[0], b[1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* -------------------------------------------------------------- the room */
  function drawRoom(t, snd, trk) {
    const R = L;
    const S = R.S;
    const { Rw, Rd, Rh } = R;

    // page behind: cream field with a warm halo where the room sits
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, width, height);
    const halo = ctx.createRadialGradient(R.ox + R.cx * S * 0.4, R.oy + 2.6 * S, 30, R.ox + R.cx * S * 0.4, R.oy + 2.6 * S, Math.max(width, height) * 0.72);
    halo.addColorStop(0, "rgba(255,247,228,.85)");
    halo.addColorStop(0.55, "rgba(244,239,223,0)");
    halo.addColorStop(1, "rgba(196,180,148,.34)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    // the dollhouse casts a shadow onto the page
    ctx.save();
    ctx.shadowColor = "rgba(88,64,40,.34)";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetX = 16;
    ctx.shadowOffsetY = 22;
    ctx.fillStyle = "rgba(88,64,40,.06)";
    quad([[0, 0, 0], [Rw, 0, 0], [Rw, Rd, 0], [0, Rd, 0]], "rgba(88,64,40,.06)");
    ctx.restore();

    // ---- floor
    const floorGrad = ctx.createLinearGradient(...P(0, 0, 0), ...P(Rw, Rd, 0));
    floorGrad.addColorStop(0, shade(FLOOR, 1.06));
    floorGrad.addColorStop(1, shade(FLOOR, 0.82));
    quad([[0, 0, 0], [Rw, 0, 0], [Rw, Rd, 0], [0, Rd, 0]], floorGrad);

    // floorboards
    ctx.save();
    ctx.beginPath();
    [[0, 0], [Rw, 0], [Rw, Rd], [0, Rd]].forEach((p, i) => {
      const q = P(p[0], p[1], 0);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.clip();
    for (let y = 0.4; y < Rd; y += 0.4) {
      const a = P(0, y, 0);
      const b = P(Rw, y, 0);
      ctx.strokeStyle = "rgba(90,58,34,.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const x = 0.5 + seeded(i * 3.3) * (Rw - 1);
      const y = 0.4 + (i % 7) * 0.8;
      const a = P(x, y, 0);
      const b = P(x + 0.5 + seeded(i) * 0.9, y, 0);
      ctx.strokeStyle = "rgba(90,58,34,.1)";
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    ctx.restore();

    // ---- walls (the two back planes of the cutaway)
    const wallShade = (x1, y1, x2, y2) => {
      // y = 0 wall reads slightly cooler, x = 0 wall slightly warmer
      const a = P(x1, y1, 0);
      const b = P(x2, y2, 0);
      const g = ctx.createLinearGradient(a[0], a[1] - Rh * S, b[0], b[1]);
      g.addColorStop(0, shade(WALL, 1.02));
      g.addColorStop(1, shade(WALL_DARK, 0.95));
      return g;
    };
    // left wall (x = 0)
    quad([[0, 0, 0], [0, Rd, 0], [0, Rd, Rh], [0, 0, Rh]], wallShade(0, 0, 0, Rd));
    // right wall (y = 0)
    quad([[0, 0, 0], [Rw, 0, 0], [Rw, 0, Rh], [0, 0, Rh]], wallShade(0, 0, Rw, 0));

    // ambient occlusion where walls meet the floor
    for (let i = 0; i < 3; i++) {
      const k = 0.1 - i * 0.03;
      quad([[0, 0, 0], [Rw, 0, 0], [Rw, 0.16 + i * 0.12, 0.16 + i * 0.12], [0, 0.16 + i * 0.12, 0.16 + i * 0.12]], `rgba(72,50,32,${k})`);
    }
    quad([[0, 0, 0], [0, Rd, 0], [0.16, Rd, 0.2], [0.16, 0, 0.2]], "rgba(72,50,32,.09)");

    // ---- window on the right wall: night, rooftops, one star
    const win = { x1: 3.35, x2: 5.35, z1: 1.05, z2: 2.62 };
    const night = ctx.createLinearGradient(...P(win.x1, 0, win.z2), ...P(win.x2, 0, win.z1));
    night.addColorStop(0, "#1B2838");
    night.addColorStop(0.62, NIGHT);
    night.addColorStop(1, "#4A6280");
    quad([[win.x1, 0, win.z1], [win.x2, 0, win.z1], [win.x2, 0, win.z2], [win.x1, 0, win.z2]], night);

    ctx.save();
    ctx.beginPath();
    const wq = [[win.x1, 0, win.z1], [win.x2, 0, win.z1], [win.x2, 0, win.z2], [win.x1, 0, win.z2]];
    wq.forEach((p, i) => {
      const q = P(p[0], p[1], p[2]);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.clip();
    // far rooftops
    for (let i = 0; i < 7; i++) {
      const x0 = win.x1 + i * 0.34;
      const hgt = 0.24 + seeded(i * 5.1) * 0.4;
      quad([[x0, 0, win.z1], [x0 + 0.3, 0, win.z1], [x0 + 0.3, 0, win.z1 + hgt], [x0, 0, win.z1 + hgt]], "rgba(12,18,28,.72)");
    }
    // the one star
    const starP = P(4.62, 0, 2.28);
    const tw = 0.72 + 0.28 * Math.sin(t * 1.7) + (snd?.high || 0) * 0.5;
    const sg = ctx.createRadialGradient(starP[0], starP[1], 0, starP[0], starP[1], 26 * tw);
    sg.addColorStop(0, "rgba(255,250,230,.95)");
    sg.addColorStop(0.3, "rgba(255,242,200,.45)");
    sg.addColorStop(1, "rgba(255,240,190,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(starP[0] - 30, starP[1] - 30, 60, 60);
    ctx.fillStyle = "#FFF8E4";
    ctx.beginPath();
    ctx.arc(starP[0], starP[1], 1.8 * tw, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // window frame + mullions
    const frame = shade(WOOD, 0.86);
    quad([[win.x1 - 0.06, 0, win.z1 - 0.06], [win.x2 + 0.06, 0, win.z1 - 0.06], [win.x2 + 0.06, 0, win.z2 + 0.06], [win.x1 - 0.06, 0, win.z2 + 0.06]], null, frame);
    ctx.lineWidth = 1.2;
    quad([[win.x1, 0.02, win.z1], [win.x2, 0.02, win.z1], [win.x2, 0.02, win.z1 + 0.05], [win.x1, 0.02, win.z1 + 0.05]], frame);
    quad([[win.x1, 0.02, win.z2], [win.x2, 0.02, win.z2], [win.x2, 0.02, win.z2 - 0.05], [win.x1, 0.02, win.z2 - 0.05]], frame);
    quad([[win.x1, 0.02, win.z1], [win.x1 + 0.05, 0.02, win.z1], [win.x1 + 0.05, 0.02, win.z2], [win.x1, 0.02, win.z2]], frame);
    quad([[win.x2 - 0.05, 0.02, win.z1], [win.x2, 0.02, win.z1], [win.x2, 0.02, win.z2], [win.x2 - 0.05, 0.02, win.z2]], frame);
    const midX = (win.x1 + win.x2) / 2;
    const midZ = (win.z1 + win.z2) / 2;
    quad([[midX - 0.03, 0.02, win.z1], [midX + 0.03, 0.02, win.z1], [midX + 0.03, 0.02, win.z2], [midX - 0.03, 0.02, win.z2]], frame);
    quad([[win.x1, 0.02, midZ - 0.03], [win.x2, 0.02, midZ - 0.03], [win.x2, 0.02, midZ + 0.03], [win.x1, 0.02, midZ + 0.03]], frame);
    // sill
    box(win.x1 - 0.1, 0, win.z1 - 0.09, win.x2 + 0.1, 0.13, win.z1 - 0.02, shade(WOOD, 1.02));

    // ---- posters on the left wall
    const posterA = { y1: 0.95, y2: 1.95, z1: 1.28, z2: 2.3 };
    quad([[0, posterA.y1, posterA.z1], [0, posterA.y2, posterA.z1], [0, posterA.y2, posterA.z2], [0, posterA.y1, posterA.z2]], "#F6EFDC");
    ctx.save();
    ctx.beginPath();
    [[0, posterA.y1, posterA.z1], [0, posterA.y2, posterA.z1], [0, posterA.y2, posterA.z2], [0, posterA.y1, posterA.z2]].forEach((p, i) => {
      const q = P(p[0], p[1], p[2]);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.clip();
    // tiger stripes: the one image the sleeve insists on
    ctx.strokeStyle = "rgba(42,33,27,.72)";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      const z = posterA.z1 + 0.1 + i * 0.18;
      const a = P(0, posterA.y1 + 0.08, z);
      const b = P(0, posterA.y2 - 0.06, z + 0.05);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 8 - i * 1.6, b[0], b[1]);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(196,101,42,.8)";
    const pc = P(0, (posterA.y1 + posterA.y2) / 2, posterA.z1 + 0.34);
    ctx.beginPath();
    ctx.ellipse(pc[0], pc[1], 15, 11, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const posterB = { y1: 2.4, y2: 3.35, z1: 1.45, z2: 2.28 };
    quad([[0.01, posterB.y1, posterB.z1], [0.01, posterB.y2, posterB.z1], [0.01, posterB.y2, posterB.z2], [0.01, posterB.y1, posterB.z2]], "#EDE1C6");
    ctx.save();
    ctx.strokeStyle = "rgba(84,110,132,.75)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = P(0.01, posterB.y1 + 0.12 + i * 0.22, posterB.z2 - 0.1);
      const b = P(0.01, posterB.y1 + 0.3 + i * 0.22, posterB.z1 + 0.12);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    ctx.restore();

    // a shelf with cassettes, left wall
    const shelfZ = 2.02;
    quad([[0, 2.6, shelfZ], [0.3, 2.6, shelfZ], [0.3, 3.9, shelfZ], [0, 3.9, shelfZ]], shade(WOOD, 1.06));
    quad([[0, 2.6, shelfZ - 0.06], [0.3, 2.6, shelfZ], [0.3, 3.9, shelfZ], [0, 3.9, shelfZ - 0.06]], shade(WOOD, 0.7));
    for (let i = 0; i < 5; i++) {
      const y0 = 2.72 + i * 0.22;
      box(0.04, y0, shelfZ, 0.26, y0 + 0.16, shelfZ + 0.11, i % 2 ? "#D9C9A6" : "#CBB792", { top: 1.1, xf: 1, yf: 0.72 });
    }

    // ---- deep light: the window throws a cold parallelogram onto the floor,
    // the lamp throws a warm pool; they overlap and disagree in the middle
    const lightQuad = [[3.35, 1.2, 0.002], [5.35, 1.2, 0.002], [5.35, 3.0, 0.002], [3.35, 3.0, 0.002]];
    ctx.save();
    ctx.beginPath();
    lightQuad.forEach((p, i) => {
      const q = P(p[0], p[1], p[2]);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.clip();
    const cold = ctx.createLinearGradient(...P(3.35, 1.2, 0), ...P(5.35, 3, 0));
    cold.addColorStop(0, "rgba(150,190,220,.5)");
    cold.addColorStop(0.55, "rgba(140,180,215,.3)");
    cold.addColorStop(1, "rgba(120,160,200,.1)");
    ctx.fillStyle = cold;
    ctx.fillRect(0, 0, width, height);
    // window bars fall across the light
    ctx.strokeStyle = "rgba(70,110,150,.3)";
    ctx.lineWidth = 3;
    for (let y = 1.35; y < 3; y += 0.42) {
      const a = P(3.3, y, 0);
      const b = P(5.4, y, 0);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    ctx.restore();

    const lampP = P(2.98, 0.62, 0);
    const lampR = (2.0 + lampHover * 0.55) * S;
    const warm = ctx.createRadialGradient(lampP[0], lampP[1], 4, lampP[0], lampP[1], lampR);
    warm.addColorStop(0, `rgba(255,198,130,${0.46 + lampHover * 0.22})`);
    warm.addColorStop(0.45, `rgba(255,186,112,${0.2 + lampHover * 0.12})`);
    warm.addColorStop(1, "rgba(255,186,112,0)");
    ctx.fillStyle = warm;
    ctx.fillRect(lampP[0] - lampR, lampP[1] - lampR, lampR * 2, lampR * 2);

    // ---- objects, back to front
    const items = [];

    // bed against the left wall
    items.push({
      key: 2.42 + 4.95,
      draw() {
        shadowRect(0.3, 2.05, 2.42, 4.95, 20, 10, 0.3);
        box(0.3, 2.42, 0.02, 2.42, 4.95, 0.34, shade(WOOD_DARK, 0.95), { top: 1.1, xf: 0.92, yf: 0.76 });
        // headboard at the far end
        box(0.34, 2.05, 0.34, 2.38, 2.2, 1.2, shade(WOOD, 0.92), { top: 1.06, xf: 0.9, yf: 0.72 });
        // mattress
        box(0.36, 2.22, 0.34, 2.36, 4.9, 0.56, "#F1E7D2", { top: 1.08, xf: 0.94, yf: 0.74 });
        // pillow
        box(0.5, 2.3, 0.56, 2.24, 2.82, 0.72, "#FFF9EC", { top: 1.04, xf: 0.95, yf: 0.8 });
        // tiger blanket: orange, black stripes, a fold at the foot
        box(0.34, 3.05, 0.56, 2.38, 4.95, 0.66, ORANGE, { top: 1.02, xf: 0.9, yf: 0.7 });
        topStripe(0.36, 3.06, 2.36, 4.94, 0.665, 0.24, rgba("#2A211B", 0.66), 2.2);
        topStripe(0.36, 3.06, 2.36, 4.94, 0.665, 0.5, rgba("#7E2B12", 0.32), 3);
        // hem
        quad([[0.34, 4.95, 0.66], [2.38, 4.95, 0.66], [2.38, 4.95, 0.56], [0.34, 4.95, 0.56]], shade(ORANGE_DEEP, 0.82));
      },
    });

    // desk against the right wall
    items.push({
      key: 4.75 + 1.18,
      draw() {
        shadowRect(2.75, 0.22, 4.75, 1.18, 20, 10, 0.34);
        for (const [lx, ly] of [[2.82, 0.3], [4.66, 0.3], [2.82, 1.1], [4.66, 1.1]]) {
          box(lx, ly, 0, lx + 0.09, ly + 0.09, 0.7, shade(WOOD_DARK, 0.9), { top: 1, xf: 0.85, yf: 0.66 });
        }
        box(2.75, 0.22, 0.7, 4.75, 1.18, 0.78, WOOD, { top: 1.14, xf: 0.94, yf: 0.7 });
        // drawer under the top
        box(3.0, 0.92, 0.44, 4.5, 1.12, 0.7, shade(WOOD, 0.9), { top: 1, xf: 0.86, yf: 0.7 });
        // stack of paper
        box(4.12, 0.3, 0.78, 4.66, 0.74, 0.83, "#F7F0DC", { top: 1.05, xf: 0.95, yf: 0.8 });
        box(4.16, 0.34, 0.83, 4.62, 0.7, 0.86, "#EFE6CE", { top: 1.04, xf: 0.95, yf: 0.8 });
        // mug
        const mp = P(4.44, 0.98, 0.78);
        ctx.fillStyle = "#F2E8D2";
        ctx.beginPath();
        ctx.ellipse(mp[0], mp[1] - 6, 8, 5.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#D6C7A8";
        ctx.beginPath();
        ctx.ellipse(mp[0], mp[1] - 6, 5.4, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#E5D9BE";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mp[0] + 8, mp[1] - 6, 4.4, -1.1, 1.5);
        ctx.stroke();
      },
    });

    // cassette deck — the transport you can hit
    items.push({
      key: 3.95 + 0.92,
      hit: "deck",
      draw() {
        box(3.05, 0.32, 0.78, 3.95, 0.92, 0.98, "#2A2622", { top: 1.35, xf: 1.1, yf: 0.86 });
        // tape window on the top face
        quad([[3.16, 0.4, 0.982], [3.86, 0.4, 0.982], [3.86, 0.84, 0.982], [3.16, 0.84, 0.982]], "#191614");
        // the tape, half out of the tray
        const tilt = Math.sin(t * 2.2) * 0.014 + boom * 0.05 * boomDir;
        quad([[3.24 - tilt, 0.46, 0.99], [3.74 + tilt, 0.45, 0.99], [3.78 + tilt, 0.82, 0.99], [3.28 - tilt, 0.83, 0.99]], "#3B342C");
        // two spools, spinning
        const spin = spool;
        for (const [sx, sy] of [[3.36, 0.55], [3.66, 0.72]]) {
          const sp = P(sx, sy, 0.996);
          ctx.save();
          ctx.translate(sp[0], sp[1]);
          ctx.scale(1, 0.55);
          ctx.rotate(spin);
          ctx.strokeStyle = "#E9DCC0";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 3; k++) {
            const a = (k / 3) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * 4.6, Math.sin(a) * 4.6);
            ctx.stroke();
          }
          ctx.restore();
        }
        // LED strip
        const led = P(3.12, 0.86, 0.985);
        ctx.fillStyle = `rgba(255,150,70,${0.55 + (snd?.rms || 0) * 0.45})`;
        ctx.fillRect(led[0], led[1], 12, 2.4);
        // buttons on the near face
        const face = P(3.05, 0.92, 0.9);
        const face2 = P(3.95, 0.92, 0.9);
        ctx.strokeStyle = "rgba(240,230,208,.45)";
        ctx.lineWidth = 1;
        for (let i = 1; i < 5; i++) {
          const u = i / 5;
          const bx1 = face[0] + (face2[0] - face[0]) * (u - 0.03);
          const by1 = face[1] + (face2[1] - face[1]) * (u - 0.03);
          ctx.beginPath();
          ctx.moveTo(bx1, by1 - 2);
          ctx.lineTo(bx1 + 2, by1 + 2);
          ctx.stroke();
        }
      },
    });

    // lamp on the desk
    items.push({
      key: 2.98 + 0.62,
      hit: "lamp",
      draw() {
        box(2.86, 0.5, 0.78, 3.1, 0.74, 0.84, "#3A332C", { top: 1.3, xf: 1.1, yf: 0.9 });
        const base = P(2.98, 0.62, 0.84);
        const top = P(2.98, 0.62, 1.46);
        ctx.strokeStyle = "#3A332C";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(base[0], base[1]);
        ctx.quadraticCurveTo(top[0] + 6, top[1] + 12, top[0], top[1]);
        ctx.stroke();
        // shade: an inverted trapezoid with a warm underside
        const shadePts = [
          P(2.74, 0.46, 1.46),
          P(3.22, 0.46, 1.46),
          P(3.32, 0.46, 1.72),
          P(2.64, 0.46, 1.72),
        ];
        ctx.save();
        ctx.beginPath();
        shadePts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        const lg = ctx.createLinearGradient(shadePts[0][0], shadePts[0][1], shadePts[2][0], shadePts[2][1]);
        lg.addColorStop(0, "#E8B98A");
        lg.addColorStop(0.5, "#F2D2A6");
        lg.addColorStop(1, "#C98F5C");
        ctx.fillStyle = lg;
        ctx.fill();
        ctx.strokeStyle = "rgba(70,48,30,.5)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
        // glow under the shade
        const g2 = P(2.98, 0.62, 1.4);
        const rg = ctx.createRadialGradient(g2[0], g2[1], 1, g2[0], g2[1], 30 + lampHover * 14);
        rg.addColorStop(0, `rgba(255,222,164,${0.75 + lampHover * 0.25})`);
        rg.addColorStop(1, "rgba(255,210,150,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(g2[0] - 60, g2[1] - 60, 120, 120);
      },
    });

    // microphone on a stand, aimed at the chair
    items.push({
      key: 2.6 + 1.5,
      draw() {
        const a = P(2.6, 1.5, 0);
        const b = P(2.6, 1.5, 1.5);
        ctx.strokeStyle = "#3A332C";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
        // tripod feet
        for (const dx of [-8, 0, 8]) {
          ctx.beginPath();
          ctx.moveTo(a[0], a[1] - 2);
          ctx.lineTo(a[0] + dx, a[1] + 5);
          ctx.stroke();
        }
        // boom + mic
        const c = P(2.32, 1.32, 1.62);
        ctx.beginPath();
        ctx.moveTo(b[0], b[1]);
        ctx.lineTo(c[0], c[1]);
        ctx.stroke();
        ctx.save();
        ctx.translate(c[0], c[1]);
        ctx.rotate(-0.5);
        ctx.fillStyle = "#2A2622";
        ctx.beginPath();
        ctx.roundRect(-4, -14, 8, 16, 3);
        ctx.fill();
        ctx.fillStyle = "#4A423B";
        ctx.fillRect(-4, -6, 8, 2);
        ctx.restore();
        // pop filter
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = "#2A2622";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(c[0] - 12, c[1] + 3, 7, 9, -0.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
    });

    // chair
    items.push({
      key: 2.3 + 1.95,
      draw() {
        shadowRect(1.5, 1.25, 2.3, 1.95, 14, 6, 0.26);
        for (const [lx, ly] of [[1.54, 1.3], [2.2, 1.3], [1.54, 1.88], [2.2, 1.88]]) {
          box(lx, ly, 0, lx + 0.07, ly + 0.07, 0.46, shade(WOOD_DARK, 0.86), { top: 1, xf: 0.84, yf: 0.64 });
        }
        box(1.5, 1.25, 0.46, 2.3, 1.95, 0.54, "#D9C9A6", { top: 1.1, xf: 0.92, yf: 0.72 });
        box(1.54, 1.86, 0.54, 2.26, 1.95, 1.16, "#CBB792", { top: 1.05, xf: 0.92, yf: 0.7 });
        // a jumper slung over the back
        box(1.62, 1.84, 1.02, 2.2, 1.98, 1.16, "#8C9A86", { top: 1.02, xf: 0.9, yf: 0.72 });
      },
    });

    // rug
    items.push({
      key: 0.2,
      draw() {
        quad([[1.1, 2.2, 0.004], [4.2, 2.2, 0.004], [4.2, 4.62, 0.004], [1.1, 4.62, 0.004]], "rgba(122,118,92,.26)");
        quad([[1.28, 2.34, 0.006], [4.02, 2.34, 0.006], [4.02, 4.48, 0.006], [1.28, 4.48, 0.006]], "rgba(155,154,107,.2)");
        ctx.save();
        ctx.beginPath();
        [[1.28, 2.34], [4.02, 2.34], [4.02, 4.48], [1.28, 4.48]].forEach((p, i) => {
          const q = P(p[0], p[1], 0.006);
          if (i === 0) ctx.moveTo(q[0], q[1]);
          else ctx.lineTo(q[0], q[1]);
        });
        ctx.closePath();
        ctx.clip();
        ctx.strokeStyle = "rgba(80,78,52,.34)";
        ctx.lineWidth = 1.4;
        for (let x = 1.5; x < 4; x += 0.28) {
          const a = P(x, 2.4, 0.006);
          const b = P(x, 4.4, 0.006);
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
        ctx.restore();
      },
    });

    items.sort((a, b) => a.key - b.key);
    for (const it of items) it.draw();

    // dust in the window light
    for (let i = 0; i < 26; i++) {
      const u = (seeded(i * 3.7) + t * 0.012 * (0.4 + seeded(i))) % 1;
      const wx = 3.4 + seeded(i * 7.1) * 1.8;
      const wz = 0.25 + u * 2.3;
      const wy = wz * 1.1 + seeded(i * 2.3) * 0.4;
      const q = P(wx, wy, wz);
      ctx.fillStyle = `rgba(255,248,226,${0.28 + 0.3 * Math.sin(t * 0.9 + i)})`;
      ctx.beginPath();
      ctx.arc(q[0], q[1], 0.9 + seeded(i * 5.5) * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // the lamp lights the chair back and the bed's near corner: a warm rim
    ctx.save();
    ctx.globalAlpha = 0.12 + lampHover * 0.08;
    const rim = ctx.createLinearGradient(0, R.oy + 1.6 * S, 0, R.oy + 5.4 * S);
    rim.addColorStop(0, "rgba(255,206,150,0)");
    rim.addColorStop(1, "rgba(255,196,132,.9)");
    ctx.fillStyle = rim;
    ctx.fillRect(0, R.oy + 1.6 * S, width * 0.62, 3.6 * S);
    ctx.restore();
  }

  /* ----------------------------------------------------------- lyric DOM */
  const cues = Array.isArray(track.lyrics)
    ? track.lyrics.filter((c) => (c.text || "").trim())
    : [];
  let rows = [];
  let windowStart = -999;
  let rowEls = new Map();
  let writeSpan = null;
  let writeRow = -1;
  let penX = -1;
  let penY = 0;
  let lastWriteP = -1;

  function fmtDur(s) {
    const m = Math.floor(s / 60);
    return `${m}:${String(Math.round(s % 60)).padStart(2, "0")}`;
  }

  function buildRows(startIdx) {
    linesEl.querySelectorAll(".yo-row").forEach((n) => n.remove());
    rowEls = new Map();
    rows = [];
    for (let k = 0; k < 7; k++) {
      const idx = startIdx + k;
      if (idx < 0 || idx >= cues.length) continue;
      const row = document.createElement("div");
      row.className = "yo-row";
      const pencil = document.createElement("span");
      pencil.className = "pencil";
      pencil.textContent = cues[idx].text;
      const write = document.createElement("span");
      write.className = "write";
      write.textContent = cues[idx].text;
      row.append(pencil, write);
      row.addEventListener("click", () => controls.seek?.(cues[idx].t));
      linesEl.insertBefore(row, pen);
      rowEls.set(idx, row);
      rows.push(idx);
    }
    writeSpan = null;
    penX = -1;
  }

  function updateLyrics(t) {
    if (!cues.length) return;
    let idx = -1;
    for (let i = 0; i < cues.length; i++) {
      if (cues[i].t <= t + 0.1) idx = i;
      else break;
    }
    const start = Math.max(0, idx - 1);
    if (start !== windowStart) {
      windowStart = start;
      buildRows(start);
    }
    for (const i of rows) {
      const el = rowEls.get(i);
      if (!el) continue;
      el.classList.toggle("past", i < idx);
      el.classList.toggle("now", i === idx);
      el.classList.toggle("next", i > idx);
    }
    if (idx < 0) {
      // before the first word: the pen waits at the top of the page
      if (writeRow !== -1) {
        writeRow = -1;
        writeSpan = null;
      }
      return;
    }
    const row = rowEls.get(idx);
    const span = row ? row.querySelector(".write") : null;
    if (!span) return;
    if (writeSpan !== span) {
      writeSpan = span;
      writeRow = idx;
      // measure once per line so the pen can follow the wet ink every frame
      const rowBox = row.getBoundingClientRect();
      const spanBox = span.getBoundingClientRect();
      penY = spanBox.top - rowBox.top + spanBox.height * 0.88;
      penX = spanBox.left - rowBox.left;
      penW = spanBox.width;
    }
    const next = cues.slice(idx + 1).find((c) => c.t > cues[idx].t);
    const span_s = next ? Math.min(6, Math.max(1.6, next.t - cues[idx].t)) : 3.2;
    const p = clamp((t - cues[idx].t) / span_s, 0, 1);
    if (Math.abs(p - lastWriteP) > 0.001) {
      lastWriteP = p;
      span.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`;
    }
  }
  let penW = 0;

  /* ------------------------------------------------------------- pointer */
  const pointer = makePointer(root, {
    onDown: () => root.classList.add("is-drag"),
    onMove: (st) => {
      if (!st.down) return;
      swayGoal = clamp(swayGoal + st.vx * 0.0032, -1, 1);
    },
    onUp: (st, e, moved) => {
      root.classList.remove("is-drag");
      if (moved > 10) return;
      hitClick(pointer.state.x, pointer.state.y);
    },
    onLeave: () => {
      lampGoal = 0;
    },
  });
  scope.add(() => pointer.dispose());

  /* -------------------------------------------------------- deck / lamp hits */
  let deckRect = null;
  let lampPos = null;
  function computeHits() {
    if (!L) return;
    const a = P(3.05, 0.32, 0.98);
    const b = P(3.95, 0.92, 0.98);
    const c = P(3.05, 0.92, 0.78);
    deckRect = {
      x1: Math.min(a[0], b[0], c[0]) - 6,
      y1: Math.min(a[1], b[1], c[1]) - 18,
      x2: Math.max(a[0], b[0], c[0]) + 6,
      y2: Math.max(a[1], b[1], c[1]) + 8,
    };
    const l = P(2.98, 0.62, 1.58);
    lampPos = { x: l[0], y: l[1], r: 30 };
  }

  function hitClick(x, y) {
    if (!deckRect) return;
    if (x > deckRect.x1 && x < deckRect.x2 && y > deckRect.y1 && y < deckRect.y2) {
      const mid = (deckRect.x1 + deckRect.x2) / 2;
      const dir = x < mid ? -1 : 1;
      const target = clamp(perfNow + dir * 15, 0, controls.duration?.() || track.duration || 180);
      controls.seek?.(target);
      boom = 1;
      boomDir = dir;
      spoolBurst = dir;
      return;
    }
    if (lampPos && Math.hypot(x - lampPos.x, y - lampPos.y) < lampPos.r * 1.6) {
      lampGoal = lampGoal > 0.5 ? 0 : 1;
    }
  }

  /* ------------------------------------------------------------- transport */
  const transport = mountTransport({
    root,
    controls,
    track,
    song,
    variant: "tape",
    theme: {
      ink: "#EFE7D2",
      dim: "rgba(239,231,210,.6)",
      accent: "#E08A46",
      accent2: BLUE,
      bg: "rgba(34,28,24,.94)",
      border: "rgba(239,231,210,.18)",
    },
  });
  scope.add(() => transport.dispose());
  transport.el.style.zIndex = "8";

  /* ------------------------------------------------------------------ draw */
  const tracker = makeBeatTracker(4);
  let perfNow = 0;
  let spoolBurst = 0;
  let lastT = 0;

  computeLayout();
  computeHits();
  windowStart = -999;
  updateLyrics(0);
  swayGoal = 0;

  scope.add(() => {
    // nothing global; all listeners are already in the scope
  });

  return {
    onClockStatus(label, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr || ratio;
      computeLayout();
      fitCanvas(scene, width, height, ratio);
      fitCanvas(grain, width, height, ratio);
      computeHits();
      penX = -1;
      writeSpan = null;
      windowStart = -999;
      updateLyrics(perfNow);
    },
    draw(dt, t, snd, dur) {
      perfNow = t;
      pointer.update(dt);
      const trk = tracker.step(dt, t, snd || {});
      const s = snd || {};

      // the cutaway swings open and shut with your hand
      sway += (swayGoal - sway) * clamp(dt * 4.5, 0, 1);
      if (!pointer.state.down) swayGoal *= Math.exp(-dt * 0.55);
      lampGoal = pointer.state.inside && lampPos && Math.hypot(pointer.state.x - lampPos.x, pointer.state.y - lampPos.y) < lampPos.r * 1.7 ? 1 : lampGoal;
      lampHover += (lampGoal - lampHover) * clamp(dt * 5, 0, 1);

      // tape transport physics
      boom = Math.max(0, boom - dt * 1.6);
      const spoolRate = 0.55 + s.low * 1.4 + boom * 9 + Math.abs(spoolBurst) * 0.2;
      spool += dt * (lastT <= t ? spoolRate : 0) * (spoolBurst < 0 && boom > 0.05 ? -1 : 1);
      if (perfNow < lastT) spool += 0; // seeking backwards just jumps the spools
      lastT = t;
      spoolBurst *= Math.exp(-dt * 3);

      const c2 = fitCanvas(scene, width, height, ratio);
      drawRoom(t, s, trk);

      // ink grain + paper vignette
      const g = fitCanvas(grain, width, height, ratio);
      g.clearRect(0, 0, width, height);
      drawGrain(g, width, height, t, 0.05, 140);
      const vg = g.createRadialGradient(width * 0.42, height * 0.45, Math.min(width, height) * 0.36, width * 0.5, height * 0.5, Math.max(width, height) * 0.8);
      vg.addColorStop(0, "rgba(120,96,64,0)");
      vg.addColorStop(1, "rgba(120,96,64,.2)");
      g.fillStyle = vg;
      g.fillRect(0, 0, width, height);

      // hover feedback on the deck: a printed tip appears beside the tape
      const overDeck = pointer.state.inside && deckRect &&
        pointer.state.x > deckRect.x1 && pointer.state.x < deckRect.x2 &&
        pointer.state.y > deckRect.y1 && pointer.state.y < deckRect.y2;
      tip.classList.toggle("show", Boolean(overDeck));
      if (overDeck || tip.style.opacity === "1") {
        tip.style.left = `${Math.round(deckRect.x1)}px`;
        tip.style.top = `${Math.round(deckRect.y2 + 4)}px`;
      }

      // lyrics + live pen
      updateLyrics(t);
      if (writeSpan && penX >= 0) {
        const p = clamp(lastWriteP, 0, 1);
        const bx = penX + p * penW;
        const by = penY + (p < 0.999 ? Math.sin(t * 7.4) * 1.3 : -1.5);
        pen.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px) rotate(${(p < 0.999 ? -2 : 6).toFixed(1)}deg)`;
        pen.style.opacity = "1";
      } else if (writeSpan) {
        pen.style.opacity = "0";
      } else {
        pen.style.opacity = "0";
      }

      transport.update(t, dur, dur > 0 ? t / dur : 0);
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
