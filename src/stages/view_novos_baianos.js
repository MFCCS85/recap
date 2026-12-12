// Album World: Novos Baianos — "Dois Momentos" (#47 "Cosmos e Damião") and the
// 1974 single (#57 "Vagabundo Não É Fácil"). Covers: 047 (Série Clássicos da MPB
// green/pink sleeve) + 057 ("Sorrir e Cantar Como Bahia" sunflower collage).
//
// Concept: THE KITE (A PIPA). Late afternoon on a paper hillside. The cover's
// botanical collage becomes a cut-paper landscape — layered ridges, a village of
// cream houses, a laundry line, banana leaves in the foreground — and one paper
// kite hangs high in the hot gold sky. Its tail carries the lyric line: lettered
// paper flags that ripple and whip in the wind.
//
// Palette (from the covers): hot gold sky, cream paper, leaf greens, sunflower
// yellow, terracotta + the CD sleeve's magenta, butterfly violet.
// Type: Bebas Neue press letters on a torn strip, Bricolage flags, Caveat pencil.
//
// Interaction: drag the flying line — the kite dives and rises, the tail whips
// and the whole sky parallaxes; hover a rooftop to light its window; click to
// release a flutter of paper scraps. Click a pencil note to seek.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import {
  injectStyle,
  makeScope,
  makePointer,
  fitCanvas,
  drawGrain,
  mountTransport,
  hexToRgba,
} from "./album_kit.js";

const STYLE_ID = "style-view-novos-baianos";
const CREAM = "#F7ECD5";
const CREAM_HI = "#FCF6E7";
const PAPER = "#EBD7B2";
const SUN = "#E9BE33";
const OCHRE = "#C08B45";
const GREEN = "#5C7A3A";
const GREEN_DEEP = "#33461F";
const GREEN_MID = "#6E8A44";
const GREEN_LIGHT = "#96AE60";
const TERRA = "#B8442F";
const PINK = "#DC3F86";
const VIOLET = "#6C63C8";
const INK = "#382B1C";
const PAD = 150;
const PADY = 84;

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .nb-world { position:absolute; inset:0; overflow:hidden; background:${PAPER};
      font-family:"Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif;
      color:${INK}; user-select:none; cursor:grab; }
    .nb-world.is-pulling { cursor:grabbing; }
    .nb-cv { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:1; }

    /* masthead: a torn cream strip glued across the top-left sky */
    .nb-mast { position:absolute; z-index:7; left:20px; top:16px; pointer-events:none;
      transform:rotate(-1.4deg); filter:drop-shadow(3px 5px 0 rgba(56,43,28,.16)); }
    .nb-strip { position:relative; background:${CREAM}; padding:9px 22px 10px 18px;
      clip-path:polygon(0 3%, 6% 0, 19% 3%, 33% 0, 48% 2%, 62% 0, 78% 3%, 90% 0, 100% 2%,
        99% 97%, 86% 100%, 71% 97%, 55% 100%, 40% 98%, 26% 100%, 12% 97%, 1% 100%); }
    .nb-strip .a { font-family:"Bebas Neue", "Bricolage Grotesque", sans-serif;
      font-size:clamp(26px, 3.5vw, 42px); line-height:.9; letter-spacing:.085em;
      color:${GREEN_DEEP}; display:block; }
    .nb-strip .b { display:flex; gap:9px; align-items:center; margin-top:4px;
      font-family:"JetBrains Mono", monospace; font-size:8.5px; letter-spacing:.26em;
      text-transform:uppercase; color:${OCHRE}; }
    .nb-strip .b i { display:block; width:15px; height:2px; background:${TERRA}; }

    /* the song tag, punched and strung, in the top-right sky */
    .nb-tag { position:absolute; z-index:7; right:22px; top:20px; width:206px;
      background:${CREAM}; padding:11px 13px 10px 15px; transform:rotate(1.9deg);
      box-shadow:4px 6px 0 rgba(56,43,28,.15), inset 0 0 0 1px rgba(56,43,28,.13);
      clip-path:polygon(0 1%, 100% 0, 99.2% 99%, 0.6% 97.5%); pointer-events:none; }
    .nb-tag .hole { position:absolute; left:7px; top:8px; width:8px; height:8px;
      border-radius:50%; border:1.4px solid rgba(56,43,28,.42); }
    .nb-tag .k { font-family:"JetBrains Mono", monospace; font-size:8px; letter-spacing:.24em;
      text-transform:uppercase; color:${TERRA}; }
    .nb-tag .t { font-family:"Bricolage Grotesque", sans-serif; font-weight:700;
      font-size:18px; line-height:1.02; letter-spacing:-.01em; color:${INK};
      margin:3px 0 7px; }
    .nb-tag .row { display:flex; justify-content:space-between; gap:8px;
      font-family:"JetBrains Mono", monospace; font-size:8.5px; letter-spacing:.08em;
      text-transform:uppercase; color:#5A4A31;
      border-top:1px dotted rgba(56,43,28,.3); padding-top:3px; margin-top:3px; }
    .nb-tag a { display:inline-block; margin-top:7px; font-family:"JetBrains Mono", monospace;
      font-size:8px; letter-spacing:.16em; text-transform:uppercase; color:${TERRA};
      text-decoration:none; border-bottom:1px solid rgba(184,68,47,.45); pointer-events:auto; }

    /* pencil notes in the sky + on the grass */
    .nb-next { position:absolute; z-index:6; left:30px; top:96px; width:min(38vw, 360px);
      font-family:"Caveat", cursive; font-size:17px; line-height:1.22; color:rgba(184,68,47,.62);
      pointer-events:none; transform:rotate(-.7deg); }
    .nb-next::before { content:"a seguir — "; font-family:"JetBrains Mono", monospace;
      font-size:7.5px; letter-spacing:.22em; text-transform:uppercase;
      color:rgba(56,43,28,.42); }
    .nb-notes { position:absolute; z-index:7; left:26px; bottom:74px; max-width:min(46vw, 430px);
      display:flex; flex-direction:column; gap:1px; transform:rotate(-.5deg); }
    .nb-notes .n { font-family:"Caveat", cursive; font-size:17px; line-height:1.18;
      color:rgba(56,43,28,.5); cursor:pointer; padding:0 6px 0 2px;
      border-left:2px solid transparent; transition:color .18s ease, border-color .18s ease; }
    .nb-notes .n:hover { color:${GREEN_DEEP}; border-left-color:${TERRA}; }
    .nb-notes .n.now { color:${GREEN_DEEP}; border-left-color:${TERRA}; }
    .nb-notes .cap { font-family:"JetBrains Mono", monospace; font-size:7.5px;
      letter-spacing:.24em; text-transform:uppercase; color:rgba(56,43,28,.38);
      padding-left:4px; margin-bottom:2px; }

    .nb-hint { position:absolute; z-index:7; right:24px; bottom:70px; text-align:right;
      font-family:"Caveat", cursive; font-size:16px; color:rgba(56,43,28,.44);
      pointer-events:none; }

    @media (max-width: 1020px) {
      .nb-tag { width:172px; }
      .nb-tag .t { font-size:15px; }
      .nb-next { display:none; }
      .nb-notes { max-width:min(70vw, 380px); }
    }
  `
  );
}

/* ------------------------------------------------------------- geometry */

function bez(p0, p1, p2, p3, u) {
  const v = 1 - u;
  const a = v * v * v;
  const b = 3 * v * v * u;
  const c = 3 * v * u * u;
  const d = u * u * u;
  return {
    x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
  };
}

function roundedPoly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

// A cut-paper ridge: wobbly top line filled down past the frame bottom.
function ridgePts(w, baseY, amp, freq, seed, pad) {
  const pts = [];
  const n = 46;
  for (let i = 0; i <= n; i++) {
    const x = -pad + (i / n) * (w + pad * 2);
    const u = i / n;
    const wob =
      Math.sin(u * freq * Math.PI * 2 + seed) * amp +
      Math.sin(u * freq * 4.7 + seed * 2.3) * amp * 0.33 +
      (seeded(seed * 13 + i * 7.1) - 0.5) * amp * 0.34;
    pts.push([x, baseY + wob - Math.sin(u * Math.PI) * amp * 0.5]);
  }
  return pts;
}

function ridge(ctx, pts, bottom, fill, edge) {
  ctx.save();
  // cast paper shadow onto the layer behind
  ctx.translate(-7, 9);
  ctx.fillStyle = "rgba(52,38,22,.16)";
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(pts[pts.length - 1][0], bottom);
  ctx.lineTo(pts[0][0], bottom);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(pts[pts.length - 1][0], bottom);
  ctx.lineTo(pts[0][0], bottom);
  ctx.closePath();
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  ctx.restore();
}

function crayonHatch(ctx, x, y, w, h, seed, color, alpha, step) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const sx = x + seeded(seed + i * 3.1) * w;
    const sy = y + seeded(seed + i * 7.7) * h;
    const len = 6 + seeded(seed + i * 5.3) * 22;
    const ang = -0.5 + (seeded(seed + i * 2.2) - 0.5) * 0.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
}

/* ------------------------------------------------------------ the house */

function houseShape(g, hs) {
  const { x, base, wd, ht } = hs;
  const roofH = wd * 0.52;
  return {
    wall: [
      [x, base],
      [x + wd, base],
      [x + wd, base - ht],
      [x, base - ht],
    ],
    roof: [
      [x - wd * 0.1, base - ht + 1],
      [x + wd * 0.5, base - ht - roofH],
      [x + wd * 1.1, base - ht + 1],
    ],
    win: { x: x + wd * 0.24, y: base - ht * 0.66, w: wd * 0.24, h: ht * 0.34 },
    door: { x: x + wd * 0.62, y: base - ht * 0.5, w: wd * 0.2, h: ht * 0.5 },
    roofH,
  };
}

function drawHouse(g, hs, opts = {}) {
  const s = houseShape(g, hs);
  // shadow on the wall below the eave
  g.save();
  g.fillStyle = "rgba(46,33,18,.14)";
  g.fillRect(hs.x, hs.base - hs.ht, hs.wd, hs.ht * 0.16);
  // wall
  g.fillStyle = opts.wall || CREAM;
  roundedPoly(g, s.wall);
  g.fill();
  g.strokeStyle = "rgba(56,43,28,.22)";
  g.lineWidth = 1;
  g.stroke();
  // roof
  g.fillStyle = opts.roof || TERRA;
  roundedPoly(g, s.roof);
  g.fill();
  g.strokeStyle = "rgba(56,43,28,.3)";
  g.lineWidth = 1.2;
  g.stroke();
  // roof tile ticks
  g.strokeStyle = "rgba(56,43,28,.24)";
  g.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const u = i / 5;
    const px = hs.x - hs.wd * 0.1 + u * hs.wd * 1.2;
    const py = hs.base - hs.ht - (1 - Math.abs(u - 0.5) * 2) * s.roofH * 0.92;
    g.beginPath();
    g.moveTo(px, py);
    g.lineTo(px, py + s.roofH * 0.2);
    g.stroke();
  }
  // window
  g.fillStyle = opts.glass || "rgba(56,43,28,.62)";
  g.fillRect(s.win.x, s.win.y, s.win.w, s.win.h);
  g.strokeStyle = opts.wall || CREAM;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(s.win.x + s.win.w * 0.5, s.win.y);
  g.lineTo(s.win.x + s.win.w * 0.5, s.win.y + s.win.h);
  g.moveTo(s.win.x, s.win.y + s.win.h * 0.5);
  g.lineTo(s.win.x + s.win.w, s.win.y + s.win.h * 0.5);
  g.stroke();
  // door
  g.fillStyle = "rgba(56,43,28,.34)";
  g.fillRect(s.door.x, s.door.y, s.door.w, s.door.h);
}

/* ------------------------------------------------------------------ kite */

// hexagon pipa, local coords, centred on the spine
function kiteOutline(hw, hh) {
  return [
    [0, -hh],
    [hw * 0.7, -hh * 0.5],
    [hw, hh * 0.1],
    [0, hh],
    [-hw, hh * 0.1],
    [-hw * 0.7, -hh * 0.5],
  ];
}

function drawKite(g, k) {
  const { x, y, hw, hh, rot, alb } = k;
  const out = kiteOutline(hw, hh);
  g.save();
  g.globalAlpha = alb ?? 1;
  g.translate(x, y);
  // cast shadow: two stacked translucent copies (a lifted paper sheet)
  g.save();
  g.translate(hw * 0.11, hh * 0.16);
  g.fillStyle = "rgba(62,46,26,.13)";
  roundedPoly(
    g,
    out.map(([px, py]) => [px * 1.02, py * 1.02])
  );
  g.fill();
  g.restore();
  g.save();
  g.translate(hw * 0.22, hh * 0.31);
  g.fillStyle = "rgba(62,46,26,.08)";
  roundedPoly(g, out);
  g.fill();
  g.restore();

  g.rotate(rot);
  // cream backing sheet (the cut edge)
  g.fillStyle = CREAM_HI;
  roundedPoly(
    g,
    out.map(([px, py]) => [px * 1.055, py * 1.045])
  );
  g.fill();
  // skin panels
  g.fillStyle = CREAM;
  roundedPoly(g, out);
  g.fill();
  g.save();
  roundedPoly(g, out);
  g.clip();
  g.fillStyle = PINK;
  g.beginPath();
  g.moveTo(0, -hh);
  g.lineTo(hw * 0.70, -hh * 0.5);
  g.lineTo(0, hh * 0.16);
  g.closePath();
  g.fill();
  g.fillStyle = TERRA;
  g.beginPath();
  g.moveTo(0, hh * 0.16);
  g.lineTo(-hw * 0.7, -hh * 0.5);
  g.lineTo(-hw, hh * 0.1);
  g.lineTo(0, hh);
  g.closePath();
  g.fill();
  g.fillStyle = SUN;
  g.beginPath();
  g.moveTo(0, hh * 0.16);
  g.lineTo(hw, hh * 0.1);
  g.lineTo(hw * 0.7, -hh * 0.5);
  g.closePath();
  g.fill();
  // tissue paper grain
  crayonHatch(g, -hw, -hh, hw * 2, hh * 2, 11, "#FFFFFF", 0.16, 4);
  g.restore();
  // sticks
  g.strokeStyle = "rgba(58,35,20,.72)";
  g.lineWidth = Math.max(1.4, hw * 0.026);
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(0, -hh * 1.04);
  g.lineTo(0, hh * 1.02);
  g.moveTo(-hw * 1.02, hh * 0.1);
  g.lineTo(hw * 1.02, hh * 0.1);
  g.stroke();
  // outline
  g.strokeStyle = "rgba(58,35,20,.36)";
  g.lineWidth = 1.2;
  roundedPoly(g, out);
  g.stroke();
  g.restore();
}

/* ---------------------------------------------------------------- ribbons */

function drawBow(g, x, y, s, rot, colA, colB) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.fillStyle = "rgba(60,44,24,.14)";
  g.beginPath();
  g.ellipse(s * 0.22, s * 0.34, s * 0.86, s * 0.44, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = colA;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-s * 1.2, -s * 0.9, -s * 1.35, s * 0.7, -s * 0.08, s * 0.12);
  g.closePath();
  g.fill();
  g.fillStyle = colB;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(s * 1.2, -s * 0.9, s * 1.35, s * 0.7, s * 0.08, s * 0.12);
  g.closePath();
  g.fill();
  g.fillStyle = OCHRE;
  g.beginPath();
  g.arc(0, s * 0.04, s * 0.16, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/* ------------------------------------------------------------------ main */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "nb-world";

  const canvas = document.createElement("canvas");
  canvas.className = "nb-cv";

  /* ------------------------------------------------------------- DOM type */
  const mast = document.createElement("div");
  mast.className = "nb-mast";
  mast.innerHTML = `
    <div class="nb-strip">
      <span class="a">${song.artist}</span>
      <span class="b"><i></i>${song.album || "single"}<i></i>2026 recap</span>
    </div>`;

  const tag = document.createElement("div");
  tag.className = "nb-tag";
  const albumLine = song.album ? `${song.album}` : "compacto simples";
  tag.innerHTML = `
    <div class="hole"></div>
    <div class="k">faixa</div>
    <div class="t"></div>
    <div class="row"><span>posição</span><span>#${String(song.rank).padStart(2, "0")}</span></div>
    <div class="row"><span>scrobbles</span><span>${song.scrobbles}×</span></div>
    <div class="row"><span>tempo</span><span>${track.bpm || 92} bpm</span></div>
    <div class="row"><span>duração</span><span>${Math.floor((track.duration || 246) / 60)}:${String(
      Math.round((track.duration || 246) % 60)
    ).padStart(2, "0")}</span></div>
    <div class="row"><span>série</span><span>${albumLine.slice(0, 18)}</span></div>
    <a href="${controls.ytUrl(track, song)}" target="_blank" rel="noopener">ouvir no youtube ↗</a>`;
  tag.querySelector(".t").textContent = song.title;

  const nextEl = document.createElement("div");
  nextEl.className = "nb-next";

  const notes = document.createElement("div");
  notes.className = "nb-notes";
  const notesCap = document.createElement("div");
  notesCap.className = "cap";
  notesCap.textContent = "caderno de letras — clique para ir";
  notes.appendChild(notesCap);

  const hint = document.createElement("div");
  hint.className = "nb-hint";
  hint.textContent = "arraste a linha · clique para soltar papelinhos";

  root.append(canvas, mast, tag, nextEl, notes, hint);
  world.appendChild(root);

  const transport = mountTransport({
    root,
    controls,
    track,
    song,
    variant: "tape",
    theme: {
      ink: "#3B2E1E",
      dim: "rgba(59,46,30,.6)",
      accent: TERRA,
      accent2: GREEN,
      bg: "rgba(247,236,213,.94)",
      border: "rgba(56,43,28,.28)",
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
  const isInstrumental = track.lyricsMode === "instrumental";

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
      };
    }
    if (plain.length) {
      const d = Math.max(1, track.duration || 240);
      const idx = Math.min(plain.length - 1, Math.floor((t / d) * plain.length));
      return {
        idx,
        text: plain[idx],
        start: (idx / plain.length) * d,
        prev: idx > 0 ? plain[idx - 1] : "",
        next: idx + 1 < plain.length ? plain[idx + 1] : "",
      };
    }
    return { idx: -1, text: "", start: 0, prev: "", next: "" };
  }

  const noteItems = [];
  function buildNotes() {
    const src = cues.length ? cues : plain.map((text, i) => ({ t: (i / plain.length) * (track.duration || 240), text }));
    if (!src.length) {
      notesCap.textContent = isInstrumental ? "faixa instrumental — só a pipa" : "sem letra";
      return;
    }
    src.forEach((c, i) => {
      if (i % 4 !== 0 && i !== 0) return; // a stanza-ish index, keeps the corner calm
      const d = document.createElement("div");
      d.className = "n";
      d.textContent = (c.text || "").split(/\s+/).slice(0, 6).join(" ") || "♪";
      d.addEventListener("click", () => controls.seek(Math.max(0, c.t + 0.04)));
      notes.appendChild(d);
      noteItems.push({ el: d, index: i });
    });
  }
  buildNotes();

  /* --------------------------------------------------------------- pointer */
  const pointer = makePointer(root, {
    onDown: () => {
      drag.active = true;
      drag.ox = kite.x;
      drag.oy = kite.y;
      drag.sx = pointer.state.x;
      drag.sy = pointer.state.y;
      root.classList.add("is-pulling");
    },
    onUp: (st, e, moved) => {
      drag.active = false;
      drag.releaseAt = perfNow;
      root.classList.remove("is-pulling");
      if (moved < 10) {
        const hit = flagHit(st.x, st.y);
        if (hit) {
          const ln = lineAt(st.nowT || 0);
          controls.seek(Math.max(0, ln.start + 0.02));
        } else {
          spawnScraps(st.x, st.y);
        }
      }
    },
    onLeave: () => {
      drag.active = false;
      root.classList.remove("is-pulling");
    },
  });
  scope.add(() => pointer.dispose());

  const drag = { active: false, ox: 0, oy: 0, sx: 0, sy: 0, releaseAt: -9 };
  let perfNow = 0;

  // kite physical state
  const kite = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, rot: 0, baseX: 0, baseY: 0 };
  let pulling = 0;
  let gust = 0;

  let scraps = [];
  function spawnScraps(x, y) {
    const cols = [CREAM_HI, SUN, PINK, TERRA, GREEN_LIGHT, VIOLET];
    for (let i = 0; i < 24; i++) {
      scraps.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 22,
        vx: (Math.random() - 0.5) * 190 + 42,
        vy: -70 - Math.random() * 170,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 9,
        w: 6 + Math.random() * 20,
        h: 4 + Math.random() * 13,
        col: cols[(Math.random() * cols.length) | 0],
        age: 0,
        life: 1.5 + Math.random() * 1.4,
        ph: Math.random() * 6.28,
      });
    }
  }

  /* ---------------------------------------------------------------- layout */
  const houseDefs = [];
  const layout = {};
  function computeLayout() {
    const W = width;
    const H = height;
    const u = clamp(H / 720, 0.62, 1.7);
    layout.u = u;

    kite.baseX = W * 0.605;
    kite.baseY = H * 0.165;
    layout.kiteHw = clamp(84 * u, 46, 128);
    layout.kiteHh = clamp(104 * u, 56, 158);

    layout.tailStart = { x: 0, y: 0 };
    layout.tailC1 = { x: W * 0.46, y: H * 0.37 };
    layout.tailC2 = { x: W * 0.235, y: H * 0.24 };
    layout.tailEnd = { x: W * 0.045, y: H * 0.5 };

    layout.postA = { x: W * 0.285, y: H * 0.795 };
    layout.postB = { x: W * 0.655, y: H * 0.775 };
    layout.lineA = { x: W * 0.285, y: H * 0.6 };
    layout.lineB = { x: W * 0.655, y: H * 0.588 };
    layout.spool = { x: W * 0.715, y: H * 0.9 };

    houseDefs.length = 0;
    const hSpec = [
      { fx: 0.055, base: 0.745, wd: 82, ht: 66 },
      { fx: 0.145, base: 0.758, wd: 64, ht: 54 },
      { fx: 0.315, base: 0.742, wd: 92, ht: 74 },
      { fx: 0.425, base: 0.754, wd: 70, ht: 58 },
    ];
    for (const s of hSpec) {
      houseDefs.push({
        x: s.fx * W,
        base: s.base * H,
        wd: s.wd * u,
        ht: s.ht * u,
        seed: houseDefs.length + 3,
      });
    }
    houseDefs[0].hub = true;
  }
  computeLayout();

  /* ----------------------------------------------------------- paper layers */
  let layers = null;
  function buildLayers() {
    const cw = width + PAD * 2;
    const ch = height + PADY * 2;
    const mk = (drawFn) => {
      const c = document.createElement("canvas");
      c.width = Math.max(2, Math.floor(cw * ratio));
      c.height = Math.max(2, Math.floor(ch * ratio));
      const g = c.getContext("2d");
      g.setTransform(ratio, 0, 0, ratio, PAD * ratio, PADY * ratio);
      drawFn(g, cw);
      return c;
    };

    /* --- sky: hot late-afternoon gouache --- */
    const sky = mk((g, cw) => {
      const grad = g.createLinearGradient(0, -PADY, 0, height + PADY);
      grad.addColorStop(0, "#EEB253");
      grad.addColorStop(0.24, "#F5CE86");
      grad.addColorStop(0.55, "#F9E1B2");
      grad.addColorStop(0.8, "#FBEBCE");
      grad.addColorStop(1, "#F7E2BC");
      g.fillStyle = grad;
      g.fillRect(-PAD, -PADY, cw, ch);

      // broad gouache streaks
      for (let i = 0; i < 16; i++) {
        const y = (i / 16) * height;
        const hh = height * (0.02 + seeded(i * 4.4) * 0.05);
        g.globalAlpha = 0.05 + seeded(i * 2.7) * 0.07;
        g.fillStyle = i % 3 === 0 ? "#FFFFFF" : i % 3 === 1 ? "#E8A94E" : "#FFE9BE";
        g.beginPath();
        g.ellipse(
          (seeded(i * 9.1) - 0.15) * cw + PAD * 0.2,
          y,
          cw * (0.32 + seeded(i * 3.3) * 0.4),
          hh,
          0,
          0,
          Math.PI * 2
        );
        g.fill();
      }
      g.globalAlpha = 1;

      // the sun's hot bloom baked into the sky
      const sunX = width * 0.755;
      const sunY = height * 0.235;
      const bloom = g.createRadialGradient(sunX, sunY, 8, sunX, sunY, Math.max(width, height) * 0.52);
      bloom.addColorStop(0, "rgba(255,248,222,.96)");
      bloom.addColorStop(0.16, "rgba(255,229,166,.6)");
      bloom.addColorStop(0.42, "rgba(252,214,150,.2)");
      bloom.addColorStop(1, "rgba(252,214,150,0)");
      g.fillStyle = bloom;
      g.fillRect(-PAD, -PADY, cw, ch);

      // horizon haze
      const hz = g.createLinearGradient(0, height * 0.5, 0, height * 0.8);
      hz.addColorStop(0, "rgba(252,236,205,0)");
      hz.addColorStop(1, "rgba(252,240,214,.85)");
      g.fillStyle = hz;
      g.fillRect(-PAD, height * 0.5, cw, height * 0.32 + PADY);

      // printed paper grain, baked once
      const tile = 128;
      const t = document.createElement("canvas");
      t.width = t.height = tile;
      const tg = t.getContext("2d");
      const img = tg.createImageData(tile, tile);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = 150 + Math.random() * 105;
        img.data[i] = v;
        img.data[i + 1] = v * 0.96;
        img.data[i + 2] = v * 0.86;
        img.data[i + 3] = 20 + Math.random() * 26;
      }
      tg.putImageData(img, 0, 0);
      g.save();
      g.globalAlpha = 0.5;
      g.fillStyle = g.createPattern(t, "repeat");
      g.fillRect(-PAD, -PADY, cw, ch);
      g.restore();
    });

    /* --- far ridge: soft, hazy green --- */
    const far = mk((g, cw) => {
      const p1 = ridgePts(width, height * 0.63, height * 0.028, 1.6, 2.3, PAD);
      ridge(g, p1, height + PADY + 20, "#A9B98A", "rgba(247,236,213,.5)");
      const p2 = ridgePts(width, height * 0.685, height * 0.02, 2.3, 5.7, PAD);
      ridge(g, p2, height + PADY + 20, "#8DA168", "rgba(247,236,213,.45)");

      // far trees & two tiny houses
      for (let i = 0; i < 9; i++) {
        const x = width * (0.06 + seeded(i * 3.1) * 0.82);
        const y = height * 0.685 + Math.sin(i * 1.9) * 4;
        g.fillStyle = "rgba(70,92,50,.5)";
        g.beginPath();
        g.ellipse(x, y - 6, 7 + seeded(i * 5.2) * 7, 9 + seeded(i * 7.3) * 6, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "rgba(250,240,220,.8)";
      g.fillRect(width * 0.78, height * 0.648, 12, 9);
      g.fillRect(width * 0.74, height * 0.652, 9, 7);
      g.fillStyle = "rgba(184,68,47,.85)";
      g.beginPath();
      g.moveTo(width * 0.778, height * 0.648);
      g.lineTo(width * 0.786, height * 0.637);
      g.lineTo(width * 0.794, height * 0.648);
      g.fill();
      crayonHatch(g, -PAD, height * 0.63, cw, height * 0.2, 21, "#3B5127", 0.05, 5);
    });

    /* --- mid ground: village + laundry posts --- */
    const mid = mk((g, cw) => {
      const p = ridgePts(width, height * 0.735, height * 0.016, 3.1, 8.1, PAD);
      ridge(g, p, height + PADY + 20, "#6E8A44", "rgba(247,236,213,.34)");

      // trees behind the houses
      for (let i = 0; i < 6; i++) {
        const x = width * (0.5 + seeded(i * 4.7) * 0.46);
        const y = height * 0.742;
        g.strokeStyle = "rgba(56,43,28,.4)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (seeded(i * 3.3) - 0.5) * 6, y - 22 - seeded(i * 8.8) * 10);
        g.stroke();
        g.fillStyle = i % 2 ? "rgba(58,84,40,.82)" : "rgba(76,104,50,.82)";
        g.beginPath();
        g.ellipse(x, y - 30 - seeded(i * 6.1) * 10, 17 + seeded(i) * 8, 13 + seeded(i * 2.2) * 6, 0, 0, Math.PI * 2);
        g.fill();
      }

      houseDefs.forEach((hs) => drawHouse(g, hs, { wall: CREAM, roof: TERRA }));

      // laundry posts
      g.strokeStyle = "#6B4A2A";
      g.lineWidth = 3.4 * layout.u;
      for (const p2 of [layout.postA, layout.postB]) {
        g.beginPath();
        g.moveTo(p2.x, p2.y);
        g.lineTo(p2.x + 2, p2.y - height * 0.21);
        g.stroke();
        g.fillStyle = "rgba(56,43,28,.16)";
        g.beginPath();
        g.ellipse(p2.x + 6, p2.y + 2, 12 * layout.u, 4 * layout.u, 0, 0, Math.PI * 2);
        g.fill();
      }
    });

    /* --- near hill: grass, sunflowers, framing leaves --- */
    const near = mk((g, cw) => {
      const p = ridgePts(width, height * 0.782, height * 0.026, 2.2, 13.4, PAD);
      ridge(g, p, height + PADY + 20, "#4F6C33", "rgba(247,236,213,.32)");
      const p2 = ridgePts(width, height * 0.895, height * 0.02, 3.6, 19.9, PAD);
      ridge(g, p2, height + PADY + 20, "#3E5728", "rgba(247,236,213,.22)");

      // grass tufts
      g.lineCap = "round";
      for (let i = 0; i < 150; i++) {
        const x = -PAD + seeded(i * 3.7) * cw;
        const y = height * (0.8 + seeded(i * 5.3) * 0.21);
        const len = 6 + seeded(i * 7.1) * 16;
        const lean = (seeded(i * 2.9) - 0.5) * 0.9;
        g.strokeStyle = seeded(i * 9.3) > 0.55 ? "rgba(151,178,92,.72)" : "rgba(40,58,26,.5)";
        g.lineWidth = 1.2 + seeded(i * 4.4) * 1.5;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + lean * len * 0.5, y - len * 0.6, x + lean * len, y - len);
        g.stroke();
      }

      // sunflowers (cover 057's lettering flowers)
      for (let i = 0; i < 9; i++) {
        const x = width * (0.04 + seeded(i * 6.1) * 0.9);
        const y = height * (0.83 + seeded(i * 3.3) * 0.13);
        const r = 7 + seeded(i * 8.7) * 8;
        const rot = seeded(i * 2.1) * 3.14;
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        g.fillStyle = "rgba(233,190,51,.95)";
        for (let k = 0; k < 11; k++) {
          const a = (k / 11) * Math.PI * 2;
          g.beginPath();
          g.ellipse(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.44, r * 0.18, a, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#7A4A22";
        g.beginPath();
        g.arc(0, 0, r * 0.44, 0, Math.PI * 2);
        g.fill();
        g.restore();
        g.strokeStyle = "rgba(53,74,36,.85)";
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 4, y + 22, x - 2, y + 42);
        g.stroke();
      }

      // foreground framing banana leaves, bottom right
      g.save();
      g.translate(width * 0.94, height * 1.03);
      for (let i = 0; i < 4; i++) {
        g.save();
        g.rotate(-0.6 - i * 0.42);
        const L = height * (0.5 + i * 0.06);
        const grad = g.createLinearGradient(0, 0, 0, -L);
        grad.addColorStop(0, "#2C4420");
        grad.addColorStop(0.6, "#3F5C2A");
        grad.addColorStop(1, "#5C7A3A");
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(-L * 0.1, -L * 0.5, -L * 0.03, -L);
        g.quadraticCurveTo(L * 0.22, -L * 0.55, 0, 0);
        g.fill();
        g.strokeStyle = "rgba(18,30,12,.5)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(-L * 0.02, -L * 0.5, -L * 0.03, -L);
        g.stroke();
        for (let k = 1; k < 7; k++) {
          const u2 = k / 7;
          g.strokeStyle = "rgba(18,30,12,.28)";
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(-L * 0.02 * u2, -L * u2);
          g.lineTo(-L * 0.1 * u2 + 6, -L * u2 - 12);
          g.stroke();
        }
        g.restore();
      }
      g.restore();
    });

    layers = { sky, far, mid, near, cw };
  }
  buildLayers();

  /* ------------------------------------------------------------- the flags */
  let chunks = [];
  let chunksFor = null;
  let flagBoxes = [];

  function flagFont() {
    const base = clamp(Math.min(width, height) / 58, 11.5, 18);
    return `700 ${base.toFixed(1)}px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`;
  }

  function buildChunks(ctx, text) {
    if (text === chunksFor) return;
    chunksFor = text;
    chunks = [];
    const words = (text || "").split(/\s+/).filter(Boolean);
    if (!words.length) {
      chunks.push({ lines: [isInstrumental ? "♪" : "♪"], w: 46, h: 34 });
      return;
    }
    const maxFlags = width > 1080 ? 5 : 4;
    const per = Math.ceil(words.length / maxFlags);
    ctx.save();
    ctx.font = flagFont();
    const maxW = clamp(width * 0.128, 92, 178);
    const padX = 11;
    const padY = 7;
    for (let i = 0; i < words.length; i += per) {
      const group = words.slice(i, i + per);
      // split a long group onto two lines
      const lines = group.length > 1 ? [group.slice(0, Math.ceil(group.length / 2)).join(" "), group.slice(Math.ceil(group.length / 2)).join(" ")] : group;
      let w = 0;
      for (const ln of lines) w = Math.max(w, ctx.measureText(ln.toUpperCase()).width);
      const lineH = parseFloat(ctx.font.match(/([\d.]+)px/)[1]) * 1.12;
      let fw = Math.min(maxW, w + padX * 2);
      const fh = lines.length * lineH + padY * 2;
      chunks.push({ lines: lines.map((l) => l.toUpperCase()), w: Math.max(52, fw), h: fh });
    }
    ctx.restore();
  }

  function tailPoints(k, t, snd) {
    const u = layout.u;
    const start = { x: k.x, y: k.y + layout.kiteHh * 0.98 };
    const c1 = { x: layout.tailC1.x, y: layout.tailC1.y };
    const c2 = { x: layout.tailC2.x, y: layout.tailC2.y };
    const end = { x: layout.tailEnd.x, y: layout.tailEnd.y };
    const N = 44;
    const pts = [];
    const wh = 1 + snd.rms * 1.5;
    for (let i = 0; i <= N; i++) {
      const uu = i / N;
      const p = bez(start, c1, c2, end, uu);
      // perpendicular ripple, growing toward the loose end
      const q = bez(start, c1, c2, end, Math.min(1, uu + 0.01));
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const wave =
        Math.sin(uu * 7.2 - t * 2.6) * (2 + uu * 14 * u) * wh +
        Math.sin(uu * 3.1 + t * 1.3) * (1 + uu * 6);
      pts.push({ x: p.x + nx * wave, y: p.y + ny * wave });
    }
    return pts;
  }

  function drawTail(ctx, pts, t, snd) {
    ctx.save();
    ctx.strokeStyle = "rgba(56,42,24,.62)";
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    // a second, lighter thread for the paper-twine look
    ctx.strokeStyle = "rgba(252,246,231,.5)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y - 1.2) : ctx.moveTo(p.x, p.y - 1.2)));
    ctx.stroke();
    ctx.restore();
  }

  function drawFlags(ctx, pts, t, snd) {
    flagBoxes = [];
    if (!chunks.length) return;
    const n = chunks.length;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.72) / (n + 0.34);
      const idx = clamp(Math.round(u * (pts.length - 1)), 1, pts.length - 2);
      const p = pts[idx];
      const nxt = pts[Math.min(pts.length - 1, idx + 2)];
      const slope = Math.atan2(nxt.y - p.y, nxt.x - p.x);
      const wind = Math.sin(t * 2.1 + i * 0.9) * 0.1 + Math.sin(t * 3.7 + i * 1.7) * 0.05;
      const rot = clamp(slope * 0.5, -0.5, 0.5) + wind * (0.6 + snd.rms);
      const ch = chunks[i];
      const hovered = false;
      const ax = p.x;
      const ay = p.y + 7;
      // hanging thread
      ctx.save();
      ctx.strokeStyle = "rgba(56,42,24,.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      ctx.restore();

      // flag card
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(rot);
      // shadow of the card
      ctx.fillStyle = "rgba(56,42,24,.17)";
      ctx.beginPath();
      ctx.moveTo(2, 4);
      ctx.lineTo(ch.w + 4, 2);
      ctx.lineTo(ch.w + 3, ch.h + 5);
      ctx.lineTo(ch.w * 0.5, ch.h - 2);
      ctx.lineTo(1, ch.h + 3);
      ctx.closePath();
      ctx.fill();
      // paper
      const notch = Math.min(7, ch.h * 0.15);
      ctx.fillStyle = i === 0 ? "#FCF0CE" : CREAM_HI;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(ch.w, 1);
      ctx.lineTo(ch.w - 1, ch.h);
      ctx.lineTo(ch.w * 0.5, ch.h - notch);
      ctx.lineTo(1, ch.h + 1);
      ctx.closePath();
      ctx.fill();
      // printed edge
      ctx.strokeStyle = "rgba(56,42,24,.3)";
      ctx.lineWidth = 1;
      ctx.stroke();
      // coloured spine band, alternating so the trail reads as bunting
      const band = [TERRA, GREEN, OCHRE, PINK, VIOLET][i % 5];
      ctx.fillStyle = band;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(2, 2, 4, ch.h - notch - 5);
      ctx.globalAlpha = 1;
      // punched hole + thread
      ctx.strokeStyle = "rgba(56,42,24,.5)";
      ctx.beginPath();
      ctx.arc(ch.w * 0.5, 3.6, 2.1, 0, Math.PI * 2);
      ctx.stroke();
      // the words
      ctx.font = flagFont();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = INK;
      const lineH = parseFloat(ctx.font.match(/([\d.]+)px/)[1]) * 1.12;
      ch.lines.forEach((ln, li) => {
        const yy = (ch.h - notch * 0.7) * 0.5 + (li - (ch.lines.length - 1) / 2) * lineH;
        ctx.fillText(ln, ch.w * 0.5 + 2, yy);
      });
      ctx.restore();
      flagBoxes.push({ x: ax, y: ay, w: ch.w, h: ch.h, rot });
    }
  }

  function flagHit(x, y) {
    for (let i = flagBoxes.length - 1; i >= 0; i--) {
      const f = flagBoxes[i];
      const cos = Math.cos(-f.rot);
      const sin = Math.sin(-f.rot);
      const dx = x - f.x;
      const dy = y - f.y;
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      if (lx >= 0 && lx <= f.w && ly >= 0 && ly <= f.h) return f;
    }
    return null;
  }

  /* ------------------------------------------------------------- laundry */
  const garments = [
    { u: 0.06, kind: "shirt", col: CREAM_HI, w: 46, h: 42 },
    { u: 0.24, kind: "sheet", col: "#F8EBD0", w: 74, h: 58 },
    { u: 0.48, kind: "trouser", col: GREEN_LIGHT, w: 38, h: 54 },
    { u: 0.66, kind: "dress", col: PINK, w: 50, h: 50 },
    { u: 0.85, kind: "socks", col: CREAM, w: 32, h: 34 },
  ];

  function drawLaundry(ctx, t, snd) {
    const A = layout.lineA;
    const B = layout.lineB;
    const u = layout.u;
    const sag = 16 * u;
    ctx.save();
    ctx.strokeStyle = "rgba(56,42,24,.5)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.quadraticCurveTo((A.x + B.x) * 0.5, Math.max(A.y, B.y) + sag, B.x, B.y);
    ctx.stroke();
    ctx.restore();
    for (const gm of garments) {
      const x = A.x + (B.x - A.x) * gm.u;
      const baseY = A.y + (B.y - A.y) * gm.u + sag * Math.sin(Math.PI * gm.u);
      const sway = Math.sin(t * 1.6 + gm.u * 9 + snd.beatPulse * 1.4) * (0.05 + snd.rms * 0.12);
      drawGarment(ctx, x, baseY, gm, sway, u);
    }
  }

  function drawGarment(ctx, x, y, gm, sway, u) {
    const w = gm.w * u;
    const h = gm.h * u;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    // shadow on the grass behind
    ctx.save();
    ctx.translate(3, 4);
    ctx.fillStyle = "rgba(40,44,20,.14)";
    ctx.fillRect(-w * 0.5, 0, w, h);
    ctx.restore();
    ctx.fillStyle = gm.col;
    ctx.strokeStyle = "rgba(56,42,24,.34)";
    ctx.lineWidth = 1;
    if (gm.kind === "shirt" || gm.kind === "dress") {
      const flare = gm.kind === "dress" ? w * 0.62 : w * 0.42;
      ctx.beginPath();
      ctx.moveTo(-w * 0.26, 0);
      ctx.lineTo(w * 0.26, 0);
      ctx.lineTo(w * 0.2, h * 0.16);
      ctx.lineTo(w * 0.42, h * 0.12);
      ctx.lineTo(w * 0.24, h * 0.44);
      ctx.lineTo(flare, h);
      ctx.lineTo(-flare, h);
      ctx.lineTo(-w * 0.24, h * 0.44);
      ctx.lineTo(-w * 0.42, h * 0.12);
      ctx.lineTo(-w * 0.2, h * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // peg
      ctx.fillStyle = OCHRE;
      ctx.fillRect(-3, -5, 6, 11);
    } else if (gm.kind === "sheet") {
      ctx.beginPath();
      ctx.moveTo(-w * 0.44, 0);
      ctx.quadraticCurveTo(-w * 0.5, h * 0.6, -w * 0.34, h);
      ctx.lineTo(w * 0.36, h * 0.94);
      ctx.quadraticCurveTo(w * 0.5, h * 0.5, w * 0.44, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(56,42,24,.16)";
      ctx.beginPath();
      ctx.moveTo(-w * 0.2, h * 0.2);
      ctx.lineTo(-w * 0.16, h * 0.86);
      ctx.moveTo(w * 0.16, h * 0.24);
      ctx.lineTo(w * 0.2, h * 0.9);
      ctx.stroke();
    } else if (gm.kind === "trouser") {
      ctx.beginPath();
      ctx.moveTo(-w * 0.4, 0);
      ctx.lineTo(w * 0.4, 0);
      ctx.lineTo(w * 0.34, h * 0.48);
      ctx.lineTo(w * 0.22, h);
      ctx.lineTo(w * 0.04, h);
      ctx.lineTo(0, h * 0.55);
      ctx.lineTo(-w * 0.1, h);
      ctx.lineTo(-w * 0.3, h);
      ctx.lineTo(-w * 0.34, h * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // socks: two little paper socks
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 2, 0);
        ctx.lineTo(s * 2 + w * 0.3, 0);
        ctx.lineTo(s * 2 + w * 0.3, h * 0.72);
        ctx.quadraticCurveTo(s * 2 + w * 0.36, h, s * 2 + w * 0.1, h * 0.94);
        ctx.lineTo(s * 2 - w * 0.04, h * 0.86);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* --------------------------------------------------------------- spool */
  function drawSpool(ctx, t) {
    const s = layout.spool;
    const r = 15 * layout.u;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = "rgba(40,44,20,.2)";
    ctx.beginPath();
    ctx.ellipse(3, r * 0.6, r * 1.5, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#A9743C";
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.25, r * 0.5, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8A5A2C";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.22, r * 1.25, r * 0.5, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#C7985A";
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.24, r * 0.62, r * 0.26, -0.12, 0, Math.PI * 2);
    ctx.fill();
    // wound twine
    ctx.strokeStyle = "rgba(250,240,218,.75)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.24 + i * 2.2, r * (0.4 + i * 0.03), r * 0.15, -0.12, 0.3, Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* -------------------------------------------------------------- clouds */
  function cloud(ctx, cx, cy, s, alb) {
    ctx.save();
    ctx.globalAlpha = alb;
    ctx.translate(cx, cy);
    ctx.fillStyle = "rgba(96,72,40,.1)";
    const puffs = [
      [-s * 0.62, s * 0.1, s * 0.34],
      [-s * 0.2, -s * 0.08, s * 0.44],
      [s * 0.28, s * 0.02, s * 0.36],
      [s * 0.66, s * 0.14, s * 0.26],
    ];
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.ellipse(px + 4, py + 5, pr, pr * 0.74, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = CREAM_HI;
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.ellipse(px, py, pr, pr * 0.74, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.beginPath();
    ctx.ellipse(-s * 0.18, -s * 0.2, s * 0.24, s * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------ butterfly */
  let butterfly = { x: 0, y: 0 };
  function drawButterfly(ctx, t) {
    const u = layout.u;
    const baseX = width * 0.38;
    const baseY = height * 0.9;
    butterfly.x = baseX + Math.sin(t * 0.63) * 46 * u + Math.sin(t * 1.9) * 8;
    butterfly.y = baseY + Math.cos(t * 0.81) * 26 * u + Math.sin(t * 2.3) * 5;
    const flap = Math.abs(Math.sin(t * 7.4));
    ctx.save();
    ctx.translate(butterfly.x, butterfly.y);
    ctx.rotate(Math.sin(t * 0.5) * 0.3);
    const s = 15 * u;
    ctx.fillStyle = "rgba(40,44,20,.16)";
    ctx.beginPath();
    ctx.ellipse(1.5, s * 0.9, s * 0.7, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * (0.34 + flap * 0.72), 1);
      const grad = ctx.createLinearGradient(0, 0, s, -s);
      grad.addColorStop(0, VIOLET);
      grad.addColorStop(1, "#9F97E8");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(s * 0.52, -s * 0.36, s * 0.62, s * 0.5, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(s * 0.44, s * 0.34, s * 0.46, s * 0.38, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(252,246,231,.65)";
      ctx.beginPath();
      ctx.arc(s * 0.66, -s * 0.44, s * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "rgba(46,36,24,.85)";
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.09, s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ---------------------------------------------------------------- motes */
  const motes = Array.from({ length: 64 }, (_, i) => ({
    x: seeded(i * 3.1),
    y: seeded(i * 5.7),
    r: 0.7 + seeded(i * 7.3) * 1.8,
    sp: 5 + seeded(i * 2.9) * 16,
    ph: seeded(i * 9.1) * 6.28,
    big: seeded(i * 4.4) > 0.82,
  }));

  function drawMotes(ctx, t, snd) {
    ctx.save();
    for (const m of motes) {
      const x = (m.x * width + Math.sin(t * 0.32 + m.ph) * 26 + t * m.sp * 0.6) % (width + 60) - 30;
      const y = (m.y * height - t * m.sp * 0.34 + Math.sin(t * 0.5 + m.ph) * 16 + height * 4) % (height * 1.2);
      const r = m.r * (1 + snd.rms * 0.4);
      if (m.big) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 8 * layout.u);
        g.addColorStop(0, "rgba(255,246,214,.5)");
        g.addColorStop(1, "rgba(255,246,214,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 9 * layout.u, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.22 + seeded(m.ph) * 0.4;
        ctx.fillStyle = "#FFF6DC";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------- sun */
  function drawSun(ctx, t, snd) {
    const u = layout.u;
    const cx = width * 0.755;
    const cy = height * 0.235;
    const r = 47 * u;
    const pulse = 1 + snd.low * 0.1 + snd.beatPulse * 0.03;
    ctx.save();
    // halo
    const halo = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 6.4);
    halo.addColorStop(0, "rgba(255,242,196,.55)");
    halo.addColorStop(0.35, "rgba(255,226,158,.2)");
    halo.addColorStop(1, "rgba(255,226,158,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 6.4, 0, Math.PI * 2);
    ctx.fill();
    // paper disc with a lifted edge
    ctx.fillStyle = "rgba(255,246,222,.7)";
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.06 * pulse, 0, Math.PI * 2);
    ctx.fill();
    const face = ctx.createRadialGradient(cx - r * 0.24, cy - r * 0.3, r * 0.2, cx, cy, r);
    face.addColorStop(0, "#FFF3CB");
    face.addColorStop(0.55, "#FBE0A0");
    face.addColorStop(1, "#F6C874");
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(200,140,60,.35)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // gouache ray ticks
    ctx.strokeStyle = "rgba(255,244,206,.5)";
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + t * 0.04;
      const rr = r * (1.4 + 0.2 * Math.sin(t * 0.8 + i));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 1.16, cy + Math.sin(a) * r * 1.16);
      ctx.lineTo(cx + Math.cos(a) * rr * 2.4, cy + Math.sin(a) * rr * 2.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------ frame loop */
  const tracker = makeBeatTracker(4);
  let lastText = null;
  let lastNoteIdx = -2;
  let litHover = -1;
  const lit = [0, 0, 0, 0];

  function drawFrame(ctx, dt, t, snd, dur) {
    const u = layout.u;
    const trk = tracker.step(dt, t, snd);
    const line = lineAt(t);
    if (line.idx !== lastNoteIdx) {
      lastNoteIdx = line.idx;
      noteItems.forEach((it) => it.el.classList.toggle("now", it.index === line.idx));
    }
    if (line.text !== lastText) {
      lastText = line.text;
      buildChunks(ctx, line.text);
      nextEl.textContent = line.next || "";
    }

    // ---- kite physics: drag pulls, release dives back with a spring
    const skyH = height * 0.62;
    let tx = kite.baseX + Math.sin(t * 0.42) * 9 * u;
    let ty = kite.baseY + Math.sin(t * 0.9) * 8 * u;
    if (drag.active) {
      tx += (pointer.state.x - drag.sx) * 0.62;
      ty += (pointer.state.y - drag.sy) * 0.8;
    }
    tx = clamp(tx, width * 0.16, width * 0.86);
    ty = clamp(ty, height * 0.05, skyH);
    if (trk.kickHit) kite.vy -= 30 * u;
    gust = Math.max(gust * Math.exp(-dt * 2.6), trk.kickHit ? 1 : 0);
    const k1 = 1 - Math.exp(-dt * (drag.active ? 16 : 7));
    kite.vx += (tx - kite.x) * k1 * 2.4;
    kite.vy += (ty - kite.y) * k1 * 2.4;
    kite.vx *= Math.exp(-dt * (drag.active ? 9 : 4.6));
    kite.vy *= Math.exp(-dt * (drag.active ? 9 : 4.6));
    kite.x += kite.vx * dt;
    kite.y += kite.vy * dt;
    pulling += ((drag.active ? 1 : 0) - pulling) * clamp(dt * 6, 0, 1);
    kite.rot = clamp(kite.vx * 0.0016, -0.3, 0.3) + Math.sin(t * 1.7) * 0.045 - pulling * 0.14;

    // the whole sky parallaxes off the kite's displacement
    const offX = clamp((kite.x - kite.baseX) * -0.4, -PAD * 0.42, PAD * 0.42);
    const offY = clamp((kite.y - kite.baseY) * -0.22, -height * 0.05, height * 0.05);
    const hoverX = pointer.state.inside && !drag.active ? -pointer.state.nx * 9 : 0;
    const hoverY = pointer.state.inside && !drag.active ? -pointer.state.ny * 5 : 0;

    // ---- baked paper layers
    const cw = layers.cw;
    const chh = height + PADY * 2;
    const blit = (layer, kx, ky) =>
      ctx.drawImage(layer, -PAD + offX * kx + hoverX * kx, -PADY + offY * ky + hoverY * ky, cw, chh);
    blit(layers.sky, 0.18, 0.1);
    drawSun(ctx, t, snd);
    // clouds, drifting with the sky
    cloud(ctx, ((width * 0.16 + t * 5 + offX * 0.5) % (width + 300)) - 150, height * 0.17, 34 * u, 0.75);
    cloud(ctx, ((width * 0.52 + t * 2.6 + offX * 0.5) % (width + 320)) - 160, height * 0.34, 24 * u, 0.5);
    cloud(ctx, ((width * 0.87 + t * 3.4 + offX * 0.5) % (width + 340)) - 170, height * 0.11, 20 * u, 0.42);
    blit(layers.far, 0.5, 0.5);
    blit(layers.mid, 0.8, 0.8);

    // lit windows (hover a rooftop)
    litHover = -1;
    for (let i = 0; i < houseDefs.length; i++) {
      const hs = houseDefs[i];
      const sx = hs.x + offX * 0.8 + hoverX * 0.8;
      const sy = hs.base + offY * 0.8 + hoverY * 0.8;
      const s = houseShape(null, hs);
      const inside =
        pointer.state.inside &&
        pointer.state.x > sx + s.win.x - hs.x - hs.wd * 0.18 - 10 &&
        pointer.state.x < sx + s.win.x - hs.x + s.win.w + hs.wd * 0.18 + 10 &&
        pointer.state.y > sy - hs.ht - s.roofH * 0.6 &&
        pointer.state.y < sy + 4;
      if (inside) litHover = i;
      const goal = inside ? 1 : 0;
      lit[i] += (goal - lit[i]) * clamp(dt * 6, 0, 1);
      if (lit[i] > 0.02) {
        const wx = sx + (s.win.x - hs.x);
        const wy = sy - (hs.base - s.win.y);
        const flick = 0.82 + Math.sin(t * 9 + i) * 0.06 + snd.mid * 0.16;
        const glow = ctx.createRadialGradient(
          wx + s.win.w * 0.5,
          wy + s.win.h * 0.5,
          0,
          wx + s.win.w * 0.5,
          wy + s.win.h * 0.5,
          hs.wd * 1.5
        );
        glow.addColorStop(0, `rgba(255,214,120,${0.78 * lit[i] * flick})`);
        glow.addColorStop(0.4, `rgba(255,198,96,${0.3 * lit[i]})`);
        glow.addColorStop(1, "rgba(255,198,96,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(wx + s.win.w * 0.5, wy + s.win.h * 0.5, hs.wd * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255,232,168,${0.9 * lit[i]})`;
        ctx.fillRect(wx + 1, wy + 1, s.win.w - 2, s.win.h - 2);
        ctx.fillStyle = `rgba(56,43,28,${0.5 * lit[i]})`;
        ctx.fillRect(wx, wy + s.win.h * 0.5 - 0.8, s.win.w, 1.6);
        ctx.fillRect(wx + s.win.w * 0.5 - 0.8, wy, 1.6, s.win.h);
        // warm spill on the wall
        ctx.fillStyle = `rgba(255,196,110,${0.12 * lit[i]})`;
        ctx.fillRect(wx - s.win.w * 0.3, wy + s.win.h, s.win.w * 1.6, hs.ht * 0.5);
      }
    }

    drawLaundry(ctx, t, snd);
    blit(layers.near, 1.14, 1.1);

    // ---- flying line from the kite to the spool
    const sp = layout.spool;
    const anchor = { x: sp.x - 4 * u, y: sp.y - 10 * u };
    const kb = { x: kite.x, y: kite.y + layout.kiteHh * 0.9 };
    const bow = 26 * u + pulling * 30 * u + Math.sin(t * 1.4) * 5;
    ctx.save();
    ctx.strokeStyle = "rgba(56,42,24,.66)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(kb.x, kb.y);
    ctx.quadraticCurveTo((kb.x + anchor.x) * 0.5 - bow, (kb.y + anchor.y) * 0.5 + bow * 1.6, anchor.x, anchor.y);
    ctx.stroke();
    ctx.restore();

    // ---- tail + lyric flags
    const pts = tailPoints(kite, t, snd);
    drawTail(ctx, pts, t, snd);
    drawBow(ctx, pts[1].x + 4, pts[2].y - 4, 9 * u, 0.4, PINK, TERRA);
    drawFlags(ctx, pts, t, snd);

    drawKite(ctx, {
      x: kite.x,
      y: kite.y,
      hw: layout.kiteHw,
      hh: layout.kiteHh,
      rot: kite.rot,
      alb: 1,
    });

    drawSpool(ctx, t);
    drawButterfly(ctx, t);

    // ---- paper scraps from the click
    for (let i = scraps.length - 1; i >= 0; i--) {
      const s = scraps[i];
      s.age += dt;
      if (s.age >= s.life) {
        scraps.splice(i, 1);
        continue;
      }
      const k = 1 - s.age / s.life;
      s.vy += 150 * dt;
      s.vx += Math.sin(t * 4 + s.ph) * 90 * dt + 34 * dt;
      s.vx *= Math.exp(-dt * 0.7);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vr * dt;
      ctx.save();
      ctx.globalAlpha = clamp(k * 1.5, 0, 1);
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = "rgba(56,42,24,.14)";
      ctx.fillRect(-s.w * 0.5 + 2, -s.h * 0.5 + 3, s.w, s.h);
      ctx.fillStyle = s.col;
      ctx.fillRect(-s.w * 0.5, -s.h * 0.5, s.w, s.h);
      ctx.restore();
    }

    drawMotes(ctx, t, snd);

    // ---- grade: warm light leak + grain + vignette
    const leak = ctx.createRadialGradient(width * 0.86, height * 0.02, 10, width * 0.86, height * 0.02, width * 0.95);
    leak.addColorStop(0, `rgba(255,244,206,${0.34 + snd.rms * 0.12})`);
    leak.addColorStop(0.45, "rgba(255,232,180,.08)");
    leak.addColorStop(1, "rgba(255,232,180,0)");
    ctx.fillStyle = leak;
    ctx.fillRect(0, 0, width, height);
    drawGrain(ctx, width, height, t, 0.075, 150);
    const vg = ctx.createRadialGradient(width * 0.52, height * 0.44, Math.min(width, height) * 0.4, width * 0.5, height * 0.5, Math.max(width, height) * 0.82);
    vg.addColorStop(0, "rgba(74,52,26,0)");
    vg.addColorStop(1, "rgba(74,52,26,.26)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
    void trk;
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
      buildLayers();
      lastText = null;
      chunksFor = null;
    },
    draw(dt, t, snd, dur) {
      perfNow = t;
      pointer.update(dt);
      const ctx = fitCanvas(canvas, width, height, ratio);
      ctx.clearRect(0, 0, width, height);
      try {
        drawFrame(ctx, dt, t, snd, dur);
      } catch (err) {
        // never freeze the stage on a bad frame
        console.error("novos-baianos frame:", err);
      }
      transport.update(t, dur);
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
