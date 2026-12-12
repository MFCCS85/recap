// Album World: Airam Capuani — "Que Diabo É Deus?" · #21 Cabisbaixologia
//
// Concept: O FOLHETO — a nordeste cordel woodcut. The cover is a raw cream canvas
// covered in scratchy wax-black outlines and one loud red, so the world is a print
// shop: cream paper with a visible weave, a carved black block (santo · diabo · sol)
// stamped slightly off-register, and a single red ink that only shows up where the
// block presses or where you put your hand.
//
// The lyrics are plain (unsynced), so they are set as cordel sextilha — six carved
// wood-type verses inside an ornament frame. One stanza at a time, changed slowly and
// only on stanza boundaries, so a word is never cut in half. The active verse is set
// in italic with a red misregistration shadow; the neighbouring stanzas sit in the
// margins as faint ghosts of the previous impression.
//
// Interaction: drag anywhere and the carved block rolls across the paper, leaving a
// frieze of fresh, slightly red-shifted impressions · hover a figure and the red ink
// floods its carved lines · click stamps the little carved ornament right there.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, drawGrain } from "./album_kit.js";
import { bindSeek } from "./world_kit.js";
import { fmtTime } from "../engine.js";

const STYLE_ID = "style-view-airam-v1";

const PAPER = "#EFE5CF";
const PAPER_HI = "#F6EEDC";
const PAPER_LO = "#E2D6BA";
const INK = "#181410";
const INK_SOFT = "rgba(24,20,16,.62)";
const RED = "#B03A2A";
const RED_DEEP = "#7E2519";

/* ------------------------------------------------------------------ style */

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .air-world { position:absolute; inset:0; overflow:hidden; background:${PAPER};
      color:${INK}; user-select:none; cursor:grab; font-family:"IM Fell English", Georgia, serif; }
    .air-world.is-dragging { cursor:grabbing; }
    .air-cv { position:absolute; inset:0; width:100%; height:100%; display:block; }
    .air-paper { z-index:1; }
    .air-print { z-index:2; }

    /* masthead — a chapbook title block, top-left margin */
    .air-mast { position:absolute; z-index:6; pointer-events:none; }
    .air-mast .who { font-family:"JetBrains Mono", ui-monospace, monospace; font-size:9.5px;
      letter-spacing:.34em; text-transform:uppercase; color:rgba(24,20,16,.7); }
    .air-mast .what { font-family:"Cinzel Decorative", "IM Fell English", serif;
      font-size:clamp(19px,2.1vw,29px); line-height:1.02; color:${INK}; margin-top:3px;
      letter-spacing:.02em; }
    .air-mast .rule { height:3px; width:100%; margin-top:6px; background:${INK};
      clip-path:polygon(0 40%,8% 60%,15% 25%,26% 70%,38% 30%,52% 66%,64% 28%,76% 70%,88% 26%,100% 58%,100% 100%,0 100%); }

    /* the stanza: six wood-type verses inside the carved frame */
    .air-stanza { position:absolute; z-index:5; display:flex; flex-direction:column;
      align-items:center; justify-content:center; gap:6px; text-align:center;
      pointer-events:none; }
    .air-lines { display:flex; flex-direction:column; gap:2px; width:100%; }
    .air-line { pointer-events:auto; cursor:pointer; color:rgba(24,20,16,.56);
      line-height:1.42; letter-spacing:.005em; transition:color .3s ease, opacity .3s ease;
      padding:1px 6px; }
    .air-line:hover { color:${INK}; }
    .air-line.past { color:rgba(24,20,16,.44); }
    .air-line.now { color:${INK}; font-style:italic;
      text-shadow:1.6px 1.4px 0 rgba(176,58,42,.34); }
    .air-ghost { font-style:italic; color:rgba(24,20,16,.2); line-height:1.3;
      white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; padding:0 10px; }
    .air-fresh { animation:airInk .46s ease-out both; }
    @keyframes airInk { from { opacity:0; } to { opacity:1; } }

    /* margin stamps */
    .air-side { position:absolute; z-index:6; pointer-events:none; font-family:"JetBrains Mono", monospace;
      font-size:9px; letter-spacing:.3em; text-transform:uppercase; color:rgba(24,20,16,.55);
      writing-mode:vertical-rl; }
    .air-rank { position:absolute; z-index:6; pointer-events:none; text-align:center;
      border:2.2px solid ${INK}; padding:5px 7px 3px; transform:rotate(-1.4deg); background:${PAPER_HI};
      box-shadow:2px 2px 0 rgba(24,20,16,.14); }
    .air-rank b { display:block; font-family:"Cinzel Decorative", serif; font-size:21px; line-height:1;
      color:${RED}; }
    .air-rank span { display:block; font-family:"JetBrains Mono", monospace; font-size:8px;
      letter-spacing:.18em; color:rgba(24,20,16,.6); margin-top:2px; }

    /* printed colophon transport */
    .air-dock { position:absolute; z-index:9; left:0; right:0; bottom:0; height:46px;
      display:flex; align-items:center; gap:12px; padding:0 22px;
      font-family:"JetBrains Mono", ui-monospace, monospace; font-size:9.5px;
      letter-spacing:.16em; text-transform:uppercase; color:${INK};
      border-top:1.6px solid ${INK}; background:${PAPER_HI}; }
    .air-dock::before { content:""; position:absolute; left:0; right:0; bottom:4px; height:1px;
      border-top:1px dotted rgba(24,20,16,.35); }
    .air-b { appearance:none; border:none; background:transparent; color:${INK}; cursor:pointer;
      font:inherit; letter-spacing:inherit; text-transform:inherit; padding:3px 2px; }
    .air-b:hover { color:${RED}; }
    .air-play { border:1.4px solid ${INK}; padding:3px 11px 2px; }
    .air-play:hover { border-color:${RED}; }
    .air-rail { position:relative; flex:1; height:3px; background:rgba(24,20,16,.2); cursor:pointer; }
    .air-rail i { position:absolute; left:0; top:0; height:100%; width:0%; background:${INK}; }
    .air-rail b { position:absolute; top:50%; left:0%; width:7px; height:7px; transform:translate(-50%,-50%);
      background:${RED}; box-shadow:0 0 0 1px ${PAPER_HI}; }
    .air-time { font-variant-numeric:tabular-nums; letter-spacing:.1em; }
    .air-clock { color:rgba(24,20,16,.55); }
    .air-vol { -webkit-appearance:none; appearance:none; width:58px; height:3px; cursor:pointer;
      background:rgba(24,20,16,.24); outline:none; }
    .air-vol::-webkit-slider-thumb { -webkit-appearance:none; appearance:none; width:9px; height:9px;
      border-radius:50%; background:${RED}; }
    .air-hint { position:absolute; z-index:6; pointer-events:none; font-family:"JetBrains Mono", monospace;
      font-size:8.5px; letter-spacing:.2em; text-transform:uppercase; color:rgba(24,20,16,.42); }
    @media (max-height:620px) { .air-dock { height:40px; } }
  `
  );
}

/* ------------------------------------------------------- carved icon blocks */

const ICON_S = 240;
const iconCache = new Map();

// Palette for one ink pass. Two passes are stamped for every impression:
// the red pass sits a couple of pixels away, so the print is always off-register.
function passPalette(red) {
  return red
    ? { fill: "rgba(176,58,42,.94)", line: "rgba(126,37,25,.95)", hatch: "rgba(126,37,25,.8)" }
    : { fill: "rgba(24,20,16,.1)", line: INK, hatch: "rgba(24,20,16,.55)" };
}

function silhouette(ctx, S, name) {
  const c = S / 2;
  const r = S * 0.3;
  ctx.beginPath();
  if (name === "sol") {
    ctx.arc(c, c, r * 0.94, 0, Math.PI * 2);
  } else if (name === "santo") {
    // robe: a bell with a hem
    ctx.moveTo(c - r * 0.52, c + r * 0.78);
    ctx.quadraticCurveTo(c - r * 0.44, c + r * 0.1, c - r * 0.2, c - r * 0.06);
    ctx.lineTo(c + r * 0.2, c - r * 0.06);
    ctx.quadraticCurveTo(c + r * 0.44, c + r * 0.1, c + r * 0.52, c + r * 0.78);
    ctx.closePath();
    // head
    ctx.moveTo(c + r * 0.27, c - r * 0.36);
    ctx.arc(c, c - r * 0.36, r * 0.27, 0, Math.PI * 2);
    ctx.closePath();
  } else {
    // diabo: a pear body, a head and two horns
    ctx.moveTo(c - r * 0.44, c + r * 0.74);
    ctx.quadraticCurveTo(c - r * 0.52, c + r * 0.16, c - r * 0.26, c - r * 0.02);
    ctx.lineTo(c + r * 0.26, c - r * 0.02);
    ctx.quadraticCurveTo(c + r * 0.52, c + r * 0.16, c + r * 0.44, c + r * 0.74);
    ctx.closePath();
    ctx.moveTo(c + r * 0.25, c - r * 0.35);
    ctx.arc(c, c - r * 0.35, r * 0.25, 0, Math.PI * 2);
    ctx.closePath();
    // horns
    ctx.moveTo(c - r * 0.24, c - r * 0.5);
    ctx.quadraticCurveTo(c - r * 0.56, c - r * 0.78, c - r * 0.34, c - r * 0.96);
    ctx.quadraticCurveTo(c - r * 0.3, c - r * 0.66, c - r * 0.06, c - r * 0.52);
    ctx.closePath();
    ctx.moveTo(c + r * 0.24, c - r * 0.5);
    ctx.quadraticCurveTo(c + r * 0.56, c - r * 0.78, c + r * 0.34, c - r * 0.96);
    ctx.quadraticCurveTo(c + r * 0.3, c - r * 0.66, c + r * 0.06, c - r * 0.52);
    ctx.closePath();
    // ears
    ctx.moveTo(c - r * 0.25, c - r * 0.3);
    ctx.lineTo(c - r * 0.5, c - r * 0.4);
    ctx.lineTo(c - r * 0.25, c - r * 0.2);
    ctx.closePath();
    ctx.moveTo(c + r * 0.25, c - r * 0.3);
    ctx.lineTo(c + r * 0.5, c - r * 0.4);
    ctx.lineTo(c + r * 0.25, c - r * 0.2);
    ctx.closePath();
  }
}

function drawIcon(ctx, S, name, pal) {
  const c = S / 2;
  const r = S * 0.3;
  silhouette(ctx, S, name);
  // (the path above is already on ctx; rebuild it on a scratch ctx is wasteful, so
  // we simply use ctx's current path for fill and re-issue it for the clip below.)
  ctx.save();
  ctx.fillStyle = pal.fill;
  ctx.fill();
  ctx.restore();

  // hatching inside the carved area
  ctx.save();
  silhouette(ctx, S, name);
  ctx.clip();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = pal.hatch;
  ctx.lineWidth = 2.6;
  ctx.translate(c, c);
  ctx.rotate(-0.94);
  for (let y = -S * 0.8; y <= S * 0.8; y += 7.5) {
    ctx.beginPath();
    ctx.moveTo(-S * 0.8, y);
    ctx.lineTo(S * 0.8, y);
    ctx.stroke();
  }
  ctx.restore();

  // contour + features
  ctx.save();
  ctx.strokeStyle = pal.line;
  ctx.fillStyle = pal.line;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = S * 0.026;
  if (name === "sol") {
    // rays
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const r0 = r * 1.06;
      const r1 = r * (i % 3 === 0 ? 1.5 : 1.28);
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      ctx.lineTo(c + Math.cos(a - 0.09) * r1 * 0.86, c + Math.sin(a - 0.09) * r1 * 0.86);
      ctx.lineTo(c + Math.cos(a + 0.09) * r1 * 0.86, c + Math.sin(a + 0.09) * r1 * 0.86);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(c, c, r * 0.94, 0, Math.PI * 2);
    ctx.stroke();
    // a face, cut simple
    ctx.beginPath();
    ctx.arc(c - r * 0.3, c - r * 0.16, r * 0.11, 0, Math.PI * 2);
    ctx.arc(c + r * 0.3, c - r * 0.16, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c + r * 0.14, r * 0.4, 0.34, Math.PI - 0.34);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c - r * 0.62, c + r * 0.5);
    ctx.quadraticCurveTo(c, c + r * 0.86, c + r * 0.62, c + r * 0.5);
    ctx.stroke();
  } else if (name === "santo") {
    // halo
    ctx.lineWidth = S * 0.036;
    ctx.beginPath();
    ctx.arc(c, c - r * 0.4, r * 0.4, Math.PI * 1.08, Math.PI * 2.02);
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.12 + (i / 6) * 0.86);
      ctx.beginPath();
      ctx.lineWidth = S * 0.014;
      ctx.moveTo(c + Math.cos(a) * r * 0.46, c - r * 0.4 + Math.sin(a) * r * 0.46);
      ctx.lineTo(c + Math.cos(a) * r * 0.6, c - r * 0.4 + Math.sin(a) * r * 0.6);
      ctx.stroke();
    }
    // face
    ctx.lineWidth = S * 0.022;
    ctx.beginPath();
    ctx.arc(c - r * 0.1, c - r * 0.4, r * 0.045, 0, Math.PI * 2);
    ctx.arc(c + r * 0.1, c - r * 0.4, r * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(c, c - r * 0.38);
    ctx.lineTo(c - r * 0.03, c - r * 0.29);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c, c - r * 0.26, r * 0.1, 0.25, Math.PI - 0.25);
    ctx.stroke();
    // robe: collar, belt, folds
    ctx.beginPath();
    ctx.moveTo(c - r * 0.2, c - r * 0.1);
    ctx.lineTo(c, c + r * 0.06);
    ctx.lineTo(c + r * 0.2, c - r * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c - r * 0.36, c + r * 0.3);
    ctx.quadraticCurveTo(c, c + r * 0.38, c + r * 0.36, c + r * 0.3);
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.lineWidth = S * 0.015;
      ctx.moveTo(c + i * r * 0.17, c + r * 0.06);
      ctx.lineTo(c + i * r * 0.21, c + r * 0.72);
      ctx.stroke();
    }
    // praying hands
    ctx.lineWidth = S * 0.02;
    ctx.beginPath();
    ctx.moveTo(c, c + r * 0.1);
    ctx.quadraticCurveTo(c - r * 0.12, c + r * 0.26, c, c + r * 0.34);
    ctx.quadraticCurveTo(c + r * 0.12, c + r * 0.26, c, c + r * 0.1);
    ctx.stroke();
  } else {
    // devil grin, eyes
    ctx.lineWidth = S * 0.024;
    ctx.beginPath();
    ctx.arc(c - r * 0.11, c - r * 0.42, r * 0.05, 0, Math.PI * 2);
    ctx.arc(c + r * 0.11, c - r * 0.42, r * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(c - r * 0.19, c - r * 0.24);
    ctx.quadraticCurveTo(c, c - r * 0.1, c + r * 0.19, c - r * 0.24);
    ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(c + sx * r * 0.05, c - r * 0.19);
      ctx.lineTo(c + sx * r * 0.1, c - r * 0.06);
      ctx.lineTo(c + sx * r * 0.16, c - r * 0.2);
      ctx.closePath();
      ctx.fill();
    }
    // body folds
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.lineWidth = S * 0.016;
      ctx.moveTo(c + i * r * 0.15, c + r * 0.1);
      ctx.quadraticCurveTo(c + i * r * 0.2, c + r * 0.42, c + i * r * 0.13, c + r * 0.7);
      ctx.stroke();
    }
    // tail, curling out of the hem
    ctx.lineWidth = S * 0.022;
    ctx.beginPath();
    ctx.moveTo(c + r * 0.3, c + r * 0.72);
    ctx.bezierCurveTo(c + r * 0.86, c + r * 0.86, c + r * 0.94, c + r * 0.4, c + r * 0.66, c + r * 0.36);
    ctx.stroke();
    // pitchfork, leaning
    ctx.beginPath();
    ctx.lineWidth = S * 0.017;
    ctx.moveTo(c - r * 0.56, c + r * 0.72);
    ctx.lineTo(c - r * 0.8, c - r * 0.5);
    ctx.stroke();
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(c - r * 0.8 + i * r * 0.1, c - r * 0.46);
      ctx.lineTo(c - r * 0.82 + i * r * 0.1, c - r * 0.66);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function iconCanvases(name) {
  const key = name;
  if (iconCache.has(key)) return iconCache.get(key);
  const black = document.createElement("canvas");
  black.width = ICON_S;
  black.height = ICON_S;
  const bc = black.getContext("2d");
  drawIcon(bc, ICON_S, name, passPalette(false));

  const red = document.createElement("canvas");
  red.width = ICON_S;
  red.height = ICON_S;
  const rc = red.getContext("2d");
  drawIcon(rc, ICON_S, name, passPalette(true));

  const out = { black, red };
  iconCache.set(key, out);
  return out;
}

/* ------------------------------------------------------------- ornaments */

function rosette(ctx, x, y, r, lw, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a + 0.5) * r * 0.9, y + Math.sin(a + 0.5) * r * 0.9, x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.quadraticCurveTo(x + Math.cos(a - 0.5) * r * 0.9, y + Math.sin(a - 0.5) * r * 0.9, x, y);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

// A carved plate: double rule + a dotted "rope" in the border band + corner flowers.
function carvedFrame(ctx, x, y, w, h, opts = {}) {
  const { color = INK, lw = 2.4, inner = 8, rope = true, corners = true, alpha = 1 } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = Math.max(0.8, lw * 0.45);
  ctx.strokeRect(x + inner, y + inner, w - inner * 2, h - inner * 2);
  if (rope) {
    ctx.setLineDash([2.4, 6.5]);
    ctx.lineWidth = lw * 0.9;
    ctx.beginPath();
    ctx.moveTo(x + inner * 0.5, y + inner * 0.5);
    ctx.lineTo(x + w - inner * 0.5, y + inner * 0.5);
    ctx.lineTo(x + w - inner * 0.5, y + h - inner * 0.5);
    ctx.lineTo(x + inner * 0.5, y + h - inner * 0.5);
    ctx.lineTo(x + inner * 0.5, y + inner * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (corners) {
    const r = Math.min(13, w * 0.09, h * 0.13);
    rosette(ctx, x + inner * 0.5, y + inner * 0.5, r, lw * 0.8, color);
    rosette(ctx, x + w - inner * 0.5, y + inner * 0.5, r, lw * 0.8, color);
    rosette(ctx, x + inner * 0.5, y + h - inner * 0.5, r, lw * 0.8, color);
    rosette(ctx, x + w - inner * 0.5, y + h - inner * 0.5, r, lw * 0.8, color);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ world */

export function mount({ world, track, song, controls, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "air-world";

  const paperCv = document.createElement("canvas");
  paperCv.className = "air-cv air-paper";
  const printCv = document.createElement("canvas");
  printCv.className = "air-cv air-print";

  const mast = document.createElement("div");
  mast.className = "air-mast";
  mast.innerHTML = `<div class="who"></div><div class="what"></div><div class="rule"></div>`;
  mast.querySelector(".who").textContent = song.artist || "airam capuani";
  mast.querySelector(".what").textContent = song.album || "que diabo é deus?";

  const rank = document.createElement("div");
  rank.className = "air-rank";
  rank.innerHTML = `<b>${String(song.rank).padStart(2, "0")}</b><span>${song.scrobbles || 0}×</span>`;

  const side = document.createElement("div");
  side.className = "air-side";
  side.textContent = `folheto · ${song.title || ""} · ${track.bpm || 80} bpm`;

  const hint = document.createElement("div");
  hint.className = "air-hint";
  hint.textContent = "arraste: rolar o bloco · passar: tinta vermelha · clique: carimbar";

  const stanza = document.createElement("div");
  stanza.className = "air-stanza";
  stanza.innerHTML = `<div class="air-ghost air-top"></div><div class="air-lines"></div><div class="air-ghost air-bot"></div>`;

  const dock = document.createElement("div");
  dock.className = "air-dock";
  dock.innerHTML = `
    <button type="button" class="air-b" data-a="close">← parede</button>
    <button type="button" class="air-b" data-a="prev">◀◀</button>
    <button type="button" class="air-b air-play" data-a="play">pausa</button>
    <button type="button" class="air-b" data-a="next">▶▶</button>
    <div class="air-rail"><i data-fill></i><b data-knob></b></div>
    <span class="air-time" data-time>0:00 / 0:00</span>
    <button type="button" class="air-b air-clock" data-a="clock">áudio: yt</button>
    <input class="air-vol" type="range" min="0" max="100" value="${controls.getVolume?.() ?? 80}">
  `;

  root.append(paperCv, printCv, mast, rank, side, hint, stanza, dock);
  world.appendChild(root);

  const paperCtx = paperCv.getContext("2d");
  const printCtx = printCv.getContext("2d");
  let width = w;
  let height = h;
  let ratio = dpr;

  /* ------------------------------------------------------------- layout */
  let L = null;
  function computeLayout() {
    const pad = Math.max(22, Math.min(52, width * 0.033));
    const stanzaW = Math.min(838, width * 0.7);
    const stanzaH = Math.min(372, height * 0.5);
    const blockW = Math.min(468, width * 0.38);
    const blockH = Math.min(158, height * 0.215);
    L = {
      pad,
      mast: { x: pad, y: Math.max(16, height * 0.035) },
      rank: { x: width - pad - 70, y: Math.max(16, height * 0.035) },
      side: { x: width - pad * 0.62, y: height * 0.44 },
      hint: { x: pad, y: height - 46 - 16 },
      stanza: {
        x: Math.round((width - stanzaW) / 2),
        y: Math.round(height * 0.385),
        w: Math.round(stanzaW),
        h: Math.round(stanzaH),
      },
      block: {
        w: Math.round(blockW),
        h: Math.round(blockH),
        y: Math.round(Math.max(94, height * 0.13)),
        minX: pad,
        maxX: width - pad - Math.round(blockW),
      },
    };
    mast.style.left = `${L.mast.x}px`;
    mast.style.top = `${L.mast.y}px`;
    mast.style.width = `${Math.min(340, width * 0.3)}px`;
    rank.style.left = `${L.rank.x}px`;
    rank.style.top = `${L.rank.y}px`;
    side.style.left = `${L.side.x}px`;
    side.style.top = `${L.side.y}px`;
    side.style.height = `${height * 0.3}px`;
    hint.style.left = `${L.hint.x}px`;
    hint.style.top = `${L.hint.y}px`;
    const st = L.stanza;
    stanza.style.left = `${st.x + 26}px`;
    stanza.style.top = `${st.y + 22}px`;
    stanza.style.width = `${st.w - 52}px`;
    stanza.style.height = `${st.h - 44}px`;
  }

  /* --------------------------------------------------------- paper field */
  let paperImg = null;
  function buildPaper() {
    const c = document.createElement("canvas");
    c.width = Math.max(2, Math.floor(width * ratio));
    c.height = Math.max(2, Math.floor(height * ratio));
    const x = c.getContext("2d");
    x.setTransform(ratio, 0, 0, ratio, 0, 0);

    const g = x.createLinearGradient(0, 0, width * 0.35, height);
    g.addColorStop(0, PAPER_HI);
    g.addColorStop(0.5, PAPER);
    g.addColorStop(1, PAPER_LO);
    x.fillStyle = g;
    x.fillRect(0, 0, width, height);

    // woven paper fibres (tile, so it is one fill)
    const tile = document.createElement("canvas");
    tile.width = 56;
    tile.height = 56;
    const tc = tile.getContext("2d");
    for (let i = 0; i < 56; i += 3) {
      tc.fillStyle = "rgba(255,255,255,.5)";
      tc.fillRect(0, i, 56, 1);
      tc.fillStyle = "rgba(160,140,105,.16)";
      tc.fillRect(i, 0, 1, 56);
    }
    for (let i = 0; i < 34; i++) {
      tc.fillStyle = `rgba(120,100,70,${0.06 + seeded(i) * 0.1})`;
      tc.fillRect(seeded(i * 2.1) * 56, seeded(i * 3.3) * 56, 1.6, 1.6);
    }
    x.save();
    x.globalAlpha = 0.55;
    x.fillStyle = x.createPattern(tile, "repeat");
    x.fillRect(0, 0, width, height);
    x.restore();

    // foxing — old paper spots
    for (let i = 0; i < 46; i++) {
      const fx = seeded(i * 7.7 + 3) * width;
      const fy = seeded(i * 5.3 + 9) * height;
      const rr = 4 + seeded(i * 9.1) * 30;
      const rg = x.createRadialGradient(fx, fy, 0, fx, fy, rr);
      rg.addColorStop(0, "rgba(150,120,70,.13)");
      rg.addColorStop(0.6, "rgba(150,120,70,.05)");
      rg.addColorStop(1, "rgba(150,120,70,0)");
      x.fillStyle = rg;
      x.beginPath();
      x.arc(fx, fy, rr, 0, Math.PI * 2);
      x.fill();
    }

    // plate mark: the press indentation around the printed area
    const inset = Math.max(14, Math.min(26, width * 0.018));
    x.save();
    x.strokeStyle = "rgba(120,98,64,.24)";
    x.lineWidth = 1.1;
    x.strokeRect(inset, inset, width - inset * 2, height - inset * 2 - 46);
    x.strokeStyle = "rgba(255,255,255,.4)";
    x.strokeRect(inset + 1.4, inset + 1.4, width - inset * 2 - 2.8, height - inset * 2 - 49);
    x.restore();

    // soft edge darkening so the paper curves
    const vg = x.createRadialGradient(width * 0.5, height * 0.44, Math.min(width, height) * 0.34, width * 0.5, height * 0.5, Math.max(width, height) * 0.8);
    vg.addColorStop(0, "rgba(120,96,60,0)");
    vg.addColorStop(1, "rgba(120,96,60,.2)");
    x.fillStyle = vg;
    x.fillRect(0, 0, width, height);
    paperImg = c;
  }

  /* --------------------------------------------------------- block state */
  const block = { x: 0, y: 0, roll: 0, xv: 0, seeded: false };
  let pressAt = -9;
  let hoverIcon = -1;
  const hoverAmt = [0, 0, 0];
  let stamps = [];
  const trails = [];
  const ICONS = ["santo", "diabo", "sol"];
  ICONS.forEach(iconCanvases);

  function clampBlockX(x) {
    return clamp(x, L.block.minX, Math.max(L.block.minX, L.block.maxX));
  }

  /* ------------------------------------------------------------ stanza DOM */
  const plain = Array.isArray(track.plainLyrics) ? track.plainLyrics.filter(Boolean) : [];
  const cues = track.lyricsMode === "synced" && Array.isArray(track.lyrics) ? track.lyrics : [];
  const STANZA = 6;
  const linesEl = stanza.querySelector(".air-lines");
  const ghostTop = stanza.querySelector(".air-top");
  const ghostBot = stanza.querySelector(".air-bot");
  const measureCv = document.createElement("canvas").getContext("2d");
  let lineEls = [];
  let lastStanza = -2;
  let lastNow = -2;
  let firstBuild = true;
  let durCache = Math.max(30, track.duration || 180);

  function allLines() {
    if (plain.length) return plain;
    return cues.filter((c) => (c.text || "").trim()).map((c) => c.text);
  }
  const LINES = allLines();
  const nLines = Math.max(1, LINES.length);

  function lineTime(i) {
    if (plain.length) return (i / nLines) * durCache;
    const cue = cues.filter((c) => (c.text || "").trim())[i];
    return cue ? cue.t : 0;
  }

  function fitFont(texts, boxW, boxH) {
    // the type must fit the carved frame: measure the longest verse and shrink
    let size = Math.min(28, Math.max(17, boxH * 0.115));
    measureCv.font = `${size}px "IM Fell English", Georgia, serif`;
    let widest = 0;
    for (const tx of texts) widest = Math.max(widest, measureCv.measureText(tx).width);
    if (widest > boxW && widest > 0) size = Math.max(13, (size * boxW) / widest);
    return size;
  }

  function buildStanza(stanzaIdx, animate) {
    const start = stanzaIdx * STANZA;
    const texts = LINES.slice(start, start + STANZA);
    const boxW = L.stanza.w - 84;
    const boxH = L.stanza.h - 96;
    const size = fitFont(texts, boxW, Math.max(120, boxH));
    linesEl.style.fontSize = `${size.toFixed(1)}px`;
    linesEl.innerHTML = "";
    lineEls = texts.map((tx, i) => {
      const d = document.createElement("div");
      d.className = "air-line";
      d.textContent = tx;
      d.addEventListener("click", () => controls.seek?.(lineTime(start + i)));
      linesEl.appendChild(d);
      return d;
    });
    ghostTop.textContent = start > 0 ? LINES[start - 1] : "";
    ghostBot.textContent = LINES[start + STANZA] || "";
    ghostTop.style.fontSize = `${Math.max(11, size * 0.56).toFixed(1)}px`;
    ghostBot.style.fontSize = `${Math.max(11, size * 0.56).toFixed(1)}px`;
    if (animate) {
      linesEl.classList.remove("air-fresh");
      void linesEl.offsetWidth;
      linesEl.classList.add("air-fresh");
    }
    lastNow = -2;
  }

  function updateLyrics(t, dur) {
    if (!LINES.length) return;
    durCache = Math.max(30, dur || durCache);
    const total = nLines;
    const idx = clamp(Math.floor((t / durCache) * total), 0, total - 1);
    const stanzaIdx = Math.floor(idx / STANZA);
    if (stanzaIdx !== lastStanza) {
      lastStanza = stanzaIdx;
      buildStanza(stanzaIdx, !firstBuild);
      firstBuild = false;
    }
    const now = idx - stanzaIdx * STANZA;
    if (now !== lastNow) {
      lastNow = now;
      lineEls.forEach((el, i) => {
        el.classList.toggle("now", i === now);
        el.classList.toggle("past", i < now);
      });
    }
  }

  /* ------------------------------------------------------------- pointer */
  let dragAccum = 0;
  const pointer = makePointer(root, {
    onDown: () => {
      dragAccum = 0;
      root.classList.add("is-dragging");
    },
    onMove: (st) => {
      if (!st.down) return;
      const dx = st.vx;
      block.x = clampBlockX(block.x + dx);
      block.roll += dx / (L.block.w * 0.42);
      dragAccum += Math.abs(dx);
      if (dragAccum > 26) {
        dragAccum = 0;
        trails.push({ x: block.x, y: block.y + (seeded(trails.length * 3.1) - 0.5) * 5, rot: block.roll * 0.16, born: perfNow });
        if (trails.length > 44) trails.shift();
      }
    },
    onUp: (st, e, moved) => {
      root.classList.remove("is-dragging");
      if (moved > 8) return;
      // click: stamp the carved ornament right here
      const x = pointer.state.x;
      const y = pointer.state.y;
      const st = L.stanza;
      if (x > st.x - 8 && x < st.x + st.w + 8 && y > st.y - 8 && y < st.y + st.h + 8) return;
      if (y > height - 52) return;
      stamps.push({ x, y, rot: (seeded(stamps.length * 7.3) - 0.5) * 0.5, born: perfNow, life: 26 });
      if (stamps.length > 26) stamps.shift();
      pressAt = perfNow;
    },
  });
  scope.add(() => pointer.dispose());

  /* -------------------------------------------------------------- transport */
  const playBtn = dock.querySelector('[data-a="play"]');
  const clockBtn = dock.querySelector('[data-a="clock"]');
  const timeEl = dock.querySelector("[data-time]");
  const fillEl = dock.querySelector("[data-fill]");
  const knobEl = dock.querySelector("[data-knob]");
  dock.querySelector('[data-a="close"]').addEventListener("click", () => controls.close());
  dock.querySelector('[data-a="prev"]').addEventListener("click", () => controls.prev());
  dock.querySelector('[data-a="next"]').addEventListener("click", () => controls.next());
  playBtn.addEventListener("click", () => {
    playBtn.textContent = controls.togglePlay() ? "pausa" : "tocar";
  });
  clockBtn.addEventListener("click", () => {
    clockBtn.textContent = controls.toggleClockSource() ? "áudio: yt" : "áudio: visual";
  });
  dock.querySelector(".air-vol").addEventListener("input", (e) => controls.setVolume(Number(e.target.value)));
  const rail = dock.querySelector(".air-rail");
  bindSeek(rail, controls);
  // the printed colophon is a control surface: it must not also roll the block
  dock.addEventListener("pointerdown", (e) => e.stopPropagation());

  /* ----------------------------------------------------------------- draw */
  const tracker = makeBeatTracker(4);
  let perfNow = 0;

  function drawIconBlock(ctx, x, y, wdt, hgt, rot, alpha, hoverVec, redOff) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x + wdt / 2, y + hgt / 2);
    ctx.rotate(rot);
    ctx.translate(-wdt / 2, -hgt / 2);

    const iconSize = Math.min(hgt * 0.66, wdt * 0.24);
    const gap = (wdt - iconSize * 3) / 4;

    // red pass — a whole second impression, pushed off-register
    ctx.save();
    ctx.translate(redOff, -redOff * 0.72);
    carvedFrame(ctx, 0, 0, wdt, hgt, { color: RED, lw: 2.6, inner: 9, alpha: 0.5 });
    ICONS.forEach((name, i) => {
      const ic = iconCanvases(name);
      const ix = gap + i * (iconSize + gap);
      const iy = (hgt - iconSize) / 2;
      ctx.globalAlpha = alpha * (0.26 + hoverVec[i] * 0.5);
      ctx.drawImage(ic.red, ix, iy, iconSize, iconSize);
    });
    ctx.restore();

    // black pass
    carvedFrame(ctx, 0, 0, wdt, hgt, { color: INK, lw: 2.5, inner: 9, alpha: 1 });
    ICONS.forEach((name, i) => {
      const ic = iconCanvases(name);
      const ix = gap + i * (iconSize + gap);
      const iy = (hgt - iconSize) / 2;
      ctx.globalAlpha = alpha * 1;
      ctx.drawImage(ic.black, ix, iy + (hoverVec[i] > 0.01 ? -1.4 * hoverVec[i] : 0), iconSize, iconSize);
      // hovered: a carved red ring tightens around the figure
      if (hoverVec[i] > 0.01) {
        ctx.save();
        ctx.globalAlpha = alpha * hoverVec[i] * 0.85;
        ctx.strokeStyle = RED;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(gap + i * (iconSize + gap) + iconSize / 2, hgt / 2, iconSize * 0.52, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    });
    ctx.restore();
  }

  function paint(t, snd, trk) {
    const ctx = fitCanvas(printCv, width, height, ratio);
    ctx.clearRect(0, 0, width, height);
    if (paperImg) ctx.drawImage(paperImg, 0, 0, width, height);

    const beat = clamp(1 - (t - pressAt) / 0.42, 0, 1);
    const redOff = 2.1 + (snd?.beatPulse || 0) * 2.6 + beat * 3.4;
    const st = L.stanza;

    // ---- impressions left by the rolling block (a frieze across the top band)
    for (let i = trails.length - 1; i >= 0; i--) {
      const tr = trails[i];
      const age = perfNow - tr.born;
      const a = clamp(1 - age / 34, 0, 1);
      if (a <= 0.01) {
        trails.splice(i, 1);
        continue;
      }
      drawIconBlock(ctx, tr.x, tr.y, L.block.w, L.block.h, tr.rot, 0.16 * a, [0, 0, 0], 1.4);
    }

    // ---- stamped ornaments
    for (let i = stamps.length - 1; i >= 0; i--) {
      const sp = stamps[i];
      const age = perfNow - sp.born;
      const a = clamp(1 - age / sp.life, 0, 1);
      if (a <= 0.01) {
        stamps.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = 0.16 + a * 0.62;
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot + age * 0.02);
      rosette(ctx, 1.2, -1.1, 15 * (0.5 + a * 0.5), 1.4, RED);
      rosette(ctx, 0, 0, 15 * (0.5 + a * 0.5), 1.8, INK);
      ctx.restore();
    }

    // ---- the stanza frame: red impression, then black impression (off-register)
    ctx.save();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.3;
    ctx.strokeRect(st.x + redOff, st.y - redOff * 0.6, st.w, st.h);
    ctx.restore();

    // clean paper inside the frame so the type always sits on unprinted ground
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = PAPER_HI;
    ctx.fillRect(st.x + 9, st.y + 9, st.w - 18, st.h - 18);
    ctx.restore();
    carvedFrame(ctx, st.x, st.y, st.w, st.h, { color: INK, lw: 2.6, inner: 10, alpha: 1 });
    rosette(ctx, st.x + st.w / 2, st.y + 10, 9, 1.5, INK);
    rosette(ctx, st.x + st.w / 2, st.y + st.h - 10, 9, 1.5, INK);

    // ---- the carved block itself, alive under the hand
    drawIconBlock(
      ctx,
      block.x,
      block.y + Math.sin(block.roll) * 1.6,
      L.block.w,
      L.block.h,
      block.roll * 0.16,
      1,
      hoverAmt,
      redOff
    );

    // ---- red rule between the block band and the stanza, a printed divider
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = RED;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([1.5, 5]);
    ctx.beginPath();
    ctx.moveTo(L.pad, (L.block.y + L.block.h + st.y) / 2 + 8);
    ctx.lineTo(width - L.pad, (L.block.y + L.block.h + st.y) / 2 + 8);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // ---- beat ticks in the left margin (a carved metronome strip)
    const ticks = 12;
    const activeTick = ((snd?.beatIndex ?? 0) % ticks + ticks) % ticks;
    for (let i = 0; i < ticks; i++) {
      const ty = st.y + 12 + (i / (ticks - 1)) * (st.h - 24);
      const on = i === activeTick;
      ctx.fillStyle = on ? RED : "rgba(24,20,16,.22)";
      ctx.fillRect(L.pad - 12, ty, on ? 7 : 3.4, 1.6);
    }

    // ---- press flash: the whole plate takes the pressure for a heartbeat
    if (beat > 0.02) {
      ctx.save();
      ctx.globalAlpha = beat * 0.1;
      ctx.fillStyle = RED;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // ---- print grain (cached tile) + a faint red wash so the sheet is not sterile
    drawGrain(ctx, width, height, t, 0.045, 150);
  }

  /* ------------------------------------------------------------------ loop */
  computeLayout();
  buildPaper();
  fitCanvas(printCv, width, height, ratio);
  block.x = clampBlockX((width - L.block.w) / 2);
  block.y = L.block.y;
  firstBuild = true;
  updateLyrics(0, durCache);

  if (document.fonts?.ready?.then) {
    document.fonts.ready.then(() => {
      lastStanza = -2;
      const idx = clamp(Math.floor((perfNow / durCache) * nLines), 0, nLines - 1);
      buildStanza(Math.floor(idx / STANZA), false);
      firstBuild = false;
    }).catch(() => {});
  }

  scope.add(() => {
    paperImg = null;
  });

  return {
    onClockStatus(label, isYt) {
      clockBtn.textContent = isYt ? "áudio: yt" : "áudio: visual";
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr || ratio;
      computeLayout();
      buildPaper();
      fitCanvas(printCv, width, height, ratio);
      block.x = clampBlockX(block.x || (width - L.block.w) / 2);
      block.y = L.block.y;
      lastStanza = -2;
    },
    draw(dt, t, snd, dur) {
      perfNow = t;
      pointer.update(dt);
      const trk = tracker.step(dt, t, snd || {});

      // hover the carved figures
      const iconSize = Math.min(L.block.h * 0.66, L.block.w * 0.24);
      const gap = (L.block.w - iconSize * 3) / 4;
      let hit = -1;
      if (pointer.state.inside) {
        for (let i = 0; i < 3; i++) {
          const cx = block.x + gap + i * (iconSize + gap) + iconSize / 2;
          const cy = block.y + L.block.h / 2;
          if (Math.hypot(pointer.state.x - cx, pointer.state.y - cy) < iconSize * 0.62) hit = i;
        }
      }
      hoverIcon = hit;
      for (let i = 0; i < 3; i++) {
        const target = i === hoverIcon ? 1 : 0;
        hoverAmt[i] += (target - hoverAmt[i]) * clamp(dt * 7, 0, 1);
      }
      if (pointer.state.down && Math.abs(pointer.state.vx) > 0.2) {
        // drag velocity is already applied in onMove; nothing per-frame
      }
      updateLyrics(t, dur || durCache);
      paint(t, snd, trk);

      const pct = dur > 0 ? clamp(t / dur, 0, 1) : 0;
      fillEl.style.width = `${(pct * 100).toFixed(2)}%`;
      knobEl.style.left = `${(pct * 100).toFixed(2)}%`;
      timeEl.textContent = `${fmtTime(t)} / ${fmtTime(dur || durCache)}`;
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
