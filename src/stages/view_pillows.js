// Album World: The Pillows — "Please Mr. Lostman"
//   #89 "Please Mr. Lostman" (248 s, synced Japanese lyrics)
//
// Concept — PANEL. The sleeve is a dusk photograph with hand-cut cream lettering,
// so the world is a single manga page exploded to full screen: ruled panels with
// hand-jittered borders and misregistered ink, screentone dot gradients, halftone
// moons, speed lines, a bare tree, ink-on-paper pulp. The lyrics live as bold
// vertical Japanese columns in the full-height right panel; the previous and next
// lines sit in hard-cut caption boxes in two smaller panels. On each lyric change
// the lettering slams into the panel and a cream wipe crosses it; the panels
// themselves are laid out like a real page, never a uniform grid.
//
// Palette: manga paper #EDE5D3, ink #15120E, the sleeve's sunset #E0842C and its
// dusk-sky indigo #2B2A63 — ink black plus the cover's accent, nothing else.
//
// Interaction: hover a panel = it lifts off the page (paper shadow); click =
// punch a new panel into the nearest free slot at your cursor; drag = a swipe
// wipe that flips the page to its mirrored composition.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, grainTile, mountTransport } from "./album_kit.js";

const STYLE_ID = "style-view-pillows";
const PAPER = "#EDE5D3";
const PAPER_HI = "#F6F0E2";
const INK = "#15120E";
const AMBER = "#E0842C";
const INDIGO = "#2B2A63";
const GREY = "#938B7C";

/* ------------------------------------------------------------------ helpers */

function panelSeed(i) {
  return 3.7 + i * 17.3;
}

// A hand-ruled panel border: corners knocked about, edges very slightly bowed.
function panelPath(ctx, r, seed, jag = 2.4) {
  const { x, y, w, h } = r;
  const j = (n) => (seeded(seed + n) - 0.5) * jag;
  ctx.beginPath();
  ctx.moveTo(x + j(1), y + j(2));
  const mid = (a, b, n) => (a + b) / 2 + j(n) * 0.7;
  ctx.quadraticCurveTo(mid(x, x + w, 3), y + j(4) * 0.5, x + w + j(5), y + j(6));
  ctx.quadraticCurveTo(x + w + j(7) * 0.5, mid(y, y + h, 8), x + w + j(9), y + h + j(10));
  ctx.quadraticCurveTo(mid(x, x + w, 11), y + h + j(12) * 0.5, x + j(13), y + h + j(14));
  ctx.quadraticCurveTo(x + j(15) * 0.5, mid(y, y + h, 16), x + j(1), y + j(2));
  ctx.closePath();
}

function dotField(ctx, w, h, opt = {}) {
  const { step = 8, rMax = 2.6, color = INK, alpha = 0.9, value = () => 1, phase = 0 } = opt;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  for (let yy = step * 0.5 + phase; yy < h; yy += step) {
    for (let xx = step * 0.5; xx < w; xx += step) {
      const v = clamp(value(xx / w, yy / h), 0, 1);
      const r = rMax * v;
      if (r < 0.22) continue;
      ctx.beginPath();
      ctx.arc(xx, yy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function speedLines(ctx, w, h, opt = {}) {
  const { cx = w * 0.5, cy = h * 0.5, count = 90, inner = 0.12, color = INK, alpha = 0.7, seed = 1, width = 1 } = opt;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  const R = Math.hypot(w, h);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + seeded(seed + i) * 0.06;
    const k0 = inner + seeded(seed + i * 3.1) * 0.45;
    const k1 = 0.75 + seeded(seed + i * 7.3) * 0.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * k0 * 0.5, cy + Math.sin(a) * R * k0 * 0.5);
    ctx.lineTo(cx + Math.cos(a) * R * k1, cy + Math.sin(a) * R * k1);
    ctx.stroke();
  }
  ctx.restore();
}

function hatch(ctx, w, h, opt = {}) {
  const { step = 7, angle = -0.6, color = INK, alpha = 0.4, width = 1, gap = 0 } = opt;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  const R = Math.hypot(w, h);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  for (let d = -R; d < R * 0.5; d += step + gap) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + dx * d - dy * R, h / 2 + dy * d + dx * R);
    ctx.lineTo(w / 2 + dx * d + dy * R, h / 2 + dy * d - dx * R);
    ctx.stroke();
  }
  ctx.restore();
}

function treeSilhouette(ctx, x, baseY, size, color, alpha = 1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  const branch = (bx, by, len, ang, wid, depth) => {
    const ex = bx + Math.cos(ang) * len;
    const ey = by + Math.sin(ang) * len;
    ctx.lineWidth = Math.max(0.7, wid);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    if (depth <= 0 || len < 3) return;
    const n = depth > 2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const da = (i - (n - 1) / 2) * (0.42 + seeded(depth + i + bx) * 0.24);
      branch(ex, ey, len * (0.62 + seeded(depth * 3 + i) * 0.14), ang + da, wid * 0.6, depth - 1);
    }
  };
  // trunk in two pieces so it leans like the sleeve's tree
  branch(x, baseY, size * 0.34, -Math.PI / 2 - 0.06, size * 0.045, 5);
  ctx.restore();
}

function halftoneDisc(ctx, cx, cy, r, opt = {}) {
  const { color = INK, step = 6, alpha = 0.9 } = opt;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  for (let yy = cy - r; yy < cy + r; yy += step) {
    for (let xx = cx - r; xx < cx + r; xx += step) {
      const d = Math.hypot(xx - cx, yy - cy) / r;
      const rr = step * 0.62 * (1 - d * d * 0.85);
      if (rr < 0.3) continue;
      ctx.beginPath();
      ctx.arc(xx, yy, rr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/* --------------------------------------------------------------- panel art */

const ART = {
  // the sleeve itself, redrawn as a manga establishing shot
  sky(ctx, w, h) {
    ctx.fillStyle = INDIGO;
    ctx.fillRect(0, 0, w, h);
    const glow = ctx.createLinearGradient(0, h * 0.42, 0, h);
    glow.addColorStop(0, "rgba(43,42,99,0)");
    glow.addColorStop(0.72, "rgba(224,132,44,.42)");
    glow.addColorStop(1, "rgba(224,132,44,.9)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, h * 0.42, w, h * 0.58);
    // star field, thinning toward the sunset
    for (let i = 0; i < 60; i++) {
      const sx = seeded(i * 3.1) * w;
      const sy = seeded(i * 7.7) * h * 0.62;
      ctx.globalAlpha = 0.35 + seeded(i * 2.3) * 0.6;
      ctx.fillStyle = PAPER_HI;
      ctx.fillRect(sx, sy, 1.4, 1.4);
    }
    ctx.globalAlpha = 1;
    // the horizon and the black field
    ctx.fillStyle = "#0C0B0A";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.815);
    for (let i = 0; i <= 20; i++) ctx.lineTo((i / 20) * w, h * 0.815 + Math.sin(i * 1.7) * 1.6);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    treeSilhouette(ctx, w * 0.235, h * 0.825, h * 0.52, "#0C0B0A", 1);
    // screentone shadow over the field
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, h * 0.86, w * 0.55, h * 0.14);
    ctx.clip();
    dotField(ctx, w, h, { step: 5, rMax: 1.9, color: PAPER, alpha: 0.14, value: (u, v) => 0.2 + v * 0.9 });
    ctx.restore();
    // paper grain
    dotField(ctx, w, h, { step: 11, rMax: 0.9, color: PAPER, alpha: 0.05 });
  },

  // night sky panel: a halftone moon over the city's dark edge
  moon(ctx, w, h) {
    ctx.fillStyle = PAPER_HI;
    ctx.fillRect(0, 0, w, h);
    dotField(ctx, w, h, { step: 7, rMax: 2.1, color: INDIGO, alpha: 0.28, value: (u, v) => 0.15 + (1 - v) * 0.85 + Math.sin(u * 5) * 0.12 });
    halftoneDisc(ctx, w * 0.72, h * 0.36, Math.min(w, h) * 0.3, { color: AMBER, step: 6, alpha: 0.85 });
    halftoneDisc(ctx, w * 0.72, h * 0.36, Math.min(w, h) * 0.3, { color: PAPER, step: 9, alpha: 0.25 });
    for (let i = 0; i < 4; i++) {
      const bx = w * (0.1 + i * 0.09);
      const by = h * (0.2 + (i % 2) * 0.11);
      ctx.strokeStyle = INK;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx - 5, by);
      ctx.quadraticCurveTo(bx, by - 3.4, bx + 5, by);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.8);
    ctx.lineTo(w, h * 0.8);
    ctx.stroke();
    ctx.fillStyle = AMBER;
    ctx.fillRect(0, h * 0.835, w, 3);
    hatch(ctx, w, h, { step: 9, angle: -0.35, color: GREY, alpha: 0.16, width: 1 });
  },

  // screentone / stamp panel
  dots(ctx, w, h) {
    ctx.fillStyle = PAPER_HI;
    ctx.fillRect(0, 0, w, h);
    dotField(ctx, w, h, { step: 6, rMax: 3.1, color: INK, alpha: 0.9, value: (u, v) => clamp(0.9 - Math.hypot(u - 0.15, v - 0.9) * 1.35, 0, 1) });
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.moveTo(w * 0.62, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w, h * 0.68);
    ctx.stroke();
    ctx.globalAlpha = 1;
  },

  // the dark impact panel
  impact(ctx, w, h) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, w, h);
    speedLines(ctx, w, h, { cx: w * 0.34, cy: h * 1.02, count: 108, inner: 0.18, color: PAPER, alpha: 0.5, seed: 9, width: 1.2 });
    ctx.save();
    ctx.globalAlpha = 0.2;
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? PAPER : AMBER;
      ctx.beginPath();
      ctx.moveTo(w * 0.34, h * 1.02);
      ctx.lineTo(w * (0.1 + i * 0.14), h * 0.1);
      ctx.lineTo(w * (0.16 + i * 0.14), h * 0.06);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    dotField(ctx, w, h, { step: 6, rMax: 1.8, color: PAPER, alpha: 0.18, value: (u, v) => clamp(v * 1.2 - 0.15, 0, 1) });
    ctx.fillStyle = AMBER;
    ctx.fillRect(0, 0, w, 3);
  },

  // caption panel backing
  caption(ctx, w, h) {
    ctx.fillStyle = PAPER_HI;
    ctx.fillRect(0, 0, w, h);
    hatch(ctx, w, h, { step: 6, angle: -0.9, color: GREY, alpha: 0.14, width: 1 });
    dotField(ctx, w, h, { step: 9, rMax: 1.3, color: INK, alpha: 0.12, value: (u) => 1 - u * 0.4 });
    ctx.fillStyle = INK;
    ctx.fillRect(w * 0.055, h * 0.06, 26, 4);
    ctx.fillStyle = AMBER;
    ctx.fillRect(w * 0.055, h * 0.06 + 7, 46, 2);
  },

  // the lettering panel: deliberately calm so the columns read
  letter(ctx, w, h) {
    ctx.fillStyle = PAPER_HI;
    ctx.fillRect(0, 0, w, h);
    dotField(ctx, w, h, { step: 7, rMax: 1.5, color: INK, alpha: 0.13, value: (u, v) => clamp((v * 1.4 - 0.45) * (1 - u), 0, 1) });
    ctx.save();
    ctx.globalAlpha = 0.1;
    dotField(ctx, w, h, { step: 6, rMax: 2.2, color: INDIGO, alpha: 0.2, value: (u, v) => clamp(0.2 + Math.hypot(u - 0.9, v - 0.05) * 1.1, 0, 1) });
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, w, 0);
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(w - 9, h * 0.02);
    ctx.lineTo(w - 9, h * 0.98);
    ctx.stroke();
    ctx.globalAlpha = 1;
  },

  // punched panels (a few flavours)
  punchA(ctx, w, h) {
    ctx.fillStyle = PAPER_HI;
    ctx.fillRect(0, 0, w, h);
    speedLines(ctx, w, h, { cx: w * 0.5, cy: h * 0.5, count: 54, inner: 0.3, color: INK, alpha: 0.6, seed: 4, width: 1.4 });
  },
  punchB(ctx, w, h) {
    ctx.fillStyle = AMBER;
    ctx.fillRect(0, 0, w, h);
    dotField(ctx, w, h, { step: 6, rMax: 2.6, color: INK, alpha: 0.4, value: (u, v) => clamp(Math.hypot(u - 1, v - 1) * 1.2, 0, 1) });
  },
  punchC(ctx, w, h) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, w, h);
    dotField(ctx, w, h, { step: 7, rMax: 2.2, color: PAPER, alpha: 0.55, value: (u, v) => clamp(Math.hypot(u, v) * 0.9, 0, 1) });
    ctx.fillStyle = PAPER;
    ctx.fillRect(w * 0.18, h * 0.16, w * 0.64, 2);
  },
  punchD(ctx, w, h) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, w, h);
    halftoneDisc(ctx, w * 0.5, h * 0.5, Math.min(w, h) * 0.38, { color: INK, step: 5, alpha: 0.7 });
  },
};

/* ------------------------------------------------------------------ styles */

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .plw-world { position:absolute; inset:0; overflow:hidden; background:${PAPER};
      font-family:"Oswald", "Plus Jakarta Sans", sans-serif; color:${INK};
      user-select:none; cursor:crosshair; }
    .plw-cv { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:1; }

    .plw-head { position:absolute; z-index:8; left:0; right:0; top:6px; display:flex;
      justify-content:space-between; align-items:center; padding:0 20px; pointer-events:none;
      font-family:"JetBrains Mono", ui-monospace, monospace; font-size:8.5px;
      letter-spacing:.24em; text-transform:uppercase; color:rgba(21,18,14,.55); }
    .plw-head b { font-weight:700; color:${INK}; }
    .plw-head .sep { opacity:.4; padding:0 6px; }

    /* cut-paper masthead on the landscape panel */
    .plw-mast { position:absolute; z-index:9; pointer-events:none; }
    .plw-cut { font-family:"Anton", "Oswald", sans-serif; color:${PAPER_HI};
      font-size:clamp(20px, 2.1vw, 31px); line-height:1.02; letter-spacing:.02em;
      text-transform:uppercase; display:inline-block; }
    .plw-cut span { display:inline-block; text-shadow:2.2px 2.4px 0 rgba(10,9,8,.55); }
    .plw-cut span:nth-child(3n) { transform:rotate(-2.2deg) translateY(1px); }
    .plw-cut span:nth-child(3n + 1) { transform:rotate(1.8deg) translateY(-1px); }
    .plw-cut span:nth-child(5n) { transform:rotate(-1deg) translateY(2px) scale(.97); }
    .plw-band { margin-top:5px; display:inline-block; background:${PAPER_HI}; color:${INK};
      font-family:"Oswald", sans-serif; font-weight:600; font-size:clamp(9px, .92vw, 12px);
      letter-spacing:.2em; text-transform:uppercase; padding:2px 7px 1px; transform:rotate(-1.2deg); }
    .plw-mast a { color:inherit; text-decoration:none; }
    .plw-mast a:hover .plw-cut { color:#fff; }

    /* vertical lettering column: the hero of the page */
    .plw-letter { position:absolute; z-index:7; overflow:hidden; }
    .plw-letter .cols { height:100%; width:100%; writing-mode:vertical-rl;
      text-orientation:mixed; font-family:"Shippori Mincho B1", "Oswald", serif;
      font-weight:800; color:${INK}; letter-spacing:.06em; line-height:1.85;
      text-shadow:1px 1px 0 rgba(246,240,226,.7); }
    .plw-letter .cols.is-in { animation:plwSlam .42s cubic-bezier(.15,.95,.2,1.02) both; }
    .plw-letter .cols .num { font-family:"JetBrains Mono", monospace; font-weight:600;
      font-size:11px; letter-spacing:.2em; color:${AMBER}; }
    @keyframes plwSlam {
      from { opacity:0; transform:translate(-6px, -10px) scale(1.045); filter:blur(1.4px); }
      60% { opacity:1; }
      to { opacity:1; transform:none; filter:blur(0); }
    }

    /* hard-cut caption boxes */
    .plw-cap { position:absolute; z-index:7; background:${PAPER_HI}; color:${INK};
      border:2.4px solid ${INK}; padding:7px 9px 6px; box-shadow:3px 3px 0 rgba(21,18,14,.22);
      font-family:"Shippori Mincho B1", "Oswald", serif; font-weight:700;
      font-size:clamp(10px, 1.02vw, 12.5px); line-height:1.42; letter-spacing:.02em;
      cursor:pointer; transition:transform .16s ease, box-shadow .16s ease; }
    .plw-cap:hover { transform:translate(-1px, -2px); box-shadow:5px 6px 0 rgba(21,18,14,.26); }
    .plw-cap .k { display:block; font-family:"JetBrains Mono", monospace; font-size:8px;
      letter-spacing:.24em; color:${AMBER}; margin-bottom:3px; text-transform:uppercase; }
    .plw-cap.prev { transform:rotate(-.7deg); }
    .plw-cap.next { transform:rotate(.5deg); }
    .plw-cap.prev:hover { transform:rotate(-.7deg) translate(-1px,-2px); }
    .plw-cap.next:hover { transform:rotate(.5deg) translate(-1px,-2px); }

    .plw-hint { position:absolute; z-index:8; right:20px; bottom:56px; text-align:right;
      font-family:"JetBrains Mono", monospace; font-size:8.5px; letter-spacing:.2em;
      text-transform:uppercase; color:rgba(21,18,14,.42); pointer-events:none; }
    @media (max-width: 900px) {
      .plw-hint, .plw-head { display:none; }
    }
  `
  );
}

/* ------------------------------------------------------------------- world */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "plw-world";
  const canvas = document.createElement("canvas");
  canvas.className = "plw-cv";

  const head = document.createElement("div");
  head.className = "plw-head";
  head.innerHTML = `
    <div><b>please mr. lostman</b><span class="sep">/</span>the pillows<span class="sep">/</span>${track.bpm || 171} bpm</div>
    <div>p.&nbsp;${String(song.rank).padStart(3, "0")}<span class="sep">·</span>${song.scrobbles}× plays</div>
  `;

  const mast = document.createElement("div");
  mast.className = "plw-mast";
  const ytHref = controls.ytUrl?.(track, song) || "#";
  mast.innerHTML = `
    <div class="plw-cut" data-role="cut"></div>
    <div><span class="plw-band">[the pillows]</span></div>
  `;
  mast.querySelector('[data-role="cut"]').outerHTML = `<a href="${ytHref}" target="_blank" rel="noopener"><div class="plw-cut" data-role="cut"></div></a>`;
  const cutEl = mast.querySelector('[data-role="cut"]');
  cutEl.innerHTML = song.title
    .split(" ")
    .map((wd) => `<span>${wd}</span>`)
    .join(" ");

  const letter = document.createElement("div");
  letter.className = "plw-letter";
  const cols = document.createElement("div");
  cols.className = "cols";
  letter.appendChild(cols);

  const capPrev = document.createElement("div");
  capPrev.className = "plw-cap prev";
  capPrev.innerHTML = `<span class="k">previously</span><span data-role="t"></span>`;
  const capNext = document.createElement("div");
  capNext.className = "plw-cap next";
  capNext.innerHTML = `<span class="k">meanwhile</span><span data-role="t"></span>`;

  const hint = document.createElement("div");
  hint.className = "plw-hint";
  hint.textContent = "hover lift · click punch · drag swipe";

  root.append(canvas, head, mast, letter, capPrev, capNext, hint);
  world.appendChild(root);

  const ctx = canvas.getContext("2d");
  const tcPrev = capPrev.querySelector('[data-role="t"]');
  const tcNext = capNext.querySelector('[data-role="t"]');

  const transport = mountTransport({
    root,
    controls,
    track,
    song,
    variant: "tape",
    theme: {
      ink: "rgba(246,240,226,.9)",
      dim: "rgba(246,240,226,.45)",
      accent: AMBER,
      bg: INK,
      border: "rgba(246,240,226,.2)",
      font: '"JetBrains Mono", ui-monospace, monospace',
    },
  });
  scope.add(() => transport.dispose());

  let width = w;
  let height = h;
  let ratio = dpr;

  /* ----------------------------------------------------------- lyric source */

  const cues = (track.lyrics || [])
    .map((c) => ({ t: c.t, text: (c.text || "").trim() }))
    .filter((c, i, arr) => c.text && !(i > 0 && Math.abs(arr[i - 1].t - c.t) < 0.3));
  const TRACK_DUR = track.duration || 248;

  function lyricAt(t) {
    if (!cues.length) {
      const plain = (track.plainLyrics || []).filter(Boolean);
      if (!plain.length) return { i: -1, cur: "", prev: "", next: "", a: 0, b: TRACK_DUR };
      const step = TRACK_DUR / plain.length;
      const i = clamp(Math.floor(t / step), 0, plain.length - 1);
      return { i, cur: plain[i], prev: plain[i - 1] || "", next: plain[i + 1] || "", a: i * step, b: (i + 1) * step };
    }
    let i = -1;
    for (let k = 0; k < cues.length; k++) {
      if (cues[k].t <= t + 0.12) i = k;
      else break;
    }
    if (i < 0) return { i: -1, cur: "", prev: "", next: cues[0].text, a: 0, b: cues[0].t };
    const a = cues[i].t;
    const b = i + 1 < cues.length ? cues[i + 1].t : TRACK_DUR;
    return { i, cur: cues[i].text, prev: i > 0 ? cues[i - 1].text : "", next: i + 1 < cues.length ? cues[i + 1].text : "", a, b };
  }

  /* --------------------------------------------------------------- layout */

  const RECTS = {};
  let layoutCache = null;

  function computeLayout() {
    const margX = Math.max(12, Math.round(width * 0.014));
    const top = 24;
    const bottom = Math.max(50, Math.round(height * 0.082));
    const pw = width - margX * 2;
    const ph = height - top - bottom;
    const g = Math.max(8, Math.round(pw * 0.013));
    const c1 = Math.round(pw * 0.398);
    const c2 = Math.round(pw * 0.288);
    const c3 = pw - c1 - c2 - 2 * g;
    const x0 = margX;
    const x1 = x0 + c1 + g;
    const x2 = x1 + c2 + g;
    const y = (f) => top + Math.round(ph * f);
    const rect = (rx, ry, rw, rh) => ({ x: Math.round(rx), y: Math.round(ry), w: Math.round(rw), h: Math.round(rh) });
    const rectsA = {
      sky: rect(x0, top, c1, ph * 0.6),
      impact: rect(x0, y(0.618), c1, ph - Math.round(ph * 0.618)),
      moon: rect(x1, top, c2, ph * 0.3),
      caption: rect(x1, y(0.318), c2, Math.round(ph * 0.137)),
      dots: rect(x1, y(0.473), c2, ph - Math.round(ph * 0.473)),
      letter: rect(x2, top, c3, ph),
    };
    const rectsB = {
      sky: rect(x2 + c3 - c1 > x2 ? x2 : x2, top, Math.min(c1, c3 + c2 + g), ph * 0.6),
      moon: rect(x1, top, c2, ph * 0.3),
      caption: rect(x1, y(0.318), c2, Math.round(ph * 0.137)),
      dots: rect(x2 + c3 - c1, y(0.473), Math.min(c1, c3 + c2 + g), ph - Math.round(ph * 0.473)),
      impact: rect(x0, y(0.618), c1, ph - Math.round(ph * 0.618)),
      letter: rect(x0, top, c3, ph),
    };
    layoutCache = { pw, ph, top, bottom, margX, g, c1, c2, c3, x0, x1, x2, rectsA, rectsB };
    return layoutCache;
  }

  // panel order + which art each slot gets, per composition
  const ORDER = ["sky", "moon", "caption", "dots", "impact", "letter"];
  const ART_OF = { sky: "sky", moon: "moon", caption: "caption", dots: "dots", impact: "impact", letter: "letter" };
  const ART_B = { sky: "impact", dots: "sky", moon: "dots", impact: "moon", caption: "caption", letter: "letter" };
  const artOf = (slot, variant) => (variant === "B" ? ART_B[slot] || ART_OF[slot] : ART_OF[slot]);

  const artCache = new Map();
  function artCanvas(name, cw, ch) {
    const key = `${name}|${cw}x${ch}`;
    const found = artCache.get(key);
    if (found) return found;
    const c = document.createElement("canvas");
    c.width = Math.max(2, Math.round(cw * ratio));
    c.height = Math.max(2, Math.round(ch * ratio));
    const x = c.getContext("2d");
    x.scale(ratio, ratio);
    ART[name](x, cw, ch);
    artCache.set(key, c);
    return c;
  }

  /* ------------------------------------------------------------- page paint */

  const pageA = document.createElement("canvas");
  const pageB = document.createElement("canvas");

  function paintPage(pc, variant) {
    const L = layoutCache;
    pc.width = Math.max(2, Math.round(width * ratio));
    pc.height = Math.max(2, Math.round(height * ratio));
    const x = pc.getContext("2d");
    x.setTransform(ratio, 0, 0, ratio, 0, 0);
    x.clearRect(0, 0, width, height);

    // paper
    const wash = x.createLinearGradient(0, 0, width * 0.6, height);
    wash.addColorStop(0, "#F2EBDB");
    wash.addColorStop(0.55, PAPER);
    wash.addColorStop(1, "#E3D9C4");
    x.fillStyle = wash;
    x.fillRect(0, 0, width, height);

    const rects = variant === "B" ? L.rectsB : L.rectsA;
    let i = 0;
    for (const slot of ORDER) {
      const r = rects[slot];
      if (!r || r.w < 8 || r.h < 8) continue;
      const art = artOf(slot, variant);
      const seed = panelSeed(i++);
      const card = artCanvas(art, r.w, r.h);

      x.save();
      panelPath(x, r, seed, 3.2);
      x.clip();
      x.drawImage(card, r.x, r.y, r.w, r.h);
      // the panel's own shadow inside the frame
      const sh = x.createLinearGradient(r.x, r.y + r.h * 0.65, r.x, r.y + r.h);
      sh.addColorStop(0, "rgba(21,18,14,0)");
      sh.addColorStop(1, "rgba(21,18,14,.16)");
      x.fillStyle = sh;
      x.fillRect(r.x, r.y + r.h * 0.65, r.w, r.h * 0.35);
      x.restore();

      // ruled border, then the misregistered ghost print under it
      x.save();
      panelPath(x, { x: r.x + 2.6, y: r.y + 2.2, w: r.w, h: r.h }, seed, 3.6);
      x.strokeStyle = "rgba(224,132,44,.55)";
      x.lineWidth = 1.4;
      x.stroke();
      x.restore();

      x.save();
      panelPath(x, r, seed, 3.2);
      x.strokeStyle = INK;
      x.lineWidth = 2.8;
      x.stroke();
      x.restore();
    }

    // press texture: grain, pulp specks, a fold
    const gt = grainTile(140, 20);
    const pat = x.createPattern(gt, "repeat");
    if (pat) {
      x.save();
      x.globalAlpha = 0.5;
      x.fillStyle = pat;
      x.fillRect(0, 0, width, height);
      x.restore();
    }
    for (let k = 0; k < 90; k++) {
      const sx = seeded(k * 3.3) * width;
      const sy = seeded(k * 7.9) * height;
      x.globalAlpha = 0.02 + seeded(k * 5.1) * 0.05;
      x.fillStyle = INK;
      x.fillRect(sx, sy, 1 + seeded(k * 2.7) * 2.4, 1);
    }
    x.globalAlpha = 1;

    // trim marks + page furniture in the paper margin
    x.strokeStyle = "rgba(21,18,14,.45)";
    x.lineWidth = 1;
    const m = L.top;
    [
      [L.margX - 9, m + 8, L.margX - 9, m],
      [L.margX - 9, m, L.margX, m],
    ].forEach(([ax, ay, bx, by]) => {
      x.beginPath();
      x.moveTo(ax, ay);
      x.lineTo(bx, by);
      x.stroke();
    });
    const fold = x.createLinearGradient(0, height * 0.52, 0, height * 0.525);
    fold.addColorStop(0, "rgba(21,18,14,0)");
    fold.addColorStop(0.5, "rgba(21,18,14,.07)");
    fold.addColorStop(1, "rgba(21,18,14,0)");
    x.fillStyle = fold;
    x.fillRect(0, height * 0.52, width, height * 0.005);
  }

  /* ------------------------------------------------------- punched panels */

  let punched = [];
  let hoverPanel = null;
  let hoverLift = 0;

  function freeSlots() {
    const L = layoutCache;
    const rects = variant === "A" ? L.rectsA : L.rectsB;
    // a candidate grid of small panels inside the page margin
    const out = [];
    const cols = 6;
    const rows = 4;
    const gx = L.pw / cols;
    const gy = L.ph / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const w2 = gx * 0.82;
        const h2 = gy * 0.8;
        const x = L.margX + c * gx + gx * 0.09;
        const y = L.top + r * gy + gy * 0.1;
        const rr = { x, y, w: w2, h: h2 };
        // never over the lettering or the caption boxes
        const forbidden = [rects.letter, rects.caption];
        if (forbidden.some((f) => f && !(rr.x + rr.w < f.x || rr.x > f.x + f.w || rr.y + rr.h < f.y || rr.y > f.y + f.h))) continue;
        if (punched.some((p) => !(rr.x + rr.w < p.x || rr.x > p.x + p.w || rr.y + rr.h < p.y || rr.y > p.y + p.h))) continue;
        out.push(rr);
      }
    }
    return out;
  }

  function punch(cx, cy) {
    const slots = freeSlots();
    if (!slots.length) return;
    let best = slots[0];
    let bd = Infinity;
    for (const s of slots) {
      const d = Math.hypot(s.x + s.w / 2 - cx, s.y + s.h / 2 - cy);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    const arts = ["punchA", "punchB", "punchC", "punchD"];
    punched.push({
      ...best,
      art: arts[Math.floor(Math.random() * arts.length)],
      seed: Math.random() * 90,
      born: nowT,
      card: null,
    });
    if (punched.length > 7) punched.shift();
  }

  /* ---------------------------------------------------------------- pointer */

  let nowT = 0;
  let variant = "A";
  let wipeX = 0;
  let wipeActive = false;
  let dragging = false;
  let dragStartX = 0;
  let dragStartVariant = "A";
  let slamAt = -9;
  let lastIdx = -2;
  let lastWipeCommit = -9;

  const pointer = makePointer(root, {
    onDown: (st) => {
      dragging = true;
      dragStartX = st.x;
      dragStartVariant = variant;
      wipeActive = false;
    },
    onUp: (st, e, moved) => {
      if (moved < 10) {
        punch(st.x, st.y);
        slamAt = nowT;
      } else if (wipeActive) {
        const passed = Math.abs(st.x - dragStartX) > width * 0.14;
        if (passed) {
          variant = variant === "A" ? "B" : "A";
          punched = [];
          slamAt = nowT;
          paintLayoutDom();
        }
        wipeActive = false;
      }
      dragging = false;
    },
  });
  scope.add(() => pointer.dispose());

  root.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const rect = root.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (Math.abs(x - dragStartX) > 8) {
      wipeActive = true;
      wipeX = clamp(x, 0, width);
    }
  });

  /* -------------------------------------------------------------- DOM layout */

  function paintLayoutDom() {
    const L = computeLayout();
    const rects = variant === "A" ? L.rectsA : L.rectsB;
    const put = (el, r, pad) => {
      if (!r) return;
      el.style.left = `${Math.round(r.x + pad)}px`;
      el.style.top = `${Math.round(r.y + pad)}px`;
      el.style.width = `${Math.round(r.w - pad * 2)}px`;
      el.style.height = `${Math.round(r.h - pad * 2)}px`;
    };
    put(mast, rects.sky, Math.round(width * 0.016));
    mast.style.height = "auto";
    mast.style.left = `${Math.round(rects.sky.x + width * 0.02)}px`;
    mast.style.top = `${Math.round(rects.sky.y + width * 0.022)}px`;
    mast.style.width = `${Math.round(rects.sky.w - width * 0.045)}px`;
    put(letter, rects.letter, 14);
    letter.style.width = `${Math.round(rects.letter.w - 22)}px`;
    letter.style.height = `${Math.round(rects.letter.h - 26)}px`;
    letter.style.left = `${Math.round(rects.letter.x + 14)}px`;
    letter.style.top = `${Math.round(rects.letter.y + 13)}px`;
    put(capPrev, rects.caption, 12);
    capPrev.style.width = "auto";
    capPrev.style.height = "auto";
    capPrev.style.maxWidth = `${Math.round(rects.caption.w - 24)}px`;
    put(capNext, rects.moon, 12);
    capNext.style.left = `${Math.round(rects.moon.x + 14)}px`;
    capNext.style.top = "auto";
    capNext.style.bottom = `${Math.round(height - (rects.moon.y + rects.moon.h) + 14)}px`;
    capNext.style.width = "auto";
    capNext.style.height = "auto";
    capNext.style.maxWidth = `${Math.round(rects.moon.w - 28)}px`;
    hint.style.bottom = `${Math.round(L.bottom - 4)}px`;
    head.style.padding = `0 ${L.margX}px`;

    // re-render the page canvases for the new geometry
    paintPage(pageA, "A");
    paintPage(pageB, "B");
  }

  function paintLyricDom(t) {
    const st = lyricAt(t);
    if (st.i === lastIdx) return;
    lastIdx = st.i;
    cols.classList.remove("is-in");
    cols.textContent = st.cur ? st.cur : "♪";
    void cols.offsetWidth;
    cols.classList.add("is-in");
    if (st.i >= 0 && slamAt < t - 0.01) slamAt = t;
    tcPrev.textContent = st.prev || "—";
    tcNext.textContent = st.next || "—";
    capPrev.style.opacity = st.prev ? "1" : ".35";
    capNext.style.opacity = st.next ? "1" : ".35";
  }

  capPrev.addEventListener("click", (e) => {
    e.stopPropagation();
    const st = lyricAt(nowT);
    const i = st.i - 1;
    if (i >= 0 && cues[i]) controls.seek?.(Math.max(0, cues[i].t + 0.05));
  });
  capNext.addEventListener("click", (e) => {
    e.stopPropagation();
    const st = lyricAt(nowT);
    const i = st.i + 1;
    if (i >= 0 && cues[i]) controls.seek?.(Math.max(0, cues[i].t + 0.05));
  });

  /* ------------------------------------------------------------------ render */

  const tracker = makeBeatTracker(4);
  let dotPat = null;
  let grainPat = null;

  function makePatterns() {
    const dotTile = document.createElement("canvas");
    dotTile.width = 10;
    dotTile.height = 10;
    const dctx = dotTile.getContext("2d");
    dctx.fillStyle = INK;
    dctx.globalAlpha = 0.5;
    dctx.beginPath();
    dctx.arc(5, 5, 2.1, 0, Math.PI * 2);
    dctx.fill();
    dotPat = ctx.createPattern(dotTile, "repeat");
    grainPat = ctx.createPattern(grainTile(150, 22), "repeat");
  }

  function hitPanels(mx, my) {
    const L = layoutCache;
    const rects = variant === "A" ? L.rectsA : L.rectsB;
    for (const slot of ORDER) {
      const r = rects[slot];
      if (!r) continue;
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return { slot, r };
    }
    return null;
  }

  function paint(t, snd, trk) {
    fitCanvas(canvas, width, height, ratio);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);

    const L = layoutCache;
    const rects = variant === "A" ? L.rectsA : L.rectsB;

    if (wipeActive) {
      const wx = clamp(wipeX, 0, width);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, wx, height);
      ctx.clip();
      ctx.drawImage(pageA, 0, 0, pageA.width, pageA.height, 0, 0, width, height);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(wx, 0, width - wx, height);
      ctx.clip();
      ctx.drawImage(pageB, 0, 0, pageB.width, pageB.height, 0, 0, width, height);
      ctx.restore();
      // the swipe edge: a torn ink line with a cream gutter
      ctx.save();
      ctx.fillStyle = PAPER_HI;
      ctx.fillRect(wx - 5, 0, 10, height);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let yy = 0; yy <= height; yy += 18) {
        const jx = (seeded(yy * 0.31 + 3.3) - 0.5) * 5;
        if (yy === 0) ctx.moveTo(wx + jx, yy);
        else ctx.lineTo(wx + jx, yy);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      const page = variant === "A" ? pageA : pageB;
      ctx.drawImage(page, 0, 0, page.width, page.height, 0, 0, width, height);
    }

    // live screentone breathing on the dots panel
    const dotsR = rects.dots;
    if (dotsR && dotPat) {
      ctx.save();
      panelPath(ctx, dotsR, panelSeed(3), 3.2);
      ctx.clip();
      ctx.globalAlpha = 0.05 + snd.rms * 0.1;
      ctx.fillStyle = dotPat;
      ctx.fillRect(dotsR.x, dotsR.y, dotsR.w, dotsR.h);
      ctx.restore();
    }

    // punched panels: slammed into the nearest free slot of the page grid
    for (const p of punched) {
      const age = t - p.born;
      const k = clamp(age / 0.26, 0, 1);
      const sc = 1 + (1 - k) * 0.1;
      if (!p.card) p.card = artCanvas(p.art, p.w, p.h);
      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
      ctx.rotate(((seeded(p.seed) - 0.5) * 2.4 * Math.PI) / 180);
      ctx.scale(sc, sc);
      ctx.translate(-(p.x + p.w / 2), -(p.y + p.h / 2));
      panelPath(ctx, p, p.seed, 3.4);
      ctx.save();
      ctx.clip();
      ctx.drawImage(p.card, p.x, p.y, p.w, p.h);
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      panelPath(ctx, p, p.seed, 3.4);
      ctx.stroke();
      ctx.restore();
      // the slam flash
      if (age < 0.24) {
        ctx.save();
        ctx.globalAlpha = (1 - age / 0.24) * 0.55;
        ctx.fillStyle = PAPER_HI;
        panelPath(ctx, p, p.seed, 3.4);
        ctx.fill();
        ctx.restore();
      }
    }

    // hovered panel lifts off the paper
    if (hoverPanel) {
      const { r, slot } = hoverPanel;
      const art = artOf(slot, variant === "A" ? "A" : "B");
      const card = artCanvas(art, r.w, r.h);
      ctx.save();
      ctx.translate(r.x + r.w / 2 + hoverLift * 3, r.y + r.h / 2 - hoverLift * 4);
      ctx.rotate((-0.4 * Math.PI) / 180);
      ctx.shadowColor = "rgba(21,18,14,.35)";
      ctx.shadowBlur = 14 * hoverLift + 2;
      ctx.shadowOffsetX = 5 * hoverLift;
      ctx.shadowOffsetY = 7 * hoverLift;
      panelPath(ctx, { x: -r.w / 2, y: -r.h / 2, w: r.w, h: r.h }, panelSeed(ORDER.indexOf(slot)), 3.2);
      ctx.save();
      ctx.clip();
      ctx.drawImage(card, -r.w / 2, -r.h / 2, r.w, r.h);
      ctx.restore();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();
    }

    // lyric-change impact: a cream wipe crosses the lettering panel and four
    // hard ink strokes punch out of its corner
    const since = t - slamAt;
    if (since >= 0 && since < 0.42 && rects.letter) {
      const r = rects.letter;
      const k = since / 0.42;
      ctx.save();
      panelPath(ctx, r, panelSeed(ORDER.indexOf("letter")), 3.2);
      ctx.clip();
      ctx.globalAlpha = (1 - k) * 0.75;
      ctx.fillStyle = PAPER_HI;
      ctx.fillRect(r.x + r.w * k * 1.1 - 30, r.y, 60, r.h);
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.fillStyle = AMBER;
      ctx.fillRect(r.x + r.w * k * 1.1 - 4, r.y, 3, r.h);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 5; i++) {
        const y0 = r.y + r.h * (0.18 + i * 0.16);
        ctx.beginPath();
        ctx.moveTo(r.x + r.w * 0.72, y0);
        ctx.lineTo(r.x + r.w * (0.9 + (1 - k) * 0.16), y0 - 6 - i * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // kick: the dark panel and the gutter flash
    if (trk.kickHit || snd.kick > 0.62) {
      const r = rects.impact;
      if (r) {
        ctx.save();
        ctx.globalAlpha = 0.1 + snd.kick * 0.14;
        ctx.fillStyle = AMBER;
        panelPath(ctx, r, panelSeed(ORDER.indexOf("impact")), 3.2);
        ctx.fill();
        ctx.restore();
      }
    }

    // print grain over everything, so the page is one printed sheet
    if (grainPat) {
      ctx.save();
      ctx.globalAlpha = 0.1;
      const ox = Math.floor((t * 37) % 150);
      const oy = Math.floor((t * 29) % 150);
      ctx.translate(-ox, -oy);
      ctx.fillStyle = grainPat;
      ctx.fillRect(0, 0, width + 150, height + 150);
      ctx.restore();
    }

    // vignette of the page edge
    const vg = ctx.createRadialGradient(width * 0.5, height * 0.48, Math.min(width, height) * 0.4, width * 0.5, height * 0.5, Math.max(width, height) * 0.8);
    vg.addColorStop(0, "rgba(21,18,14,0)");
    vg.addColorStop(1, "rgba(21,18,14,.2)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
  }

  /* -------------------------------------------------------------------- init */

  paintLayoutDom();
  makePatterns();
  fitCanvas(canvas, width, height, ratio);

  return {
    onClockStatus(label, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = Math.max(1, nw);
      height = Math.max(1, nh);
      ratio = ndpr || ratio;
      artCache.clear();
      makePatterns();
      paintLayoutDom();
      fitCanvas(canvas, width, height, ratio);
    },
    draw(dt, t, snd, dur) {
      nowT = t;
      pointer.update(dt);
      const trk = tracker.step(dt, t, snd);

      paintLyricDom(t);
      transport.update(t, dur);

      // hover: find the panel under the cursor and lift it
      if (pointer.state.inside && !dragging) {
        hoverPanel = hitPanels(pointer.state.x, pointer.state.y);
        if (hoverPanel) root.style.cursor = "pointer";
      } else {
        hoverPanel = dragging ? null : hoverPanel;
        if (!dragging) root.style.cursor = "crosshair";
      }
      hoverLift += ((hoverPanel ? 1 : 0) - hoverLift) * clamp(dt * 9, 0, 1);

      paint(t, snd, trk);
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
