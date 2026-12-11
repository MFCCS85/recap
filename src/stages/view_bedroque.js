// Flagship Album World: Lucy Bedroque — "Fête de la Vanille"
// Song: #7 How To Pretend (133 BPM digicore / Shibuya-kei; bassless music-box intro 0-19s, then the drop)
// Round 3 — FULL 3D PORCELAIN CHESS GAME (Three.js + Sketchbook Letterbox Spread):
// - Preserves exact pure-#FFFFFF letterbox framing & dual-tone vanilla->dusty-peach sketchbook scan fusion
// - Entire 8x8 porcelain & rose-plum chessboard + complete sculpted 3D chess army (Pawns, Rooks, Knights,
//   Bishops, Queens, Kings) with delicate #7C5860 cel-sketch BackSide ink outlines & PCFSoftShadowMap!
// - Plays Paul Morphy's famous Opera Game (real deterministic algebraic chess moves synced to the beat!):
//   * Seeking/screenshotting at ANY timestamp shows exact live mid-game board state!
//   * Active piece physically lifts, arcs through 3D space with a glowing pink cyber-sigil ring & arc trail,
//     and lands on the beat with porcelain spring bounce + rising pink petal particles on captures!
//   * 0-19s music-box prelude features the delicate animated sketchbook comb cleanly above the waiting 3D board!

import * as THREE from "../lib/three.module.min.js";
import { clamp, lerp, makeBeatTracker, seeded, smoothstep } from "../rhythm.js";
import { cleanCues, wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-bedroque-v3";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .bq-world { position: relative; width: 100%; height: 100%; overflow: hidden; background: #ffffff; color: #5E3E43;
      font-family: "Plus Jakarta Sans", system-ui, sans-serif; user-select: none; }
    .bq-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; }
    /* Full-band 3D chess stage clipped strictly inside the sketchbook strip */
    .bq-three { position: absolute; z-index: 3; pointer-events: none; overflow: hidden; }
    .bq-three canvas { width: 100% !important; height: 100% !important; display: block; }
    .bq-fg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 4; pointer-events: none; }

    .bq-top { position: absolute; top: 0; left: 0; right: 0; z-index: 12; pointer-events: none; }
    .bq-id { position: absolute; left: 26px; top: 14px; pointer-events: auto; }
    .bq-title-link { color: inherit; text-decoration: none; display: flex; align-items: baseline; gap: 12px; }
    .bq-title-link:hover .bq-title { text-decoration: underline; text-decoration-color: #EAA1C2; text-decoration-thickness: 2px; }
    .bq-rank { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 13px; font-weight: 700; color: #E58EB6; }
    .bq-title { font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-weight: 600;
      font-size: clamp(28px, 3.4vw, 44px); line-height: 1.0; letter-spacing: -0.01em; color: #5E3E43; }
    .bq-meta { margin: 3px 0 0 0; font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; letter-spacing: 0.12em;
      text-transform: uppercase; color: #9B7479; }
    .bq-right { position: absolute; right: 24px; top: 16px; display: flex; gap: 10px; align-items: center; pointer-events: auto; }
    .bq-pill { appearance: none; cursor: pointer; background: #fff; color: #5E3E43; border: 1px solid #EAA1C2;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase;
      padding: 5px 12px; border-radius: 99px; transition: background .16s, color .16s; }
    .bq-pill:hover { background: #EAA1C2; color: #fff; }
    .bq-status { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; letter-spacing: 0.1em; color: #C99AB0; text-transform: uppercase; }

    .bq-lyrics { position: absolute; z-index: 8; display: flex; flex-direction: column; gap: 3px; overflow: hidden; transition: opacity .35s ease; }
    .bq-ln { font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-weight: 600; font-size: clamp(15px, 1.32vw, 18.5px);
      line-height: 1.2; color: rgba(94, 62, 67, 0.56); cursor: pointer; padding-left: 18px; position: relative; transition: color .2s ease; }
    .bq-ln:hover { color: #5E3E43; }
    .bq-ln.past { color: rgba(94, 62, 67, 0.44); }
    .bq-ln.active { color: #3A2328; font-size: clamp(20px, 1.95vw, 27px); font-weight: 700; line-height: 1.14; }
    .bq-ln.active span { background: linear-gradient(transparent 56%, #F7D2E3 56%, #F7D2E3 92%, transparent 92%); padding: 0 3px; }
    .bq-ln.active::before { content: "♥"; position: absolute; left: 1px; top: 0.2em; font-size: 12px; color: #E58EB6; font-style: normal; }
    .bq-intro-note { position: absolute; z-index: 8; font-family: "Cormorant Garamond", Georgia, serif; font-style: italic;
      font-size: 20px; color: #D979A6; letter-spacing: 0.02em; pointer-events: none; transition: opacity .35s ease; }

    .bq-moves { position: absolute; z-index: 8; display: flex; flex-direction: column; align-items: flex-end; gap: 3px;
      pointer-events: none; transition: opacity .35s ease; }
    .bq-mv-tag { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 9px; letter-spacing: 0.14em;
      text-transform: uppercase; color: #B48492; }
    .bq-mv-cur { font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-weight: 700;
      font-size: 23px; color: #D96FA0; line-height: 1; }
    .bq-mv-hist { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; color: rgba(94, 62, 67, 0.58);
      letter-spacing: 0.04em; }

    .bq-dock { position: absolute; z-index: 12; display: flex; flex-direction: column; gap: 4px; }
    .bq-graph-wrap { width: 100%; height: 22px; cursor: pointer; }
    .bq-graph { width: 100%; height: 22px; display: block; }
    .bq-rail { position: relative; width: 100%; height: 2px; background: #F7D2E3; cursor: pointer; }
    .bq-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: #E58EB6; }
    .bq-knob { position: absolute; top: 50%; left: 0%; transform: translate(-50%, -50%); font-size: 13px; line-height: 1; color: #E58EB6; pointer-events: none; }
    .bq-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .bq-grp { display: flex; align-items: center; gap: 10px; }
    .bq-btn { appearance: none; border: none; background: transparent; color: #5E3E43; cursor: pointer;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 600; letter-spacing: 0.06em;
      text-transform: lowercase; padding: 2px 5px; }
    .bq-btn:hover { color: #E58EB6; }
    .bq-btn.primary { border: 1px solid #E58EB6; border-radius: 99px; padding: 2px 11px; }
    .bq-time { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; color: #9B7479; font-variant-numeric: tabular-nums; }
    .bq-vol { -webkit-appearance: none; appearance: none; width: 72px; height: 3px; border-radius: 99px; background: #F7D2E3; outline: none; cursor: pointer; }
    .bq-vol::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 10px; border-radius: 50%; background: #E58EB6; }
  `;
  document.head.appendChild(st);
}

function avgColor(img, sx, sy, sw, sh, fallback) {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const g = c.getContext("2d");
    g.drawImage(img, sx * img.naturalWidth, sy * img.naturalHeight, sw * img.naturalWidth, sh * img.naturalHeight, 0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  } catch {
    return fallback;
  }
}

function buildPaperGrain() {
  const c = document.createElement("canvas");
  c.width = c.height = 200;
  const g = c.getContext("2d");
  for (let i = 0; i < 1400; i++) {
    const x = seeded(i * 3 + 401) * 200;
    const y = seeded(i * 3 + 402) * 200;
    g.fillStyle = i % 3 === 0 ? "rgba(255, 253, 251, 0.42)" : "rgba(155, 110, 96, 0.11)";
    const s = 0.6 + seeded(i * 3 + 403) * 1.5;
    g.fillRect(x, y, s, s);
  }
  return c;
}

function buildCoverLayer(img, S, ratio) {
  const px = Math.round(S * ratio);
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, px, px);
  // Generous smooth right-edge feather (0.80 -> 1.0) so the sketchbook scan dissolves invisibly into the right page
  g.globalCompositeOperation = "destination-in";
  const gr = g.createLinearGradient(0, 0, px, 0);
  gr.addColorStop(0, "#000");
  gr.addColorStop(0.80, "#000");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, px, px);
  return c;
}

function lastBeatIndex(beats, tt) {
  let lo = 0;
  let hi = beats.length - 1;
  if (!beats.length || tt < beats[0]) return -1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (beats[mid] <= tt) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function gauss(x, c, s) {
  const d = (x - c) / s;
  return Math.exp(-d * d);
}
function ecgShape(dt) {
  if (dt < 0 || dt > 0.55) return 0;
  return (
    0.12 * gauss(dt, 0.05, 0.03) -
    0.16 * gauss(dt, 0.1, 0.011) +
    1.0 * gauss(dt, 0.122, 0.013) -
    0.3 * gauss(dt, 0.148, 0.013) +
    0.2 * gauss(dt, 0.26, 0.05)
  );
}
function sparkle(g, x, y, r, col) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y);
  g.quadraticCurveTo(x, y, x, y - r);
  g.fill();
}
function drawHeart(g, cx, cy, s, fill, stroke, lw) {
  g.beginPath();
  g.moveTo(cx, cy + s * 0.9);
  g.bezierCurveTo(cx - s * 1.5, cy - s * 0.1, cx - s * 0.7, cy - s * 1.1, cx, cy - s * 0.35);
  g.bezierCurveTo(cx + s * 0.7, cy - s * 1.1, cx + s * 1.5, cy - s * 0.1, cx, cy + s * 0.9);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}

// ============================================================
// Paul Morphy's Opera Game (1858) — Real Deterministic 3D Chess Moves!
// Format: [fromCol, fromRow, toCol, toRow, algebraic, optionalCastleRook]
// Columns 0..7 = a..h, Rows 0..7 = rank 1..8 (White on rows 0,1; Black on rows 6,7)
// ============================================================
const OPERA_MOVES = [
  [4, 1, 4, 3, "1. e4"],
  [4, 6, 4, 4, "1… e5"],
  [6, 0, 5, 2, "2. Nf3"],
  [3, 6, 3, 5, "2… d6"],
  [3, 1, 3, 3, "3. d4"],
  [2, 7, 6, 3, "3… Bg4"],
  [3, 3, 4, 4, "4. dxe5"],
  [6, 3, 5, 2, "4… Bxf3"],
  [3, 0, 5, 2, "5. Qxf3"],
  [3, 5, 4, 4, "5… dxe5"],
  [5, 0, 2, 3, "6. Bc4"],
  [6, 7, 5, 5, "6… Nf6"],
  [5, 2, 1, 2, "7. Qb3"],
  [3, 7, 4, 6, "7… Qe7"],
  [1, 0, 2, 2, "8. Nc3"],
  [2, 6, 2, 5, "8… c6"],
  [2, 0, 6, 4, "9. Bg5"],
  [1, 6, 1, 4, "9… b5"],
  [2, 2, 1, 4, "10. Nxb5!"],
  [2, 5, 1, 4, "10… cxb5"],
  [2, 3, 1, 4, "11. Bxb5+"],
  [1, 7, 3, 6, "11… Nbd7"],
  [4, 0, 2, 0, "12. O-O-O", [0, 0, 3, 0]],
  [0, 7, 3, 7, "12… Rd8"],
  [3, 0, 3, 6, "13. Rxd7!"],
  [3, 7, 3, 6, "13… Rxd7"],
  [7, 0, 3, 0, "14. Rd1"],
  [4, 6, 4, 5, "14… Qe6"],
  [1, 4, 3, 6, "15. Bxd7+"],
  [5, 5, 3, 6, "15… Nxd7"],
  [1, 2, 1, 7, "16. Qb8+!!"],
  [3, 6, 1, 7, "16… Nxb8"],
  [3, 0, 3, 7, "17. Rd8#"],
];

function buildInitialPieces() {
  const back = ["R", "N", "B", "Q", "K", "B", "N", "R"];
  const list = [];
  for (let c = 0; c < 8; c++) {
    list.push({ id: `w_${back[c]}_${c}`, side: "w", type: back[c], c, r: 0 });
    list.push({ id: `w_P_${c}`, side: "w", type: "P", c, r: 1 });
    list.push({ id: `b_P_${c}`, side: "b", type: "P", c, r: 6 });
    list.push({ id: `b_${back[c]}_${c}`, side: "b", type: back[c], c, r: 7 });
  }
  return list;
}

// Compute exact deterministic board state at move `stepIndex` (0 = opening, 1..33 = after move N)
function computeGameSnapshot(stepIndex) {
  const pieces = buildInitialPieces().map((p) => ({ ...p, alive: true }));
  const byPos = (c, r) => pieces.find((p) => p.alive && p.c === c && p.r === r);
  const clamped = clamp(stepIndex, 0, OPERA_MOVES.length);
  for (let i = 0; i < clamped; i++) {
    const [fc, fr, tc, tr, _alg, rook] = OPERA_MOVES[i];
    const mover = byPos(fc, fr);
    const victim = byPos(tc, tr);
    if (victim && victim !== mover) victim.alive = false;
    if (mover) {
      mover.c = tc;
      mover.r = tr;
    }
    if (rook) {
      const rk = byPos(rook[0], rook[1]);
      if (rk) {
        rk.c = rook[2];
        rk.r = rook[3];
      }
    }
  }
  return pieces;
}

// ============================================================
// Sculpted Porcelain Lathe Chess Piece Geometries
// ============================================================
function latheFrom(rawPts, segs = 28) {
  const pts = rawPts.map((p) => new THREE.Vector2(p[0], p[1]));
  const sampled = new THREE.SplineCurve(pts).getPoints(48).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  return new THREE.LatheGeometry(sampled, segs);
}

function buildPieceGeometries() {
  const pawn = latheFrom([
    [0.0, 0.0], [0.27, 0.0], [0.29, 0.04], [0.24, 0.09], [0.16, 0.16],
    [0.10, 0.44], [0.12, 0.56], [0.20, 0.60], [0.19, 0.65], [0.11, 0.69],
    [0.16, 0.79], [0.17, 0.87], [0.13, 0.95], [0.06, 1.00], [0.0, 1.01],
  ]);

  const rook = latheFrom([
    [0.0, 0.0], [0.31, 0.0], [0.33, 0.05], [0.27, 0.11], [0.19, 0.22],
    [0.16, 0.68], [0.22, 0.78], [0.26, 0.84], [0.26, 1.04], [0.18, 1.04],
    [0.18, 0.96], [0.0, 0.96],
  ], 24);

  const bishop = latheFrom([
    [0.0, 0.0], [0.30, 0.0], [0.32, 0.05], [0.26, 0.11], [0.17, 0.22],
    [0.11, 0.68], [0.21, 0.74], [0.19, 0.80], [0.13, 0.86], [0.20, 1.02],
    [0.16, 1.18], [0.07, 1.28], [0.09, 1.35], [0.05, 1.40], [0.0, 1.41],
  ]);

  const queen = latheFrom([
    [0.0, 0.0], [0.33, 0.0], [0.35, 0.06], [0.28, 0.12], [0.18, 0.26],
    [0.12, 0.82], [0.24, 0.90], [0.22, 0.97], [0.14, 1.04], [0.24, 1.28],
    [0.19, 1.38], [0.09, 1.44], [0.11, 1.52], [0.05, 1.58], [0.0, 1.60],
  ]);

  const king = latheFrom([
    [0.0, 0.0], [0.35, 0.0], [0.37, 0.06], [0.29, 0.13], [0.19, 0.28],
    [0.13, 0.92], [0.26, 1.00], [0.24, 1.08], [0.16, 1.15], [0.23, 1.38],
    [0.17, 1.48], [0.06, 1.54], [0.0, 1.55],
  ]);

  // Knight base pedestal (head is added as a sculpted curved horse crest!)
  const knightBase = latheFrom([
    [0.0, 0.0], [0.31, 0.0], [0.33, 0.05], [0.27, 0.12], [0.19, 0.22],
    [0.18, 0.34], [0.0, 0.35],
  ], 24);

  const horseShape = new THREE.Shape();
  horseShape.moveTo(-0.15, 0.30);
  horseShape.quadraticCurveTo(-0.20, 0.62, -0.06, 0.96);
  horseShape.lineTo(0.02, 1.16); // ear tip
  horseShape.lineTo(0.08, 1.04);
  horseShape.quadraticCurveTo(0.24, 0.96, 0.28, 0.78); // muzzle
  horseShape.quadraticCurveTo(0.21, 0.70, 0.11, 0.75);
  horseShape.quadraticCurveTo(0.14, 0.56, 0.17, 0.30);
  horseShape.closePath();
  const knightHead = new THREE.ExtrudeGeometry(horseShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 3,
  });
  knightHead.translate(0, 0, -0.08);

  return { P: pawn, R: rook, B: bishop, Q: queen, K: king, N_base: knightBase, N_head: knightHead };
}

function buildSoftEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0xecd9ce);
  const panel = (col, x, y, z, pw, ph) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  panel(0xfffaf6, 0, 6, 3, 9, 4);
  panel(0xfff2ea, 5, 2, 4, 3.5, 5);
  panel(0xf7d2e3, -5, 1.5, 2, 4.0, 5);
  panel(0xe8c9bc, 0, -5, 0, 10, 4);
  const rt = pmrem.fromScene(sc, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export function mount({ world, track, song, sound, coverImg, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "bq-world";
  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "bq-canvas";
  const threeWrap = document.createElement("div");
  threeWrap.className = "bq-three";
  const fgCanvas = document.createElement("canvas");
  fgCanvas.className = "bq-fg-canvas";

  const ytHref = controls.ytUrl(track, song);
  const top = document.createElement("div");
  top.className = "bq-top";
  top.innerHTML = `
    <div class="bq-id">
      <a class="bq-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
        <span class="bq-rank">${String(song.rank).padStart(2, "0")}</span>
        <span class="bq-title"></span>
      </a>
      <div class="bq-meta">lucy bedroque · fête de la vanille · ${song.scrobbles}×</div>
    </div>
    <div class="bq-right">
      <span class="bq-status" data-role="status">visual clock</span>
      <button type="button" class="bq-pill" data-act="close">← wall (esc)</button>
    </div>`;
  top.querySelector(".bq-title").textContent = song.title.toLowerCase();

  const cues = cleanCues(track.lyrics);
  const sung = cues.filter((c) => c.text);
  const lyr = document.createElement("div");
  lyr.className = "bq-lyrics";
  const introNote = document.createElement("div");
  introNote.className = "bq-intro-note";
  introNote.textContent = "♪ music box prelude…";

  const movesHud = document.createElement("div");
  movesHud.className = "bq-moves";
  movesHud.innerHTML = `<div class="bq-mv-tag">OPERA GAME · 3D</div><div class="bq-mv-cur" data-role="mv-cur">1. e4</div><div class="bq-mv-hist" data-role="mv-hist"></div>`;

  const dock = document.createElement("div");
  dock.className = "bq-dock";
  dock.innerHTML = `
    <div class="bq-graph-wrap" data-role="seek-area"><canvas class="bq-graph" data-role="graph"></canvas></div>
    <div class="bq-rail" data-role="rail"><div class="bq-fill" data-role="fill"></div><div class="bq-knob" data-role="knob">♥</div></div>
    <div class="bq-row">
      <div class="bq-grp">
        <button type="button" class="bq-btn" data-act="prev">← prev</button>
        <button type="button" class="bq-btn primary" data-act="play">pause</button>
        <button type="button" class="bq-btn" data-act="next">next →</button>
        <span class="bq-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="bq-grp">
        <button type="button" class="bq-btn" data-act="clock">audio: yt</button>
        <input type="range" class="bq-vol" data-role="vol" min="0" max="100" value="${controls.getVolume()}">
      </div>
    </div>`;

  root.append(bgCanvas, threeWrap, fgCanvas, lyr, introNote, movesHud, top, dock);
  world.appendChild(root);

  const bgCtx = bgCanvas.getContext("2d");
  const fgCtx = fgCanvas.getContext("2d");
  const statusEl = top.querySelector('[data-role="status"]');
  const mvCurEl = movesHud.querySelector('[data-role="mv-cur"]');
  const mvHistEl = movesHud.querySelector('[data-role="mv-hist"]');
  const transport = wireTransport(root, controls);
  const tracker = makeBeatTracker(8);
  const beats = Array.isArray(track.beats) ? track.beats : [];
  const period = 60 / (track.bpm || 133);
  const grain = buildPaperGrain();

  // ============================================================
  // FULL 3D PORCELAIN CHESS STAGE (Three.js!)
  // ============================================================
  let renderer = null;
  let scene = null;
  let camera = null;
  let boardRoot = null;
  let sigilGroup = null;
  let sigilOuter = null;
  let fromTileGlow = null;
  let toTileGlow = null;
  let arcLine = null;
  let petalGroup = null;
  const pieceMap = new Map();
  const petals = [];
  const TILE = 0.86;
  const sqToXZ = (c, r) => [(c - 3.5) * TILE, (3.5 - r) * TILE];

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    threeWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.environment = buildSoftEnv(renderer);

    camera = new THREE.PerspectiveCamera(31, 1.5, 0.1, 60);
    camera.position.set(1.6, 5.4, 9.8);
    camera.lookAt(0, 0.35, 0.25);

    scene.add(new THREE.HemisphereLight(0xfff9f5, 0xc8a49c, 1.05));
    const keyLight = new THREE.DirectionalLight(0xfff5ec, 1.75);
    keyLight.position.set(4.5, 8.8, 5.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0012;
    scene.add(keyLight);

    const pinkFill = new THREE.PointLight(0xf7c5dd, 11, 22, 1.5);
    pinkFill.position.set(-4.6, 3.2, 3.8);
    scene.add(pinkFill);

    boardRoot = new THREE.Group();
    boardRoot.position.set(0.08, -0.15, 0.15);
    scene.add(boardRoot);

    // 1) Sculpted Vanilla-Porcelain Chessboard Plinth + 64 Raised Ceramic Squares
    const plinthW = TILE * 8 + 0.56;
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(plinthW, 0.32, plinthW),
      new THREE.MeshPhysicalMaterial({
        color: 0xf4e3da,
        roughness: 0.38,
        clearcoat: 0.45,
        envMapIntensity: 0.75,
      })
    );
    plinth.position.y = -0.22;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    boardRoot.add(plinth);

    // Delicate sepia-plum ink border frame around plinth
    const frameRim = new THREE.Mesh(
      new THREE.BoxGeometry(plinthW + 0.06, 0.06, plinthW + 0.06),
      new THREE.MeshStandardMaterial({ color: 0x876068, roughness: 0.7 })
    );
    frameRim.position.y = -0.06;
    boardRoot.add(frameRim);

    const lightSqMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbf2ec,
      roughness: 0.32,
      clearcoat: 0.52,
      envMapIntensity: 0.85,
    });
    const darkSqMat = new THREE.MeshPhysicalMaterial({
      color: 0xc99ca3,
      roughness: 0.42,
      clearcoat: 0.38,
      envMapIntensity: 0.75,
    });
    const sqGeo = new THREE.BoxGeometry(TILE - 0.02, 0.09, TILE - 0.02);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isDark = (r + c) % 2 === 0;
        const sq = new THREE.Mesh(sqGeo, isDark ? darkSqMat : lightSqMat);
        const [x, z] = sqToXZ(c, r);
        sq.position.set(x, -0.045, z);
        sq.receiveShadow = true;
        boardRoot.add(sq);
      }
    }

    // Pink square glow highlights for active move's origin & destination
    const glowGeo = new THREE.PlaneGeometry(TILE - 0.05, TILE - 0.05);
    fromTileGlow = new THREE.Mesh(
      glowGeo,
      new THREE.MeshBasicMaterial({ color: 0xf7b8d4, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    fromTileGlow.rotation.x = -Math.PI / 2;
    fromTileGlow.position.y = 0.008;
    boardRoot.add(fromTileGlow);

    toTileGlow = new THREE.Mesh(
      glowGeo,
      new THREE.MeshBasicMaterial({ color: 0xe57eb0, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    toTileGlow.rotation.x = -Math.PI / 2;
    toTileGlow.position.y = 0.009;
    boardRoot.add(toTileGlow);

    // 3D Floating Pink Cyber-Sigil Halo tracking the active moving piece's landing square!
    sigilGroup = new THREE.Group();
    const pinkMat = new THREE.MeshBasicMaterial({ color: 0xe58eb6, transparent: true, opacity: 0.88 });
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.014, 8, 64), pinkMat);
    ringA.rotation.x = Math.PI / 2;
    sigilGroup.add(ringA);

    sigilOuter = new THREE.Group();
    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.01, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0xeaa1c2, transparent: true, opacity: 0.8 })
    );
    ringB.rotation.x = Math.PI / 2;
    sigilOuter.add(ringB);
    const thornGeo = new THREE.ConeGeometry(0.02, 0.12, 5);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const th = new THREE.Mesh(thornGeo, pinkMat);
      th.position.set(Math.cos(a) * 0.67, 0, Math.sin(a) * 0.67);
      th.rotation.z = -Math.PI / 2;
      th.rotation.y = -a;
      sigilOuter.add(th);
    }
    sigilGroup.add(sigilOuter);
    sigilGroup.position.y = 0.03;
    boardRoot.add(sigilGroup);

    // Curved 3D pink parabolic jump trail between origin & destination squares
    const arcPts = Array.from({ length: 24 }, () => new THREE.Vector3());
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts);
    arcLine = new THREE.Line(
      arcGeo,
      new THREE.LineBasicMaterial({ color: 0xe58eb6, transparent: true, opacity: 0.85 })
    );
    boardRoot.add(arcLine);

    // 2) Build Complete 32-Piece Sculpted Porcelain Army (Vanilla Cream vs Rose-Plum!)
    const geos = buildPieceGeometries();
    const whiteMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbf0e8,
      roughness: 0.24,
      metalness: 0.0,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.92,
    });
    const blackMat = new THREE.MeshPhysicalMaterial({
      color: 0x6f4a53,
      roughness: 0.28,
      metalness: 0.06,
      clearcoat: 0.68,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.88,
    });
    const outlineMatW = new THREE.MeshBasicMaterial({
      color: 0x9b747e,
      side: THREE.BackSide,
      polygonOffset: true,
      polygonOffsetFactor: 2,
    });
    const outlineMatB = new THREE.MeshBasicMaterial({
      color: 0x452830,
      side: THREE.BackSide,
      polygonOffset: true,
      polygonOffsetFactor: 2,
    });
    const collarMatW = new THREE.MeshPhysicalMaterial({ color: 0xf0a6c8, roughness: 0.18, clearcoat: 0.85 });
    const collarMatB = new THREE.MeshPhysicalMaterial({ color: 0xe8c4d4, roughness: 0.22, clearcoat: 0.85 });

    const initialPieces = buildInitialPieces();
    for (const spec of initialPieces) {
      const grp = new THREE.Group();
      const bodyMat = spec.side === "w" ? whiteMat : blackMat;
      const outMat = spec.side === "w" ? outlineMatW : outlineMatB;
      const colMat = spec.side === "w" ? collarMatW : collarMatB;

      if (spec.type === "N") {
        const bMesh = new THREE.Mesh(geos.N_base, bodyMat);
        bMesh.castShadow = true;
        bMesh.receiveShadow = true;
        grp.add(bMesh);
        const hMesh = new THREE.Mesh(geos.N_head, bodyMat);
        hMesh.castShadow = true;
        hMesh.receiveShadow = true;
        grp.add(hMesh);
        const hOut = new THREE.Mesh(geos.N_head, outMat);
        hOut.scale.set(1.06, 1.03, 1.08);
        grp.add(hOut);
        grp.rotation.y = spec.side === "w" ? Math.PI * 0.5 : -Math.PI * 0.5;
      } else {
        const g = geos[spec.type];
        const mesh = new THREE.Mesh(g, bodyMat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        grp.add(mesh);

        const out = new THREE.Mesh(g, outMat);
        out.scale.set(1.032, 1.008, 1.032);
        out.position.y = -0.004;
        grp.add(out);

        if (spec.type === "P") {
          const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 10, 28), colMat);
          collar.rotation.x = Math.PI / 2;
          collar.position.y = 0.62;
          grp.add(collar);
        } else if (spec.type === "K") {
          const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.055), colMat);
          crossV.position.y = 1.66;
          const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.055, 0.055), colMat);
          crossH.position.y = 1.70;
          grp.add(crossV, crossH);
        } else if (spec.type === "Q") {
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), colMat);
          gem.position.y = 1.62;
          grp.add(gem);
        } else if (spec.type === "R") {
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2;
            const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 0.07), bodyMat);
            merlon.position.set(Math.cos(a) * 0.21, 1.08, Math.sin(a) * 0.21);
            merlon.rotation.y = -a;
            grp.add(merlon);
          }
        }
      }

      const [x, z] = sqToXZ(spec.c, spec.r);
      grp.position.set(x, 0, z);
      boardRoot.add(grp);
      pieceMap.set(spec.id, { group: grp, spec });
    }

    // 3) Floating pink porcelain petals / sparkle particles rising on captures & downbeats
    petalGroup = new THREE.Group();
    const petalGeo = new THREE.PlaneGeometry(0.11, 0.16);
    const petalMat = new THREE.MeshBasicMaterial({ color: 0xf29ec6, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(petalGeo, petalMat.clone());
      m.visible = false;
      petalGroup.add(m);
      petals.push({
        mesh: m,
        vx: (seeded(i * 7 + 1) - 0.5) * 1.4,
        vy: 0.9 + seeded(i * 7 + 2) * 1.6,
        vz: (seeded(i * 7 + 3) - 0.5) * 1.4,
        spin: (seeded(i * 7 + 4) - 0.5) * 6,
      });
    }
    boardRoot.add(petalGroup);
  } catch (err) {
    console.warn("Three.js 3D chess init skipped:", err);
    renderer = null;
  }

  let width = w;
  let height = h;
  let ratio = dpr;
  let L = {};
  let coverLayer = null;
  let paperTop = [248, 238, 232];
  let paperBot = [233, 209, 196];
  let paperHi = [255, 253, 251];

  function layout() {
    bgCanvas.width = Math.floor(width * ratio);
    bgCanvas.height = Math.floor(height * ratio);
    fgCanvas.width = Math.floor(width * ratio);
    fgCanvas.height = Math.floor(height * ratio);

    const S = Math.min(height * 0.93, width * 0.54);
    const coverTop = (height - S) / 2;
    const bandTop = coverTop + S * 0.114;
    const bandBot = coverTop + S * 0.886;
    const bandH = bandBot - bandTop;
    const RL = Math.round(S * 0.97);
    const margin = Math.round(Math.max(24, width * 0.026));
    const pw = Math.max(280, width - RL - margin);
    L = { S, coverTop, bandTop, bandBot, bandH, RL, margin, pw };

    // Position the 3D chess viewport cleanly above the ECG strip (zero clipped corners or ECG overlap!)
    const threeLeft = Math.round(S * 0.90);
    const threeW = Math.max(320, width - threeLeft);
    const threeTop = Math.round(bandTop + bandH * 0.25);
    const threeH = Math.round(bandH * 0.60);
    threeWrap.style.left = `${threeLeft}px`;
    threeWrap.style.top = `${threeTop}px`;
    threeWrap.style.width = `${threeW}px`;
    threeWrap.style.height = `${threeH}px`;

    if (renderer && camera) {
      renderer.setSize(threeW, threeH, false);
      camera.aspect = threeW / Math.max(1, threeH);
      camera.updateProjectionMatrix();
    }

    // Lyrics sit cleanly in the upper-right sky above the 3D chessboard (zero overlap!)
    lyr.style.left = `${RL + 10}px`;
    lyr.style.top = `${Math.round(bandTop + bandH * 0.038)}px`;
    lyr.style.width = `${Math.round(pw * 0.72)}px`;
    lyr.style.height = `${Math.round(bandH * 0.34)}px`;

    introNote.style.left = `${RL + 22}px`;
    introNote.style.top = `${Math.round(bandTop + bandH * 0.34)}px`;

    movesHud.style.right = `${margin + 4}px`;
    movesHud.style.top = `${Math.round(bandTop + bandH * 0.045)}px`;

    dock.style.left = "26px";
    dock.style.right = "26px";
    dock.style.top = `${Math.round(bandBot + Math.max(9, (height - bandBot) * 0.14))}px`;

    if (coverImg) {
      paperTop = avgColor(coverImg, 0.92, 0.18, 0.06, 0.20, paperTop);
      const rawBot = avgColor(coverImg, 0.93, 0.70, 0.05, 0.15, paperBot);
      paperBot = [Math.min(255, rawBot[0] + 2), Math.max(0, rawBot[1] - 3), Math.max(0, rawBot[2] - 4)];
      paperHi = avgColor(coverImg, 0.4, 0.14, 0.22, 0.16, paperHi);
      coverLayer = buildCoverLayer(coverImg, S, ratio);
    }

    // Pre-draw static sketchbook paper background + feathered left cover
    bgCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    bgCtx.fillStyle = "#FFFFFF";
    bgCtx.fillRect(0, 0, width, height);

    const stripX = S * 0.84;
    const paperGrad = bgCtx.createLinearGradient(0, bandTop, 0, bandBot);
    paperGrad.addColorStop(0, `rgb(${paperTop[0]}, ${paperTop[1]}, ${paperTop[2]})`);
    paperGrad.addColorStop(0.52, `rgb(${Math.round((paperTop[0] + paperBot[0]) * 0.5)}, ${Math.round((paperTop[1] + paperBot[1]) * 0.5)}, ${Math.round((paperTop[2] + paperBot[2]) * 0.5)})`);
    paperGrad.addColorStop(1, `rgb(${paperBot[0]}, ${paperBot[1]}, ${paperBot[2]})`);
    bgCtx.fillStyle = paperGrad;
    bgCtx.fillRect(stripX, bandTop, width - stripX, bandH);

    const hiGrad = bgCtx.createRadialGradient(RL + pw * 0.48, bandTop + bandH * 0.18, 10, RL + pw * 0.48, bandTop + bandH * 0.18, pw * 0.68);
    hiGrad.addColorStop(0, `rgba(${paperHi[0]}, ${paperHi[1]}, ${paperHi[2]}, 0.55)`);
    hiGrad.addColorStop(1, `rgba(${paperHi[0]}, ${paperHi[1]}, ${paperHi[2]}, 0)`);
    bgCtx.fillStyle = hiGrad;
    bgCtx.fillRect(stripX, bandTop, width - stripX, bandH * 0.62);

    const edgeShade = bgCtx.createLinearGradient(width - 90, 0, width, 0);
    edgeShade.addColorStop(0, "rgba(217, 189, 176, 0)");
    edgeShade.addColorStop(1, "rgba(217, 189, 176, 0.34)");
    bgCtx.fillStyle = edgeShade;
    bgCtx.fillRect(width - 90, bandTop, 90, bandH);

    bgCtx.save();
    bgCtx.beginPath();
    bgCtx.rect(stripX, bandTop, width - stripX, bandH);
    bgCtx.clip();
    bgCtx.fillStyle = bgCtx.createPattern(grain, "repeat");
    bgCtx.fillRect(stripX, bandTop, width, bandH);
    bgCtx.restore();

    if (coverLayer) bgCtx.drawImage(coverLayer, 0, coverTop, S, S);
  }
  layout();

  const tines = new Array(16).fill(0);
  let lastEighth = -1;
  let lastIdx = -3;
  let lastRest = null;
  let lastMoveStep = -999;

  function renderLyrics(idx, inRest) {
    lyr.innerHTML = "";
    const start = clamp(idx < 0 ? 0 : idx - 1, 0, Math.max(0, sung.length - 4));
    for (let i = start; i < Math.min(sung.length, start + 4); i++) {
      const div = document.createElement("div");
      const isActive = i === idx && !inRest;
      div.className = "bq-ln" + (isActive ? " active" : i < idx || (i === idx && inRest) ? " past" : "");
      const span = document.createElement("span");
      span.textContent = sung[i].text;
      div.appendChild(span);
      div.addEventListener("click", () => controls.seek(sung[i].t));
      lyr.appendChild(div);
    }
  }

  return {
    onClockStatus(label, isYt) {
      statusEl.textContent = label.toLowerCase();
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
      layout();
      lastIdx = -3;
    },
    draw(dt, t, snd, dur) {
      const trk = tracker.step(dt, t, snd);
      const dropAmt = smoothstep(18.8, 20.6, t);
      const intro = 1 - dropAmt;
      const boil = Math.floor(t * 6);
      const jit = (i, a = 1.1) => (seeded(i + boil * 97) - 0.5) * 2 * a;

      if (trk.onBeat && dropAmt > 0.4) {
        tracker.rings.push({ age: 0, life: 0.95, strength: 0.45 + snd.kick * 0.5, accent: trk.onDownbeat });
      }

      // ============================================================
      // 1) Animate Full 3D Porcelain Chess Game synced to the Beat!
      // ============================================================
      if (renderer && scene && camera && boardRoot) {
        // Pull camera back ~18% so all 4 chessboard corners & 32 pieces stay 100% unclipped above ECG!
        const camOrbit = intro > 0.5
          ? 0.26 + Math.sin(t * 0.22) * 0.22
          : 0.20 + Math.sin(t * 0.16) * 0.36;
        const camR = 12.6 - dropAmt * 0.45 - snd.kick * 0.15;
        camera.position.set(
          Math.sin(camOrbit) * camR,
          6.15 + Math.cos(t * 0.22) * 0.24,
          Math.cos(camOrbit) * camR
        );
        camera.lookAt(0.06, 0.05, 0.15);

        // One real chess ply every 2 beats after the drop (t >= 19.6s) -> ~1.1s per dramatic move!
        const dropTime = Math.max(0, t - 19.6);
        const moveDur = period * 2.0;
        const rawPly = dropTime / moveDur;
        const cycleLen = OPERA_MOVES.length + 2; // 2-beat pause after checkmate before next game
        const plyInCycle = rawPly % cycleLen;
        const activeMoveIdx = Math.floor(plyInCycle);
        const moveFrac = plyInCycle - activeMoveIdx;

        const isPlayingMove = dropAmt > 0.25 && activeMoveIdx < OPERA_MOVES.length;
        const preSnap = computeGameSnapshot(isPlayingMove ? activeMoveIdx : Math.min(activeMoveIdx, OPERA_MOVES.length));

        // Update algebraic move HUD cleanly
        if (dropAmt > 0.3 && activeMoveIdx !== lastMoveStep) {
          lastMoveStep = activeMoveIdx;
          const idxShow = clamp(activeMoveIdx, 0, OPERA_MOVES.length - 1);
          mvCurEl.textContent = OPERA_MOVES[idxShow][4];
          const prevs = [];
          for (let k = Math.max(0, idxShow - 3); k < idxShow; k++) prevs.push(OPERA_MOVES[k][4]);
          mvHistEl.textContent = prevs.join("  ·  ");
        }
        movesHud.style.opacity = dropAmt.toFixed(3);

        // Place all 32 pieces from pre-move snapshot
        let moverId = null;
        let victimId = null;
        let castleRookId = null;
        let activeMove = null;
        if (isPlayingMove) {
          activeMove = OPERA_MOVES[activeMoveIdx];
          const [fc, fr, tc, tr, _alg, rook] = activeMove;
          for (const p of preSnap) {
            if (!p.alive) continue;
            if (p.c === fc && p.r === fr) moverId = p.id;
            else if (p.c === tc && p.r === tr) victimId = p.id;
            if (rook && p.c === rook[0] && p.r === rook[1]) castleRookId = p.id;
          }
        }

        // Smooth cubic ease-out jump during first 62% of the 2-beat window, then crisp beat landing
        const jumpT = clamp(moveFrac / 0.62, 0, 1);
        const ease = 1 - Math.pow(1 - jumpT, 3);
        const landBounce = jumpT >= 1 ? Math.sin((moveFrac - 0.62) * 26) * Math.exp(-(moveFrac - 0.62) * 14) * 0.14 : 0;

        for (const p of preSnap) {
          const entry = pieceMap.get(p.id);
          if (!entry) continue;
          const g = entry.group;

          if (!p.alive) {
            g.visible = false;
            continue;
          }
          g.visible = true;
          const [bx, bz] = sqToXZ(p.c, p.r);
          // Subtle collective porcelain pulse on downbeats
          const idleBob = dropAmt * snd.beatPulse * 0.045 * ((p.c + p.r) % 2 === 0 ? 1 : 0.4);
          g.position.set(bx, idleBob, bz);
          g.rotation.z = 0;
          g.rotation.x = 0;
          g.scale.setScalar(1);

          if (p.id === moverId && activeMove) {
            const [fc, fr, tc, tr] = activeMove;
            const [fx, fz] = sqToXZ(fc, fr);
            const [tx, tz] = sqToXZ(tc, tr);
            const px = lerp(fx, tx, ease);
            const pz = lerp(fz, tz, ease);
            const arcH = Math.sin(Math.PI * ease) * 1.48;
            g.position.set(px, arcH + Math.max(0, landBounce), pz);
            g.rotation.z = Math.sin(Math.PI * ease) * (tx > fx ? -0.18 : 0.18);
            g.rotation.x = Math.sin(Math.PI * ease) * 0.14;
            g.scale.setScalar(1 + Math.sin(Math.PI * ease) * 0.08);
          } else if (p.id === castleRookId && activeMove?.[5]) {
            const rk = activeMove[5];
            const [fx, fz] = sqToXZ(rk[0], rk[1]);
            const [tx, tz] = sqToXZ(rk[2], rk[3]);
            g.position.set(lerp(fx, tx, ease), Math.sin(Math.PI * ease) * 0.72, lerp(fz, tz, ease));
          } else if (p.id === victimId && activeMove) {
            // Captured piece dramatically topples & dissolves right as the attacker lands!
            if (jumpT > 0.74) {
              const fade = clamp((jumpT - 0.74) / 0.24, 0, 1);
              g.position.y = fade * 0.35;
              g.rotation.z = fade * 1.15;
              g.scale.setScalar(Math.max(0.01, 1 - fade));
              if (fade >= 0.98) g.visible = false;
            }
          }
        }

        // Glow origin/target squares + 3D pink parabolic jump ribbon + cyber-sigil ring!
        if (isPlayingMove && activeMove) {
          const [fc, fr, tc, tr] = activeMove;
          const [fx, fz] = sqToXZ(fc, fr);
          const [tx, tz] = sqToXZ(tc, tr);
          fromTileGlow.position.set(fx, 0.008, fz);
          fromTileGlow.material.opacity = 0.34 * (1 - jumpT * 0.5);
          toTileGlow.position.set(tx, 0.009, tz);
          toTileGlow.material.opacity = 0.25 + 0.45 * snd.beatPulse;

          sigilGroup.position.set(tx, 0.03, tz);
          sigilGroup.rotation.y = t * 1.9;
          sigilOuter.rotation.y = -t * 1.4;
          const sSc = 0.85 + snd.beatPulse * 0.24;
          sigilGroup.scale.set(sSc, 1, sSc);
          sigilGroup.visible = true;

          // Update 3D parabolic trajectory curve
          const posAttr = arcLine.geometry.attributes.position;
          for (let i = 0; i < 24; i++) {
            const u = (i / 23) * ease;
            posAttr.setXYZ(i, lerp(fx, tx, u), 0.35 + Math.sin(Math.PI * u) * 1.52, lerp(fz, tz, u));
          }
          posAttr.needsUpdate = true;
          arcLine.visible = true;

          // Capture petals burst cleanly from the target square on landing!
          if (victimId && moveFrac > 0.55) {
            const ptAge = moveFrac - 0.55;
            for (const pt of petals) {
              pt.mesh.visible = true;
              pt.mesh.position.set(
                tx + pt.vx * ptAge * 1.6,
                0.25 + pt.vy * ptAge * 1.8,
                tz + pt.vz * ptAge * 1.6
              );
              pt.mesh.rotation.set(pt.spin * ptAge, pt.spin * ptAge * 0.7, 0);
              pt.mesh.material.opacity = clamp(1 - ptAge * 2.1, 0, 0.9);
            }
          } else {
            for (const pt of petals) pt.mesh.visible = false;
          }
        } else {
          fromTileGlow.material.opacity = 0;
          toTileGlow.material.opacity = 0;
          arcLine.visible = false;
          sigilGroup.position.set(0, 0.03, 0);
          sigilGroup.rotation.y = t * 0.6;
          sigilOuter.rotation.y = -t * 0.45;
          sigilGroup.scale.set(1.25, 1, 1.25);
          sigilGroup.visible = true;
          for (const pt of petals) pt.mesh.visible = false;
        }

        renderer.render(scene, camera);
      }

      // ============================================================
      // 2) Foreground Sketchbook Overlays: Music-Box Comb (0-19s) & Pink ECG Heartbeat!
      // ============================================================
      const { bandTop, bandH, RL, margin, pw } = L;
      fgCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      fgCtx.clearRect(0, 0, width, height);

      // Bassless Music-Box Comb cleanly owns the upper-right sky during 0-19s intro!
      if (intro > 0.02) {
        const q = Math.floor(t / (period / 2));
        if (q !== lastEighth) {
          lastEighth = q;
          tines[Math.floor(seeded(q * 13 + 5) * 16)] = 1;
          if (seeded(q * 7 + 2) > 0.55) tines[Math.floor(seeded(q * 19 + 9) * 16)] = 0.8;
        }
        const cx0 = RL + 24;
        const cw = pw * 0.58;
        const cy0 = bandTop + bandH * 0.075;
        fgCtx.save();
        fgCtx.globalAlpha = intro;
        fgCtx.strokeStyle = "#9B7479";
        fgCtx.lineWidth = 2.0;
        fgCtx.beginPath();
        fgCtx.moveTo(cx0 - 6, cy0 + jit(1, 0.7));
        fgCtx.lineTo(cx0 + cw + 6, cy0 + jit(2, 0.7));
        fgCtx.stroke();
        for (let i = 0; i < 16; i++) {
          const x = cx0 + (i / 15) * cw;
          const len = bandH * (0.21 - i * 0.0055);
          const sway = tines[i] * 5 * Math.sin(t * 58 + i);
          fgCtx.strokeStyle = tines[i] > 0.3 ? "#E58EB6" : "#EAA1C2";
          fgCtx.lineWidth = 1.85;
          fgCtx.beginPath();
          fgCtx.moveTo(x, cy0);
          fgCtx.lineTo(x + sway, cy0 + len);
          fgCtx.stroke();
          fgCtx.fillStyle = tines[i] > 0.3 ? "#E58EB6" : "#F2B8D1";
          fgCtx.beginPath();
          fgCtx.arc(x + sway, cy0 + len, 2.8 + tines[i] * 2.1, 0, Math.PI * 2);
          fgCtx.fill();
          if (tines[i] > 0.25) sparkle(fgCtx, x + sway + 8, cy0 + len - 8, 4 + tines[i] * 5, `rgba(229, 142, 182, ${tines[i]})`);
          tines[i] *= Math.exp(-dt * 3.4);
        }
        fgCtx.restore();
      } else {
        for (let i = 0; i < 16; i++) tines[i] = 0;
      }

      // Live pink ECG Heartbeat trace + sticker heart clipped cleanly inside the sketchbook band
      fgCtx.save();
      fgCtx.beginPath();
      fgCtx.rect(RL, bandTop, width - RL, bandH);
      fgCtx.clip();

      const ecgY = bandTop + bandH * 0.93;
      const heartX = width - margin - 26;
      const ex0 = RL + 8;
      const ex1 = heartX - 28;
      const speed = (ex1 - ex0) / 3.0;

      fgCtx.lineJoin = "round";
      const ecgPath = () => {
        fgCtx.beginPath();
        for (let x = ex0; x <= ex1; x += 2) {
          const tau = t - (ex1 - x) / speed;
          const bi = lastBeatIndex(beats, tau);
          let v = 0;
          if (bi >= 0) {
            const bt = beats[bi];
            const k = sound.at(bt, "kick");
            const amp = (0.48 + 0.85 * k) * (0.12 + 0.88 * smoothstep(19, 20.2, bt));
            v = ecgShape(tau - bt) * amp;
          }
          const y = ecgY - v * 21;
          if (x === ex0) fgCtx.moveTo(x, y);
          else fgCtx.lineTo(x, y);
        }
      };
      ecgPath();
      fgCtx.strokeStyle = "rgba(247, 210, 227, 0.92)";
      fgCtx.lineWidth = 5.2;
      fgCtx.stroke();
      ecgPath();
      fgCtx.strokeStyle = "#E58EB6";
      fgCtx.lineWidth = 1.7;
      fgCtx.stroke();

      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        fgCtx.strokeStyle = "#EAA1C2";
        fgCtx.globalAlpha = (1 - u) * 0.55 * ring.strength;
        fgCtx.lineWidth = 1.5;
        fgCtx.beginPath();
        fgCtx.arc(heartX, ecgY, 13 + u * 44, 0, Math.PI * 2);
        fgCtx.stroke();
      }
      fgCtx.globalAlpha = 1;
      const hs = 11.5 * (1 + snd.beatPulse * 0.25 * dropAmt);
      drawHeart(fgCtx, heartX, ecgY, hs + 3, "#FFFFFF", null, 0);
      drawHeart(fgCtx, heartX, ecgY, hs, "#EAA1C2", "#FFFFFF", 2);
      fgCtx.restore();

      // ---- Lyrics
      lyr.style.opacity = dropAmt.toFixed(3);
      introNote.style.opacity = intro.toFixed(3);

      let inRest = true;
      for (let i = cues.length - 1; i >= 0; i--) {
        if (cues[i].t <= t + 0.14) {
          inRest = !cues[i].text;
          break;
        }
      }
      let sungIdx = -1;
      for (let i = 0; i < sung.length; i++) {
        if (sung[i].t <= t + 0.14) sungIdx = i;
        else break;
      }
      if (sungIdx !== lastIdx || inRest !== lastRest) {
        lastIdx = sungIdx;
        lastRest = inRest;
        renderLyrics(sungIdx, inRest);
      }

      transport.update(track, t, dur, {
        fillUnplayed: "rgba(234, 161, 194, 0.14)",
        strokeUnplayed: "rgba(234, 161, 194, 0.45)",
        fillPlayed: "rgba(229, 142, 182, 0.34)",
        strokePlayed: "#E58EB6",
        lineWidth: 1.5,
      });
    },
    dispose() {
      if (renderer) {
        renderer.dispose();
        renderer = null;
      }
    },
  };
}
