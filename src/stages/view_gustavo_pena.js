// Album World: Gustavo Pena "El Príncipe" — "Archivo 1" (1979/80, Uruguayan
// home-recorded folk archive; #39 "Canto de aquí para allá", #95 "La marea de natal")
//
// Concept — THE ARCHIVE. The cover is a black-and-white 1979/80 contact print:
// blown white sky, a figure sitting in a doorway, dust and scratches. So the world
// is the room that photo was taken in, at night, under one brass desk lamp: a
// physical archive desk. The lyric line is TYPED onto a real index card sitting in
// a typewriter, with the carriage riding above the platen; when the line passes the
// card is pulled out of the machine and filed into the open drawer on the right.
// A reel-to-reel deck (real three.js reel: extruded flange with three cut-outs,
// oxide tape pack, brass hub, capstan, head block + PMREM studio env) turns with the
// music. Everything is paper or metal: fibre, deckle edges, ink bite, brass sheen.
//
// Palette (from the sleeve, pushed warm by lamplight): room black #0B0806,
// desk oak #2A1C10, lamp ochre #F0C083, card cream #E7DCC4, manila #C79A5B,
// ribbon red #8E3B2C, brass #B98B4A.
//
// Interaction: drag the drawer out (springs back) · wheel scrolls the filed cards ·
// hover a card to lift it toward you · click a card to seek to that line.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import {
  injectStyle,
  makeScope,
  makePointer,
  makeThreeKit,
  fitCanvas,
  drawGrain,
  mountTransport,
  hexToRgba,
} from "./album_kit.js";

const STYLE_ID = "style-view-gustavo-pena";

const WALL = "#0B0806";
const DESK = "#2A1C10";
const CREAM = "#E7DCC4";
const CREAM_DK = "#C9BC9C";
const INK = "#241C14";
const INK_SOFT = "#5B4B36";
const MANILA = "#C79A5B";
const RIBBON = "#8E3B2C";
const BRASS = "#B98B4A";
const LAMP = "#F0C083";

const F_TYPE = '"Special Elite", "JetBrains Mono", ui-monospace, monospace';
const F_MONO = '"JetBrains Mono", ui-monospace, monospace';
const F_HAND = '"Caveat", cursive';

/* ------------------------------------------------------------------ styles */

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .gp-world { position:absolute; inset:0; overflow:hidden; background:${WALL};
      color:${CREAM}; user-select:none; cursor:default;
      font-family:${F_TYPE}; }
    .gp-cv { position:absolute; inset:0; width:100%; height:100%; display:block; }
    .gp-back { z-index:1; }
    .gp-gl { position:absolute; z-index:2; }
    .gp-gl canvas { display:block; width:100% !important; height:100% !important; }
    .gp-mid { z-index:3; }
    .gp-ink { z-index:6; pointer-events:none; }

    /* masthead: a card of the archive itself, typeset on the wall */
    .gp-head { position:absolute; z-index:8; pointer-events:none; }
    .gp-head .kicker { font-family:${F_MONO}; font-size:9.5px; letter-spacing:.36em;
      text-transform:uppercase; color:${hexToRgba(LAMP, 0.72)}; }
    .gp-head .album { display:flex; align-items:baseline; gap:9px; margin-top:3px; }
    .gp-head .album b { font-family:${F_TYPE}; font-weight:400; font-size:clamp(20px,2.05vw,27px);
      letter-spacing:.005em; color:${CREAM}; line-height:1;
      text-shadow:0 0 22px ${hexToRgba(LAMP, 0.22)}; }
    .gp-head .album i { font-family:${F_MONO}; font-style:normal; font-size:9.5px;
      letter-spacing:.16em; color:${hexToRgba(CREAM, 0.46)}; text-transform:uppercase; }
    .gp-head .song { font-family:${F_HAND}; font-size:clamp(16px,1.55vw,21px);
      color:${hexToRgba(MANILA, 0.95)}; margin-top:5px; letter-spacing:.01em; }
    .gp-head .meta { display:flex; align-items:center; gap:9px; margin-top:7px;
      font-family:${F_MONO}; font-size:9px; letter-spacing:.3em; text-transform:uppercase;
      color:${hexToRgba(CREAM, 0.34)}; }
    .gp-head .meta s { width:22px; height:1px; background:${hexToRgba(CREAM, 0.24)};
      display:block; text-decoration:none; }

    /* handwritten marginalia, pinned low left */
    .gp-hint { position:absolute; z-index:8; pointer-events:none;
      font-family:${F_HAND}; font-size:15.5px; line-height:1.15;
      color:${hexToRgba(CREAM, 0.34)}; text-align:left; }
    .gp-hint b { font-weight:400; color:${hexToRgba(MANILA, 0.62)}; }

    .gp-err { position:absolute; z-index:30; left:300px; top:300px; font-family:monospace;
      font-size:10px; color:#f66; }
    @media (max-width: 980px) {
      .gp-head .album b { font-size:19px; }
      .gp-hint { font-size:13px; }
    }
  `
  );
}

/* ---------------------------------------------------------------- utilities */

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

// Word wrap that never breaks inside a word unless the word is genuinely wider
// than the column (and never inside a surrogate pair). Spanish accents measure
// and wrap exactly like plain letters.
function wrapText(ctx, text, maxW) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  const pushHard = (word) => {
    // break a single over-long token by code point
    const cps = Array.from(word);
    let buf = "";
    for (const ch of cps) {
      if (ctx.measureText(buf + ch).width > maxW && buf) {
        lines.push(buf);
        buf = ch;
      } else buf += ch;
    }
    cur = buf;
  };
  for (const word of words) {
    const probe = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(probe).width <= maxW) {
      cur = probe;
    } else if (!cur) {
      pushHard(word);
    } else {
      lines.push(cur);
      cur = "";
      if (ctx.measureText(word).width > maxW) pushHard(word);
      else cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

// Pick the largest type size that fits `text` inside maxW x maxH in at most maxLines.
function fitText(ctx, text, maxW, maxH, maxLines, sizes, fontOf) {
  let best = null;
  for (const s of sizes) {
    ctx.font = fontOf(s);
    const lines = wrapText(ctx, text, maxW);
    const lh = s * 1.24;
    if (lines.length <= maxLines && lines.length * lh <= maxH) {
      best = { size: s, lines, lh };
      break;
    }
    best = best || { size: s, lines, lh };
  }
  return best;
}

/* ------------------------------------------------------------------- world */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "gp-world";

  const backCv = document.createElement("canvas");
  backCv.className = "gp-cv gp-back";
  const glBox = document.createElement("div");
  glBox.className = "gp-gl";
  const glCv = document.createElement("canvas");
  glBox.appendChild(glCv);
  const midCv = document.createElement("canvas");
  midCv.className = "gp-cv gp-mid";
  const inkCv = document.createElement("canvas");
  inkCv.className = "gp-cv gp-ink";

  const head = document.createElement("div");
  head.className = "gp-head";
  head.innerHTML = `
    <div class="kicker">gustavo pena · el príncipe</div>
    <div class="album"><b>Archivo 1</b><i>1979 / 80</i></div>
    <div class="song"></div>
    <div class="meta"><span>nº ${String(song.rank).padStart(2, "0")}</span><s></s>
      <span>${song.scrobbles}×</span><s></s><span>${track.bpm || 72} bpm</span></div>
  `;
  head.querySelector(".song").textContent = song.title;

  const hint = document.createElement("div");
  hint.className = "gp-hint";
  hint.innerHTML = `<b>tirá del cajón</b> · rueda para hojear<br><b>clic en una ficha</b> para ir a ese verso`;

  root.append(backCv, glBox, midCv, head, hint, inkCv);
  world.appendChild(root);

  const transport = mountTransport({
    root,
    controls,
    track,
    song,
    variant: "tape",
    theme: {
      ink: CREAM,
      dim: hexToRgba(CREAM, 0.5),
      accent: LAMP,
      accent2: MANILA,
      bg: "rgba(10,7,4,0.9)",
      border: hexToRgba(LAMP, 0.2),
      font: F_MONO,
    },
  });
  scope.add(() => transport.dispose());

  let width = w;
  let height = h;
  let ratio = dpr || 1;
  let err = "";

  /* --------------------------------------------------------------- cue list */

  const cues = (() => {
    const out = [];
    const synced = track.lyricsMode === "synced" && Array.isArray(track.lyrics) && track.lyrics.length;
    if (synced) {
      for (const c of track.lyrics) {
        const text = (c.text || "").trim();
        if (!text) {
          if (out.length && out[out.length - 1].text !== "") out.push({ t: c.t, text: "" });
          continue;
        }
        if (out.length && Math.abs(out[out.length - 1].t - c.t) < 0.3) continue;
        out.push({ t: c.t, text });
      }
      if (out.length && out[0].t > 5) out.unshift({ t: 0.4, text: "" });
    } else if (Array.isArray(track.plainLyrics) && track.plainLyrics.length) {
      const dur = track.duration || 180;
      track.plainLyrics.forEach((text, i) => {
        if (text) out.push({ t: (i / track.plainLyrics.length) * dur, text });
      });
    }
    if (!out.length) out.push({ t: 0.4, text: "" });
    return out;
  })();

  function cueIndex(t) {
    let idx = -1;
    for (let i = 0; i < cues.length; i++) {
      if (cues[i].t <= t + 0.12) idx = i;
      else break;
    }
    return idx;
  }
  function cueSpan(i) {
    const a = cues[i];
    const b = cues[i + 1];
    return b ? clamp(b.t - a.t, 1.2, 14) : 5;
  }

  /* ------------------------------------------------------------------ layout */

  let L = {};
  let paperTile = null;

  function layout() {
    const W = width;
    const H = height;
    const dockH = Math.max(46, Math.min(60, H * 0.072));
    const deskY = Math.round(H * 0.315);
    L = {
      W,
      H,
      dockH,
      deskY,
      // hero card in the typewriter
      card: {
        x: Math.round(W * 0.098),
        y: Math.round(H * 0.238),
        w: Math.round(Math.min(W * 0.3, H * 0.58)),
        h: Math.round(H * 0.388),
      },
      // typewriter body (baked)
      type: {
        x: Math.round(W * 0.026),
        y: Math.round(H * 0.578),
        w: Math.round(Math.min(W * 0.418, H * 0.78)),
        h: Math.round(H * 0.246),
      },
      // reel deck window
      gl: {
        x: Math.round(W * 0.618),
        y: Math.round(H * 0.012),
        w: Math.round(W * 0.372),
        h: Math.round(H * 0.29),
      },
      // contact print of the sleeve, pinned in the gap
      print: {
        x: Math.round(W * 0.462),
        y: Math.round(H * 0.052),
        s: Math.round(Math.min(W * 0.115, H * 0.21)),
      },
      // open drawer
      dr: {
        x0: Math.round(W * 0.496),
        x1: Math.round(W * 0.988),
        front: Math.round(H * 0.858),
        depth: Math.round(H * 0.415),
        face: Math.round(Math.max(26, H * 0.05)),
      },
      head: { x: Math.round(W * 0.048), y: Math.round(H * 0.046) },
      hint: { x: Math.round(W * 0.05), y: Math.round(H * 0.845) },
    };
    head.style.left = `${L.head.x}px`;
    head.style.top = `${L.head.y}px`;
    head.style.maxWidth = `${Math.round(W * 0.3)}px`;
    hint.style.left = `${L.hint.x}px`;
    hint.style.top = `${L.hint.y}px`;
    glBox.style.left = `${L.gl.x}px`;
    glBox.style.top = `${L.gl.y}px`;
    glBox.style.width = `${L.gl.w}px`;
    glBox.style.height = `${L.gl.h}px`;

    paperTile = makePaperTile();
    bakeBack();
    bakeType();
    if (kit) kit.resize(L.gl.w, L.gl.h, ratio);
  }

  /* ------------------------------------------------------------ paper fibre */

  function makePaperTile() {
    const s = 192;
    const c = document.createElement("canvas");
    c.width = s;
    c.height = s;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(s, s);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = 236 + Math.random() * 19;
      img.data[i] = n;
      img.data[i + 1] = n * 0.985;
      img.data[i + 2] = n * 0.94;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // long fibres
    ctx.globalAlpha = 0.1;
    ctx.strokeStyle = "#8d7f60";
    ctx.lineWidth = 0.6;
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const a = Math.random() * Math.PI;
      const len = 4 + Math.random() * 22;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 + 2, x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = "#6d5f45";
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 0.4 + Math.random() * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  }

  /* -------------------------------------------------- static background bake */

  let backBaked = null;
  let typeBaked = null;

  function bakeBack() {
    const { W, H, deskY } = L;
    const c = document.createElement("canvas");
    c.width = Math.max(2, Math.floor(W * ratio));
    c.height = Math.max(2, Math.floor(H * ratio));
    const ctx = c.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    backBaked = c;

    // --- wall
    const wall = ctx.createLinearGradient(0, 0, 0, deskY + 20);
    wall.addColorStop(0, "#080605");
    wall.addColorStop(0.55, "#120D09");
    wall.addColorStop(1, "#1A120C");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, deskY + 24);

    // wallpaper: faint vertical ribs
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = "#E5B77C";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, deskY);
      ctx.stroke();
    }
    ctx.restore();

    // lamp pool on the wall (upper left)
    const pool = ctx.createRadialGradient(W * 0.14, H * 0.17, 12, W * 0.14, H * 0.17, W * 0.52);
    pool.addColorStop(0, "rgba(255,214,158,0.30)");
    pool.addColorStop(0.35, "rgba(214,152,88,0.12)");
    pool.addColorStop(1, "rgba(20,12,6,0)");
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, W, deskY + 30);

    // --- desk surface
    const desk = ctx.createLinearGradient(0, deskY, 0, H);
    desk.addColorStop(0, "#33210F");
    desk.addColorStop(0.24, "#2C1C0E");
    desk.addColorStop(1, "#150D06");
    ctx.fillStyle = desk;
    ctx.beginPath();
    ctx.moveTo(-4, deskY + 8);
    ctx.quadraticCurveTo(W * 0.5, deskY - 6, W + 4, deskY + 10);
    ctx.lineTo(W + 4, H + 4);
    ctx.lineTo(-4, H + 4);
    ctx.closePath();
    ctx.fill();

    // lamp light on the desk, thrown from the upper left
    const dpool = ctx.createRadialGradient(W * 0.26, H * 0.55, 24, W * 0.26, H * 0.55, W * 0.56);
    dpool.addColorStop(0, "rgba(255,203,138,0.26)");
    dpool.addColorStop(0.4, "rgba(196,132,68,0.1)");
    dpool.addColorStop(1, "rgba(10,6,3,0)");
    ctx.fillStyle = dpool;
    ctx.fillRect(0, deskY - 6, W, H - deskY + 6);

    // oak grain
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-4, deskY + 8);
    ctx.quadraticCurveTo(W * 0.5, deskY - 6, W + 4, deskY + 10);
    ctx.lineTo(W + 4, H + 4);
    ctx.lineTo(-4, H + 4);
    ctx.closePath();
    ctx.clip();
    for (let i = 0; i < 74; i++) {
      const y = deskY + (i / 74) * (H - deskY) + seeded(i * 3.3) * 5;
      ctx.strokeStyle = i % 7 === 0 ? "rgba(12,7,3,0.5)" : "rgba(255,199,132,0.045)";
      ctx.lineWidth = i % 7 === 0 ? 1.5 : 0.8 + seeded(i * 1.7) * 1.6;
      ctx.beginPath();
      for (let x = -10; x <= W + 10; x += 26) {
        const yy = y + Math.sin((x / W) * 9 + i * 1.3) * (2.2 + seeded(i * 5.1) * 4.6);
        if (x === -10) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.restore();

    // tape residue + a pencil scratch on the desk top
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = "#E8C79A";
    ctx.beginPath();
    ctx.ellipse(W * 0.35, H * 0.94, W * 0.075, H * 0.016, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- lamp arm + shade (upper left corner)
    drawLamp(ctx, W, H);

    // --- pinned contact print of the sleeve
    drawContactPrint(ctx);

    // --- shadow well behind the reel deck
    ctx.save();
    const sh = ctx.createRadialGradient(
      L.gl.x + L.gl.w * 0.5,
      L.gl.y + L.gl.h * 0.94,
      10,
      L.gl.x + L.gl.w * 0.5,
      L.gl.y + L.gl.h * 0.94,
      L.gl.w * 0.6
    );
    sh.addColorStop(0, "rgba(0,0,0,0.72)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh;
    ctx.fillRect(L.gl.x - 40, L.gl.y + L.gl.h * 0.6, L.gl.w + 80, L.gl.h * 0.9);
    ctx.restore();
  }

  function drawLamp(ctx, W, H) {
    const bx = W * 0.045;
    const by = H * 0.055;
    const hx = W * 0.105;
    const hy = H * 0.185;
    ctx.save();
    // arm: two brass segments
    ctx.strokeStyle = "#5A4526";
    ctx.lineWidth = Math.max(3, W * 0.0042);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(bx - W * 0.03, H * 0.002);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = "#6E5731";
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    // hinge knuckle
    ctx.fillStyle = "#8A6B37";
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(4, W * 0.0055), 0, Math.PI * 2);
    ctx.fill();
    // shade: a cone seen from behind-left, mouth facing down-right
    const sw = W * 0.062;
    const shh = H * 0.052;
    const grad = ctx.createLinearGradient(hx - sw, hy - shh, hx + sw, hy + shh);
    grad.addColorStop(0, "#3B2E19");
    grad.addColorStop(0.45, "#6B5330");
    grad.addColorStop(1, "#4A3A20");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(hx - sw * 0.42, hy - shh * 0.72);
    ctx.lineTo(hx + sw * 0.42, hy - shh * 0.5);
    ctx.quadraticCurveTo(hx + sw * 1.02, hy + shh * 0.1, hx + sw * 0.82, hy + shh * 0.72);
    ctx.lineTo(hx - sw * 0.62, hy + shh * 0.86);
    ctx.quadraticCurveTo(hx - sw * 0.9, hy + shh * 0.1, hx - sw * 0.42, hy - shh * 0.72);
    ctx.closePath();
    ctx.fill();
    // rim highlight along the mouth
    ctx.strokeStyle = "rgba(255,213,150,0.42)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // bulb glow + light cone (additive, drawn straight into the bake)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(hx + sw * 0.3, hy + shh * 0.6, 2, hx + sw * 0.3, hy + shh * 0.6, W * 0.2);
    glow.addColorStop(0, "rgba(255,226,177,0.5)");
    glow.addColorStop(0.25, "rgba(255,188,118,0.15)");
    glow.addColorStop(1, "rgba(255,170,90,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W * 0.5, H * 0.6);
    // cone
    const cone = ctx.createLinearGradient(hx, hy, W * 0.34, H * 0.72);
    cone.addColorStop(0, "rgba(255,206,148,0.16)");
    cone.addColorStop(0.55, "rgba(255,190,124,0.05)");
    cone.addColorStop(1, "rgba(255,180,110,0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(hx + sw * 0.7, hy + shh * 0.7);
    ctx.lineTo(hx - sw * 0.5, hy + shh * 0.9);
    ctx.lineTo(W * 0.26, H * 0.86);
    ctx.lineTo(W * 0.62, H * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawContactPrint(ctx) {
    const p = L.print;
    if (!p.s) return;
    const pad = Math.round(p.s * 0.085);
    const pw = p.s;
    const ph = p.s;
    ctx.save();
    // paper backing
    ctx.translate(p.x + pw / 2, p.y + ph / 2);
    ctx.rotate(-0.035);
    ctx.shadowColor = "rgba(0,0,0,0.66)";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 9;
    ctx.fillStyle = "#D8CCB2";
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.shadowColor = "transparent";
    // the photograph itself (grayscale, warm, low contrast → silver gelatin)
    if (coverImg && coverImg.width) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-pw / 2 + pad, -ph / 2 + pad, pw - pad * 2, ph - pad * 2);
      ctx.clip();
      ctx.globalAlpha = 0.92;
      ctx.filter = "grayscale(1) contrast(1.06) brightness(0.92)";
      const iw = pw - pad * 2;
      const ih = ph - pad * 2;
      const sc = Math.max(iw / coverImg.width, ih / coverImg.height);
      ctx.drawImage(
        coverImg,
        -pw / 2 + pad + (iw - coverImg.width * sc) / 2,
        -ph / 2 + pad + (ih - coverImg.height * sc) / 2,
        coverImg.width * sc,
        coverImg.height * sc
      );
      ctx.filter = "none";
      ctx.globalAlpha = 1;
      // lamp warmth over the print
      const warm = ctx.createRadialGradient(-pw * 0.2, -ph * 0.25, 4, 0, 0, pw * 0.8);
      warm.addColorStop(0, "rgba(255,206,150,0.2)");
      warm.addColorStop(1, "rgba(18,10,4,0.44)");
      ctx.fillStyle = warm;
      ctx.fillRect(-pw / 2 + pad, -ph / 2 + pad, pw - pad * 2, ph - pad * 2);
      ctx.restore();
    }
    // pencil caption under the print
    ctx.fillStyle = "rgba(40,30,18,0.62)";
    ctx.font = `9px ${F_HAND}`;
    ctx.textAlign = "center";
    ctx.fillText("el príncipe, 1979", 0, ph / 2 - pad * 0.32);
    // tape corners
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = "#E9D9B4";
    ctx.rotate(0.06);
    ctx.fillRect(-pw * 0.42, -ph / 2 - 5, pw * 0.2, 11);
    ctx.fillRect(pw * 0.22, ph / 2 - 6, pw * 0.2, 11);
    ctx.restore();
  }

  /* ---------------------------------------------------------- typewriter bake */

  function bakeType() {
    const T = L.type;
    const c = document.createElement("canvas");
    c.width = Math.max(2, Math.floor(T.w * ratio));
    c.height = Math.max(2, Math.floor(T.h * ratio));
    const ctx = c.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    typeBaked = c;
    const w0 = T.w;
    const h0 = T.h;
    const platenY = Math.round(h0 * 0.128);
    const platenH = Math.max(20, Math.round(h0 * 0.165));

    // cast shadow on the desk
    ctx.save();
    const sash = ctx.createRadialGradient(w0 * 0.52, h0 * 0.92, 8, w0 * 0.52, h0 * 0.92, w0 * 0.62);
    sash.addColorStop(0, "rgba(0,0,0,0.6)");
    sash.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sash;
    ctx.fillRect(-w0 * 0.2, h0 * 0.5, w0 * 1.4, h0 * 0.6);
    ctx.restore();

    // ---- body shell (a 1950s portable, seen from slightly above)
    const bx = w0 * 0.03;
    const bw = w0 * 0.94;
    const by = platenY + platenH * 0.6;
    const bh = h0 - by - h0 * 0.04;
    ctx.save();
    const bodyGrad = ctx.createLinearGradient(bx, by, bx + bw * 0.4, by + bh);
    bodyGrad.addColorStop(0, "#3C3A31");
    bodyGrad.addColorStop(0.42, "#26241E");
    bodyGrad.addColorStop(1, "#14130F");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.03, by);
    ctx.lineTo(bx + bw * 0.97, by - platenH * 0.12);
    ctx.quadraticCurveTo(bx + bw, by + bh * 0.4, bx + bw * 0.965, by + bh);
    ctx.lineTo(bx + bw * 0.035, by + bh);
    ctx.quadraticCurveTo(bx, by + bh * 0.4, bx + bw * 0.03, by);
    ctx.closePath();
    ctx.fill();
    // lamp-lit top bevel
    ctx.strokeStyle = "rgba(255,214,158,0.24)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.04, by + 1);
    ctx.lineTo(bx + bw * 0.96, by - platenH * 0.1);
    ctx.stroke();
    ctx.restore();

    // ---- typebar fan + segment (the busy metal under the platen)
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx + bw * 0.1, by - platenH * 0.1, bw * 0.8, bh * 0.36);
    ctx.clip();
    ctx.strokeStyle = "rgba(196,178,146,0.2)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      const a = -0.5 + (i / 25) * 1.0;
      const cx = bx + bw * 0.5;
      const cy = by + bh * 0.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(a) * bw * 0.36, cy - Math.cos(a) * bh * 0.62);
      ctx.stroke();
    }
    ctx.restore();

    // ---- key bed: four rows of round keys, receding
    const kbY = by + bh * 0.36;
    const rows = 4;
    for (let r = 0; r < rows; r++) {
      const rt = r / (rows - 1);
      const y = kbY + rt * bh * 0.5;
      const inset = bw * (0.1 + rt * 0.045);
      const n = 12;
      const keyR = Math.max(5.5, (bw / 15) * (0.5 + rt * 0.16) * 0.5);
      for (let i = 0; i < n; i++) {
        const x = bx + inset + (i / (n - 1)) * (bw - inset * 2);
        const lit = clamp(1 - Math.hypot((x - bx - bw * 0.32) / bw, (y - kbY - bh * 0.3) / bh) * 1.6, 0, 1);
        ctx.beginPath();
        ctx.arc(x, y, keyR, 0, Math.PI * 2);
        const kg = ctx.createRadialGradient(x - keyR * 0.35, y - keyR * 0.4, 0.5, x, y, keyR);
        kg.addColorStop(0, `rgba(${Math.round(230 + 20 * lit)},${Math.round(220 + 16 * lit)},${Math.round(198 + 14 * lit)},1)`);
        kg.addColorStop(0.7, "#BFB49C");
        kg.addColorStop(1, "#5C5344");
        ctx.fillStyle = kg;
        ctx.fill();
        if (r === 3 && i % 3 === 0) {
          // dark space bar band + shift keys at the front
          ctx.fillStyle = "rgba(20,18,14,0.9)";
        }
      }
    }
    // the front lip / nameplate
    ctx.fillStyle = "#1A1813";
    ctx.fillRect(bx + bw * 0.06, by + bh * 0.9, bw * 0.88, bh * 0.075);
    ctx.fillStyle = "rgba(233,214,178,0.5)";
    ctx.font = `9px ${F_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText("ARCHIVO · PORTAVOZ", bx + bw * 0.5, by + bh * 0.95);
    ctx.textAlign = "left";

    // ---- carriage rail (behind platen) + left/right end plates
    ctx.save();
    const railY = platenY - platenH * 0.72;
    ctx.fillStyle = "#2B2822";
    roundRect(ctx, bx + bw * 0.045, railY, bw * 0.91, platenH * 0.62, 3);
    ctx.fill();
    ctx.fillStyle = "#3A362D";
    roundRect(ctx, bx + bw * 0.045, railY, bw * 0.91, platenH * 0.24, 3);
    ctx.fill();
    // tick scale on the rail (the carriage's measuring strip)
    ctx.strokeStyle = "rgba(230,212,176,0.3)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 60; i++) {
      const x = bx + bw * 0.07 + (i / 60) * bw * 0.86;
      const big = i % 10 === 0;
      ctx.beginPath();
      ctx.moveTo(x, railY + platenH * 0.1);
      ctx.lineTo(x, railY + platenH * (big ? 0.4 : 0.26));
      ctx.stroke();
    }
    ctx.restore();

    // ---- platen (rubber roller) with a sheen
    ctx.save();
    const px = bx + bw * 0.055;
    const pw2 = bw * 0.89;
    const pg = ctx.createLinearGradient(0, platenY, 0, platenY + platenH);
    pg.addColorStop(0, "#0D0C0A");
    pg.addColorStop(0.18, "#4A453C");
    pg.addColorStop(0.34, "#2A2721");
    pg.addColorStop(0.62, "#171511");
    pg.addColorStop(1, "#0A0907");
    ctx.fillStyle = pg;
    roundRect(ctx, px, platenY, pw2, platenH, platenH * 0.5);
    ctx.fill();
    // specular line
    ctx.strokeStyle = "rgba(255,222,170,0.22)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px + platenH * 0.4, platenY + platenH * 0.26);
    ctx.lineTo(px + pw2 - platenH * 0.4, platenY + platenH * 0.26);
    ctx.stroke();
    // rubber roller knobs
    ctx.fillStyle = "#100F0C";
    ctx.beginPath();
    ctx.arc(px + 3, platenY + platenH * 0.5, platenH * 0.52, 0, Math.PI * 2);
    ctx.arc(px + pw2 - 3, platenY + platenH * 0.5, platenH * 0.52, 0, Math.PI * 2);
    ctx.fill();
    // paper bail: two little rollers on a bar
    ctx.strokeStyle = "rgba(214,196,164,0.5)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px + platenH * 0.6, platenY + platenH * 0.18);
    ctx.lineTo(px + pw2 - platenH * 0.6, platenY + platenH * 0.18);
    ctx.stroke();
    for (const fx of [0.22, 0.78]) {
      ctx.fillStyle = "#0E0D0B";
      ctx.beginPath();
      ctx.arc(px + pw2 * fx, platenY + platenH * 0.18, platenH * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // ---- carriage return lever (right end), resting
    ctx.save();
    ctx.translate(bx + bw * 0.955, platenY + platenH * 0.2);
    ctx.strokeStyle = "#6E5C39";
    ctx.lineWidth = Math.max(3, w0 * 0.006);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w0 * 0.035, -platenH * 0.5);
    ctx.stroke();
    ctx.fillStyle = "#8A7448";
    ctx.beginPath();
    ctx.arc(w0 * 0.035, -platenH * 0.5, Math.max(3, w0 * 0.005), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------- three.js */

  let kit = null;
  let THREE = null;
  let reelSpin = null;
  let hubSpin = null;
  let tapePack = null;
  let deckRoot = null;
  let reelTilt = null;
  let ready = false;

  async function initThree() {
    try {
      kit = await makeThreeKit({
        container: glBox,
        canvas: glCv,
        alpha: true,
        antialias: true,
        fov: 30,
        near: 0.1,
        far: 40,
        w: L.gl.w,
        h: L.gl.h,
        exposure: 1.02,
      });
      THREE = kit.THREE;
      kit.renderer.setClearAlpha(0);
      kit.addStudioEnv(["#FFF0D2", "#6B5A42", "#14100C", "#D8A96A", "#37302A"], {
        base: 0x090705,
        dist: 7,
        size: 6.5,
        height: 2.4,
        y: 0.5,
        topColor: "#FFE7C2",
      });

      const scene = kit.scene;
      const cam = kit.camera;
      cam.position.set(0.05, 0.62, 4.85);
      cam.lookAt(0, 0.12, 0);

      scene.add(new THREE.AmbientLight(0x2b241a, 0.9));
      const key = new THREE.DirectionalLight(0xffd9a4, 2.5);
      key.position.set(-3.2, 3.4, 3.2);
      scene.add(key);
      const fill = new THREE.DirectionalLight(0x9fb0c6, 0.45);
      fill.position.set(3.4, 0.4, 2.2);
      scene.add(fill);
      const rim = new THREE.DirectionalLight(0xe09a52, 1.1);
      rim.position.set(1.4, -1.6, -2.6);
      scene.add(rim);

      const matAlu = new THREE.MeshPhysicalMaterial({
        color: 0xc9c2b1,
        metalness: 0.94,
        roughness: 0.29,
        envMapIntensity: 1.75,
        clearcoat: 0.2,
        clearcoatRoughness: 0.4,
      });
      const matAluDim = new THREE.MeshPhysicalMaterial({
        color: 0x8a8477,
        metalness: 0.88,
        roughness: 0.44,
        envMapIntensity: 1.1,
      });
      const matTape = new THREE.MeshPhysicalMaterial({
        color: 0x241e1a,
        metalness: 0.18,
        roughness: 0.56,
        clearcoat: 0.42,
        clearcoatRoughness: 0.34,
        envMapIntensity: 0.9,
      });
      const matBrass = new THREE.MeshPhysicalMaterial({
        color: 0xb08a48,
        metalness: 0.9,
        roughness: 0.34,
        envMapIntensity: 1.5,
      });
      const matBakelite = new THREE.MeshPhysicalMaterial({
        color: 0x201d18,
        metalness: 0.22,
        roughness: 0.48,
        clearcoat: 0.5,
        clearcoatRoughness: 0.3,
        envMapIntensity: 0.8,
      });

      deckRoot = new THREE.Group();
      deckRoot.position.set(-0.05, -0.06, 0);
      scene.add(deckRoot);

      // deck plate + front lip
      const plate = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 1.85), matBakelite);
      plate.position.set(0, -0.7, 0.05);
      deckRoot.add(plate);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.2, 0.3), matAluDim);
      lip.position.set(0, -0.78, 0.88);
      deckRoot.add(lip);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.035, 0.05), matBrass);
      trim.position.set(0, -0.6, 0.46);
      deckRoot.add(trim);
      // feet
      for (const sx of [-1.5, 1.5]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.11, 14), matAluDim);
        foot.position.set(sx, -0.84, 0.72);
        deckRoot.add(foot);
      }

      // ---- supply reel (the real object)
      reelTilt = new THREE.Group();
      reelTilt.position.set(-0.62, 0.32, 0.12);
      reelTilt.rotation.set(-0.3, 0.36, 0.08);
      deckRoot.add(reelTilt);

      reelSpin = new THREE.Group();
      reelTilt.add(reelSpin);

      const flangeShape = new THREE.Shape();
      flangeShape.absarc(0, 0, 1.0, 0, Math.PI * 2, false);
      for (let k = 0; k < 3; k++) {
        const a0 = (k / 3) * Math.PI * 2 + 0.42;
        const a1 = a0 + (Math.PI * 2) / 3 - 0.84;
        const hole = new THREE.Path();
        hole.absarc(0, 0, 0.8, a0, a1, false);
        hole.absarc(0, 0, 0.45, a1, a0, true);
        hole.closePath();
        flangeShape.holes.push(hole);
      }
      const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        bevelSegments: 1,
        curveSegments: 44,
      });
      flangeGeo.center();
      const flangeFront = new THREE.Mesh(flangeGeo, matAlu);
      flangeFront.position.z = 0.11;
      reelSpin.add(flangeFront);
      const flangeBack = new THREE.Mesh(flangeGeo, matAluDim);
      flangeBack.position.z = -0.11;
      reelSpin.add(flangeBack);

      // tape pack (radius follows playback progress)
      tapePack = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.2, 44), matTape);
      tapePack.rotation.x = Math.PI / 2;
      reelSpin.add(tapePack);
      // oxide pack edge rims
      for (const z of [-0.085, 0.085]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.845, 0.014, 6, 40), matTape);
        rim.position.z = z;
        reelSpin.add(rim);
      }
      // hub + three brass spokes + centre screw
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.36, 26), matBrass);
      hub.rotation.x = Math.PI / 2;
      reelSpin.add(hub);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.2), matBrass);
        spoke.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0);
        spoke.rotation.z = a;
        reelSpin.add(spoke);
      }
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.44, 14), matAlu);
      screw.rotation.x = Math.PI / 2;
      reelSpin.add(screw);
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.028, 0.06), matBakelite);
      slot.position.z = 0.22;
      reelSpin.add(slot);
      // spindle shaft behind
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.7, 12), matAluDim);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.z = -0.3;
      reelSpin.add(shaft);

      // ---- take-up hub (smaller, spins faster)
      const hubTilt = new THREE.Group();
      hubTilt.position.set(1.12, 0.3, -0.02);
      hubTilt.rotation.set(-0.28, 0.42, 0.05);
      deckRoot.add(hubTilt);
      hubSpin = new THREE.Group();
      hubTilt.add(hubSpin);
      const smallFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 34), matAluDim);
      smallFlange.rotation.x = Math.PI / 2;
      hubSpin.add(smallFlange);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 28), matTape);
      core.rotation.x = Math.PI / 2;
      core.position.z = 0.02;
      hubSpin.add(core);
      const smallHub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 20), matBrass);
      smallHub.rotation.x = Math.PI / 2;
      hubSpin.add(smallHub);

      // ---- tape path: ribbon from the supply reel down to the head
      const ribbonMat = new THREE.MeshPhysicalMaterial({
        color: 0x1b1713,
        metalness: 0.3,
        roughness: 0.42,
        clearcoat: 0.6,
        envMapIntensity: 1.1,
      });
      const seg = (x0, y0, x1, y1) => {
        const len = Math.hypot(x1 - x0, y1 - y0);
        const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.035, 0.012), ribbonMat);
        m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.3);
        m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
        deckRoot.add(m);
      };
      seg(0.3, -0.36, 0.3, -0.62);
      seg(0.3, -0.62, 1.1, -0.62);
      seg(1.1, -0.62, 1.1, -0.2);
      // guide rollers at the bends
      for (const [rx, ry] of [
        [0.3, -0.62],
        [1.1, -0.62],
      ]) {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 16), matAlu);
        roller.rotation.x = Math.PI / 2;
        roller.position.set(rx, ry, 0.3);
        deckRoot.add(roller);
      }
      // head block + capstan
      const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.34), matBakelite);
      headBlock.position.set(0.62, -0.44, 0.3);
      deckRoot.add(headBlock);
      const headFace = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.06), matAlu);
      headFace.position.set(0.62, -0.36, 0.48);
      deckRoot.add(headFace);
      const capstan = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 12), matAlu);
      capstan.position.set(0.32, -0.44, 0.32);
      deckRoot.add(capstan);

      // a small brass nameplate on the deck front
      const nameplate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.02), matBrass);
      nameplate.position.set(-0.62, -0.58, 0.52);
      deckRoot.add(nameplate);

      kit.resize(L.gl.w, L.gl.h, ratio);
      ready = true;
    } catch (e) {
      err = String((e && e.message) || e).slice(0, 120);
      ready = false;
    }
  }

  initThree();
  scope.add(() => {
    if (kit) kit.dispose();
    kit = null;
  });

  /* ------------------------------------------------------------- interaction */

  let drawerOut = 0.55;
  let drawerVel = 0;
  let dragMode = null;
  let dragStartY = 0;
  let dragStartOut = 0;
  let hoverCard = -1;
  let hoverDrawer = false;
  let scrollRow = 0;
  let wheelAcc = 0;
  let hitCards = [];

  const pointer = makePointer(root, {
    onDown: (st) => {
      const d = L.dr;
      const overDrawer =
        st.x > d.x0 - 20 && st.x < d.x1 + 20 && st.y > L.dr.front - L.dr.depth * 0.95 && st.y < d.front + d.face + 30;
      if (overDrawer) {
        dragMode = "drawer";
        dragStartY = st.y;
        dragStartOut = drawerOut;
      } else {
        dragMode = "none";
      }
    },
    onUp: (st, e, moved) => {
      if (moved < 8 && dragMode !== "drawer") {
        // click a filed card → seek to its line
        for (const h of hitCards) {
          if (st.x >= h.x && st.x <= h.x + h.w && st.y >= h.y && st.y <= h.y + h.h) {
            controls.seek(h.t);
            for (const hh of hitCards) hh.c = false;
            h.c = true;
            flashAt = tNow;
            break;
          }
        }
      }
      dragMode = null;
    },
    onWheel: (st, e) => {
      wheelAcc += e.deltaY;
    },
    onLeave: () => {
      hoverCard = -1;
      hoverDrawer = false;
      dragMode = null;
    },
  });
  scope.add(() => pointer.dispose());

  /* ------------------------------------------------------------ card filing */

  const filed = []; // newest first: {t, text}
  let activeIdx = -2;
  let flying = [];
  let flashAt = -9;
  let tNow = 0;
  let lastDrawT = -99;

  function fileCard(cue) {
    if (!cue) return;
    filed.unshift({ t: cue.t, text: cue.text });
    if (filed.length > 120) filed.length = 120;
    scrollRow = 0;
    // a card that flies from the typewriter into the drawer
    const c = L.card;
    if (flying.length < 3) {
      flying.push({
        age: 0,
        life: 0.55,
        x0: c.x,
        y0: c.y,
        w0: c.w,
        h0: c.h,
        from: { text: cue.text, t: cue.t },
      });
    }
  }

  /* --------------------------------------------------------------- drawing */

  const tracker = makeBeatTracker(4);

  function cardDeckle(w0, h0, seed) {
    const pts = [];
    const amp = clamp(Math.min(w0, h0) * 0.006, 0.6, 2.2);
    const j = (i) => (seeded(seed * 2.7 + i * 1.31) - 0.5) * 2;
    const N = 7;
    for (let i = 0; i <= N; i++) pts.push([(i / N) * w0 + j(i) * amp * 0.4, j(i + 31) * amp]);
    for (let i = 0; i <= N; i++) pts.push([w0 + j(i + 60) * amp, (i / N) * h0 + j(i + 91) * amp * 0.4]);
    for (let i = 0; i <= N; i++) pts.push([w0 - (i / N) * w0 + j(i + 120) * amp * 0.4, h0 + j(i + 151) * amp]);
    for (let i = 0; i <= N; i++) pts.push([j(i + 180) * amp, h0 - (i / N) * h0 + j(i + 211) * amp * 0.4]);
    return pts;
  }

  // Draw an index card of the archive. Origin = top-left in card space.
  function drawCard(ctx, opts) {
    const {
      x = 0,
      y = 0,
      w: cw,
      h: ch,
      seed = 1,
      text = "",
      header = "",
      tag = "",
      stamp = "",
      scale = 1,
      index = 0,
      typed = 1,
      dim = 1,
      hero = false,
      lift = 0,
    } = opts;
    ctx.save();
    ctx.translate(x, y);
    if (scale !== 1) ctx.scale(scale, scale);
    ctx.rotate((seeded(seed * 5.3) - 0.5) * 0.024 + lift * 0.02);

    const pts = cardDeckle(cw, ch, seed);

    // cast shadow (real paper offset, not a CSS box)
    if (hero || lift > 0) {
      ctx.save();
      ctx.globalAlpha = 0.5 * dim;
      ctx.fillStyle = "rgba(0,0,0,0.62)";
      ctx.translate(4 + lift * 16, 7 + lift * 22);
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      ctx.filter = "blur(10px)";
      ctx.fill();
      ctx.filter = "none";
      ctx.restore();
    }

    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();

    // paper ground: cream with a warm graze from the lamp
    const g = ctx.createLinearGradient(0, 0, cw * 0.6, ch);
    g.addColorStop(0, "#EFE6D0");
    g.addColorStop(0.45, CREAM);
    g.addColorStop(1, CREAM_DK);
    ctx.fillStyle = g;
    ctx.globalAlpha = dim;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = 0.5 * dim;
    if (paperTile) {
      const pat = ctx.createPattern(paperTile, "repeat");
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, cw, ch);
      }
    }
    // lamp graze
    const lg = ctx.createRadialGradient(cw * 0.14, ch * 0.06, 4, cw * 0.2, ch * 0.1, cw * 1.1);
    lg.addColorStop(0, "rgba(255,226,178,0.34)");
    lg.addColorStop(1, "rgba(120,86,50,0.1)");
    ctx.globalAlpha = dim;
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, cw, ch);
    // aged edges
    ctx.globalAlpha = 0.3 * dim;
    ctx.strokeStyle = "#9C8459";
    ctx.lineWidth = 6;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // ---- the index card furniture
    ctx.save();
    ctx.translate(x, y);
    if (scale !== 1) ctx.scale(scale, scale);
    ctx.rotate((seeded(seed * 5.3) - 0.5) * 0.024 + lift * 0.02);
    ctx.globalAlpha = dim;
    const pad = Math.round(cw * 0.058);
    const ruleY = Math.round(ch * 0.185);

    // header: letterpress small caps + a red rule
    ctx.fillStyle = hexToRgba(INK_SOFT, 0.82);
    ctx.font = `${Math.max(7, Math.round(ch * 0.037))}px ${F_MONO}`;
    ctx.textAlign = "left";
    ctx.fillText(header, pad, ruleY - Math.round(ch * 0.036));
    if (tag) {
      ctx.textAlign = "right";
      ctx.fillStyle = hexToRgba(RIBBON, 0.8);
      ctx.fillText(tag, cw - pad, ruleY - Math.round(ch * 0.036));
      ctx.textAlign = "left";
    }
    ctx.strokeStyle = hexToRgba(RIBBON, 0.72);
    ctx.lineWidth = Math.max(1, ch * 0.005);
    ctx.beginPath();
    ctx.moveTo(pad, ruleY);
    ctx.lineTo(cw - pad, ruleY);
    ctx.stroke();

    // the typed line
    if (text) {
      const boxW = cw - pad * 2;
      const boxH = ch - ruleY - ch * 0.14;
      const fit = fitText(ctx, text, boxW, boxH, 4, [30, 27, 25, 23, 21, 19, 17, 15], (s) => `${s}px ${F_TYPE}`);
      ctx.fillStyle = INK;
      ctx.font = `${fit.size}px ${F_TYPE}`;
      const total = fit.lines.join("").length;
      const shown = Math.round(total * clamp(typed, 0, 1));
      let used = 0;
      const startY = ruleY + fit.lh * 0.92;
      for (let i = 0; i < fit.lines.length; i++) {
        const ln = fit.lines[i];
        if (used >= shown && typed < 1) break;
        const avail = Math.max(0, shown - used);
        const s = typed >= 1 ? ln : ln.slice(0, avail);
        used += ln.length;
        const yy = startY + i * fit.lh;
        // double-strike ghost, then the ribbon impression
        ctx.globalAlpha = 0.22 * dim;
        ctx.fillText(s, pad + 0.7, yy + 0.5);
        ctx.globalAlpha = 0.14 * dim;
        ctx.fillText(s, pad - 0.5, yy + 1.1);
        ctx.globalAlpha = dim;
        ctx.fillText(s, pad, yy);
      }
      // a pencil tick at the end of the last typed line
      if (typed >= 1) {
        ctx.globalAlpha = 0.5 * dim;
        ctx.strokeStyle = hexToRgba(RIBBON, 0.9);
        const last = fit.lines[fit.lines.length - 1] || "";
        const tw = ctx.measureText(last).width;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pad + tw + 6, startY + (fit.lines.length - 1) * fit.lh + fit.size * 0.2);
        ctx.lineTo(pad + tw + 16, startY + (fit.lines.length - 1) * fit.lh + fit.size * 0.2 + 3);
        ctx.stroke();
      }
    } else {
      // an empty take: the archivist's dots
      ctx.fillStyle = hexToRgba(INK_SOFT, 0.5);
      ctx.font = `${Math.round(ch * 0.1)}px ${F_TYPE}`;
      ctx.fillText("·  ·  ·", pad, ruleY + ch * 0.16);
    }

    // bottom stamp: take time + card number
    ctx.globalAlpha = 0.5 * dim;
    ctx.font = `${Math.max(7, Math.round(ch * 0.034))}px ${F_MONO}`;
    ctx.fillStyle = hexToRgba(INK_SOFT, 0.9);
    ctx.fillText(stamp, pad, ch - Math.round(ch * 0.052));
    ctx.textAlign = "right";
    ctx.fillStyle = hexToRgba(RIBBON, 0.7);
    ctx.fillText(index >= 0 ? `ficha ${String(index + 1).padStart(2, "0")}` : "", cw - pad, ch - Math.round(ch * 0.052));
    ctx.textAlign = "left";
    // punched hole
    ctx.globalAlpha = 0.22 * dim;
    ctx.fillStyle = "#3A2C1B";
    ctx.beginPath();
    ctx.arc(cw - pad * 0.7, pad * 0.7, Math.max(2, ch * 0.014), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  let carriageX = 0;

  function drawTypewriterCard(ctx, t, cue, idx, forceFull, dt) {
    const c = L.card;
    const span = cueSpan(idx);
    const age = cue ? t - cue.t : 99;
    const typeDur = clamp(span * 0.2, 0.4, 0.95);
    const typed = forceFull ? 1 : clamp(age / typeDur, 0, 1);
    // the carriage travels left as the line is typed, then returns
    const targetShift = -typed * c.w * 0.235;
    carriageX += (targetShift - carriageX) * clamp(dt * 10, 0, 1);
    drawCard(ctx, {
      x: c.x + carriageX,
      y: c.y,
      w: c.w,
      h: c.h,
      seed: 3 + (idx % 7) * 1.7,
      text: cue ? cue.text : "",
      header: "archivo 1 · cinta 3 · lado a",
      tag: "· 7½ ips",
      stamp: cue ? fmtStamp(cue.t) : "00:00",
      index: idx,
      typed,
      hero: true,
      dim: 1,
    });
    return { typed, shift: carriageX };
  }

  function fmtStamp(t) {
    const m = Math.floor(Math.max(0, t) / 60);
    const s = Math.floor(Math.max(0, t) % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function drawDrawer(ctx, t, snd) {
    const d = L.dr;
    const open = clamp(drawerOut, 0, 1);
    const frontY = d.front + open * 14;
    const depth = 10 + d.depth * open;
    const backY = frontY - depth;
    const inset = depth * 0.19;
    const bx0 = d.x0 + inset;
    const bx1 = d.x1 - inset;

    // drawer body walls (two side quads + back wall) — dark steel
    ctx.save();
    ctx.fillStyle = "#1B1712";
    ctx.beginPath();
    ctx.moveTo(d.x0, frontY);
    ctx.lineTo(bx0, backY);
    ctx.lineTo(bx1, backY);
    ctx.lineTo(d.x1, frontY);
    ctx.closePath();
    ctx.fill();
    // interior floor: warm metal, lit from the left
    const fg = ctx.createLinearGradient(d.x0, frontY, d.x1, backY);
    fg.addColorStop(0, "#584630");
    fg.addColorStop(0.35, "#3A2E20");
    fg.addColorStop(1, "#221B13");
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(bx0 + 8, backY + 6);
    ctx.lineTo(bx1 - 8, backY + 6);
    ctx.lineTo(d.x1 - 10, frontY - 4);
    ctx.lineTo(d.x0 + 10, frontY - 4);
    ctx.closePath();
    ctx.fill();
    // floor ribs (drawer bottom slats)
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = "#E3C08C";
    for (let i = 1; i < 9; i++) {
      const u = i / 9;
      ctx.beginPath();
      ctx.moveTo(d.x0 + 10 + (bx0 + 8 - d.x0 - 10) * u, frontY - 4 + (backY + 6 - frontY + 4) * u);
      ctx.lineTo(d.x1 - 10 + (bx1 - 8 - d.x1 + 10) * u, frontY - 4 + (backY + 6 - frontY + 4) * u);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // manila folder tabs standing at the back of the tray
    const folders = ["CINTAS", "CARTAS", "78/80"];
    ctx.save();
    for (let i = 0; i < folders.length; i++) {
      const u = 0.16 + i * 0.3;
      const fx = bx0 + (bx1 - bx0) * u;
      const fy = backY + depth * 0.1;
      const fw = (bx1 - bx0) * 0.15;
      const fh = Math.max(18, depth * 0.26);
      ctx.fillStyle = hexToRgba(MANILA, 0.5 + i * 0.06);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + fw * 0.35, fy - fh);
      ctx.lineTo(fx + fw, fy - fh);
      ctx.lineTo(fx + fw, fy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hexToRgba("#3A2A16", 0.6);
      ctx.font = `8px ${F_MONO}`;
      ctx.textAlign = "left";
      ctx.fillText(folders[i], fx + fw * 0.4, fy - fh * 0.45);
    }
    ctx.restore();

    // ---- filed cards: shingled rows, back of the tray first
    hitCards = [];
    const cols = width < 980 ? 3 : 4;
    const rows = 3;
    const visStart = scrollRow * cols;
    const innerW = bx1 - bx0;
    const cardW = (innerW / cols) * 0.74;
    const cardH = Math.min(cardW * 1.42, Math.max(56, depth * 0.72));
    for (let row = rows - 1; row >= 0; row--) {
      const v = clamp(row / (rows - 1), 0, 1);
      const depthT = 0.2 + v * 0.66;
      const cyp = backY + depth * depthT;
      const sc = (0.86 + (1 - v) * 0.14) * clamp(open * 1.6, 0.55, 1);
      for (let col = 0; col < cols; col++) {
        const slot = row * cols + col;
        const i = visStart + slot;
        const rec = filed[i];
        if (!rec) continue;
        const isHover = i === hoverCard;
        const grow = isHover ? 1.3 : 1;
        const seed = 2.3 + i * 0.77;
        const rot = (seeded(seed) - 0.5) * 0.06 + (isHover ? -0.03 : 0);
        // files sit behind one another, tucked toward the tray's back edge
        const lean = 0.06 + v * 0.02;
        const u = (col + 0.5) / cols;
        const cxp = bx0 + innerW * (0.08 + u * 0.84) + (seeded(seed * 1.7) - 0.5) * 8;
        const cw = cardW * sc * grow;
        const chh = cardH * sc * grow;
        ctx.save();
        ctx.translate(cxp - cw / 2, cyp - chh);
        ctx.rotate(rot - lean * 0.4);
        // paper body (deckled)
        const pts = cardDeckle(cw, chh, seed);
        ctx.beginPath();
        pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        if (isHover) {
          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,0.7)";
          ctx.shadowBlur = 16;
          ctx.shadowOffsetY = 6;
          ctx.fillStyle = "#F2E9D3";
          ctx.fill();
          ctx.restore();
        }
        const pg = ctx.createLinearGradient(0, 0, 0, chh);
        pg.addColorStop(0, i === 0 ? "#F1E8D2" : "#E6DBC1");
        pg.addColorStop(1, "#CFC2A3");
        ctx.fillStyle = pg;
        ctx.globalAlpha = isHover ? 1 : 0.97;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "rgba(58,42,22,0.32)";
        ctx.lineWidth = 1;
        ctx.stroke();
        // typed contents
        ctx.save();
        ctx.clip();
        const pad = cw * 0.1;
        const fs = Math.max(7.5, Math.min(13, cw * 0.105));
        ctx.font = `${Math.max(6, fs * 0.72)}px ${F_MONO}`;
        ctx.fillStyle = "rgba(74,58,34,0.6)";
        ctx.textAlign = "left";
        ctx.fillText(fmtStamp(rec.t), pad, chh * 0.16);
        ctx.fillStyle = hexToRgba(RIBBON, 0.6);
        ctx.fillRect(pad, chh * 0.2, cw * 0.34, 1.2);
        ctx.font = `${fs}px ${F_TYPE}`;
        ctx.fillStyle = "#2A2118";
        ctx.globalAlpha = isHover ? 0.96 : 0.78;
        const lines = wrapText(ctx, rec.text || "· · ·", cw - pad * 2);
        const showN = isHover ? 4 : 3;
        for (let k = 0; k < Math.min(lines.length, showN); k++) {
          ctx.fillText(lines[k], pad, chh * 0.34 + k * fs * 1.24);
        }
        ctx.restore();
        // fresh card: warm rim
        if (i === 0) {
          ctx.globalAlpha = 0.4 + snd.kick * 0.34;
          ctx.strokeStyle = hexToRgba(LAMP, 0.85);
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        if (t - flashAt < 0.5) {
          ctx.globalAlpha = clamp(1 - (t - flashAt) / 0.5, 0, 1) * 0.6;
          ctx.fillStyle = hexToRgba(LAMP, 1);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        hitCards.push({ x: cxp - cw / 2, y: cyp - chh, w: cw, h: chh, t: rec.t, i });
        ctx.restore();
      }
    }

    // ---- the drawer front (slides out toward the viewer)
    const faceH = d.face * (0.86 + open * 0.2);
    const fy = frontY + 2;
    ctx.save();
    // front panel
    const fgr = ctx.createLinearGradient(0, fy, 0, fy + faceH);
    fgr.addColorStop(0, "#4A3E2C");
    fgr.addColorStop(0.14, "#332A1E");
    fgr.addColorStop(1, "#161310");
    ctx.fillStyle = fgr;
    roundRect(ctx, d.x0, fy, d.x1 - d.x0, faceH, 3);
    ctx.fill();
    // edge highlight
    ctx.strokeStyle = "rgba(255,214,158,0.26)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(d.x0 + 2, fy + 0.5);
    ctx.lineTo(d.x1 - 2, fy + 0.5);
    ctx.stroke();
    // label holder with the song title, typed on a slip of paper
    const lw = Math.min((d.x1 - d.x0) * 0.34, 230);
    const lx = d.x0 + 18;
    ctx.save();
    ctx.translate(lx, fy + faceH * 0.24);
    ctx.rotate(-0.012);
    ctx.fillStyle = "#D9CBB0";
    ctx.fillRect(0, 0, lw, faceH * 0.52);
    ctx.fillStyle = "rgba(255,232,190,0.18)";
    ctx.fillRect(0, 0, lw, 2);
    ctx.fillStyle = hexToRgba("#2A2118", 0.86);
    ctx.font = `${Math.max(8, faceH * 0.22)}px ${F_TYPE}`;
    const label = String(song.title).toUpperCase();
    let ls = label;
    while (ctx.measureText(ls).width > lw - 12 && ls.length > 3) ls = ls.slice(0, -2);
    if (ls !== label) ls += "…";
    ctx.fillText(ls, 6, faceH * 0.36);
    ctx.fillStyle = hexToRgba("#2A2118", 0.5);
    ctx.font = `${Math.max(6, faceH * 0.15)}px ${F_MONO}`;
    ctx.fillText(`${filed.length} fichas · nº${String(song.rank).padStart(2, "0")}`, 6, faceH * 0.5 + 2);
    ctx.restore();
    // brass cup handle
    const hx = d.x1 - 70;
    const hy = fy + faceH * 0.5;
    ctx.strokeStyle = "#6B5330";
    ctx.lineWidth = Math.max(5, faceH * 0.14);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hx - 18, hy);
    ctx.quadraticCurveTo(hx, hy + 5, hx + 18, hy);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,226,176,0.5)";
    ctx.lineWidth = Math.max(1, faceH * 0.03);
    ctx.beginPath();
    ctx.moveTo(hx - 16, hy - 2);
    ctx.quadraticCurveTo(hx, hy + 2, hx + 16, hy - 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawFlying(dt, t) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i];
      f.age += dt;
      const p = clamp(f.age / f.life, 0, 1);
      if (p >= 1) {
        flying.splice(i, 1);
        continue;
      }
      const e = p * p * (3 - 2 * p);
      const c = L.card;
      const d = L.dr;
      const tx = (d.x0 + d.x1) / 2;
      const ty = d.front - 40;
      const x = c.x + (tx - c.x) * e;
      const y = c.y + (ty - c.y) * e - Math.sin(e * Math.PI) * 90;
      const s = 1 - 0.72 * e;
      const r = e * 0.5;
      ctx.save();
      ctx.translate(x + c.w / 2, y + c.h / 2);
      ctx.rotate(r);
      ctx.scale(s, s);
      ctx.globalAlpha = 1 - e * 0.35;
      drawCard(ctx, {
        x: -c.w / 2,
        y: -c.h / 2,
        w: c.w,
        h: c.h,
        seed: 5 + i * 2.3,
        text: f.from.text,
        header: "archivo 1 · cinta 3 · lado a",
        tag: "",
        stamp: fmtStamp(f.from.t),
        index: -1,
        typed: 1,
        dim: 0.9,
      });
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------ frame paint */

  function drawBack(t, snd) {
    const ctx = fitCanvas(backCv, width, height, ratio);
    ctx.clearRect(0, 0, width, height);
    if (backBaked) ctx.drawImage(backBaked, 0, 0, width, height);

    // dust in the lamp beam
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const n = 54;
    for (let i = 0; i < n; i++) {
      const u = seeded(i * 3.77);
      const v = seeded(i * 7.13 + 4);
      const bx = width * (0.1 + u * 0.42) + Math.sin(t * 0.22 + i) * 16;
      const by = height * (0.08 + v * 0.72) + Math.cos(t * 0.18 + i * 1.4) * 10 - ((t * 4 + i * 13) % 22);
      const r = 0.5 + seeded(i * 11.3) * 1.5;
      ctx.globalAlpha = 0.1 + seeded(i * 5.9) * 0.34;
      ctx.fillStyle = LAMP;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // the working light breathing with the music
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const lx = width * 0.14;
    const ly = height * 0.2;
    const gg = ctx.createRadialGradient(lx, ly, 4, lx, ly, width * 0.34);
    gg.addColorStop(0, `rgba(255,214,160,${0.05 + snd.rms * 0.05})`);
    gg.addColorStop(1, "rgba(255,190,120,0)");
    ctx.fillStyle = gg;
    ctx.fillRect(0, 0, width * 0.6, height * 0.7);
    ctx.restore();
  }

  function drawMid(t, snd, dt, cue, idx, forceFull) {
    const ctx = fitCanvas(midCv, width, height, ratio);
    ctx.clearRect(0, 0, width, height);

    drawDrawer(ctx, t, snd);

    // ---- the typewriter: card first, then the machine over its bottom edge
    const tw = drawTypewriterCard(ctx, t, cue, idx, forceFull, dt);
    if (typeBaked) ctx.drawImage(typeBaked, L.type.x, L.type.y, L.type.w, L.type.h);

    // the carriage: a brass paper guide riding with the sheet on both edges
    const c = L.card;
    const T = L.type;
    const platenTop = T.y + T.h * 0.128;
    const cx0 = c.x + tw.shift;
    const cx1 = cx0 + c.w;
    ctx.save();
    for (const [gx, dir] of [
      [cx0, -1],
      [cx1, 1],
    ]) {
      ctx.fillStyle = "rgba(24,21,16,0.9)";
      ctx.fillRect(gx - 5, c.y - 2, 10, platenTop - c.y + 6);
      const gr = ctx.createLinearGradient(gx - 5, 0, gx + 5, 0);
      gr.addColorStop(0, "#6E5731");
      gr.addColorStop(0.4, "#C9A464");
      gr.addColorStop(1, "#5A4626");
      ctx.fillStyle = gr;
      ctx.fillRect(gx - 3.6, c.y - 4, 7.2, platenTop - c.y + 8);
      // felt pad at the top of the guide
      ctx.fillStyle = hexToRgba(RIBBON, 0.85);
      ctx.fillRect(gx - 5, c.y - 6, 10, 5);
      // tiny wheel
      ctx.fillStyle = "#2A241B";
      ctx.beginPath();
      ctx.arc(gx, platenTop - 4, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,220,168,0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
      void dir;
    }
    // the ribbon itself: a thin red-black band across the guides
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = hexToRgba(RIBBON, 0.8);
    ctx.fillRect(cx0 + 6, platenTop - 9, c.w - 12, 1.6);
    ctx.restore();

    // a small pencil + a stray rubber band resting on the desk
    drawDeskProps(ctx, t);

    drawFlying(dt, t);
  }

  function drawDeskProps(ctx, t) {
    const x = L.card.x + L.card.w * 0.5;
    const y = L.type.y + L.type.h * 0.955;
    ctx.save();
    // pencil
    ctx.translate(x + 40, y - 4);
    ctx.rotate(-0.09);
    ctx.fillStyle = "#C8A24A";
    ctx.fillRect(-52, -2.4, 104, 4.8);
    ctx.fillStyle = "#E2CE9A";
    ctx.beginPath();
    ctx.moveTo(52, -2.4);
    ctx.lineTo(64, 0);
    ctx.lineTo(52, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3A2C1A";
    ctx.beginPath();
    ctx.moveTo(60, -0.9);
    ctx.lineTo(64, 0);
    ctx.lineTo(60, 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(20,16,10,0.8)";
    ctx.fillRect(-52, -2.4, 12, 4.8);
    ctx.restore();

    // a rubber band + a stray card corner peeking from under the machine
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = "#7A5C34";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(L.type.x + L.type.w * 0.83, L.type.y + L.type.h * 0.9, 20, 8, 0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawInk(t, snd) {
    const ctx = fitCanvas(inkCv, width, height, ratio);
    ctx.clearRect(0, 0, width, height);
    drawGrain(ctx, width, height, t, 0.05, 168);

    // projector-free warm vignette: the room falls away at the edges
    const vg = ctx.createRadialGradient(
      width * 0.34,
      height * 0.46,
      Math.min(width, height) * 0.26,
      width * 0.36,
      height * 0.5,
      Math.max(width, height) * 0.82
    );
    vg.addColorStop(0, "rgba(6,4,2,0)");
    vg.addColorStop(0.62, "rgba(6,4,2,0.24)");
    vg.addColorStop(1, "rgba(4,3,1,0.74)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);

    // film-burn scanline haze over the paper: a whisper of analog
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = hexToRgba(LAMP, 1);
    for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1);
    ctx.restore();
  }

  /* ---------------------------------------------------------------- resize */

  layout();

  /* ------------------------------------------------------------------ draw */

  let firstFrame = true;

  return {
    onClockStatus(label, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = Math.max(320, nw);
      height = Math.max(240, nh);
      ratio = ndpr || ratio;
      fitCanvas(midCv, width, height, ratio);
      fitCanvas(inkCv, width, height, ratio);
      layout();
      firstFrame = true;
    },
    draw(dt, t, snd, dur) {
      tNow = t;
      tracker.step(dt, t, snd);
      pointer.update(dt);

      const idx = cueIndex(t);
      const cue = idx >= 0 ? cues[idx] : null;

      // ---- new line → file the previous card
      if (idx !== activeIdx) {
        if (activeIdx >= 0 && activeIdx !== -2 && cues[activeIdx]) {
          const prev = cues[activeIdx];
          if (prev && (prev.text || filed.length)) fileCard(prev);
        }
        activeIdx = idx;
        if (firstFrame) {
          // rebuild the drawer for the current position so the very first frame
          // is already the finished composition
          filed.length = 0;
          for (let i = idx - 1; i >= Math.max(0, idx - 13); i--) {
            if (cues[i]) filed.push({ t: cues[i].t, text: cues[i].text });
          }
          flying = [];
        }
      }

      // a hard seek (or the first frame) lands mid-line: show the line fully typed
      const forceFull = firstFrame || Math.abs(t - lastDrawT) > 1.4;
      lastDrawT = t;

      // ---- drawer physics
      if (dragMode === "drawer" && pointer.state.down) {
        drawerOut = clamp(dragStartOut + (pointer.state.y - dragStartY) / (height * 0.34), 0, 1);
        drawerVel = 0;
      } else {
        // spring back to the resting open state
        const rest = 0.7;
        const k = 90;
        const damp = 15;
        drawerVel += (-(drawerOut - rest) * k - drawerVel * damp) * dt;
        drawerOut += drawerVel * dt;
        if (Math.abs(drawerOut - rest) < 0.001 && Math.abs(drawerVel) < 0.001) {
          drawerOut = rest;
          drawerVel = 0;
        }
      }

      // ---- wheel over the drawer: page through the filed cards
      if (Math.abs(wheelAcc) > 1) {
        const cols = width < 980 ? 3 : 4;
        const maxRow = Math.max(0, Math.ceil(filed.length / cols) - 3);
        scrollRow = clamp(scrollRow + (wheelAcc > 0 ? 1 : -1), 0, maxRow);
        wheelAcc = 0;
      } else {
        wheelAcc = 0;
      }

      // ---- hover state (card lift + cursor affordance)
      let hov = -1;
      let overDrawerRect = false;
      for (const h of hitCards) {
        if (
          pointer.state.x >= h.x &&
          pointer.state.x <= h.x + h.w &&
          pointer.state.y >= h.y &&
          pointer.state.y <= h.y + h.h
        ) {
          hov = h.i;
          break;
        }
      }
      if (hov !== -1) hoverCard = hov;
      else if (!pointer.state.inside) hoverCard = -1;
      else {
        const d = L.dr;
        overDrawerRect =
          pointer.state.y > d.front - depthOf() && pointer.state.y < d.front + d.face + 8 && pointer.state.x > d.x0;
        if (!overDrawerRect) hoverCard = -1;
      }
      hoverDrawer = overDrawerRect || Boolean(dragMode === "drawer");
      root.style.cursor = dragMode === "drawer" && pointer.state.down ? "grabbing" : hoverCard >= 0 ? "pointer" : hoverDrawer ? "grab" : "default";

      // ---- paint
      drawBack(t, snd);
      drawMid(t, snd, dt, cue, idx, forceFull);
      drawInk(t, snd);

      if (kit && ready) {
        try {
          const spin = (0.55 + snd.rms * 2.6 + snd.low * 0.9) * dt;
          reelSpin.rotation.z -= spin;
          hubSpin.rotation.z -= spin * 2.4;
          // tape pack shrinks as the reel plays out
          const prog = dur > 0 ? clamp(t / dur, 0, 1) : 0;
          const rad = 0.92 - prog * 0.44;
          const breathe = 1 + snd.kick * 0.02;
          tapePack.scale.set(rad * breathe, 1, rad * breathe);
          // the whole deck leans with the pointer, like you're sitting at it
          const lean = pointer.state.inside ? pointer.state.nx * 0.1 : Math.sin(t * 0.2) * 0.03;
          deckRoot.rotation.y += (lean - deckRoot.rotation.y) * clamp(dt * 3, 0, 1);
          deckRoot.rotation.x += ((pointer.state.inside ? -pointer.state.ny * 0.05 : 0) - deckRoot.rotation.x) * clamp(dt * 3, 0, 1);
          deckRoot.position.y = -0.06 + Math.sin(t * 1.1) * 0.006 + snd.rms * 0.012;
          kit.render();
        } catch (e) {
          err = String((e && e.message) || e).slice(0, 120);
        }
      } else if (err) {
        const ctx = midCv.getContext("2d");
        ctx.save();
        ctx.fillStyle = "#ff6677";
        ctx.font = "10px monospace";
        ctx.fillText(`deck: ${err}`, L.gl.x, L.gl.y + 20);
        ctx.restore();
      }

      transport.update(t, dur, dur > 0 ? t / dur : 0);
      firstFrame = false;
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };

  function depthOf() {
    return 10 + L.dr.depth * clamp(drawerOut, 0, 1);
  }
}
