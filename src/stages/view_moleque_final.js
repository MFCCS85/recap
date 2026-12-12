// Album World: Moleque De Rua — "Final Feliz" · #65 "Bom Dia Mon Amour" (217 s, instrumental)
//
// Concept: CRT STREET. A late-80s Brazilian TV broadcast of a painted street corner,
// rendered the way a cathode-ray tube actually drew it: a 320×180 pixel buffer with a
// hard 5×7 bitmap display font (every letterform is stamped from canvas rects — no
// webfont), dithered skies, a pixel city skyline echoing the sleeve's dot-matrix
// collage, palms, a boombox bolted to the wall, a spray-painted mural. All the type is
// broadcast furniture: a channel bug, a bouncing timecode, a larger lower-third plate,
// a scrolling chyron and a music-note "instrumental" badge that stomps on the kick.
//
// Palette (sleeve): magenta #E0246A · red #C0202A · orange #E8542A · yellow #F2C518
//                   green #1E9E4E · cyan #35B6C4 · purple #6A3FA0 · cream #F4EFE2
//
// Interaction: drag left/right = change channel (three colour-graded stations, glitch wipe)
//              hover the boombox  = crank it (cones pump, VU climbs, notes fly off)
//              click              = punch a burst of static through the picture

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, mountTransport, fitCanvas, hexToRgba } from "./album_kit.js";

const VW = 320;
const VH = 180;
const STYLE_ID = "style-view-moleque-final";

/* ------------------------------------------------------------------ bitmap font
   Five cells wide, seven tall. Each glyph becomes horizontal run spans so it is
   stamped as a handful of fillRects and stays razor-legal on the 4× upscale. */
const FONT = {
  A: "01110/10001/10001/11111/10001/10001/10001",
  B: "11110/10001/10001/11110/10001/10001/11110",
  C: "01110/10001/10000/10000/10000/10001/01110",
  D: "11110/10001/10001/10001/10001/10001/11110",
  E: "11111/10000/10000/11110/10000/10000/11111",
  F: "11111/10000/10000/11110/10000/10000/10000",
  G: "01110/10001/10000/10111/10001/10001/01110",
  H: "10001/10001/10001/11111/10001/10001/10001",
  I: "01110/00100/00100/00100/00100/00100/01110",
  J: "00111/00010/00010/00010/00010/10010/01100",
  K: "10001/10010/10100/11000/10100/10010/10001",
  L: "10000/10000/10000/10000/10000/10000/11111",
  M: "10001/11011/10101/10101/10001/10001/10001",
  N: "10001/11001/10101/10011/10001/10001/10001",
  O: "01110/10001/10001/10001/10001/10001/01110",
  P: "11110/10001/10001/11110/10000/10000/10000",
  Q: "01110/10001/10001/10001/10101/10010/01101",
  R: "11110/10001/10001/11110/10100/10010/10001",
  S: "01111/10000/10000/01110/00001/00001/11110",
  T: "11111/00100/00100/00100/00100/00100/00100",
  U: "10001/10001/10001/10001/10001/10001/01110",
  V: "10001/10001/10001/10001/10001/01010/00100",
  W: "10001/10001/10001/10101/10101/11011/10001",
  X: "10001/10001/01010/00100/01010/10001/10001",
  Y: "10001/10001/01010/00100/00100/00100/00100",
  Z: "11111/00001/00010/00100/01000/10000/11111",
  0: "01110/10001/10011/10101/11001/10001/01110",
  1: "00100/01100/00100/00100/00100/00100/01110",
  2: "01110/10001/00001/00010/00100/01000/11111",
  3: "11110/00001/00001/01110/00001/00001/11110",
  4: "00010/00110/01010/10010/11111/00010/00010",
  5: "11111/10000/11110/00001/00001/10001/01110",
  6: "00110/01000/10000/11110/10001/10001/01110",
  7: "11111/00001/00010/00100/01000/01000/01000",
  8: "01110/10001/10001/01110/10001/10001/01110",
  9: "01110/10001/10001/01111/00001/00010/01100",
  " ": "00000/00000/00000/00000/00000/00000/00000",
  ".": "00000/00000/00000/00000/00000/01100/01100",
  ",": "00000/00000/00000/00000/01100/01100/00100",
  ":": "00000/01100/01100/00000/01100/01100/00000",
  "-": "00000/00000/00000/11111/00000/00000/00000",
  "/": "00001/00001/00010/00100/01000/10000/10000",
  "'": "00100/00100/00100/00000/00000/00000/00000",
  "!": "00100/00100/00100/00100/00100/00000/00100",
  "?": "01110/10001/00001/00010/00100/00000/00100",
  "+": "00000/00100/00100/11111/00100/00100/00000",
  "&": "01100/10010/10100/01000/10101/10010/01101",
  "*": "00000/10101/01110/11111/01110/10101/00000",
  "%": "11001/11010/00010/00100/01000/01011/10011",
  "=": "00000/00000/11111/00000/11111/00000/00000",
  "_": "00000/00000/00000/00000/00000/00000/11111",
};

const GLYPHS = (() => {
  const out = {};
  for (const [ch, src] of Object.entries(FONT)) {
    const runs = [];
    src.split("/").forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        if (row[x] === "1") {
          let x1 = x;
          while (x1 + 1 < row.length && row[x1 + 1] === "1") x1++;
          runs.push([y, x, x1]);
          x = x1 + 1;
        } else x++;
      }
    });
    out[ch] = runs;
  }
  return out;
})();

const ADV = 6;
const fitText = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

function textWidth(str, s = 1, track = 0) {
  const n = fitText(str).length;
  return n ? n * (ADV * s + track) - track : 0;
}

function pxText(g, str, x, y, s, color, opts = {}) {
  const t = fitText(str);
  const track = opts.track || 0;
  const paint = (cx, cy, col) => {
    g.fillStyle = col;
    for (let i = 0; i < t.length; i++) {
      const runs = GLYPHS[t[i]] || GLYPHS[" "];
      for (let k = 0; k < runs.length; k++) {
        const [row, x0, x1] = runs[k];
        g.fillRect(cx + x0 * s, cy + row * s, (x1 - x0 + 1) * s, s);
      }
      cx += ADV * s + track;
    }
  };
  if (opts.shadow) paint(Math.round(x) + (opts.shadowX ?? s), Math.round(y) + (opts.shadowY ?? s), opts.shadow);
  paint(Math.round(x), Math.round(y), color);
}

function wrapToWidth(str, s, maxW) {
  const words = fitText(str).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (textWidth(next, s) <= maxW || !line) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// A pixel music note, so the instrumental badge never borrows a webfont glyph.
function musicNote(g, x, y, s, color) {
  g.fillStyle = color;
  g.fillRect(x + 3 * s, y, s, 5 * s);
  g.fillRect(x + 8 * s, y - s, s, 7 * s);
  g.fillRect(x + 3 * s, y, 6 * s, s);
  g.fillRect(x + 2 * s, y + 5 * s, 2 * s, 2 * s);
  g.fillRect(x + s, y + 6 * s, 2 * s, s);
  g.fillRect(x + 7 * s, y + 4 * s, 2 * s, 2 * s);
  g.fillRect(x + 6 * s, y + 5 * s, 2 * s, s);
}

/* ------------------------------------------------------------------- stations */

const STATIONS = [
  {
    key: "MANHA",
    label: "ESTACAO UM",
    name: "PRACA",
    note: "6H20 · SOL ALTO",
    sky: ["#A8E6DE", "#C7EBD4", "#EFE6B4", "#F6D98E"],
    sun: "#F7D84A",
    sunCore: "#FBEFB4",
    glow: "#F8EEB4",
    far: "#2E8A6A",
    farWin: "#F0E2A8",
    mid: "#1B6E4E",
    midHi: "#2A8A5C",
    win: "#F5E7A0",
    winOff: "#175A42",
    palm: "#0F5133",
    palmDark: "#0A3B26",
    palmLit: "#1F7A48",
    wall: "#E7BE8C",
    wallHi: "#F2D3A6",
    wallLo: "#C89161",
    brick: "#D9A876",
    ground: "#C9884E",
    groundHi: "#E0A467",
    groundLo: "#A66338",
    curb: "#EFD1A4",
    graf: ["#E0246A", "#35B6C4", "#F2C518"],
    plate: "#190E14",
    plateRule: "#E0246A",
    type: "#F7EEDC",
    typeDim: "#BE8A9C",
    accent: "#35B6C4",
    lamp: "#F7E8A8",
    lit: false,
  },
  {
    key: "BAILE",
    label: "ESTACAO DOIS",
    name: "BAILE",
    note: "23H40 · NEON",
    sky: ["#150724", "#2A0B45", "#4B1060", "#7A1E62"],
    sun: "#EDE6FF",
    sunCore: "#FFFFFF",
    glow: "#9A7ACC",
    far: "#2A0B3E",
    farWin: "#FFC63C",
    mid: "#38104E",
    midHi: "#4C1668",
    win: "#FFD75A",
    winOff: "#24083A",
    palm: "#0B0416",
    palmDark: "#060210",
    palmLit: "#35B6C4",
    wall: "#6E1A48",
    wallHi: "#8E2A5C",
    wallLo: "#4C1034",
    brick: "#5C1640",
    ground: "#2A0C3E",
    groundHi: "#3E1454",
    groundLo: "#170524",
    curb: "#7A1E62",
    graf: ["#35B6C4", "#F2C518", "#E0246A"],
    plate: "#0A0410",
    plateRule: "#35B6C4",
    type: "#EAF6FA",
    typeDim: "#8E7AA8",
    accent: "#F2C518",
    lamp: "#FFD75A",
    lit: true,
  },
  {
    key: "PORDOSOL",
    label: "ESTACAO TRES",
    name: "PORDOSOL",
    note: "18H05 · FIM DE TARDE",
    sky: ["#5A1024", "#A82030", "#E8542A", "#F2A03C"],
    sun: "#FB7A2A",
    sunCore: "#FCD98A",
    glow: "#F2A03C",
    far: "#4A1220",
    farWin: "#F2C518",
    mid: "#2E0C16",
    midHi: "#48121E",
    win: "#F9C43C",
    winOff: "#200810",
    palm: "#150508",
    palmDark: "#0B0305",
    palmLit: "#C0202A",
    wall: "#B8503C",
    wallHi: "#D06A48",
    wallLo: "#8A3428",
    brick: "#A04434",
    ground: "#6A2418",
    groundHi: "#8A3420",
    groundLo: "#45140D",
    curb: "#C06A40",
    graf: ["#F2C518", "#F7EEDC", "#35B6C4"],
    plate: "#100508",
    plateRule: "#F2C518",
    type: "#FDEFD8",
    typeDim: "#C08060",
    accent: "#E8542A",
    lamp: "#FFC76A",
    lit: true,
  },
];

// The album's own translation — the "translation line" under the display type.
const TRANSLATIONS = {
  "bom dia mon amour": "BOM DIA, MEU AMOR",
  "final feliz": "FINAL FELIZ = HAPPY ENDING",
};

/* --------------------------------------------------------------- layout plan */
const SKY_BOT = 76;
const WALL_TOP = 76;
const WALL_BOT = 136;
const PLATE = { x: 6, y: 96, w: 182, h: 78 };
const BOOM = { x: 214, y: 92, w: 48, h: 30 };

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .mfr-world { position:absolute; inset:0; overflow:hidden; background:#07040a;
      font-family:"JetBrains Mono", ui-monospace, monospace; user-select:none; cursor:crosshair; }
    .mfr-crt { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:1;
      image-rendering:pixelated; }
    .mfr-glass { position:absolute; inset:0; z-index:5; pointer-events:none;
      background:
        radial-gradient(120% 90% at 18% 6%, rgba(255,255,255,.08) 0%, rgba(255,255,255,0) 40%),
        radial-gradient(90% 70% at 86% 98%, rgba(255,255,255,.05) 0%, rgba(255,255,255,0) 44%),
        radial-gradient(130% 115% at 50% 48%, rgba(0,0,0,0) 54%, rgba(0,0,0,.6) 100%); }
    .mfr-world .ak-dock-corner {
      background:rgba(10,4,12,.88) !important;
      border:1px solid rgba(53,182,196,.45) !important;
      border-radius:0 !important;
      box-shadow:inset 0 0 0 1px rgba(0,0,0,.7), 0 0 26px rgba(224,36,106,.2) !important;
      backdrop-filter:none !important;
    }
    .mfr-world .ak-dock-corner .ak-btn { font-family:"JetBrains Mono", monospace !important;
      letter-spacing:.1em !important; }
  `
  );
}

/* ----------------------------------------------------------------- pixel util */

const R = (g, x, y, w, h, c, alpha = 1) => {
  if (w <= 0 || h <= 0) return;
  const prev = g.globalAlpha;
  if (alpha !== 1) g.globalAlpha = alpha;
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  if (alpha !== 1) g.globalAlpha = prev;
};

function pCircle(g, cx, cy, r, c, alpha = 1) {
  const prev = g.globalAlpha;
  g.globalAlpha = alpha;
  g.fillStyle = c;
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)));
    g.fillRect(icx - w, icy + y, w * 2 + 1, 1);
  }
  g.globalAlpha = prev;
}

function pRing(g, cx, cy, r, c, alpha = 1) {
  const prev = g.globalAlpha;
  g.globalAlpha = alpha;
  g.fillStyle = c;
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)));
    const wi = Math.floor(Math.sqrt(Math.max(0, (r - 1.2) * (r - 1.2) - y * y)));
    if (w > wi) {
      g.fillRect(icx - w, icy + y, w - wi, 1);
      g.fillRect(icx + wi + 1, icy + y, w - wi, 1);
    }
  }
  g.globalAlpha = prev;
}

// A dithered horizontal boundary — how a real 8-bit sky is banded.
function ditherRow(g, y, x0, x1, c, seed) {
  g.fillStyle = c;
  for (let x = x0; x < x1; x++) {
    if (((x + y * 3) & 1) === 0) g.fillRect(x, y, 1, 1);
    else if (seeded(x * 0.37 + y * 2.11 + seed) > 0.62) g.fillRect(x, y, 1, 1);
  }
}

/* ----------------------------------------------------------------- base scene */

function paintBase(pal, stationIdx) {
  const cv = document.createElement("canvas");
  cv.width = VW;
  cv.height = VH;
  const g = cv.getContext("2d");

  /* 1 · sky */
  const bandH = SKY_BOT / pal.sky.length;
  pal.sky.forEach((c, i) => {
    R(g, 0, i * bandH, VW, bandH + 1, c);
    if (i < pal.sky.length - 1) {
      for (let k = 0; k < 3; k++) ditherRow(g, Math.round(i * bandH + bandH) - 1 + k, 0, VW, pal.sky[i + 1], i * 7 + k);
    }
  });

  /* 2 · sun / moon */
  const sunX = stationIdx === 2 ? 244 : 250;
  const sunY = stationIdx === 1 ? 26 : stationIdx === 2 ? 56 : 30;
  const sunR = stationIdx === 2 ? 17 : 12;
  for (let i = 5; i >= 1; i--) pCircle(g, sunX, sunY, sunR + i * 4, pal.glow, 0.055 + i * 0.012);
  pCircle(g, sunX, sunY, sunR, pal.sun);
  pCircle(g, sunX, sunY, Math.max(2, sunR - 4), pal.sunCore, 0.9);

  /* 3 · stars at night */
  if (stationIdx === 1) {
    for (let i = 0; i < 36; i++) {
      const sx = Math.round(seeded(i * 3.3) * VW);
      const sy = Math.round(seeded(i * 7.1) * (SKY_BOT - 20));
      const big = i % 7 === 0;
      R(g, sx, sy, big ? 2 : 1, big ? 2 : 1, big ? "#FFFFFF" : "#C9B6F0");
    }
  }

  /* 4 · far skyline — the sleeve's pixelated city, dot for dot */
  let bx = -6;
  let i = 0;
  while (bx < VW + 10) {
    const bw = 10 + Math.floor(seeded(i * 2.7 + 1) * 18);
    const bh = 8 + Math.floor(seeded(i * 5.3 + 4) * 26);
    const top = SKY_BOT - bh;
    R(g, bx, top, bw, bh + 2, pal.far);
    if (i % 3 === 0) R(g, bx + bw * 0.5, top - 4, 1, 4, pal.far);
    if (i % 4 === 1) R(g, bx + 2, top - 3, 3, 3, pal.far);
    for (let wy = top + 3; wy < SKY_BOT - 4; wy += 4) {
      for (let wx = bx + 2; wx < bx + bw - 2; wx += 4) {
        if (seeded(wx * 1.7 + wy * 3.1 + i) > 0.64) R(g, wx, wy, 2, 2, pal.farWin);
      }
    }
    bx += bw + 2;
    i++;
  }

  /* 5 · mid buildings */
  const mids = [
    { x: -4, w: 60, h: 38 },
    { x: 52, w: 44, h: 26 },
    { x: 224, w: 42, h: 34 },
    { x: 260, w: 64, h: 22 },
  ];
  mids.forEach((b, m) => {
    R(g, b.x, SKY_BOT - b.h, b.w, b.h + 4, pal.mid);
    R(g, b.x, SKY_BOT - b.h, b.w, 2, pal.midHi);
    for (let wy = SKY_BOT - b.h + 5; wy < SKY_BOT - 4; wy += 6) {
      for (let wx = b.x + 4; wx < b.x + b.w - 4; wx += 7) {
        const on = seeded(wx * 2.3 + wy * 1.1 + m) > 0.45;
        R(g, wx, wy, 4, 3, on ? pal.win : pal.winOff);
        if (on && stationIdx === 1) R(g, wx, wy + 3, 4, 1, hexToRgba(pal.win, 0.35));
      }
    }
  });

  /* 6 · power lines */
  g.strokeStyle = hexToRgba("#120810", 0.42);
  g.lineWidth = 1;
  for (let k = 0; k < 2; k++) {
    g.beginPath();
    g.moveTo(-4, 42 + k * 5);
    g.quadraticCurveTo(92, 54 + k * 5, 190, 42 + k * 5);
    g.quadraticCurveTo(258, 32 + k * 5, 324, 44 + k * 5);
    g.stroke();
  }

  /* 7 · the wall */
  R(g, 0, WALL_TOP, VW, WALL_BOT - WALL_TOP, pal.wall);
  R(g, 0, WALL_TOP, VW, 3, pal.wallHi);
  R(g, 0, WALL_BOT - 5, VW, 5, pal.wallLo);
  for (let y = WALL_TOP + 2; y < WALL_BOT; y += 5) {
    const off = ((y / 5) | 0) % 2 ? 0 : 5;
    for (let x = -6 + off; x < VW; x += 10) {
      if (seeded(x * 1.3 + y * 2.9) > 0.45) R(g, x, y, 9, 1, hexToRgba(pal.brick, 0.4));
    }
  }
  for (let k = 0; k < 10; k++) {
    const px = Math.round(seeded(k * 13.7) * VW);
    const py = Math.round(WALL_TOP + 4 + seeded(k * 4.1) * 44);
    R(g, px, py, 3 + Math.round(seeded(k * 9.3) * 7), 2 + Math.round(seeded(k * 2.2) * 3), hexToRgba(pal.wallLo, 0.55));
  }
  // drainpipe far left
  R(g, 3, WALL_TOP, 3, WALL_BOT - WALL_TOP, pal.wallLo);
  R(g, 2, WALL_TOP + 12, 5, 2, pal.wallHi);
  R(g, 2, WALL_TOP + 38, 5, 2, pal.wallHi);
  // pixação: the vertical zigzag tag that covers every São Paulo wall
  g.strokeStyle = hexToRgba(pal.graf[0], 0.75);
  g.lineWidth = 2;
  g.beginPath();
  let zy = WALL_TOP + 6;
  let zx = 14;
  g.moveTo(zx, zy);
  for (let k = 0; k < 5; k++) {
    zy += 5;
    zx = 14 + (k % 2 ? 3 : 0);
    g.lineTo(zx, zy);
  }
  g.stroke();

  /* 8 · spray tag on the visible wall band */
  pxText(g, "MDR", 36, WALL_TOP + 4, 2, pal.graf[0], { shadow: pal.graf[2], shadowX: 2, shadowY: 2 });
  R(g, 34, WALL_TOP + 20, 48, 2, pal.graf[2]);
  pCircle(g, 92, WALL_TOP + 10, 5, pal.graf[2]);
  pCircle(g, 92, WALL_TOP + 10, 2, pal.wall);
  for (let k = 0; k < 26; k++) {
    const sx = 30 + Math.round(seeded(k * 5.7) * 78);
    const sy = WALL_TOP + 3 + Math.round(seeded(k * 2.3) * 16);
    R(g, sx, sy, 1, 1, k % 2 ? pal.graf[0] : pal.graf[2]);
  }

  /* 9 · the mural — a painted sun, right of the type plate */
  const mx = 292;
  const my = 100;
  pCircle(g, mx, my, 9, pal.graf[0]);
  pCircle(g, mx, my, 5, pal.wall);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    R(g, mx + Math.cos(a) * 12 - 1, my + Math.sin(a) * 12 - 1, 3, 2, pal.graf[2]);
  }
  R(g, mx - 16, my + 13, 32, 2, pal.graf[1]);
  pCircle(g, mx - 20, my - 12, 3, pal.graf[1]);

  /* 10 · posters between the plate and the boombox */
  R(g, 190, WALL_TOP + 4, 16, 22, pal.type);
  for (let k = 0; k < 4; k++) R(g, 192, WALL_TOP + 9 + k * 4, 12 - (k % 2) * 4, 1, hexToRgba(pal.plate, 0.55));
  R(g, 194, WALL_TOP + 30, 12, 10, pal.graf[1]);
  R(g, 196, WALL_TOP + 33, 8, 2, pal.plate);
  R(g, 196, WALL_TOP + 37, 5, 1, pal.plate);

  /* 11 · pavement */
  const gTop = WALL_BOT;
  R(g, 0, gTop, VW, VH - gTop, pal.ground);
  R(g, 0, gTop, VW, 3, pal.curb);
  R(g, 0, gTop + 3, VW, 2, hexToRgba(pal.groundLo, 0.8));
  for (let k = 0; k < 7; k++) R(g, 0, gTop + 12 + k * 7, VW, 1, hexToRgba(pal.groundLo, 0.3));
  for (let k = 0; k < 5; k++) {
    let cx = 20 + k * 62 + Math.round(seeded(k * 3.1) * 20);
    let cy = gTop + 5;
    for (let s = 0; s < 32; s++) {
      cx += Math.round((seeded(k + s * 1.7) - 0.5) * 3);
      cy += 1;
      R(g, cx, cy, 2, 1, hexToRgba(pal.groundLo, 0.5));
    }
  }
  // drain + litter on the visible right-hand pavement
  R(g, 246, gTop + 14, 20, 11, pal.groundLo);
  R(g, 248, gTop + 16, 16, 7, hexToRgba(pal.plate, 0.8));
  for (let k = 0; k < 4; k++) R(g, 249, gTop + 17 + k * 2, 14, 1, hexToRgba(pal.curb, 0.45));
  R(g, 196, gTop + 30, 5, 3, pal.type);
  R(g, 202, gTop + 31, 3, 2, pal.graf[1]);
  R(g, 300, gTop + 20, 4, 4, pal.graf[0]);
  pCircle(g, 224, gTop + 36, 4, pal.type);
  pCircle(g, 223, gTop + 35, 1, pal.plate, 0.6);

  // shadow the wall throws onto the pavement
  const grad = g.createLinearGradient(0, gTop, 0, gTop + 16);
  grad.addColorStop(0, hexToRgba(pal.groundLo, 0.6));
  grad.addColorStop(1, hexToRgba(pal.groundLo, 0));
  g.fillStyle = grad;
  g.fillRect(0, gTop, VW, 16);

  /* 12 · print halftone so the tube looks like the sleeve, not like a gradient */
  const dot = document.createElement("canvas");
  dot.width = 2;
  dot.height = 2;
  const dg = dot.getContext("2d");
  dg.fillStyle = hexToRgba("#000000", 0.11);
  dg.fillRect(0, 0, 1, 1);
  const pat = g.createPattern(dot, "repeat");
  if (pat) {
    g.fillStyle = pat;
    g.fillRect(0, 0, VW, VH);
  }
  return cv;
}

/* ---------------------------------------------------------------- live pieces */

function palmLive(g, x, baseY, h, pal, sway, T) {
  const topX = x + Math.round(Math.sin(1.4) * 3 + sway * 4);
  const topY = baseY - h;
  for (let k = 0; k < h; k++) {
    const u = k / h;
    const px = x + Math.round(Math.sin(u * 2.2) * 3 + sway * u * u * 5);
    const w = Math.max(2, Math.round(5 - u * 2.6));
    R(g, px - w / 2, baseY - k, w, 1, k % 9 === 0 ? pal.palmDark : pal.palm);
  }
  const fronds = 7;
  for (let k = 0; k < fronds; k++) {
    const a = -Math.PI / 2 + (k - (fronds - 1) / 2) * 0.44;
    const len = 15 + ((k * 3) % 7) + (k === 3 || k === 4 ? 5 : 0);
    for (let s = 0; s < len; s++) {
      const u = s / len;
      const px = topX + Math.cos(a) * s * 1.05 + Math.sin(T * 1.6 + k) * u * 1.6;
      const py = topY + Math.sin(a) * s * 0.62 + u * u * 9;
      const w = Math.max(1, Math.round(2.2 * (1 - u * 0.8)));
      R(g, px - w, py, w * 2, Math.max(1, Math.round(1.5)), s % 2 ? pal.palm : pal.palmLit);
    }
  }
  R(g, topX - 3, topY + 2, 2, 2, pal.palmDark);
  R(g, topX + 2, topY + 3, 2, 2, pal.palmDark);
}

function boombox(g, x, y, pal, crank, kick, hover, T, live) {
  const W = 48;
  const H = 30;
  R(g, x + 3, y + 4, W, H, "#000000", 0.3);
  // handle + antenna
  R(g, x + 8, y - 4, W - 16, 2, "#3A1826");
  R(g, x + 8, y - 2, 2, 3, "#3A1826");
  R(g, x + W - 10, y - 2, 2, 3, "#3A1826");
  R(g, x + W - 7, y - 12, 1, 9, "#8A5A6A");
  R(g, x + W - 8, y - 13, 2, 1, pal.graf[2]);
  // body
  R(g, x, y, W, H, "#241019");
  R(g, x, y, W, 2, "#4A2030");
  R(g, x, y + H - 2, W, 2, "#150910");
  R(g, x, y + 2, 2, H - 4, "#3A1826");
  // speakers
  const pump = Math.round(kick * 2 + crank * (0.5 + 0.5 * Math.sin(T * 16)));
  for (let s = 0; s < 2; s++) {
    const sx = x + 10 + s * 18;
    const sy = y + 16;
    pRing(g, sx, sy, 8, "#0C0509");
    pRing(g, sx, sy, 7, "#3A1826");
    pCircle(g, sx, sy, Math.max(2, 5 - Math.min(2, pump)), "#5A2438");
    pCircle(g, sx, sy, 2, "#8A4058", 0.85);
    if (crank > 0.05) pRing(g, sx, sy, 8 + pump, pal.graf[0], 0.3 * crank);
  }
  // cassette deck with turning reels
  R(g, x + 20, y + 4, 14, 9, "#120A10");
  R(g, x + 21, y + 5, 12, 7, "#E8D6C0");
  pCircle(g, x + 24, y + 8, 2, "#3A2030");
  pCircle(g, x + 30, y + 8, 2, "#3A2030");
  const reel = T * (6 + crank * 16);
  R(g, x + 24 + Math.round(Math.cos(reel) * 1.4), y + 8 + Math.round(Math.sin(reel) * 1.4), 1, 1, "#120A10");
  R(g, x + 30 - Math.round(Math.cos(reel) * 1.4), y + 8 - Math.round(Math.sin(reel) * 1.4), 1, 1, "#120A10");
  // VU strip
  const vu = clamp(0.16 + live.low * 0.5 + crank * 0.35 + kick * 0.3, 0, 1);
  for (let k = 0; k < 6; k++) {
    R(g, x + 3 + k * 3, y + H - 6, 2, 2, k / 6 < vu ? (k > 3 ? pal.graf[0] : pal.graf[2]) : "#3A1826");
  }
  // cones breathe outward when cranked
  if (crank > 0.02) {
    R(g, x + 1, y + 15, 2, 3, pal.graf[1], 0.5 * crank);
    R(g, x + 26, y + 15, 2, 3, pal.graf[1], 0.5 * crank);
  }
  if (hover > 0.02) {
    R(g, x - 2, y - 5, W + 4, H + 8, hexToRgba(pal.graf[2], 0.16 * hover));
    const label = "VOL +";
    pxText(g, label, x + W / 2 - textWidth(label, 1) / 2, y - 16, 1, pal.graf[2], {
      shadow: pal.plate,
      shadowX: 1,
      shadowY: 1,
    });
  }
}

/* ------------------------------------------------------------------- the world */

export function mount({ world, track, song, controls, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "mfr-world";

  const crt = document.createElement("canvas");
  crt.className = "mfr-crt";
  const glass = document.createElement("div");
  glass.className = "mfr-glass";
  root.append(crt, glass);
  world.appendChild(root);

  const transport = mountTransport({
    root,
    controls,
    track,
    song,
    variant: "corner",
    theme: {
      ink: "#F1E7D8",
      dim: "rgba(241,231,216,.55)",
      accent: "#35B6C4",
      accent2: "#E0246A",
      bg: "rgba(10,4,12,.88)",
      border: "rgba(53,182,196,.45)",
    },
  });
  scope.add(() => transport.dispose());

  let width = w;
  let height = h;
  let ratio = dpr || 1;
  const ctx = crt.getContext("2d");

  const pix = document.createElement("canvas");
  pix.width = VW;
  pix.height = VH;
  const pg = pix.getContext("2d");
  const chanR = document.createElement("canvas");
  chanR.width = VW;
  chanR.height = VH;
  const rctx = chanR.getContext("2d");
  const chanC = document.createElement("canvas");
  chanC.width = VW;
  chanC.height = VH;
  const cctx = chanC.getContext("2d");

  let baseCache = [null, null, null];
  let scan = null;

  /* ---------------------------------------------------------------- state */
  let T = 0;
  let stationBase = 0;
  let prevStation = -1;
  let wipe = 0;
  let wipeFrom = null;
  let staticT = -9;
  let crank = 0;
  let crankTarget = 0;
  let hoverGlow = 0;
  let stomp = 0;
  let dragAccum = 0;
  let marquee = 0;
  let birdT = 0;
  let lastT = 0;
  const timecode = { x: 214, y: 30, vx: 1.5, vy: 0.85 };
  const tracker = makeBeatTracker(4);

  const title = fitText(song.title || "SEM TITULO");
  const album = fitText(song.album || "");
  const translation = TRANSLATIONS[String(song.title || "").toLowerCase()] || TRANSLATIONS[String(song.album || "").toLowerCase()] || "";
  const chyron = [album, `FAIXA ${String(song.rank).padStart(2, "0")}`, `${song.scrobbles} EXECUCOES`, `${track.bpm || 120} BPM`]
    .filter(Boolean)
    .join("   -   ");

  function stationNow(t) {
    const auto = Math.floor(Math.max(0, t) / 78);
    return (((auto + stationBase) % 3) + 3) % 3;
  }

  function buildBase(idx) {
    if (!baseCache[idx]) baseCache[idx] = paintBase(STATIONS[idx], idx);
    return baseCache[idx];
  }

  const pointer = makePointer(root, {
    onDown: () => {
      dragAccum = 0;
    },
    onUp: (st, e, moved) => {
      dragAccum = 0;
      if (moved < 9) staticT = T;
    },
    onMove: (st) => {
      if (!st.down) return;
      dragAccum += st.vx;
      if (Math.abs(dragAccum) > 88) {
        shiftStation(dragAccum > 0 ? 1 : -1);
        dragAccum = 0;
      }
    },
  });
  scope.add(() => pointer.dispose());

  function shiftStation(dir) {
    const from = stationNow(lastT);
    wipeFrom = buildBase(from);
    prevStation = ((from + dir) % 3 + 3) % 3;
    stationBase += dir;
    wipe = 1;
  }

  function updateHover() {
    const st = pointer.state;
    if (!st.inside) {
      crankTarget = 0;
      return;
    }
    const vx = (st.x / Math.max(1, width)) * VW;
    const vy = (st.y / Math.max(1, height)) * VH;
    crankTarget = vx > BOOM.x - 7 && vx < BOOM.x + BOOM.w + 7 && vy > BOOM.y - 17 && vy < BOOM.y + BOOM.h + 8 ? 1 : 0;
  }

  let dtScale = 1;

  /* -------------------------------------------------------------- tube paint */
  function paintTube(t, snd, trk) {
    const station = stationNow(t);
    const pal = STATIONS[station];
    if (!baseCache[station]) buildBase(station);

    pg.clearRect(0, 0, VW, VH);
    pg.drawImage(baseCache[station], 0, 0);

    // glitch wipe between channels
    if (wipe > 0.001 && wipeFrom) {
      const p = clamp(wipe, 0, 1);
      const bands = 15;
      const tick = Math.floor(T * 34);
      for (let b = 0; b < bands; b++) {
        const y0 = Math.round((b / bands) * VH);
        const y1 = Math.round(((b + 1) / bands) * VH);
        const thr = (b / bands) * 0.8 + seeded(b * 3.1 + station) * 0.2;
        if (p > thr) continue;
        const dx = Math.round((seeded(b * 7.7 + tick) - 0.5) * 30 * p);
        pg.drawImage(wipeFrom, 0, y0, VW, y1 - y0, dx, y0, VW, y1 - y0);
        if (seeded(b * 2.3 + tick) > 0.66) R(pg, 0, y0, VW, 1, pal.graf[b % 2 === 0 ? 0 : 1]);
      }
      for (let k = 0; k < 12; k++) {
        const y = Math.round(seeded(k * 5.5 + tick) * VH);
        const x = Math.round(seeded(k * 2.2 + tick) * VW);
        R(pg, x, y, 6 + Math.round(seeded(k + tick) * 44), 2, hexToRgba(pal.graf[k % 3], 0.55 * p));
      }
    }

    // palms sway in front of the wall
    palmLive(pg, 26, WALL_BOT, 52, pal, Math.sin(T * 0.9) * 1.6 + (pointer.state.nx || 0) * 1.4, T);
    palmLive(pg, 300, WALL_BOT + 2, 34, pal, Math.sin(T * 0.75 + 2) * 1.4 + (pointer.state.nx || 0) * 1.4, T);

    // street lamp glows at night / dusk
    if (pal.lit) {
      const lx = 152;
      R(pg, lx, 44, 2, 32, "#1A0C14");
      R(pg, lx - 5, 42, 12, 2, "#1A0C14");
      pCircle(pg, lx, 45, 3, pal.lamp);
      pCircle(pg, lx, 45, 9, pal.lamp, 0.16 + snd.high * 0.1);
      pCircle(pg, lx, 92, 20, pal.lamp, 0.045 + snd.high * 0.045);
    }

    // birds while the sun is up
    if (station !== 1) {
      for (let k = 0; k < 3; k++) {
        const bx2 = ((birdT * (9 + k * 3) + k * 120) % (VW + 60)) - 30;
        const by = 36 + k * 7 + Math.sin(T * 0.6 + k) * 3;
        const flap = Math.sin(T * 7 + k * 2) > 0 ? 1 : 0;
        R(pg, bx2, by, 2, 1, hexToRgba(pal.plate, 0.55));
        R(pg, bx2 - 2, by - flap, 2, 1, hexToRgba(pal.plate, 0.45));
        R(pg, bx2 + 2, by - flap, 2, 1, hexToRgba(pal.plate, 0.45));
      }
    }

    // the boombox
    boombox(pg, BOOM.x, BOOM.y, pal, crank, Math.max(snd.kick, trk.kickHit ? 0.9 : 0), hoverGlow, T, snd);
    if (crank > 0.05) {
      for (let k = 0; k < 4; k++) {
        const life = (T * 0.55 + k * 0.25) % 1;
        const nx2 = BOOM.x + 6 + k * 11 + Math.sin(life * 6 + k) * 5;
        const ny = BOOM.y - 8 - life * 30;
        pg.globalAlpha = crank * (1 - life) * 0.9;
        musicNote(pg, nx2, ny, 1, k % 2 ? pal.graf[2] : pal.graf[1]);
        pg.globalAlpha = 1;
      }
    }

    /* ---------------- the lower-third plate: the title, the translation ------- */
    const { x: PX, y: PY, w: PW, h: PH } = PLATE;
    R(pg, PX - 2, PY - 2, PW + 4, PH + 4, hexToRgba(pal.plate, 0.5));
    R(pg, PX, PY, PW, PH, pal.plate);
    R(pg, PX, PY, PW, 2, pal.plateRule);
    R(pg, PX, PY + 2, 2, PH - 2, pal.accent);
    R(pg, PX + PW - 5, PY + 5, 3, 3, pal.plateRule);

    // row A: marquee chyron on the left, instrumental badge on the right
    const chW = 84;
    pg.save();
    pg.beginPath();
    pg.rect(PX + 4, PY + 5, chW, 8);
    pg.clip();
    const scroll = marquee % (textWidth(chyron, 1) + 30);
    pxText(pg, chyron, PX + 4 + chW - scroll, PY + 6, 1, pal.typeDim);
    pxText(pg, chyron, PX + 4 + chW - scroll + textWidth(chyron, 1) + 30, PY + 6, 1, pal.typeDim);
    pg.restore();
    R(pg, PX + 4, PY + 5, 2, 8, pal.accent);

    const bW = 90;
    const bX = PX + PW - bW - 5;
    const bY = PY + 4 - Math.round(stomp * 2);
    R(pg, bX, bY, bW, 11, pal.plateRule);
    R(pg, bX, bY, bW, 1, pal.type);
    musicNote(pg, bX + 3, bY + 4, 1, pal.plate);
    pxText(pg, "INSTRUMENTAL", bX + 14, bY + 2, 1, pal.plate);
    if (stomp > 0.05) {
      R(pg, bX - 2, bY - 2, bW + 4, 15, hexToRgba(pal.plateRule, 0.42 * stomp));
    }

    // title: largest bitmap scale that fits in two lines
    const innerMax = PW - 16;
    let ts = 3;
    let lines = wrapToWidth(title, ts, innerMax);
    while ((lines.length > 2 || textWidth(lines[0], ts) > innerMax) && ts > 1) {
      ts--;
      lines = wrapToWidth(title, ts, innerMax);
    }
    const titleTop = PY + 19;
    const lineH = 7 * ts + 2;
    lines.slice(0, 2).forEach((ln, i) => {
      const lw = textWidth(ln, ts);
      pxText(pg, ln, PX + 8 + Math.max(0, (innerMax - lw) / 2), titleTop + i * lineH, ts, pal.type, {
        shadow: pal.plateRule,
        shadowX: ts > 2 ? 2 : 1,
        shadowY: ts > 2 ? 2 : 1,
      });
    });
    // translation line
    const trY = titleTop + Math.min(2, lines.length) * lineH + 3;
    pxText(pg, translation || album, PX + 8, trY, 1, pal.accent);
    // album · artist micro line
    pxText(pg, `${album} - MOLEQUE DE RUA`, PX + 8, trY + 9, 1, pal.typeDim);

    /* ---------------- channel bug, top-left --------------------------------- */
    R(pg, 8, 8, 56, 13, hexToRgba(pal.plate, 0.82));
    R(pg, 8, 8, 2, 13, pal.plateRule);
    pxText(pg, "TV MDR", 13, 11, 1, pal.type);
    R(pg, 50, 11, 6, 6, pal.plateRule);
    pxText(pg, String(song.rank).padStart(2, "0"), 51, 11, 1, pal.plate);
    pxText(pg, String(station + 1), 10, 24, 2, pal.type, { shadow: pal.plate, shadowX: 2, shadowY: 2 });
    pxText(pg, pal.name, 22, 28, 1, pal.accent);

    /* ---------------- station caption, top-right ---------------------------- */
    const caption = `${pal.name} - ${pal.note}`;
    const cw2 = textWidth(caption, 1);
    R(pg, VW - cw2 - 12, 8, cw2 + 8, 11, hexToRgba(pal.plate, 0.74));
    pxText(pg, caption, VW - cw2 - 8, 10, 1, pal.type);

    /* ---------------- the bouncing timecode --------------------------------- */
    const tc = timecode;
    tc.x += tc.vx * dtScale;
    tc.y += tc.vy * dtScale;
    if (tc.x < 96) {
      tc.x = 96;
      tc.vx = Math.abs(tc.vx);
    }
    if (tc.x > VW - 48) {
      tc.x = VW - 48;
      tc.vx = -Math.abs(tc.vx);
    }
    if (tc.y < 26) {
      tc.y = 26;
      tc.vy = Math.abs(tc.vy);
    }
    if (tc.y > 68) {
      tc.y = 68;
      tc.vy = -Math.abs(tc.vy);
    }
    const tt = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    R(pg, tc.x - 3, tc.y - 3, 34, 13, hexToRgba(pal.plate, 0.74));
    pxText(pg, tt, tc.x, tc.y, 1, pal.type);
    if (Math.floor(T * 2) % 2 === 0) R(pg, tc.x + 26, tc.y, 3, 3, pal.plateRule);

    /* ---------------- static burst ------------------------------------------ */
    const stAge = T - staticT;
    if (stAge >= 0 && stAge < 0.55) {
      const k = 1 - stAge / 0.55;
      const tick = Math.floor(T * 60);
      for (let s = 0; s < 9; s++) {
        const y0 = Math.round(seeded(s * 3.7 + tick) * (VH - 12));
        const hgt = 2 + Math.round(seeded(s * 1.9) * 7);
        const dx = Math.round((seeded(s * 5.1 + tick) - 0.5) * 40 * k);
        pg.drawImage(pix, 0, y0, VW, hgt, dx, y0, VW, hgt);
      }
      for (let s = 0; s < 140; s++) {
        const nx2 = Math.round(seeded(s * 2.1 + tick) * VW);
        const ny = Math.round(seeded(s * 4.3 + tick * 1.7) * VH);
        const v = seeded(s * 9.1 + tick);
        R(pg, nx2, ny, 2 + Math.round(v * 7), 1 + Math.round(v * 2), v > 0.7 ? "#FFFFFF" : v > 0.4 ? pal.type : pal.graf[0]);
      }
      R(pg, 0, 0, VW, VH, "#FFFFFF", k * 0.2);
    }

    // kick roll: a single bright scan line sweeping down the tube
    if (stomp > 0.06) {
      const ly = Math.round(((T * 90) % (VH + 20)) - 10);
      R(pg, 0, ly, VW, 1, "#FFFFFF", stomp * 0.28);
    }
  }

  /* ------------------------------------------------------------ display paint */
  function paintCrt() {
    const cw = crt.width;
    const chh = crt.height;
    if (!cw || !chh) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, cw, chh);

    // picture, nearest-neighbour
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pix, 0, 0, cw, chh);

    // phosphor bloom: the same frame, softened, added back on top
    ctx.imageSmoothingEnabled = true;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.15;
    ctx.drawImage(pix, -3, -3, cw + 6, chh + 6);
    ctx.globalAlpha = 1;

    // RGB split from two tiny channel copies
    rctx.globalCompositeOperation = "source-over";
    rctx.fillStyle = "#FF0000";
    rctx.fillRect(0, 0, VW, VH);
    rctx.globalCompositeOperation = "multiply";
    rctx.drawImage(pix, 0, 0);
    cctx.globalCompositeOperation = "source-over";
    cctx.fillStyle = "#00FFFF";
    cctx.fillRect(0, 0, VW, VH);
    cctx.globalCompositeOperation = "multiply";
    cctx.drawImage(pix, 0, 0);
    const off = Math.max(1.2, cw / 700);
    ctx.globalAlpha = 0.28;
    ctx.drawImage(chanR, -off, 0, cw, chh);
    ctx.drawImage(chanC, off, 0, cw, chh);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    // scanlines
    const step = Math.max(2, Math.round(chh / 320));
    if (!scan || scan.step !== step) {
      const c = document.createElement("canvas");
      c.width = 1;
      c.height = step;
      const g = c.getContext("2d");
      g.fillStyle = "rgba(0,0,0,0.36)";
      g.fillRect(0, 0, 1, 1);
      g.fillStyle = "rgba(0,0,0,0.1)";
      g.fillRect(0, step - 1, 1, 1);
      scan = { step, pat: ctx.createPattern(c, "repeat") };
    }
    if (scan.pat) {
      ctx.fillStyle = scan.pat;
      ctx.fillRect(0, 0, cw, chh);
    }

    // rolling beam of brightness sliding down the tube
    const by = ((T * 0.2) % 1.4 - 0.2) * chh;
    const beam = ctx.createLinearGradient(0, by - chh * 0.16, 0, by + chh * 0.16);
    beam.addColorStop(0, "rgba(255,255,255,0)");
    beam.addColorStop(0.5, "rgba(255,255,255,0.032)");
    beam.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = beam;
    ctx.fillRect(0, by - chh * 0.16, cw, chh * 0.32);

    // tube edge shading
    const vg = ctx.createRadialGradient(cw * 0.5, chh * 0.46, Math.min(cw, chh) * 0.36, cw * 0.5, chh * 0.5, Math.max(cw, chh) * 0.78);
    vg.addColorStop(0, "rgba(255,255,255,1)");
    vg.addColorStop(1, "rgba(156,146,166,1)");
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, cw, chh);
    ctx.restore();
  }

  fitCanvas(crt, width, height, ratio);

  /* ------------------------------------------------------------------ driver */
  return {
    onClockStatus(_label, _isYt) {},
    resize(nw, nh, ndpr) {
      width = Math.max(1, nw);
      height = Math.max(1, nh);
      ratio = ndpr || ratio || 1;
      fitCanvas(crt, width, height, ratio);
      scan = null;
    },
    draw(dt, t, sndRaw, dur) {
      const dtc = clamp(dt || 0.016, 0.004, 0.05);
      dtScale = dtc * 60;
      T += dtc;
      lastT = t;
      const snd =
        sndRaw || { rms: 0, low: 0, mid: 0, high: 0, kick: 0, rawKick: 0, beatPhase: 0, beatPulse: 0, beatIndex: 0, bpm: 120 };
      const trk = tracker.step(dtc, t, snd);

      pointer.update(dtc);
      updateHover();
      crank += (crankTarget - crank) * clamp(dtc * 5, 0, 1);
      hoverGlow += (crankTarget - hoverGlow) * clamp(dtc * 6, 0, 1);
      stomp = Math.max(stomp * Math.exp(-dtc * 7.5), Math.max(snd.kick * 0.85, trk.kickHit ? 1 : 0));

      marquee += dtc * 26;
      birdT += dtc;

      const station = stationNow(t);
      if (prevStation < 0) {
        // first frame: land on the channel already, no entrance wipe
        prevStation = station;
        wipe = 0;
      } else if (station !== prevStation && wipe <= 0.001) {
        wipeFrom = buildBase(prevStation);
        prevStation = station;
        wipe = 1;
      }
      if (wipe > 0) wipe = Math.max(0, wipe - dtc * 2.6);

      paintTube(t, snd, trk);
      paintCrt();
      transport.update(t, dur);
    },
    dispose() {
      scope.dispose();
      root.remove();
      baseCache = [];
      scan = null;
    },
  };
}
