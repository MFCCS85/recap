// Album World: Kanye West — "BULLY (DELUXE)" (2026)
// Ranks  #64 PUNCH DRUNK (108 s · 171 BPM · first cue 3.45 s)
//        #75 MAMA'S FAVORITE (feat. Nine Vicious) (154 s · 92 BPM · first cue 1.56 s)
//
// Cover 064.jpg / 075.jpg is a single bone-and-ink xerox halftone SCREAMER — a laughing
// kid's face behind chrome grills, blown to pure black and paper white. So the stage is
// one 16:9 screen print pasted to a wall: rigid grid, hard dot screen, photocopy toner,
// crop + registration marks, a printer's colour bar, and ONE screaming accent — safety
// orange — slammed on bone over jet black. Nothing rounded, nothing soft, nothing CSS.
//
// TYPE — "POSTER WALL". The current lyric line is set in enormous condensed caps (Anton)
// as a wall of pasted ransom-note slabs: bone cut-outs with a printed keyline, ink
// knock-outs, the odd accent slab. Type is not drawn straight to screen — it is rendered
// to its own PRINT PLATE (ink spread, photocopy toner knock-out) with a separate accent
// plate blitted behind it at a beat-pulsed offset, so every line carries real
// misregistration. Long lines re-stack and re-fit automatically (up to 4 rows).
//
// INTERACTION  drag = tears a horizontal slice of the sheet and leaves the tear behind
//              (5 tears deep, cumulative shear) · hover a word = it inks in accent and
//              stamps a registration target on it · click = punches a hole clean through
//              the paper (with a press flash and paper flakes).

import { clamp, makeBeatTracker, seeded } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, grainTile } from "./album_kit.js";
import { wireTransport, cleanCues, activeCueIndex } from "./world_kit.js";

const STYLE_ID = "style-view-kanye-poster-wall";
const BONE = "#E7E2D4";
const BONE_HI = "#F3EFE2";
const INK = "#111110";
const INK_2 = "#3A3833";
const ACCENT = "#F53D0B";
const GREY = "#8D8779";

const F_DISPLAY = '"Anton", "Arial Narrow", Impact, sans-serif';
const F_CAPS = '"Bebas Neue", "Oswald", sans-serif';
const F_MONO = '"JetBrains Mono", ui-monospace, monospace';

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .kw-world { position:absolute; inset:0; overflow:hidden; background:${BONE};
      color:${INK}; user-select:none; cursor:crosshair;
      font-family:${F_MONO}; }
    .kw-cv { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:1; }

    /* the whole song, printed as an index column you can click to seek */
    .kw-col { position:absolute; z-index:6; overflow:hidden; pointer-events:auto; }
    .kw-col-in { will-change:transform; transition:transform .3s cubic-bezier(.2,.9,.2,1); }
    .kw-il { display:flex; gap:7px; align-items:baseline; cursor:pointer;
      font-family:${F_MONO}; font-size:9.5px; line-height:15px; letter-spacing:.045em;
      text-transform:uppercase; color:rgba(17,17,16,.34); white-space:nowrap; }
    .kw-il b { font-weight:400; font-size:8px; color:rgba(17,17,16,.22); flex:0 0 auto;
      font-variant-numeric:tabular-nums; }
    .kw-il span { overflow:hidden; text-overflow:ellipsis; }
    .kw-il:hover { color:${INK}; }
    .kw-il.past { color:rgba(17,17,16,.5); }
    .kw-il.now { color:${ACCENT}; font-weight:700; }
    .kw-il.now b { color:${ACCENT}; }

    /* brutalist dock: a printed black strip, hard edges only */
    .kw-dock { position:absolute; left:0; right:0; bottom:0; height:56px; z-index:9;
      display:flex; align-items:center; gap:14px; padding:0 16px;
      background:${INK}; color:${BONE}; font-family:${F_MONO};
      font-size:9.5px; letter-spacing:.14em; text-transform:uppercase; pointer-events:auto; }
    .kw-btn { appearance:none; border:none; background:transparent; color:${BONE};
      font:inherit; letter-spacing:inherit; text-transform:inherit; padding:5px 7px;
      cursor:pointer; }
    .kw-btn:hover { color:${ACCENT}; }
    .kw-btn.kw-primary { background:${ACCENT}; color:${INK}; font-weight:700; padding:5px 13px; }
    .kw-btn.kw-primary:hover { background:${BONE}; color:${INK}; }
    .kw-graph { display:block; width:100%; height:16px; }
    .kw-rail { position:relative; height:3px; background:rgba(231,226,212,.24); cursor:pointer; }
    .kw-rail i { position:absolute; left:0; top:0; height:100%; width:0%; background:${ACCENT}; }
    .kw-rail u { position:absolute; top:50%; left:0%; width:7px; height:7px; background:${BONE};
      transform:translate(-50%,-50%); }
    .kw-time { color:rgba(231,226,212,.7); font-variant-numeric:tabular-nums; }
    .kw-vol { -webkit-appearance:none; appearance:none; width:56px; height:3px;
      background:rgba(231,226,212,.3); cursor:pointer; }
    .kw-vol::-webkit-slider-thumb { -webkit-appearance:none; appearance:none;
      width:7px; height:11px; background:${ACCENT}; }
  `
  );
}

const el = (tag, cls) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  return n;
};
const layer = (w, h, dpr) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.floor(w * dpr));
  c.height = Math.max(1, Math.floor(h * dpr));
  const ctx = c.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { cv: c, ctx };
};

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = el("div", "kw-world");
  const cv = el("canvas", "kw-cv");
  root.appendChild(cv);

  /* index column (DOM → clickable seek) */
  const col = el("div", "kw-col");
  const colIn = el("div", "kw-col-in");
  col.appendChild(colIn);
  root.appendChild(col);

  /* dock */
  const ytHref = controls.ytUrl?.(track, song) || "#";
  const dock = el("div", "kw-dock");
  dock.innerHTML = `
    <button type="button" class="kw-btn" data-act="close">← wall</button>
    <button type="button" class="kw-btn" data-act="prev">◀◀</button>
    <button type="button" class="kw-btn kw-primary" data-act="play">pause</button>
    <button type="button" class="kw-btn" data-act="next">▶▶</button>
    <span class="kw-time" data-role="time">0:00 / 0:00</span>
    <div style="flex:1;display:flex;flex-direction:column;gap:4px;min-width:80px">
      <div data-role="seek-area" style="cursor:pointer"><canvas class="kw-graph" data-role="graph"></canvas></div>
      <div class="kw-rail" data-role="rail"><i data-role="fill"></i><u data-role="knob"></u></div>
    </div>
    <a href="${ytHref}" target="_blank" rel="noopener" class="kw-btn"
      style="text-decoration:none">yt ↗</a>
    <button type="button" class="kw-btn" data-act="clock">audio: yt</button>
    <input class="kw-vol" type="range" min="0" max="100" data-role="vol"
      value="${controls.getVolume?.() ?? 80}">
  `;
  root.appendChild(dock);
  world.appendChild(root);

  const transport = wireTransport(dock, controls, { pause: "pause", play: "play", yt: "audio: yt", visual: "audio: visual" });
  const clockBtn = dock.querySelector('[data-act="clock"]');

  const ctx = cv.getContext("2d");
  let W = Math.max(320, w);
  let H = Math.max(240, h);
  let RATIO = dpr || 1;

  /* ------------------------------------------------------------- cue data */
  const cues = track.lyricsMode === "synced" ? cleanCues(track.lyrics || []) : [];
  const plain = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];
  const hasCues = cues.filter((c) => c.text).length > 1;
  const cueIndexAt = (t) =>
    hasCues ? activeCueIndex(cues, t) : plain.length ? Math.min(plain.length - 1, Math.floor((t / Math.max(1, track.duration || 180)) * plain.length)) : -1;
  const textAt = (i) => (i < 0 ? "" : (hasCues ? cues[i].text : plain[i]) || "");
  const cueTimeAt = (i) => (hasCues && cues[i] ? cues[i].t : 0);

  const indexLines = [];
  (hasCues ? cues : plain).forEach((c, i) => {
    const row = el("div", "kw-il");
    const num = el("b");
    num.textContent = String(i + 1).padStart(2, "0");
    const span = el("span");
    span.textContent = (c.text || "♪").toUpperCase();
    row.append(num, span);
    row.addEventListener("click", () => controls.seek?.(cueTimeAt(i)));
    colIn.appendChild(row);
    indexLines.push(row);
  });
  if (!indexLines.length) {
    const row = el("div", "kw-il");
    row.innerHTML = `<b>—</b><span>instrumental · poster only</span>`;
    colIn.appendChild(row);
  }

  /* --------------------------------------------------------------- layout */
  let L = {};
  function computeLayout() {
    const gutter = 12;
    const top = 46;
    const dockH = 56;
    const colW = Math.round(clamp(W * 0.252, 260, 340));
    const colX = W - colW - 26;
    const portrait = Math.round(Math.min(colW, Math.max(170, H * 0.44)));
    const blockY0 = Math.round(clamp(H * 0.245, 148, 210));
    const blockH = Math.max(150, H - dockH - 132 - blockY0);
    L = {
      gutter,
      top,
      dockH,
      x0: 26,
      blockX: 26,
      blockY0,
      blockH,
      blockW: colX - 26 - 22,
      // right hand poster column
      colX,
      colW,
      portraitX: colX + Math.round((colW - portrait) / 2),
      portraitY: top + 16,
      portrait,
      captionY: top + 16 + portrait + 16,
      swatchY: top + 16 + portrait + 36,
      indexY: top + 16 + portrait + 58,
      indexH: 0,
      labelY: H - dockH - 26,
      ghostPrevY: blockY0 - 14,
      ghostNextY: blockY0 + blockH + 22,
      meterY: H - dockH - 44,
      progY: H - dockH - 26,
      teleY: H - dockH - 10,
      maxSize: Math.round(clamp(blockH * 0.5, 44, 168)),
    };
    L.indexH = Math.max(70, L.labelY - 12 - L.indexY);
    col.style.left = `${colX}px`;
    col.style.top = `${L.indexY}px`;
    col.style.width = `${colW}px`;
    col.style.height = `${L.indexH}px`;
  }

  /* --------------------------------------------------------------- layers */
  const bgLayer = layer(W, H, RATIO);
  const typeLayer = layer(W, H, RATIO);
  const accLayer = layer(W, H, RATIO);

  let blocks = [];
  let hoverIdx = -1;
  let curIdx = -2;
  let curText = "";
  let fontsReady = false;

  /* --------------------------------------------------- halftone of sleeve */
  function paintPortrait(c, x, y, size) {
    c.save();
    // accent misregistration plate, pasted off-square
    c.fillStyle = ACCENT;
    c.fillRect(x + 9, y + 7, size, size);
    // paper deckle behind the plate
    c.fillStyle = INK;
    c.fillRect(x, y, size, size);

    const dots = 74;
    const step = size / dots;
    let lum = null;
    if (coverImg) {
      try {
        const small = document.createElement("canvas");
        small.width = dots;
        small.height = dots;
        const sc = small.getContext("2d");
        sc.drawImage(coverImg, 0, 0, dots, dots);
        const data = sc.getImageData(0, 0, dots, dots).data;
        lum = new Float32Array(dots * dots);
        for (let i = 0; i < dots * dots; i++) {
          lum[i] = (data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11) / 255;
        }
      } catch {
        lum = null;
      }
    }
    c.globalAlpha = 1;
    c.fillStyle = BONE_HI;
    for (let gy = 0; gy < dots; gy++) {
      for (let gx = 0; gx < dots; gx++) {
        let v;
        if (lum) v = 1 - lum[gy * dots + gx];
        else {
          const dx = gx / dots - 0.5;
          const dy = gy / dots - 0.5;
          v = clamp(0.92 - Math.hypot(dx, dy) * 1.25, 0, 1);
        }
        const r = Math.pow(v, 0.92) * step * 0.74;
        if (r < 0.22) continue;
        c.beginPath();
        c.arc(x + gx * step + step / 2, y + gy * step + step / 2, r, 0, Math.PI * 2);
        c.fill();
      }
    }
    // printed white keyline + crop ticks around the plate
    c.strokeStyle = BONE_HI;
    c.lineWidth = 2;
    c.strokeRect(x + 1, y + 1, size - 2, size - 2);
    c.restore();
  }

  /* -------------------------------------------------------------- bg plate */
  function buildBg() {
    const g = bgLayer.ctx;
    g.setTransform(RATIO, 0, 0, RATIO, 0, 0);
    g.clearRect(0, 0, W, H);

    // bone ground + paper tooth
    g.fillStyle = BONE;
    g.fillRect(0, 0, W, H);

    // 12-column / 8-row print grid
    g.strokeStyle = "rgba(17,17,16,.075)";
    g.lineWidth = 1;
    for (let i = 0; i <= 12; i++) {
      const x = Math.round(26 + (i / 12) * (W - 52));
      g.beginPath();
      g.moveTo(x, L.top);
      g.lineTo(x, H - L.dockH);
      g.stroke();
    }
    for (let j = 1; j < 8; j++) {
      const y = Math.round(L.top + (j / 8) * (H - L.top - L.dockH));
      g.beginPath();
      g.moveTo(26, y);
      g.lineTo(W - 26, y);
      g.stroke();
    }

    // halftone spine down the left edge (a printed dot gutter)
    g.fillStyle = INK;
    for (let y = L.top + 4; y < H - L.dockH; y += 9) {
      const r = 0.7 + seeded(y * 0.71) * 1.9;
      g.beginPath();
      g.arc(6, y, r, 0, Math.PI * 2);
      g.fill();
    }

    // ---- masthead ------------------------------------------------------
    g.fillStyle = INK;
    g.fillRect(0, 0, W, L.top);
    g.fillStyle = BONE;
    g.font = `15px ${F_CAPS}`;
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
    g.fillText("K A N Y E   W E S T", 20, 29);
    g.font = `9px ${F_MONO}`;
    g.fillStyle = "rgba(231,226,212,.62)";
    g.fillText("BULLY (DELUXE) · 2026 · POSTER WALL", 214, 28);
    // rank plate
    const rpW = 92;
    g.fillStyle = ACCENT;
    g.fillRect(W - 20 - rpW, 12, rpW, 22);
    g.fillStyle = INK;
    g.font = `700 11px ${F_MONO}`;
    g.textAlign = "center";
    g.fillText(`Nº ${String(song.rank).padStart(3, "0")}`, W - 20 - rpW / 2, 27);
    // bpm / runtime, right of centre
    g.textAlign = "right";
    g.fillStyle = "rgba(231,226,212,.72)";
    g.font = `9px ${F_MONO}`;
    g.fillText(`${track.bpm || 120} BPM · ${Math.floor(track.duration || 0)} S · ${song.scrobbles}×`, W - 20 - rpW - 16, 27);

    // ---- album wordmark, the poster's title ----------------------------
    g.textAlign = "left";
    g.fillStyle = INK;
    const titleSize = Math.round(clamp(L.blockW * 0.088, 40, 74));
    g.font = `${titleSize}px ${F_DISPLAY}`;
    const title = (track.album || song.album || "BULLY").toUpperCase();
    g.fillText(title, 24, L.top + 16 + titleSize * 0.82);
    const tw = g.measureText(title).width;
    g.fillStyle = ACCENT;
    g.fillRect(24, L.top + 18 + titleSize * 0.82, Math.min(tw, L.blockW * 0.72), 7);
    g.fillStyle = BONE_HI;
    g.font = `11px ${F_CAPS}`;
    g.fillText("SIDE A / TWO CUTS / NO SOFT EDGES", 26, L.top + 16 + titleSize * 0.82 + 24);

    // ---- right column: sleeve plate ------------------------------------
    paintPortrait(g, L.portraitX, L.portraitY, L.portrait);

    // pasted ink label overlapping the sleeve plate
    const lw = Math.round(L.colW * 0.62);
    g.fillStyle = INK;
    g.fillRect(L.colX, L.portraitY + L.portrait - 46, lw, 46);
    g.fillStyle = BONE;
    g.font = `9px ${F_MONO}`;
    g.textAlign = "left";
    g.fillText("TOP-100 · 2026", L.colX + 10, L.portraitY + L.portrait - 27);
    g.fillStyle = ACCENT;
    g.font = `700 13px ${F_CAPS}`;
    g.fillText("PUNCH-IN SHEET", L.colX + 10, L.portraitY + L.portrait - 10);

    // sleeve caption
    g.fillStyle = INK;
    g.font = `9px ${F_MONO}`;
    g.fillText(`${song.artist.toUpperCase()} — ${title}`, L.colX, L.captionY);
    g.fillStyle = "rgba(17,17,16,.45)";
    g.fillText(`${String(song.rank).padStart(3, "0")} / 100 · SCRIBBLED, TORN, PASTED`, L.colX, L.captionY + 13);

    // printer's colour bar
    const swat = [INK, BONE_HI, ACCENT, GREY, INK_2];
    for (let i = 0; i < swat.length; i++) {
      g.fillStyle = swat[i];
      const bw = Math.floor(L.colW / swat.length) - 4;
      g.fillRect(L.colX + i * (bw + 4), L.swatchY, bw, 9);
      g.strokeStyle = "rgba(17,17,16,.4)";
      g.lineWidth = 1;
      g.strokeRect(L.colX + i * (bw + 4) + 0.5, L.swatchY + 0.5, bw - 1, 8);
    }

    // index column head
    g.fillStyle = INK;
    g.fillRect(L.colX, L.indexY - 17, L.colW, 1);
    g.font = `700 9px ${F_MONO}`;
    g.fillStyle = ACCENT;
    g.fillText("THE WORDS, IN ORDER — TAP A LINE", L.colX, L.indexY - 5);

    // bottom ink label strip + crop marks
    g.fillStyle = INK;
    g.fillRect(L.colX, L.labelY - 6, L.colW, 22);
    g.fillStyle = BONE;
    g.font = `9px ${F_MONO}`;
    g.fillText(`${hasCues ? cues.filter((c) => c.text).length : plain.length} CUES · 12 IN · 1 OF 1`, L.colX + 9, L.labelY + 9);

    // registration targets in the negative margins
    const target = (x, y) => {
      g.strokeStyle = ACCENT;
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(x, y, 9, 0, Math.PI * 2);
      g.moveTo(x - 15, y);
      g.lineTo(x + 15, y);
      g.moveTo(x, y - 15);
      g.lineTo(x, y + 15);
      g.stroke();
    };
    target(W - 16, L.top + 12);
    target(W - 16, H - L.dockH - 12);

    // crop marks on the four poster corners
    g.strokeStyle = "rgba(17,17,16,.55)";
    g.lineWidth = 1.5;
    const crop = (x, y, sx, sy) => {
      g.beginPath();
      g.moveTo(x + sx * 18, y);
      g.lineTo(x, y);
      g.lineTo(x, y + sy * 18);
      g.stroke();
    };
    crop(4, L.top + 3, 1, 1);
    crop(W - 4, L.top + 3, -1, 1);
    crop(4, H - L.dockH - 3, 1, -1);
    crop(W - 4, H - L.dockH - 3, -1, -1);

    // photocopy toner streaks (hard, not soft)
    for (let i = 0; i < 22; i++) {
      const y = L.top + seeded(i * 3.7 + 1) * (H - L.top - L.dockH);
      const x = seeded(i * 8.1 + 2) * W;
      const len = 40 + seeded(i * 5.3 + 3) * (W * 0.42);
      g.fillStyle = `rgba(17,17,16,${0.03 + seeded(i * 2.2) * 0.05})`;
      g.fillRect(x, y, len, 1 + Math.round(seeded(i * 9.4) * 2));
    }
    // baked paper tooth
    const tile = grainTile(128, 26);
    const pat = g.createPattern(tile, "repeat");
    if (pat) {
      g.save();
      g.globalAlpha = 0.16;
      g.fillStyle = pat;
      g.fillRect(0, 0, W, H);
      g.restore();
    }
  }

  /* ------------------------------------------------------------ type plate */
  function wrapRows(words, size, maxW, gapK) {
    const g = typeLayer.ctx;
    g.font = `${size}px ${F_DISPLAY}`;
    const padX = size * 0.17;
    const rows = [];
    let cur = [];
    let curW = 0;
    for (const wd of words) {
      const bw = g.measureText(wd).width + padX * 2;
      const gap = cur.length ? size * gapK : 0;
      if (cur.length && curW + gap + bw > maxW) {
        rows.push({ items: cur, w: curW });
        cur = [{ t: wd, w: bw }];
        curW = bw;
      } else {
        cur.push({ t: wd, w: bw });
        curW += gap + bw;
      }
    }
    if (cur.length) rows.push({ items: cur, w: curW });
    return rows;
  }

  function layoutText(text) {
    const words = text.toUpperCase().split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    const maxW = L.blockW;
    const padX = (s) => s * 0.17;
    const gapK = 0.15;
    const rowGapK = 0.13;
    let best = null;
    for (let s = L.maxSize; s >= 24; s -= 2) {
      const rows = wrapRows(words, s, maxW, gapK);
      const lh = s * 0.94;
      const totalH = rows.length * lh + (rows.length - 1) * s * rowGapK;
      if (rows.length <= 4 && totalH <= L.blockH) {
        best = { s, rows, lh, totalH, rowGap: s * rowGapK };
        break;
      }
    }
    if (!best) {
      const s = 24;
      const rows = wrapRows(words, s, maxW, gapK);
      best = { s, rows, lh: s * 0.94, totalH: rows.length * s * 0.94, rowGap: s * rowGapK };
    }
    const { s, rows, lh, totalH, rowGap } = best;
    const out = [];
    let y = L.blockY0 + Math.max(0, (L.blockH - totalH) / 2);
    rows.forEach((row, ri) => {
      const n = row.items.length;
      const extra = maxW - row.w;
      const isLast = ri === rows.length - 1;
      const gapAdd = n > 1 && !isLast ? clamp(extra / (n - 1), 0, s * 0.62) : 0;
      let x = L.blockX;
      row.items.forEach((item, ii) => {
        const jitter = (seeded(curIndexSeed * 7.3 + ri * 3.1 + ii * 1.7) - 0.5) * s * 0.05;
        const roll = seeded(curIndexSeed * 13.7 + ri * 5.3 + ii * 9.1);
        const kind = roll < 0.2 ? 1 : roll < 0.32 ? 2 : 0;
        out.push({
          x,
          y: y + jitter,
          w: item.w,
          h: lh,
          text: item.t,
          size: s,
          padX: padX(s),
          kind,
        });
        x += item.w + (n > 1 ? gapAdd : 0);
      });
      y += lh + rowGap;
    });
    return out;
  }

  let curIndexSeed = 0;

  function inkWord(c, b, color) {
    const s = b.size;
    c.fillStyle = color;
    c.font = `${s}px ${F_DISPLAY}`;
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    const tx = b.x + b.padX;
    const ty = b.y + (b.h + s * 0.72) / 2;
    // ink spread: four low-alpha ghosts, then the crisp impression
    c.globalAlpha = 0.3;
    c.fillText(b.text, tx - 0.6, ty);
    c.fillText(b.text, tx + 0.6, ty);
    c.fillText(b.text, tx, ty - 0.6);
    c.fillText(b.text, tx, ty + 0.6);
    c.globalAlpha = 1;
    c.fillText(b.text, tx, ty);
  }

  function drawBlocks(c, mode) {
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const hot = i === hoverIdx;
      let slab;
      let ink;
      if (mode) {
        slab = ACCENT;
        ink = ACCENT;
      } else if (hot) {
        slab = b.kind === 1 ? INK : BONE_HI;
        ink = ACCENT;
      } else if (b.kind === 1) {
        slab = INK;
        ink = BONE;
      } else if (b.kind === 2) {
        slab = ACCENT;
        ink = INK;
      } else {
        slab = BONE_HI;
        ink = INK;
      }
      c.fillStyle = slab;
      c.fillRect(b.x, b.y, b.w, b.h);
      if (!mode && !hot && b.kind === 0) {
        c.strokeStyle = "rgba(17,17,16,.5)";
        c.lineWidth = 1;
        c.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
      }
      if (!mode && b.kind === 0) {
        // printer's side tick on the block, like a trimmed edge
        c.fillStyle = "rgba(17,17,16,.3)";
        c.fillRect(b.x + 3, b.y + 2, 5, 1);
        c.fillRect(b.x + 3, b.y + b.h - 3, 5, 1);
      }
      inkWord(c, b, ink);
    }
  }

  function drawGhost(c, text, y, alpha) {
    if (!text) return;
    const g = c;
    g.save();
    g.font = `22px ${F_CAPS}`;
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
    let t = text.toUpperCase();
    const maxW = L.blockW;
    while (g.measureText(t).width > maxW && t.length > 4) t = t.slice(0, -2);
    if (t !== text.toUpperCase()) t += "…";
    g.fillStyle = `rgba(17,17,16,${alpha})`;
    g.fillText(t, L.blockX, y);
    g.restore();
  }

  function buildType() {
    const g = typeLayer.ctx;
    const a = accLayer.ctx;
    g.setTransform(RATIO, 0, 0, RATIO, 0, 0);
    a.setTransform(RATIO, 0, 0, RATIO, 0, 0);
    g.clearRect(0, 0, W, H);
    a.clearRect(0, 0, W, H);
    blocks = curText ? layoutText(curText) || [] : [];
    if (blocks.length) {
      drawBlocks(g, 0);
      drawBlocks(a, 1);
      // photocopy toner knock-out: the plate is eaten where the drum was dry
      const tile = grainTile(96, 90);
      const pat = g.createPattern(tile, "repeat");
      if (pat) {
        g.save();
        g.globalCompositeOperation = "destination-out";
        g.globalAlpha = 0.55;
        const ox = (curIndexSeed * 37) % 96;
        const oy = (curIndexSeed * 53) % 96;
        g.translate(-ox, -oy);
        g.fillStyle = pat;
        g.fillRect(0, 0, W + 96, H + 96);
        g.restore();
        a.save();
        a.globalCompositeOperation = "destination-out";
        a.globalAlpha = 0.4;
        a.translate(-ox, -oy);
        a.fillStyle = pat;
        a.fillRect(0, 0, W + 96, H + 96);
        a.restore();
      }
    }
    // ghost neighbours: printed small, they tear with the plate
    const gi = hasCues ? curIdx : -1;
    if (hasCues) {
      drawGhost(g, textAt(gi - 1), L.ghostPrevY, 0.32);
      drawGhost(g, textAt(gi + 1), L.ghostNextY, 0.42);
      drawGhost(a, textAt(gi - 1), L.ghostPrevY, 0.2);
      drawGhost(a, textAt(gi + 1), L.ghostNextY, 0.2);
    }
  }

  function refreshType(idx) {
    if (idx === curIdx) return;
    curIdx = idx;
    let seed = idx + 1;
    let text = "";
    if (idx >= 0) {
      for (let i = idx; i >= 0; i--) {
        const tx = (textAt(i) || "").trim();
        if (tx) {
          text = tx;
          seed = i + 1;
          break;
        }
      }
    }
    if (!text) {
      text = (song.title || "♪").trim();
      seed = 3;
    }
    curText = text;
    curIndexSeed = seed;
    buildType();
  }

  /* ---------------------------------------------------------------- tears */
  const MAX_TEARS = 5;
  const tears = []; // { y, off, seed }
  let drag = null;

  function bandList() {
    const sorted = tears.slice().sort((p, q) => p.y - q.y);
    const out = [];
    let prev = 0;
    let acc = 0;
    let drop = 0;
    for (const tr of sorted) {
      if (tr.y - prev < 8) continue;
      out.push({ y0: prev, y1: tr.y, dx: acc, dy: drop });
      acc = clamp(acc + tr.off, -110, 110);
      drop = Math.min(drop + 2, 9);
      prev = tr.y;
    }
    out.push({ y0: prev, y1: H, dx: acc, dy: drop });
    return out;
  }

  function bandAt(y) {
    const bands = bandList();
    for (const b of bands) if (y >= b.y0 && y < b.y1) return b;
    return bands[bands.length - 1];
  }

  /* ------------------------------------------------------------- overlays */
  const holes = [];
  const stamps = [];
  const flakes = [];
  let flashAt = -99;
  let clockT = 0;

  function punch(x, y) {
    holes.push({ x, y, r: 13 + Math.random() * 7, seed: Math.random() * 99, t0: clockT });
    if (holes.length > 7) holes.shift();
    flashAt = clockT;
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 260;
      flakes.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 60,
        w: 2 + Math.random() * 6,
        h: 2 + Math.random() * 5,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 9,
        age: 0,
        life: 0.5 + Math.random() * 0.5,
      });
    }
  }

  /* -------------------------------------------------------------- pointer */
  let px = -1;
  let py = -1;
  const onChrome = (e) => {
    const tgt = e?.target;
    return Boolean(tgt && tgt.closest && tgt.closest(".kw-dock, .kw-col"));
  };
  const pointer = makePointer(root, {
    onMove: (st, e) => {
      if (onChrome(e)) {
        px = -1;
        py = -1;
        updateHover();
        return;
      }
      px = st.x;
      py = st.y;
      updateHover();
    },
    onDown: (st, e) => {
      if (onChrome(e)) {
        drag = null;
        return;
      }
      px = st.x;
      py = st.y;
      drag = { x0: st.x, y0: st.y, y: st.y, tear: false };
    },
    onUp: (st, e, moved) => {
      if (onChrome(e)) {
        drag = null;
        return;
      }
      if (moved < 8) {
        punch(st.x, st.y);
      } else if (drag && drag.tear) {
        const off = clamp(st.x - drag.x0, -72, 72);
        if (Math.abs(off) > 4) {
          tears.push({ y: Math.round(drag.y), off, seed: Math.random() * 50 });
          while (tears.length > MAX_TEARS) tears.shift();
        }
      }
      drag = null;
    },
    onLeave: () => {
      px = -1;
      py = -1;
      drag = null;
      hoverIdx = -1;
      buildType();
    },
  });
  scope.add(() => pointer.dispose());

  function updateHover() {
    let hit = -1;
    if (px >= 0) {
      const bands = bandList();
      for (let i = 0; i < blocks.length && hit < 0; i++) {
        const b = blocks[i];
        for (const bd of bands) {
          const y0 = Math.max(b.y, bd.y0);
          const y1 = Math.min(b.y + b.h, bd.y1);
          if (y1 <= y0) continue;
          if (py >= y0 + bd.dy && py < y1 + bd.dy && px >= b.x + bd.dx && px <= b.x + b.w + bd.dx) {
            hit = i;
            break;
          }
        }
      }
    }
    if (hit !== hoverIdx) {
      hoverIdx = hit;
      buildType();
    }
  }

  /* ----------------------------------------------------------- main paint */
  const tracker = makeBeatTracker(4);
  let lastStampBeat = -1;

  function paintFrame(dt, t, snd) {
    const bands = bandList();
    const pulse = clamp(snd.kick * 0.85 + snd.beatPulse * 0.25, 0, 1);
    const mr = 1.4 + pulse * 7.5;
    const mrY = mr * 0.62;

    ctx.setTransform(RATIO, 0, 0, RATIO, 0, 0);
    // paper shows through every tear, and under every sheared edge
    ctx.fillStyle = BONE;
    ctx.fillRect(0, 0, W, H);

    // ---- plate stack, blitted band by band so tears are real ------------
    for (const bd of bands) {
      const h = bd.y1 - bd.y0;
      if (h <= 0) continue;
      const sy = Math.round(bd.y0 * RATIO);
      const sh = Math.round(h * RATIO);
      ctx.drawImage(bgLayer.cv, 0, sy, Math.round(W * RATIO), sh, bd.dx, bd.y0 + bd.dy, W, h);
      // accent plate between sheet and type = print misregistration
      ctx.drawImage(accLayer.cv, 0, sy, Math.round(W * RATIO), sh, bd.dx + mr, bd.y0 + bd.dy + mrY, W, h);
      ctx.drawImage(typeLayer.cv, 0, sy, Math.round(W * RATIO), sh, bd.dx, bd.y0 + bd.dy, W, h);
    }

    // ---- tear lines: lifted paper, hard edge, no soft shadow ------------
    const sorted = tears.slice().sort((p, q) => p.y - q.y);
    let acc = 0;
    let drop = 0;
    for (const tr of sorted) {
      const y = tr.y + drop;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(acc, y + 0.5);
      for (let x = 0; x <= W; x += 18) {
        const j = (seeded(tr.seed + x * 0.31) - 0.5) * 3.4;
        ctx.lineTo(acc + x, y + 0.5 + j);
      }
      ctx.lineTo(acc + W, y + 5.5);
      ctx.lineTo(acc, y + 5.5);
      ctx.closePath();
      ctx.fillStyle = BONE_HI;
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = "rgba(17,17,16,.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 18) {
        const j = (seeded(tr.seed + x * 0.31) - 0.5) * 3.4;
        if (x === 0) ctx.moveTo(acc + x, y + 5.5 + j);
        else ctx.lineTo(acc + x, y + 5.5 + j);
      }
      ctx.stroke();
      // printed shear delta in the margin
      ctx.fillStyle = ACCENT;
      ctx.font = `700 8px ${F_MONO}`;
      ctx.textAlign = "left";
      ctx.fillText(`Δ${Math.round(tr.off)}PX`, 16, y - 4);
      acc = clamp(acc + tr.off, -110, 110);
      drop = Math.min(drop + 2, 9);
    }
    // the live tear while dragging
    if (drag && drag.x0 && Math.abs(px - drag.x0) > 6) {
      const y = drag.y;
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
      ctx.fillStyle = ACCENT;
      ctx.font = `700 9px ${F_MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(`TORN +${Math.round(Math.abs(px - drag.x0))}PX`, W - 24, y - 6);
    }

    // ---- hovered word: registration target stamped on the sheet --------
    if (hoverIdx >= 0 && blocks[hoverIdx]) {
      const b = blocks[hoverIdx];
      const bd = bandAt(b.y + b.h / 2);
      const cx = b.x + bd.dx - 12;
      const cy = b.y + bd.dy - 2;
      ctx.save();
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.moveTo(cx - 16, cy);
      ctx.lineTo(cx + 16, cy);
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx, cy + 16);
      ctx.stroke();
      ctx.fillStyle = ACCENT;
      ctx.font = `700 8px ${F_MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(`REG ${String(hoverIdx + 1).padStart(2, "0")}`, cx - 20, cy + 3);
      ctx.restore();
    }

    // ---- punched holes (clean through the sheet) -----------------------
    for (const hl of holes) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(hl.x, hl.y, hl.r, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = BONE_HI;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hl.x, hl.y, hl.r + 3.5, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(245,61,11,.75)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // torn fibres at the rim
      ctx.strokeStyle = "rgba(243,239,226,.6)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 10; i++) {
        const a = seeded(hl.seed + i * 2.3) * Math.PI * 2;
        const r0 = hl.r - 1;
        const r1 = hl.r + 2 + seeded(hl.seed + i * 5.1) * 5;
        ctx.beginPath();
        ctx.moveTo(hl.x + Math.cos(a) * r0, hl.y + Math.sin(a) * r0);
        ctx.lineTo(hl.x + Math.cos(a) * r1, hl.y + Math.sin(a) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }

    // ---- paper flakes from the punch ----------------------------------
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.age += dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 760 * dt;
      f.rot += f.vr * dt;
      const a = clamp(1 - f.age / f.life, 0, 1);
      if (a <= 0) {
        flakes.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.fillStyle = i % 3 === 0 ? ACCENT : i % 3 === 1 ? BONE_HI : INK;
      ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
      ctx.restore();
    }

    // ---- press flash ---------------------------------------------------
    const fa = clamp(1 - (clockT - flashAt) / 0.16, 0, 1);
    if (fa > 0) {
      ctx.save();
      ctx.globalAlpha = fa * 0.3;
      ctx.fillStyle = ACCENT;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // ---- live press telemetry (bottom of the sheet) --------------------
    ctx.save();
    ctx.font = `9px ${F_MONO}`;
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(17,17,16,.7)";
    ctx.fillText(
      `SHEET 01 · BAR ${String((snd.beatIndex >> 2) + 1).padStart(3, "0")}.${((snd.beatIndex % 4) + 4) % 4 + 1} · ${track.bpm || 120} BPM · LO ${String(Math.round(snd.low * 99)).padStart(2, "0")} MD ${String(Math.round(snd.mid * 99)).padStart(2, "0")} HI ${String(Math.round(snd.high * 99)).padStart(2, "0")} · TEARS ${String(tears.length).padStart(2, "0")}`,
      L.blockX,
      L.teleY
    );
    // ink-level meter, 24 hard blocks
    const mw = 7;
    const mx0 = L.blockX;
    const my = L.meterY;
    const bands3 = [snd.low, snd.mid, snd.high];
    for (let i = 0; i < 24; i++) {
      const lvl = bands3[Math.min(2, Math.floor(i / 8))];
      const on = i % 8 < Math.round(lvl * 8);
      ctx.fillStyle = on ? (i % 8 === 7 ? ACCENT : INK) : "rgba(17,17,16,.16)";
      const bh = 4 + Math.round(lvl * 10);
      ctx.fillRect(mx0 + i * (mw + 2), my + (14 - bh), mw, bh);
    }
    ctx.restore();

    // ---- cue progress hairline ----------------------------------------
    const idx = hasCues ? activeCueIndex(cues, t) : -1;
    let p = 0;
    if (idx >= 0 && hasCues) p = clamp((t - cues[idx].t) / 4, 0, 1);
    ctx.fillStyle = "rgba(17,17,16,.18)";
    ctx.fillRect(L.blockX, L.progY, L.blockW, 1);
    ctx.fillStyle = ACCENT;
    ctx.fillRect(L.blockX, L.progY, L.blockW * p, 2);

    // ---- press stamps landing on kicks --------------------------------
    for (let i = stamps.length - 1; i >= 0; i--) {
      const s = stamps[i];
      const age = clockT - s.t0;
      if (age > 0.62) {
        stamps.splice(i, 1);
        continue;
      }
      const k = clamp(age / 0.1, 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.9 * (1 - clamp((age - 0.42) / 0.2, 0, 1));
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot + (1 - k) * 0.05);
      ctx.fillStyle = ACCENT;
      ctx.fillRect(-30, -11, 60, 22);
      ctx.fillStyle = INK;
      ctx.font = `700 10px ${F_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(s.label, 0, 4);
      ctx.strokeStyle = BONE_HI;
      ctx.lineWidth = 1;
      ctx.strokeRect(-32.5, -13.5, 65, 27);
      ctx.restore();
    }
  }

  /* --------------------------------------------------------------- resize */
  function rebuildAll() {
    computeLayout();
    fitCanvas(cv, W, H, RATIO);
    for (const lay of [bgLayer, typeLayer, accLayer]) {
      lay.cv.width = Math.max(1, Math.floor(W * RATIO));
      lay.cv.height = Math.max(1, Math.floor(H * RATIO));
      lay.ctx.setTransform(RATIO, 0, 0, RATIO, 0, 0);
    }
    buildBg();
    buildType();
  }

  computeLayout();
  rebuildAll();

  // canvas type is only as good as the webfont: rebuild the plates once Anton lands
  const fontProbe = () => {
    try {
      document.fonts?.load?.(`64px ${F_DISPLAY}`);
      document.fonts?.load?.(`15px ${F_CAPS}`);
      document.fonts?.load?.(`9px ${F_MONO}`);
    } catch {}
  };
  fontProbe();
  let fontTries = 0;
  const fontTimer = setInterval(() => {
    fontTries++;
    let ok = true;
    try {
      ok = document.fonts?.check?.(`64px ${F_DISPLAY}`) !== false;
    } catch {}
    if (ok || fontTries > 24) {
      clearInterval(fontTimer);
      if (ok && !fontsReady) {
        fontsReady = true;
        rebuildAll();
      }
    }
  }, 180);
  scope.add(() => clearInterval(fontTimer));

  /* ----------------------------------------------------------------- draw */
  let lastIndex = -2;

  return {
    onClockStatus(_label, isYt) {
      if (clockBtn) clockBtn.textContent = isYt ? "audio: yt" : "audio: visual";
    },
    resize(nw, nh, ndpr) {
      W = Math.max(320, nw);
      H = Math.max(240, nh);
      RATIO = ndpr || RATIO;
      rebuildAll();
    },
    draw(dt, t, snd, dur) {
      clockT = t;
      pointer.update(dt);
      const trk = tracker.step(dt, t, snd);

      // live drag: the tear line tracks the cursor until you let go
      if (drag && drag.y && py > L.top + 10 && py < H - L.dockH - 6) drag.y = py;
      if (drag && Math.abs(px - drag.x0) > 6) drag.tear = true;

      // current cue → rebuild the print plate only when the line changes
      const idx = cueIndexAt(t);
      if (idx !== lastIndex) {
        lastIndex = idx;
        refreshType(idx);
        indexLines.forEach((row, i) => {
          row.classList.toggle("now", i === idx);
          row.classList.toggle("past", i > -1 && i < idx);
        });
        if (idx >= 0 && indexLines.length) {
          const rowH = 15;
          const wrapH = L.indexH;
          const target = rowH * idx - wrapH * 0.42 + rowH * 0.5;
          colIn.style.transform = `translateY(${-clamp(target, 0, Math.max(0, indexLines.length * rowH - wrapH))}px)`;
        }
      }

      // kick stamps: a new press mark lands on the sheet
      if (trk.kickHit && t - lastStampBeat > 0.1) {
        lastStampBeat = t;
        const sIdx = snd.beatIndex | 0;
        stamps.push({
          x: 120 + seeded(sIdx * 2.7) * (L.blockW - 60),
          y: L.blockY0 - 22 + seeded(sIdx * 9.1) * 14,
          rot: (seeded(sIdx * 4.3) - 0.5) * 0.14,
          label: `KE ${String(sIdx).padStart(3, "0")}`,
          t0: t,
        });
        if (stamps.length > 5) stamps.shift();
      }

      paintFrame(dt, t, snd);
      transport.update(track, t, dur, {
        fillPlayed: "rgba(245,61,11,.34)",
        strokePlayed: ACCENT,
        fillUnplayed: "rgba(231,226,212,.07)",
        strokeUnplayed: "rgba(231,226,212,.34)",
        lineWidth: 1.2,
      });
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
