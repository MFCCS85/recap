// Album World: Sadness — "Compilation five"
//   #67 "Cry enough" (665 s)  ·  #79 "glistening in the march lowsun" (437 s)
//
// Concept — TAPE. The two ranks are xeroxed home-tape sleeves (one is black and
// blush pink, one is bottle green and hot orange), so this world is the tape
// itself: a VHS dub that is slowly dying. Everything on screen is one analogue
// video signal — the duotoned cover, the lyric lettering, the timecode — and the
// signal is then sheared through rolling tracking bands, chroma fringing, dust,
// dropouts and a blown, low-resolution upscale. Type never cuts: each lyric line
// dissolves out of and back into resolution (blur → sharp → blur), so a 22-second
// plain-text line breathes instead of holding.
//
// Palette: sampled from the actual sleeve at mount (darkest cluster → tape ground,
// most saturated cluster → accent, accent lifted to white → blown highlight), then
// hue-rotated ±40° for the two chroma ghosts. Never neon.
//
// Interaction: drag horizontally = scrub the tape (distortion follows your hand
// speed, the picture slips); hold the pointer still = a moment of clarity, the
// tracking freezes and the noise settles; click = a burst of tape noise.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, grainTile, mountTransport, hexToRgba } from "./album_kit.js";

const STYLE_ID = "style-view-sadness";
const SIGNAL_SCALE = 0.62; // the tape is mastered small, like a real VHS tape
const PAD = 26;

/* ------------------------------------------------------------------ colour */

function hslToHex(h, s, l) {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255);
  };
  return `#${[f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h;
  if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (mx === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [h, s, l];
}

const FALLBACK = {
  ground: "#0b0709",
  accent: "#ffa9d2",
  pale: "#ffe3ef",
  ghostA: "#ff8fb9",
  ghostB: "#63b8c9",
  milky: "#f7e9f0",
};

// Read the sleeve: darkest cluster is the tape ground, most saturated cluster is
// the ink, and a lifted version becomes the blown highlight.
function samplePalette(img) {
  if (!img) return FALLBACK;
  try {
    const N = 44;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, N, N);
    const px = ctx.getImageData(0, 0, N, N).data;
    let dr = 0,
      dg = 0,
      db = 0,
      dn = 0;
    let br = 0,
      bg = 0,
      bb = 0,
      bn = 0;
    let bestScore = -1;
    let best = null;
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i];
      const g = px[i + 1];
      const b = px[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      const sat = mx <= 4 ? 0 : (mx - mn) / mx;
      if (lum < 60) {
        dr += r;
        dg += g;
        db += b;
        dn++;
      }
      if (lum > 186) {
        br += r;
        bg += g;
        bb += b;
        bn++;
      }
      const score = sat * (0.28 + Math.min(1, lum / 170));
      if (score > bestScore) {
        bestScore = score;
        best = [r, g, b];
      }
    }
    const dark = dn ? [dr / dn, dg / dn, db / dn] : [10, 6, 9];
    const bright = bn ? [br / bn, bg / bn, bb / bn] : [235, 225, 232];
    const ink = best || bright;
    const [ih, is, il] = rgbToHsl(ink[0], ink[1], ink[2]);
    // keep the accent washed-out: never neon, always a little sun-bleached.
    const h = ih;
    const s = clamp(is * 0.92, 0.16, 0.68);
    const l = clamp(il * 1.06, 0.44, 0.74);
    const [, , dl] = rgbToHsl(dark[0], dark[1], dark[2]);
    return {
      ground: hslToHex(h, clamp(s * 0.72, 0.1, 0.42), clamp(dl * 0.62, 0.03, 0.1)),
      accent: hslToHex(h, s, l),
      pale: hslToHex(h, s * 0.34, 0.9),
      ghostA: hslToHex((h + 0.075) % 1, s, 0.64),
      ghostB: hslToHex((h + 0.5) % 1, clamp(s * 0.8, 0.12, 0.5), 0.56),
      milky: hslToHex(h, s * 0.2, 0.95),
    };
  } catch {
    return FALLBACK;
  }
}

/* ------------------------------------------------------------------ styles */

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .vhs-world { position:absolute; inset:0; overflow:hidden; background:#000;
      font-family:"JetBrains Mono", ui-monospace, monospace; user-select:none;
      cursor:grab; color:#fff; }
    .vhs-world.dragging { cursor:grabbing; }
    .vhs-cv { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:1; }

    /* tape label stuck to the case */
    .vhs-label { position:absolute; z-index:6; left:26px; top:20px; pointer-events:none;
      padding:8px 11px 9px; border:1px solid rgba(255,255,255,.22);
      background:rgba(0,0,0,.46); backdrop-filter:blur(3px); transform:rotate(-.6deg); }
    .vhs-label .a { font-size:9px; letter-spacing:.42em; text-transform:uppercase;
      color:rgba(255,255,255,.78); }
    .vhs-label .t { font-family:"Cormorant Garamond", Georgia, serif; font-size:21px;
      line-height:1.02; letter-spacing:.02em; color:#fff; margin-top:3px;
      text-transform:lowercase; text-shadow:0 1px 4px rgba(0,0,0,.85); }
    .vhs-label .t a { color:inherit; text-decoration:none; }
    .vhs-label .t a:hover { text-decoration:underline; }
    .vhs-label .r { margin-top:4px; font-size:8.5px; letter-spacing:.3em;
      color:rgba(255,255,255,.5); text-transform:uppercase; }

    /* counter readout, top right */
    .vhs-counter { position:absolute; z-index:6; right:28px; top:22px; text-align:right;
      pointer-events:none; font-size:10px; letter-spacing:.22em; color:rgba(255,255,255,.66);
      text-transform:uppercase; }
    .vhs-counter b { display:block; font-size:15px; letter-spacing:.16em; font-weight:600;
      color:#fff; text-shadow:0 0 12px rgba(255,255,255,.35); }
    .vhs-counter span { display:block; margin-top:2px; color:rgba(255,255,255,.38); font-size:9px; }
    .vhs-hold { margin-top:7px; font-size:9px; letter-spacing:.3em; color:var(--vhs-accent);
      opacity:0; transition:opacity .25s ease; }
    .vhs-hold.on { opacity:.95; }

    /* invisible seek zone laid over the lettering */
    .vhs-hit { position:absolute; z-index:5; left:50%; top:calc(52% - 118px);
      transform:translateX(-50%); width:min(76vw, 920px); height:236px; cursor:pointer; }

    .vhs-hint { position:absolute; z-index:6; left:28px; bottom:66px; font-size:9px;
      letter-spacing:.2em; text-transform:uppercase; color:rgba(255,255,255,.44);
      pointer-events:none; text-shadow:0 1px 3px rgba(0,0,0,.8); }
    .vhs-hint em { font-style:normal; color:var(--vhs-accent); }
    @media (max-width: 880px) {
      .vhs-counter { display:none; }
      .vhs-label .t { font-size:15px; }
      .vhs-hint { display:none; }
    }
  `
  );
}

function hexToRgb(hex) {
  const h = String(hex).replace("#", "");
  const s = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, k) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
}

/* ------------------------------------------------------------------- tape */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const PAL = samplePalette(coverImg);

  const root = document.createElement("div");
  root.className = "vhs-world";
  root.style.setProperty("--vhs-accent", PAL.accent);

  const canvas = document.createElement("canvas");
  canvas.className = "vhs-cv";

  // the picture area is mastered small and blown up, exactly like tape
  const signal = document.createElement("canvas");

  const label = document.createElement("div");
  label.className = "vhs-label";
  const ytHref = controls.ytUrl?.(track, song) || "#";
  label.innerHTML = `
    <div class="a">sadness · compilation five</div>
    <div class="t"><a href="${ytHref}" target="_blank" rel="noopener"></a></div>
    <div class="r">rank ${String(song.rank).padStart(2, "0")} · ${song.scrobbles}× · ${track.bpm || 120} bpm</div>
  `;
  label.querySelector("a").textContent = song.title;

  const counter = document.createElement("div");
  counter.className = "vhs-counter";
  counter.innerHTML = `
    <b data-role="tc">0:00:00</b>
    <span data-role="mode">SP · ▷ PLAY</span>
    <div class="vhs-hold" data-role="hold">tracking held</div>
  `;

  const hit = document.createElement("div");
  hit.className = "vhs-hit";
  hit.title = "seek this line";

  const hint = document.createElement("div");
  hint.className = "vhs-hint";
  hint.innerHTML = `drag <em>scrub</em> · hold still <em>clarity</em> · click <em>noise</em>`;

  root.append(canvas, label, counter, hit, hint);
  world.appendChild(root);

  const ctx = canvas.getContext("2d");
  const sctx = signal.getContext("2d");
  const tcEl = counter.querySelector('[data-role="tc"]');
  const modeEl = counter.querySelector('[data-role="mode"]');
  const holdEl = counter.querySelector('[data-role="hold"]');

  const transport = mountTransport({
    root,
    controls,
    track,
    song,
    variant: "tape",
    theme: {
      ink: "rgba(255,255,255,.82)",
      dim: "rgba(255,255,255,.42)",
      accent: PAL.accent,
      bg: "rgba(4,3,5,.72)",
      border: "rgba(255,255,255,.14)",
      font: '"JetBrains Mono", ui-monospace, monospace',
    },
  });
  scope.add(() => transport.dispose());

  let width = w;
  let height = h;
  let ratio = dpr;
  let SW = 2;
  let SH = 2;
  let S = 1;

  /* ---------------------------------------------------- signal layer build */

  const layers = { base: null, ghostA: null, ghostB: null };
  let grainPat = null;
  let scanPat = null;
  let vigGrad = null;

  function coverFit(img, cw, ch) {
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(cw / iw, ch / ih) * 1.06;
    return { x: (cw - iw * scale) / 2, y: (ch - ih * scale) / 2, w: iw * scale, h: ih * scale };
  }

  function makeLayer(tint, lift, liftAlpha) {
    const cw = SW + PAD * 2;
    const ch = SH + PAD * 2;
    const c = document.createElement("canvas");
    c.width = cw;
    c.height = ch;
    const x = c.getContext("2d");
    x.fillStyle = PAL.ground;
    x.fillRect(0, 0, cw, ch);
    if (coverImg) {
      // the print master: a hard xerox of the sleeve, stripped of colour
      const g = document.createElement("canvas");
      g.width = cw;
      g.height = ch;
      const gx = g.getContext("2d");
      const fit = coverFit(coverImg, cw, ch);
      gx.filter = "grayscale(1) contrast(1.72) brightness(1.04)";
      gx.drawImage(coverImg, fit.x, fit.y, fit.w, fit.h);
      gx.filter = "none";

      const tinted = document.createElement("canvas");
      tinted.width = cw;
      tinted.height = ch;
      const tx = tinted.getContext("2d");
      tx.drawImage(g, 0, 0);
      tx.globalCompositeOperation = "multiply";
      tx.fillStyle = tint;
      tx.fillRect(0, 0, cw, ch);

      // screen the tinted master over the tape ground: shadows stay the ground,
      // highlights become the sleeve ink — a real duotone, not a wash.
      x.globalCompositeOperation = "screen";
      x.drawImage(tinted, 0, 0);

      if (lift && liftAlpha > 0) {
        // blown highlights: only the top of the range goes to the pale stock
        tx.globalCompositeOperation = "source-over";
        tx.globalAlpha = 1;
        tx.drawImage(g, 0, 0);
        tx.globalCompositeOperation = "multiply";
        tx.fillStyle = lift;
        tx.fillRect(0, 0, cw, ch);
        x.globalAlpha = liftAlpha;
        x.drawImage(tinted, 0, 0);
        x.globalAlpha = 1;
      }
      x.globalCompositeOperation = "source-over";
    }
    return c;
  }

  function buildSignal() {
    SW = Math.max(120, Math.round(width * SIGNAL_SCALE));
    SH = Math.max(80, Math.round(height * SIGNAL_SCALE));
    S = SW / width;
    signal.width = SW;
    signal.height = SH;
    layers.base = makeLayer(PAL.accent, PAL.pale, 0.62);
    layers.ghostA = makeLayer(mixHex(PAL.ghostA, PAL.ground, 0.4), null, 0);
    layers.ghostB = makeLayer(mixHex(PAL.ghostB, PAL.ground, 0.46), null, 0);
    vigGrad = ctx.createRadialGradient(width * 0.5, height * 0.46, Math.min(width, height) * 0.26, width * 0.5, height * 0.52, Math.max(width, height) * 0.76);
    vigGrad.addColorStop(0, "rgba(0,0,0,0)");
    vigGrad.addColorStop(0.66, "rgba(0,0,0,.22)");
    vigGrad.addColorStop(1, "rgba(0,0,0,.66)");
  }

  function buildPatterns() {
    if (!scanPat) {
      const t = document.createElement("canvas");
      t.width = 2;
      t.height = 4;
      const x = t.getContext("2d");
      x.fillStyle = "rgba(0,0,0,.5)";
      x.fillRect(0, 0, 2, 1);
      x.fillStyle = "rgba(255,255,255,.05)";
      x.fillRect(0, 2, 2, 1);
      scanPat = ctx.createPattern(t, "repeat");
    }
    if (!grainPat) {
      grainPat = ctx.createPattern(grainTile(160, 22), "repeat");
    }
  }

  buildSignal();
  buildPatterns();
  fitCanvas(canvas, width, height, ratio);

  /* ---------------------------------------------------------------- lyrics */

  const cues = (track.lyricsMode === "synced" ? track.lyrics || [] : [])
    .map((c) => ({ t: c.t, text: (c.text || "").trim() }))
    .filter((c, i, arr) => c.text && !(i > 0 && Math.abs(arr[i - 1].t - c.t) < 0.3));
  const plain = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];
  const TRACK_DUR = track.duration || 300;

  function lyricState(t) {
    if (plain.length) {
      const n = plain.length;
      const step = TRACK_DUR / n;
      const i = clamp(Math.floor(t / step), 0, n - 1);
      return { i, cur: plain[i] || "", prev: i > 0 ? plain[i - 1] : "", next: plain[i + 1] || "", a: i * step, b: (i + 1) * step };
    }
    if (cues.length) {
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
    return { i: -1, cur: "", prev: "", next: "", a: 0, b: TRACK_DUR };
  }

  const wrapCache = new Map();
  function wrap(c, text, maxW) {
    const key = `${text}|${maxW}|${c.font}`;
    const hitEntry = wrapCache.get(key);
    if (hitEntry) return hitEntry;
    const words = text.split(/\s+/).filter(Boolean);
    const out = [];
    let row = "";
    for (const wd of words) {
      const test = row ? `${row} ${wd}` : wd;
      if (c.measureText(test).width > maxW && row) {
        out.push(row);
        row = wd;
      } else {
        row = test;
      }
    }
    if (row) out.push(row);
    if (!out.length) out.push(text);
    if (wrapCache.size > 400) wrapCache.clear();
    wrapCache.set(key, out);
    return out;
  }

  // one text pass with optional per-glyph tape wobble
  function stampLine(str, cx, cy, jitter, color, alpha) {
    sctx.globalAlpha = alpha;
    sctx.fillStyle = color;
    const full = sctx.measureText(str).width;
    if (jitter < 0.4) {
      sctx.fillText(str, cx, cy);
      return;
    }
    let x = cx - full / 2;
    for (const ch of str) {
      const cw = sctx.measureText(ch).width;
      const dy = (seeded(x * 0.37 + cy) - 0.5) * jitter;
      sctx.fillText(ch, x + cw / 2, cy + dy);
      x += cw;
    }
  }

  function drawLyric(t, snd, degrade) {
    if (!sctx) return;
    const st = lyricState(t);
    const basePx = clamp(width * 0.0405, 23, 56) * S;
    const maxW = Math.min(width * 0.78, 980) * S;
    const blockTop = height * 0.53 * S;

    const p = clamp((t - st.a) / Math.max(0.8, st.b - st.a), 0, 1);
    const inP = clamp((t - st.a) / 2.0, 0, 1);
    const outP = clamp((st.b - t) / 1.6, 0, 1);
    let res = Math.min(inP, outP);
    // a long hold re-dissolves once, so a 22-second line is never a static card
    if (st.b - st.a > 6.5) res *= 1 - 0.34 * Math.exp(-Math.pow((p - 0.62) / 0.075, 2));
    res = clamp(res, 0, 1);

    const blurPx = (1 - res) * 6.5 + snd.rms * 1.9 + degrade * 1.4;

    sctx.textAlign = "center";
    sctx.textBaseline = "middle";
    sctx.letterSpacing = "0.02em";

    // ---- side lines: always half out of resolution
    sctx.font = `300 ${basePx * 0.5}px "Cormorant Garamond", Georgia, serif`;
    const sideAlpha = 0.34 * (1 - degrade * 0.5);
    sctx.filter = `blur(${(1.6 + degrade * 1.4 + snd.rms * 0.8).toFixed(2)}px)`;
    if (st.prev) {
      const rows = wrap(sctx, st.prev, maxW * 0.8);
      rows.slice(-1).forEach((row) => {
        sctx.globalAlpha = sideAlpha * 0.5;
        sctx.fillStyle = "rgba(0,0,0,.7)";
        sctx.fillText(row, (width * 0.5) * S + 1.2 * S, blockTop - basePx * 1.38 - 0.8 * S);
        sctx.globalAlpha = sideAlpha * 0.72;
        sctx.fillStyle = PAL.pale;
        sctx.fillText(row, (width * 0.5) * S, blockTop - basePx * 1.42);
      });
    }
    if (st.next) {
      const rows = wrap(sctx, st.next, maxW * 0.8);
      rows.slice(0, 1).forEach((row) => {
        sctx.globalAlpha = sideAlpha * 0.5;
        sctx.fillStyle = "rgba(0,0,0,.7)";
        sctx.fillText(row, (width * 0.5) * S + 1.2 * S, blockTop + basePx * 1.5 + 0.8 * S);
        sctx.globalAlpha = sideAlpha * 0.52;
        sctx.fillStyle = PAL.pale;
        sctx.fillText(row, (width * 0.5) * S, blockTop + basePx * 1.46);
      });
    }

    // ---- the current line, dissolving in and out of resolution
    const alpha = clamp(0.05 + 0.95 * Math.pow(res, 0.55), 0, 1);
    if (st.cur) {
      sctx.font = `400 ${basePx}px "Cormorant Garamond", Georgia, serif`;
      const rows = wrap(sctx, st.cur, maxW);
      const rowH = basePx * 1.18;
      const y0 = blockTop - ((rows.length - 1) * rowH) / 2;
      const jitter = (1 - res) * 3.4 + degrade * 2.6;
      const cx = (width * 0.5) * S;

      rows.forEach((row, ri) => {
        const cy = y0 + ri * rowH;
        // 1 · a dark, wide halo so the lettering survives the blown picture
        sctx.filter = `blur(${(6 + blurPx * 1.6).toFixed(2)}px)`;
        sctx.globalAlpha = alpha * 0.62;
        sctx.fillStyle = "rgba(0,0,0,.92)";
        sctx.fillText(row, cx, cy);
        // 2 · chromatic ghosts
        sctx.filter = `blur(${(blurPx * 0.9).toFixed(2)}px)`;
        sctx.globalAlpha = alpha * 0.4;
        sctx.fillStyle = PAL.ghostB;
        sctx.fillText(row, cx - 3.4 * S, cy);
        sctx.fillStyle = PAL.ghostA;
        sctx.fillText(row, cx + 2.8 * S, cy + 0.5 * S);
        // 3 · hard shadow, 4 · the pale lettering, 5 · a tight milky core
        sctx.filter = `blur(${Math.min(5, blurPx * 0.7).toFixed(2)}px)`;
        stampLine(row, cx + 1.8 * S, cy + 2.4 * S, jitter * 0.5, "rgba(0,0,0,.9)", alpha * 0.9);
        sctx.filter = `blur(${blurPx.toFixed(2)}px)`;
        stampLine(row, cx, cy, jitter, PAL.pale, alpha);
        sctx.filter = `blur(${Math.max(0, blurPx * 0.34).toFixed(2)}px)`;
        stampLine(row, cx, cy, jitter * 0.35, PAL.milky, alpha * 0.85);
      });
      sctx.filter = "none";
    } else {
      sctx.filter = "none";
    }
    sctx.globalAlpha = 1;
    sctx.letterSpacing = "0px";
  }

  /* --------------------------------------------------------------- pointer */

  const pointer = makePointer(root, {
    onUp: (st, e, moved) => {
      if (moved > 9) return;
      const tgt = e?.target;
      if (tgt && tgt.closest && tgt.closest(".vhs-hit")) {
        const ls = lyricState(nowT);
        controls.seek?.(Math.max(0, ls.a + 0.05));
        return;
      }
      burst();
    },
  });
  scope.add(() => pointer.dispose());

  let nowT = 0;
  let burstAt = -9;
  let burstSeed = 1;
  let scrub = 0; // tape slip, in CSS px
  let dragVX = 0; // horizontal hand speed, px/frame
  let lastSeek = -9;
  let seekStarted = -9;
  let seeking = false;
  let hold = 0; // 0..1 — the moment of clarity
  let lastHoverMove = -9;
  let dragging = false;

  function burst() {
    burstAt = nowT;
    burstSeed = Math.random() * 1000;
    for (let i = 0; i < 26; i++) {
      noiseBits.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.94,
        w: 8 + Math.random() * 150,
        h: 1.5 + Math.random() * 13,
        vx: (Math.random() - 0.5) * 130,
        vy: (Math.random() - 0.5) * 26,
        life: 0.28 + Math.random() * 0.62,
        age: 0,
        seed: Math.random() * 10,
      });
    }
  }

  const noiseBits = [];

  // drag → scrub. The tape physically slips and seeks, always through controls.
  root.addEventListener("pointerdown", () => {
    dragging = true;
    root.classList.add("dragging");
  });
  window.addEventListener("pointerup", () => {
    dragging = false;
    root.classList.remove("dragging");
  });

  root.addEventListener("pointermove", (e) => {
    dragVX = dragVX * 0.4 + e.movementX * 0.6;
    if (!dragging) return;
    scrub = clamp(scrub + e.movementX * 1.15, -width * 0.5, width * 0.5);
    const wall = performance.now() / 1000;
    if (wall - lastSeek > 0.09) {
      lastSeek = wall;
      seeking = true;
      seekStarted = wall;
      controls.seek?.(clamp(nowT + (e.movementX / Math.max(1, width)) * TRACK_DUR * 0.9, 0, TRACK_DUR - 0.6));
    }
  });

  /* ------------------------------------------------------------------ draw */

  const tracker = makeBeatTracker(4);
  const bands = [
    { y: 0.22, w: 0.035, amp: 0, speed: 0.14, dir: 1 },
    { y: 0.61, w: 0.05, amp: 0, speed: 0.083, dir: -1 },
    { y: 0.9, w: 0.018, amp: 0, speed: 0.2, dir: 1 },
  ];
  const dust = Array.from({ length: 54 }, (_, i) => ({
    x: seeded(i * 3.7 + 1),
    y: seeded(i * 7.1 + 2),
    s: 0.6 + seeded(i * 5.3 + 3) * 2.2,
    rate: 0.05 + seeded(i * 2.1 + 4) * 0.18,
    ph: seeded(i * 11.3 + 5),
  }));
  const scratches = Array.from({ length: 3 }, (_, i) => ({
    x: 0.14 + seeded(i * 9.1) * 0.72,
    drift: (seeded(i * 4.3) - 0.5) * 0.006,
    alpha: 0.05 + seeded(i * 6.7) * 0.06,
  }));

  function offsetFor(yn, t, amt, bandsLit) {
    let o = Math.sin(yn * 9.1 + t * 1.35) * 1.1 + Math.sin(yn * 27.3 - t * 0.83) * 0.5;
    o *= amt;
    for (const b of bandsLit) {
      const d = yn - b.y;
      o += Math.exp(-(d * d) / (b.w * b.w)) * b.amp;
    }
    // head-switching tear at the very bottom of the frame
    if (yn > 0.955) o += (yn - 0.955) * 46 * amt;
    return o;
  }

  function paint(t, snd, degrade) {
    // ---------------------------------------------------------- 1. the signal
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalCompositeOperation = "source-over";
    sctx.globalAlpha = 1;
    sctx.clearRect(0, 0, SW, SH);

    const z = 1 + 0.014 * Math.sin(t * 0.11) + snd.low * 0.008;
    const lw = SW + PAD * 2;
    const lh = SH + PAD * 2;
    const panX = Math.sin(t * 0.061) * 9 + scrub * 0.05;
    const panY = Math.cos(t * 0.043) * 7 - snd.low * 2.4;
    const dx = -PAD + panX - (lw * (z - 1)) / 2;
    const dy = -PAD + panY - (lh * (z - 1)) / 2;
    const dw = lw * z;
    const dh = lh * z;

    if (layers.base) {
      sctx.drawImage(layers.base, dx, dy, dw, dh);
      const fringe = (1.6 + degrade * 2.4) * (1 - hold * 0.85);
      sctx.globalCompositeOperation = "screen";
      sctx.globalAlpha = 0.34 * (1 - hold * 0.5);
      sctx.drawImage(layers.ghostA, dx + fringe, dy, dw, dh);
      sctx.globalAlpha = 0.28 * (1 - hold * 0.5);
      sctx.drawImage(layers.ghostB, dx - fringe, dy + 0.6, dw, dh);
      sctx.globalCompositeOperation = "source-over";
      sctx.globalAlpha = 1;
      // the second field of the interlace, a few pixels late
      sctx.globalCompositeOperation = "lighter";
      sctx.globalAlpha = 0.06;
      sctx.drawImage(layers.base, dx, dy + 3.2, dw, dh);
      sctx.globalCompositeOperation = "source-over";
      sctx.globalAlpha = 1;
    }

    // soft black band behind the lettering, like a burnt-in subtitle strip
    const band = sctx.createLinearGradient(0, SH * 0.28, 0, SH * 0.74);
    band.addColorStop(0, "rgba(0,0,0,0)");
    band.addColorStop(0.4, "rgba(0,0,0,.46)");
    band.addColorStop(0.62, "rgba(0,0,0,.46)");
    band.addColorStop(1, "rgba(0,0,0,0)");
    sctx.fillStyle = band;
    sctx.fillRect(0, SH * 0.28, SW, SH * 0.46);

    drawLyric(t, snd, degrade);

    // burnt-in camcorder OSD: running tape counter + the tape's date
    sctx.filter = "none";
    sctx.textAlign = "right";
    sctx.textBaseline = "alphabetic";
    const osd = 11 * S;
    sctx.font = `700 ${osd}px "JetBrains Mono", ui-monospace, monospace`;
    const stampX = SW - 16 * S;
    let stampY = SH * 0.79;
    sctx.globalAlpha = 0.72;
    sctx.fillStyle = "rgba(0,0,0,.55)";
    sctx.fillText("11 · 05 · 05", stampX + 1.1, stampY + 1.1);
    sctx.fillStyle = PAL.pale;
    sctx.fillText("11 · 05 · 05", stampX, stampY);
    stampY += osd * 1.25;
    sctx.fillStyle = "rgba(0,0,0,.55)";
    sctx.fillText("SP  a.m. 3:41", stampX + 1.1, stampY + 1.1);
    sctx.fillStyle = PAL.pale;
    sctx.fillText("SP  a.m. 3:41", stampX, stampY);
    sctx.globalAlpha = 1;

    // ------------------------------------------------- 2. blow it up as tape
    fitCanvas(canvas, width, height, ratio);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = PAL.ground;
    ctx.fillRect(0, 0, width, height);

    const amt = 1 + Math.min(3.2, Math.abs(dragVX) * 0.06) * (1 - hold * 0.9);
    // vertical hold slip: every so often the picture drops a few lines
    const slipPh = (t + 4.2) % 21.5;
    const slip = slipPh < 0.34 ? Math.sin((slipPh / 0.34) * Math.PI) : 0;
    const rollY = slip * height * 0.026 + Math.min(5, Math.abs(dragVX) * 0.1) * (1 - hold);
    const sliceH = Math.max(7, Math.round(height / 62));
    for (let y = 0; y < height; y += sliceH) {
      const hh = Math.min(sliceH, height - y);
      const yn = (y + hh * 0.5) / height;
      const o = offsetFor(yn, t, amt, bands) * (1 - hold * 0.88);
      ctx.drawImage(signal, 0, y * S, SW, hh * S, o, y + rollY, width, hh + 0.6);
    }
    if (rollY > 0.6) {
      ctx.fillStyle = "rgba(0,0,0,.92)";
      ctx.fillRect(0, 0, width, rollY - 0.6);
      ctx.save();
      ctx.globalAlpha = 0.5;
      for (let x = 0; x < width; x += 7) {
        if (seeded(x * 0.21 + Math.floor(t * 30)) > 0.55) {
          ctx.fillStyle = seeded(x * 0.9 + t) > 0.5 ? PAL.pale : "rgba(0,0,0,.8)";
          ctx.fillRect(x, rollY - 0.6 - 3, 7, 3);
        }
      }
      ctx.restore();
    }

    // halation: screen the signal back over itself for blown highlights
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.13 + snd.rms * 0.12;
    ctx.drawImage(signal, 0, 0, SW, SH, 0, 0, width, height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    // -------------------------------------------------------- 3. tape damage
    const noise = (1 - hold * 0.72) * (0.55 + snd.high * 0.5);

    // rolling tracking bands: a bright smear and a torn line
    for (const b of bands) {
      const by = b.y * height;
      const bw = b.w * height;
      const intensity = clamp(b.amp / 26, 0, 1) * noise;
      const gg = ctx.createLinearGradient(0, by - bw, 0, by + bw);
      gg.addColorStop(0, "rgba(255,255,255,0)");
      gg.addColorStop(0.5, hexToRgba(PAL.pale, 0.1 + intensity * 0.3));
      gg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gg;
      ctx.fillRect(-40, by - bw, width + 80, bw * 2);
      ctx.fillStyle = hexToRgba(PAL.pale, 0.12 + intensity * 0.42);
      ctx.fillRect(-40, by - 1, width + 80, 1.4);
    }

    // head switching noise strip along the bottom edge
    const hsH = height * 0.021;
    ctx.save();
    ctx.globalAlpha = 0.5 * (1 - hold * 0.6);
    for (let x = 0; x < width; x += 9) {
      if (seeded(x * 0.13 + Math.floor(t * 22) * 7.7) > 0.62) {
        ctx.fillStyle = seeded(x * 0.7 + t) > 0.5 ? PAL.pale : "rgba(0,0,0,.7)";
        ctx.fillRect(x, height - hsH, 9, hsH);
      }
    }
    ctx.restore();

    // dust, dropouts, scratches
    ctx.save();
    for (const d of dust) {
      const ph = (t * d.rate + d.ph) % 1;
      if (ph > 0.055) continue;
      const a = Math.sin((ph / 0.055) * Math.PI) * 0.55 * (1 - hold * 0.6);
      ctx.globalAlpha = a;
      ctx.fillStyle = PAL.milky;
      ctx.fillRect(d.x * width, (d.y + Math.sin(t * 0.3 + d.ph * 9) * 0.004) * height, d.s * (0.6 + noise), d.s * 0.7);
    }
    for (const s of scratches) {
      const sx = ((s.x + t * s.drift) % 1) * width;
      ctx.globalAlpha = s.alpha * (0.55 + snd.high * 0.8);
      ctx.fillStyle = PAL.pale;
      ctx.fillRect(sx, height * 0.04, 1, height * 0.9);
    }
    ctx.globalAlpha = 1;

    // click burst: torn, flickering tape noise
    for (let i = noiseBits.length - 1; i >= 0; i--) {
      const b = noiseBits[i];
      b.age += 1 / 60;
      if (b.age > b.life) {
        noiseBits.splice(i, 1);
        continue;
      }
      b.x += b.vx * (1 / 60);
      b.y += b.vy * (1 / 60);
      const a = clamp(1 - b.age / b.life, 0, 1);
      ctx.globalAlpha = a * 0.8;
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = k === 0 ? PAL.pale : k === 1 ? PAL.accent : PAL.ground;
        ctx.fillRect(b.x + k * 3.5, b.y + (seeded(b.seed + k + b.age * 9) - 0.5) * 4, b.w * (0.6 + k * 0.18), b.h * (0.5 + k * 0.2));
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // dropouts flashing right after a click
    const sinceBurst = t - burstAt;
    if (sinceBurst >= 0 && sinceBurst < 0.55) {
      const a = 1 - sinceBurst / 0.55;
      ctx.globalAlpha = a * 0.75;
      for (let i = 0; i < 5; i++) {
        const y = seeded(burstSeed + i * 3.3) * height;
        const hh = 1 + seeded(burstSeed + i * 7.1) * 5;
        ctx.fillStyle = i % 2 ? PAL.pale : PAL.ground;
        ctx.fillRect(seeded(burstSeed + i) * width * 0.5, y, width * (0.3 + seeded(burstSeed + i) * 0.7), hh);
      }
      ctx.fillStyle = hexToRgba(PAL.pale, a * 0.14);
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    // scanlines + interlace + grain
    if (scanPat) {
      ctx.save();
      ctx.globalAlpha = 0.44 * (1 - hold * 0.45);
      ctx.fillStyle = scanPat;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    if (grainPat) {
      ctx.save();
      ctx.globalAlpha = 0.2 + snd.high * 0.1;
      const ox = Math.floor((t * 71) % 160);
      const oy = Math.floor((t * 53) % 160);
      ctx.translate(-ox, -oy);
      ctx.fillStyle = grainPat;
      ctx.fillRect(0, 0, width + 160, height + 160);
      ctx.restore();
    }

    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, width, height);
  }

  /* ------------------------------------------------------------------ clock */

  let lastTc = "";
  let lastMode = "";
  let lastHoldClass = false;

  function paintChrome(t, dur, snd) {
    const tc = `0:${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    if (tc !== lastTc) {
      lastTc = tc;
      tcEl.textContent = tc;
    }
    const playing = controls.isPlaying ? controls.isPlaying() !== false : true;
    const mode = `${seeking ? "◂◂ SCRUB" : playing ? "▷ PLAY" : "❙❙ PAUSE"} · ${dur > 0 ? Math.round(t / dur * 100) : 0}%`;
    if (mode !== lastMode) {
      lastMode = mode;
      modeEl.textContent = mode;
    }
    const on = hold > 0.55;
    if (on !== lastHoldClass) {
      lastHoldClass = on;
      holdEl.classList.toggle("on", on);
    }
  }

  return {
    onClockStatus(label2, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = Math.max(1, nw);
      height = Math.max(1, nh);
      ratio = ndpr || ratio;
      buildSignal();
      buildPatterns();
      fitCanvas(canvas, width, height, ratio);
    },
    draw(dt, t, snd, dur) {
      nowT = t;
      pointer.update(dt);
      const trk = tracker.step(dt, t, snd);

      // hand speed decays; the tape slip springs back
      dragVX *= 0.86;
      scrub *= Math.exp(-dt * 3.4);
      seeking = seeking && performance.now() / 1000 - seekStarted < 0.35;

      // how hard the tape is being made to work right now
      const motion = Math.min(1.6, Math.abs(dragVX) / 26);
      const kickDeg = trk.kickHit ? 1 : snd.kick * 0.35;
      let degrade = clamp(motion * 0.7 + kickDeg * 0.34 * (1 - hold * 0.7), 0, 1.4);

      // hover + stillness = the moment of clarity
      const still = pointer.state.inside && !dragging && nowT - lastHoverMove > 0.34;
      if (pointer.state.inside && nowT - lastHoverMove > 0.34) hold += (1 - hold) * clamp(dt * 2.0, 0, 1);
      else hold += (0 - hold) * clamp(dt * 4.4, 0, 1);
      if (still) degrade *= 1 - hold * 0.8;

      // tracking bands roll through the frame, faster when the tape is abused
      for (const b of bands) {
        b.y += b.speed * b.dir * dt * (0.35 + motion * 1.9 + kickDeg * 0.5);
        if (b.y > 1.1) b.y -= 1.2;
        if (b.y < -0.1) b.y += 1.2;
        const target = (trk.kickHit ? 16 : 3) + snd.low * 9 + motion * 26;
        b.amp += (target - b.amp) * clamp(dt * 7, 0, 1);
        b.amp *= 1 - hold * 0.9;
      }
      if (trk.kickHit && Math.random() > 0.55) {
        bands[Math.floor(Math.random() * bands.length)].y = Math.random() * 0.6;
      }

      paint(t, snd, degrade);
      paintChrome(t, dur, snd);
      transport.update(t, dur);
      lastHoverMove = pointer.state.inside && Math.abs(pointer.state.vx) + Math.abs(pointer.state.vy) > 2.5 ? nowT : lastHoverMove;
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
