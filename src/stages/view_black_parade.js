// Album World: My Chemical Romance — "The Black Parade" (#20 The Sharpest Lives,
// #26 Dead!, #40 Welcome to the Black Parade, #43 This Is How I Disappear, #88 House of Wolves)
//
// Concept: THE MARCH. The cover is a distressed paper sleeve, so this world is
// built like a paper-cutout theatre diorama, NOT a 3D scene: layered torn-paper
// silhouettes, one grey street, three depths of marching band, ash, and a lyric
// banner of paper scraps that snaps line by line.
//
// Interaction: the whole parade looks at your cursor — move horizontally and the
// procession drifts to follow; click and the drum major calls a unison stomp
// (paper flash + torn-scrap burst); hover a marcher and he tips his plume hat.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, drawGrain } from "./album_kit.js";

const STYLE_ID = "style-view-black-parade";
const PAPER = "#D7D8D5";
const PAPER_HI = "#ECEDEA";
const INK = "#141416";
const SMOKE = "#8E918C";
const BLOOD = "#7E1A14";
const ASH = "#B9BBB6";

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .mcr-world { position:absolute; inset:0; overflow:hidden; background:${PAPER};
      font-family:"Oswald", "Plus Jakarta Sans", sans-serif; color:${INK}; user-select:none; cursor:crosshair; }
    .mcr-cv { position:absolute; inset:0; width:100%; height:100%; display:block; }
    .mcr-stage { z-index:1; }
    .mcr-ash { z-index:4; pointer-events:none; }
    .mcr-press { z-index:6; pointer-events:none; mix-blend-mode:multiply; }

    /* masthead — blackletter banner, as if typeset for a funeral programme */
    .mcr-mast { position:absolute; z-index:9; left:26px; top:14px; pointer-events:none; }
    .mcr-mast .artist { font-family:"Oswald", sans-serif; font-weight:600; font-size:11px;
      letter-spacing:.42em; text-transform:uppercase; color:#2B2C2E; opacity:.85; }
    .mcr-mast .album { font-family:"UnifrakturMaguntia", "Bodoni Moda", serif;
      font-size:clamp(38px,6vw,84px); line-height:.82; color:${INK}; margin-top:2px;
      text-shadow:2px 2px 0 rgba(215,216,213,.6); }
    .mcr-mast .rule { height:3px; background:${INK}; width:min(46vw,460px); margin-top:8px;
      clip-path:polygon(0 30%, 4% 70%, 9% 20%, 16% 80%, 24% 30%, 33% 72%, 42% 22%, 52% 74%, 63% 26%, 74% 70%, 85% 24%, 94% 74%, 100% 34%, 100% 100%, 0 100%); }

    /* programme card */
    .mcr-prog { position:absolute; z-index:9; right:26px; top:20px; width:216px;
      background:${PAPER_HI}; padding:12px 14px 10px; transform:rotate(1.6deg);
      box-shadow:4px 6px 0 rgba(20,20,22,.16), inset 0 0 0 1px rgba(20,20,22,.14);
      clip-path:polygon(0 2%, 97% 0, 100% 96%, 3% 100%); pointer-events:none; }
    .mcr-prog b { display:block; font-family:"Bebas Neue", sans-serif; font-size:15px;
      letter-spacing:.24em; color:${BLOOD}; }
    .mcr-prog .ttl { font-family:"Oswald", sans-serif; font-weight:700; font-size:19px;
      text-transform:uppercase; line-height:1.02; margin:4px 0 6px; letter-spacing:.01em; }
    .mcr-prog .row { display:flex; justify-content:space-between; gap:8px;
      font-family:"JetBrains Mono", monospace; font-size:9.5px; color:#3E4042;
      text-transform:uppercase; letter-spacing:.08em; border-top:1px dotted rgba(20,20,22,.28); padding-top:3px; margin-top:3px; }
    .mcr-prog a { display:inline-block; margin-top:6px; font-family:"JetBrains Mono", monospace;
      font-size:9px; letter-spacing:.14em; color:${BLOOD}; text-decoration:none;
      border-bottom:1px solid rgba(126,26,20,.5); pointer-events:auto; }

    /* the lyric banner: torn paper scraps, one per word */
    .mcr-band { position:absolute; z-index:8; left:0; right:0; bottom:96px;
      display:flex; justify-content:center; pointer-events:none; }
    .mcr-banner { display:flex; flex-wrap:wrap; justify-content:center; align-items:flex-end;
      gap:6px 7px; max-width:min(1180px, 92vw); padding:0 12px; }
    .mcr-word { position:relative; background:${PAPER_HI}; color:${INK};
      font-family:"Oswald", sans-serif; font-weight:700; text-transform:uppercase;
      font-size:clamp(18px,2.5vw,38px); line-height:.98; letter-spacing:.005em;
      padding:5px 9px 4px; transform:rotate(var(--rot,0deg)) translateY(var(--dy,0px));
      box-shadow:2px 3px 0 rgba(20,20,22,.28), inset 0 0 0 1px rgba(20,20,22,.1);
      clip-path:polygon(1% 6%, 99% 0, 100% 92%, 0 100%);
      animation:mcrDrop .3s cubic-bezier(.2,.9,.2,1.2) both; }
    .mcr-word.hot { background:${BLOOD}; color:${PAPER_HI}; box-shadow:2px 3px 0 rgba(20,20,22,.4); }
    .mcr-word.hot::after { content:""; position:absolute; left:8%; right:8%; bottom:3px; height:2px;
      background:rgba(236,237,234,.8); }
    .mcr-prev { position:absolute; z-index:7; left:0; right:0; bottom:56px; text-align:center;
      font-family:"Oswald", sans-serif; font-weight:500; font-size:12px; letter-spacing:.2em;
      text-transform:uppercase; color:rgba(20,20,22,.34); pointer-events:none; }
    .mcr-next { position:absolute; z-index:7; left:26px; bottom:158px; width:min(32vw,340px);
      font-family:"Oswald", sans-serif; font-weight:500; font-size:12.5px; line-height:1.32;
      letter-spacing:.16em; text-transform:uppercase; color:rgba(20,20,22,.36);
      border-left:2px solid rgba(126,26,20,.5); padding-left:9px; pointer-events:none; }
    .mcr-sheet { position:absolute; z-index:7; right:22px; top:212px; bottom:158px; width:min(23vw,258px);
      overflow:auto; scrollbar-width:none; pointer-events:auto; text-align:left;
      background:${PAPER_HI}; padding:12px 11px 14px; transform:rotate(-1.1deg);
      box-shadow:3px 5px 0 rgba(20,20,22,.16), inset 0 0 0 1px rgba(20,20,22,.13);
      clip-path:polygon(0 1%, 100% 0, 99.4% 100%, 0.6% 99.2%); }
    .mcr-sheet::-webkit-scrollbar { display:none; }
    .mcr-sheet .ln { font-family:"Oswald", sans-serif; font-weight:500; font-size:12px;
      letter-spacing:.1em; text-transform:uppercase; color:rgba(20,20,22,.32); padding:2px 0 2px 9px;
      border-left:1px solid rgba(20,20,22,.16); cursor:pointer; transition:color .16s ease, border-color .16s ease; }
    .mcr-sheet .ln:hover { color:${INK}; }
    .mcr-sheet .ln.now { color:${BLOOD}; border-left-color:${BLOOD}; font-weight:600; }
    .mcr-sheet .ln.past { color:rgba(20,20,22,.5); }
    @keyframes mcrDrop { from { opacity:0; transform:rotate(var(--rot,0deg)) translateY(-14px) scale(.96); }
      to { opacity:1; transform:rotate(var(--rot,0deg)) translateY(var(--dy,0px)); } }
    @media (max-width: 980px) {
      .mcr-sheet, .mcr-next { display:none; }
      .mcr-prog { width:158px; }
      .mcr-prog .ttl { font-size:15px; }
    }
  `
  );
}

/* one marcher, drawn as a torn-paper silhouette with a white cut edge */
function drawMarcher(ctx, x, baseY, scale, phase, opts = {}) {
  const { ink = INK, edge = PAPER_HI, hat = true, baton = false, saber = false, flip = 1, hatTip = 0, alb = 1 } = opts;
  const step = Math.sin(phase * Math.PI * 2);
  const bob = Math.abs(step) * 4.4 * scale;
  ctx.save();
  ctx.translate(x, baseY - bob);
  ctx.scale(scale * flip, scale);
  ctx.globalAlpha = alb;

  const H = 100; // figure height in local units
  const hip = -H * 0.46;
  const shoulder = -H * 0.74;
  const headR = H * 0.077;

  ctx.lineCap = "round";
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;

  // two-piece legs with a knee bend, plus a boot
  const leg = (dir, sw) => {
    ctx.save();
    ctx.translate(dir * H * 0.048, hip);
    ctx.rotate(sw * 0.40);
    ctx.strokeStyle = ink;
    ctx.lineWidth = H * 0.055;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, H * 0.23);
    ctx.stroke();
    ctx.save();
    ctx.translate(0, H * 0.23);
    ctx.rotate(-sw * 0.62);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, H * 0.23);
    ctx.stroke();
    // boot
    ctx.beginPath();
    ctx.moveTo(-H * 0.028, H * 0.225);
    ctx.lineTo(H * 0.062, H * 0.235);
    ctx.lineTo(H * 0.07, H * 0.262);
    ctx.lineTo(-H * 0.032, H * 0.268);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  };

  leg(-1, -step);
  leg(1, step);

  // coattail jacket: short, flared, with cut-out detail
  ctx.beginPath();
  ctx.moveTo(-H * 0.108, shoulder);
  ctx.lineTo(H * 0.108, shoulder);
  ctx.lineTo(H * 0.098, hip + H * 0.02);
  ctx.lineTo(H * 0.13, hip + H * 0.135);
  ctx.lineTo(-H * 0.13, hip + H * 0.135);
  ctx.lineTo(-H * 0.098, hip + H * 0.02);
  ctx.closePath();
  ctx.fill();

  // swinging arms (with cuffs)
  const arm = (dir, sw, hold) => {
    ctx.save();
    ctx.translate(dir * H * 0.1, shoulder + H * 0.035);
    ctx.rotate(sw);
    ctx.strokeStyle = ink;
    ctx.lineWidth = H * 0.042;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(dir * H * 0.012, H * 0.2);
    ctx.stroke();
    if (hold) {
      ctx.lineWidth = H * 0.012;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.19);
      ctx.lineTo(dir * H * 0.02, H * 0.36);
      ctx.stroke();
    }
    ctx.restore();
  };
  arm(-1, step * 0.55, baton);
  arm(1, -0.4 - step * 0.18, saber);

  // epaulettes + buttons cut from paper
  ctx.fillStyle = edge;
  ctx.globalAlpha = alb * 0.9;
  ctx.fillRect(-H * 0.112, shoulder - H * 0.012, H * 0.05, H * 0.016);
  ctx.fillRect(H * 0.062, shoulder - H * 0.012, H * 0.05, H * 0.016);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0, shoulder + H * 0.055 + i * H * 0.062, H * 0.011, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = alb;
  ctx.fillStyle = ink;

  // head, shako hat with plume
  ctx.save();
  ctx.translate(0, shoulder - headR * 0.9);
  if (hatTip) ctx.rotate(hatTip);
  ctx.beginPath();
  ctx.arc(0, 0, headR, 0, Math.PI * 2);
  ctx.fill();
  if (hat) {
    // brim
    ctx.beginPath();
    ctx.ellipse(0, -headR * 0.72, headR * 1.42, headR * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    // shako body
    ctx.beginPath();
    ctx.moveTo(-headR * 0.86, -headR * 0.86);
    ctx.lineTo(headR * 0.86, -headR * 0.86);
    ctx.lineTo(headR * 0.78, -headR * 2.05);
    ctx.quadraticCurveTo(0, -headR * 2.34, -headR * 0.78, -headR * 2.05);
    ctx.closePath();
    ctx.fill();
    // white band on the shako
    ctx.fillStyle = edge;
    ctx.globalAlpha = alb * 0.85;
    ctx.fillRect(-headR * 0.84, -headR * 1.7, headR * 1.7, headR * 0.16);
    ctx.globalAlpha = alb;
    ctx.fillStyle = ink;
    // plume, sweeping back
    ctx.beginPath();
    ctx.moveTo(headR * 0.34, -headR * 2.22);
    ctx.bezierCurveTo(headR * 2.1, -headR * 2.9, headR * 2.6, -headR * 1.5, headR * 1.35, -headR * 0.95);
    ctx.bezierCurveTo(headR * 1.75, -headR * 1.6, headR * 1.3, -headR * 2.15, headR * 0.34, -headR * 2.22);
    ctx.fill();
  }
  // the paper eye slit + moustache, cut out of the head
  ctx.fillStyle = edge;
  ctx.globalAlpha = alb * 0.92;
  ctx.beginPath();
  ctx.ellipse(headR * 0.44, -headR * 0.12, headR * 0.2, headR * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-headR * 0.12, headR * 0.34, headR * 0.72, headR * 0.1);
  ctx.globalAlpha = alb;
  ctx.restore();

  ctx.restore();
}

// torn paper horizon strip
function tornEdge(ctx, y, w, h, seed, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-4, y);
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * (w + 8) - 4;
    const jag = (seeded(seed + i * 2.3) - 0.5) * 10 + Math.sin(i * 1.7 + seed) * 4;
    ctx.lineTo(x, y + jag);
  }
  ctx.lineTo(w + 4, h + 40);
  ctx.lineTo(-4, h + 40);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ink-wash wash of city or crowd, drawn as overlapping torn silhouettes
function skyline(ctx, y, w, h, seed, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, h + 10);
  ctx.lineTo(0, y);
  let x = 0;
  let i = 0;
  while (x < w + 20) {
    const bw = 22 + seeded(seed + i * 3.7) * 54;
    const bh = 14 + seeded(seed + i * 7.1) * 58;
    ctx.lineTo(x, y - bh);
    ctx.lineTo(x + bw * 0.72, y - bh);
    ctx.lineTo(x + bw * 0.72, y - bh * 0.55);
    ctx.lineTo(x + bw, y - bh * 0.55);
    ctx.lineTo(x + bw, y);
    x += bw;
    i++;
  }
  ctx.lineTo(w + 20, h + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function mount({ world, track, song, controls, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "mcr-world";

  const stage = document.createElement("canvas");
  stage.className = "mcr-cv mcr-stage";
  const ashCv = document.createElement("canvas");
  ashCv.className = "mcr-cv mcr-ash";
  const pressCv = document.createElement("canvas");
  pressCv.className = "mcr-cv mcr-press";

  const mast = document.createElement("div");
  mast.className = "mcr-mast";
  mast.innerHTML = `
    <div class="artist">my chemical romance</div>
    <div class="album">the black parade</div>
    <div class="rule"></div>
  `;

  const prog = document.createElement("div");
  prog.className = "mcr-prog";
  const ytHref = controls.ytUrl(track, song);
  prog.innerHTML = `
    <b>funeral programme</b>
    <div class="ttl"></div>
    <div class="row"><span>rank</span><span>#${String(song.rank).padStart(2, "0")}</span></div>
    <div class="row"><span>scrobbles</span><span>${song.scrobbles}×</span></div>
    <div class="row"><span>tempo</span><span>${track.bpm || 120} bpm</span></div>
    <div class="row"><span>runtime</span><span>${Math.floor((track.duration || 200) / 60)}:${String(Math.round((track.duration || 200) % 60)).padStart(2, "0")}</span></div>
    <a href="${ytHref}" target="_blank" rel="noopener">open on youtube ↗</a>
  `;
  prog.querySelector(".ttl").textContent = song.title;

  const band = document.createElement("div");
  band.className = "mcr-band";
  band.innerHTML = `<div class="mcr-banner"></div>`;
  const banner = band.querySelector(".mcr-banner");
  const prevLine = document.createElement("div");
  prevLine.className = "mcr-prev";
  const nextCol = document.createElement("div");
  nextCol.className = "mcr-sheet";
  const sheetHead = document.createElement("div");
  sheetHead.style.cssText = `font-family:"Bebas Neue", sans-serif; font-size:12px; letter-spacing:.26em;
    color:${BLOOD}; border-bottom:1px solid rgba(20,20,22,.4); padding-bottom:5px; margin-bottom:6px;`;
  sheetHead.textContent = "the words, in order";
  nextCol.appendChild(sheetHead);
  const nextFade = document.createElement("div");
  nextFade.className = "mcr-next";

  root.append(stage, ashCv, pressCv, mast, prog, band, prevLine, nextCol, nextFade);
  world.appendChild(root);

  const stageCtx = stage.getContext("2d");
  const ashCtx = ashCv.getContext("2d");
  const pressCtx = pressCv.getContext("2d");
  let width = w;
  let height = h;
  let ratio = dpr;

  /* ------------------------------------------------------------- lyrics DOM */
  const cues = (() => {
    const src = track.lyricsMode === "synced" ? track.lyrics || [] : [];
    const out = [];
    for (const c of src) {
      const text = (c.text || "").trim();
      if (!text) {
        if (out.length) out.push({ t: c.t, text: "" });
        continue;
      }
      if (out.length && Math.abs(out[out.length - 1].t - c.t) < 0.3) continue;
      out.push({ t: c.t, text });
    }
    if (out.length && out[0].t > 6) out.unshift({ t: 0.4, text: "" });
    return out;
  })();
  const plainLines = track.lyricsMode === "plain" ? track.plainLyrics || [] : [];

  // side scroll-sheet (the whole song, always scannable)
  const sheetLines = [];
  if (cues.length) {
    cues.forEach((c) => {
      const d = document.createElement("div");
      d.className = "ln";
      d.textContent = c.text || "♪";
      if (c.t !== undefined) d.addEventListener("click", () => controls.seek(c.t));
      nextCol.appendChild(d);
      sheetLines.push(d);
    });
  } else {
    plainLines.forEach((text, i) => {
      const d = document.createElement("div");
      d.className = "ln";
      d.textContent = text;
      d.addEventListener("click", () => controls.seek((i / plainLines.length) * (track.duration || 200)));
      nextCol.appendChild(d);
      sheetLines.push(d);
    });
  }
  let sheetNow = -2;

  let bannerLine = "";
  function renderBanner(text, hot = false) {
    if (text === bannerLine && !hot) return;
    bannerLine = text;
    banner.innerHTML = "";
    if (!text) {
      const wd = document.createElement("div");
      wd.className = "mcr-word";
      wd.style.setProperty("--rot", "-1.5deg");
      wd.textContent = "♪";
      banner.appendChild(wd);
      return;
    }
    const words = text.split(/\s+/);
    words.forEach((word, i) => {
      const wd = document.createElement("div");
      wd.className = "mcr-word" + (hot && i % 3 === 1 ? " hot" : "");
      wd.style.setProperty("--rot", `${((i * 37) % 5) - 2}deg`);
      wd.style.setProperty("--dy", `${((i * 53) % 5) - 2}px`);
      wd.style.animationDelay = `${i * 26}ms`;
      wd.textContent = word;
      banner.appendChild(wd);
    });
  }

  /* -------------------------------------------------------------- transport */
  const dock = document.createElement("div");
  dock.className = "mcr-dock";
  dock.style.cssText = `position:absolute; z-index:12; left:0; right:0; bottom:0; height:62px;
    display:flex; align-items:center; gap:14px; padding:0 24px; background:${PAPER_HI};
    border-top:2px solid ${INK}; font-family:"JetBrains Mono", monospace; font-size:10px;
    letter-spacing:.12em; text-transform:uppercase; color:#2B2C2E;`;
  dock.innerHTML = `
    <button type="button" data-act="close" style="appearance:none;border:1px solid ${INK};background:transparent;
      font:inherit;letter-spacing:inherit;padding:4px 8px;cursor:pointer;color:${INK}">← wall</button>
    <button type="button" data-act="prev" style="appearance:none;border:none;background:transparent;font:inherit;cursor:pointer;color:${INK}">◀◀</button>
    <button type="button" data-act="play" style="appearance:none;border:2px solid ${INK};background:${INK};color:${PAPER_HI};
      font:inherit;padding:3px 12px;cursor:pointer;letter-spacing:.14em">pause</button>
    <button type="button" data-act="next" style="appearance:none;border:none;background:transparent;font:inherit;cursor:pointer;color:${INK}">▶▶</button>
    <div style="flex:1; display:flex; flex-direction:column; gap:5px">
      <div data-role="seek-area" style="cursor:pointer"><canvas data-role="graph" style="display:block;width:100%;height:20px"></canvas></div>
      <div data-role="rail" style="position:relative;height:3px;background:rgba(20,20,22,.22);cursor:pointer">
        <div data-role="fill" style="position:absolute;inset:0 auto 0 0;width:0%;background:${BLOOD}"></div>
        <div data-role="knob" style="position:absolute;top:50%;left:0%;width:9px;height:9px;background:${INK};transform:translate(-50%,-50%)"></div>
      </div>
    </div>
    <span data-role="time" style="font-variant-numeric:tabular-nums">0:00 / 0:00</span>
    <button type="button" data-act="clock" style="appearance:none;border:none;background:transparent;font:inherit;cursor:pointer;color:#5A5C5E">audio: yt</button>
    <input type="range" data-role="vol" min="0" max="100" value="${controls.getVolume?.() ?? 80}"
      style="width:64px;accent-color:${BLOOD}">
  `;
  root.appendChild(dock);

  const playBtn = dock.querySelector('[data-act="play"]');
  const clockBtn = dock.querySelector('[data-act="clock"]');
  const timeEl = dock.querySelector('[data-role="time"]');
  const fillEl = dock.querySelector('[data-role="fill"]');
  const knobEl = dock.querySelector('[data-role="knob"]');
  const graphEl = dock.querySelector('[data-role="graph"]');

  const bindSeek = (el) => {
    let down = false;
    const go = (cx) => {
      const r = el.getBoundingClientRect();
      controls.seek(clamp((cx - r.left) / r.width, 0, 1) * controls.duration());
    };
    el.addEventListener("pointerdown", (e) => {
      down = true;
      el.setPointerCapture(e.pointerId);
      go(e.clientX);
    });
    el.addEventListener("pointermove", (e) => {
      if (down) go(e.clientX);
    });
    el.addEventListener("pointerup", () => {
      down = false;
    });
  };
  bindSeek(dock.querySelector('[data-role="seek-area"]'));
  bindSeek(dock.querySelector('[data-role="rail"]'));
  dock.querySelector('[data-act="close"]').addEventListener("click", () => controls.close());
  dock.querySelector('[data-act="prev"]').addEventListener("click", () => controls.prev());
  dock.querySelector('[data-act="next"]').addEventListener("click", () => controls.next());
  playBtn.addEventListener("click", () => {
    playBtn.textContent = controls.togglePlay() ? "pause" : "play";
  });
  clockBtn.addEventListener("click", () => {
    clockBtn.textContent = controls.toggleClockSource() ? "audio: yt" : "audio: visual";
  });
  dock.querySelector('[data-role="vol"]').addEventListener("input", (e) => controls.setVolume(Number(e.target.value)));

  /* ---------------------------------------------------------------- pointer */
  let stompAt = -9;
  let hoverRow = -1;
  const pointer = makePointer(root, {
    onUp: (st, e, moved) => {
      if (moved < 9) {
        stompAt = perfNow;
        spawnScraps();
      }
    },
  });
  scope.add(() => pointer.dispose());

  let scraps = [];
  let perfNow = 0;
  function spawnScraps() {
    for (let i = 0; i < 26; i++) {
      const cx = width * 0.5 + (Math.random() - 0.5) * width * 0.5;
      scraps.push({
        x: cx,
        y: height * 0.55 + (Math.random() - 0.5) * 120,
        vx: (Math.random() - 0.5) * 260,
        vy: -120 - Math.random() * 260,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 7,
        w: 8 + Math.random() * 26,
        h: 6 + Math.random() * 16,
        age: 0,
        life: 1.1 + Math.random() * 0.9,
      });
    }
  }

  /* ------------------------------------------------------------------- draw */
  const tracker = makeBeatTracker(4);
  let camX = 0;
  let camXV = 0;

  const rows = [
    { px: 116, base: 0.655, speed: 0.16, spacing: 0.19, alpha: 0.34, hat: true, sabers: false },
    { px: 188, base: 0.735, speed: 0.30, spacing: 0.235, alpha: 0.74, hat: true, sabers: false },
    { px: 322, base: 0.885, speed: 0.52, spacing: 0.30, alpha: 1.0, hat: true, sabers: true },
  ];

  function paint(t, snd, trk) {
    const ctx = fitCanvas(stage, width, height, ratio);
    ctx.clearRect(0, 0, width, height);

    // paper sky: vertical press wash + halftone gradient
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#E7E8E4");
    sky.addColorStop(0.52, PAPER);
    sky.addColorStop(1, "#C5C7C2");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // far city silhouettes (torn paper), slow parallax
    skyline(ctx, height * 0.66, width, height * 0.4, 11, "#2C2D30", 0.16);
    skyline(ctx, height * 0.72, width, height * 0.4, 37, "#202124", 0.26);

    // spotlight beams from behind the parade
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      const bx = width * (0.24 + i * 0.26) - camX * 0.25;
      const grad = ctx.createLinearGradient(bx, height * 0.78, bx, 0);
      grad.addColorStop(0, `rgba(255,253,244,${0.5 + snd.rms * 0.14})`);
      grad.addColorStop(1, "rgba(255,253,244,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - width * 0.015, height * 0.8);
      ctx.lineTo(bx + width * 0.015, height * 0.8);
      ctx.lineTo(bx + width * 0.09 + Math.sin(t * 0.4 + i) * 22, 0);
      ctx.lineTo(bx - width * 0.05 + Math.sin(t * 0.4 + i) * 22, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // fog band
    const fog = ctx.createLinearGradient(0, height * 0.5, 0, height * 0.85);
    fog.addColorStop(0, "rgba(231,232,228,0)");
    fog.addColorStop(0.55, `rgba(231,232,228,${0.5 + snd.rms * 0.2})`);
    fog.addColorStop(1, "rgba(197,199,194,0.1)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, height * 0.5, width, height * 0.4);

    // street: torn band with ink gutter
    tornEdge(ctx, height * 0.80, width, height, 5, "#26272A", 0.95);
    ctx.fillStyle = "rgba(20,20,22,0.14)";
    ctx.fillRect(0, height * 0.80, width, height * 0.2);

    // three depths of marchers
    const phase = (snd.beatIndex ?? t * 2) + (snd.beatPhase || 0);
    hoverRow = -1;
    rows.forEach((row, ri) => {
      const baseY = height * row.base;
      const figH = (height / 720) * row.px;
      const scale = figH / 100;
      const spacing = width * row.spacing;
      const scroll = ((t * row.speed * 60 + camX * (0.35 + ri * 0.3)) % spacing + spacing) % spacing;
      const count = Math.ceil(width / spacing) + 2;
      ctx.save();
      ctx.globalAlpha = row.alpha;
      for (let i = -1; i < count; i++) {
        const sx = i * spacing + scroll - spacing * 0.5;
        const li = ((i % 7) + 7) % 7;
        const seed = ri * 13 + li;
        const pPhase = phase + seeded(seed) * 0.18;
        const isHover =
          Math.abs(pointer.state.x - sx) < figH * 0.34 &&
          pointer.state.y > baseY - figH * 1.35 &&
          pointer.state.y < baseY + 8;
        if (isHover) hoverRow = ri;
        // contact shadow: a soft ink ellipse pinned to the paper street
        ctx.save();
        ctx.globalAlpha = row.alpha * 0.3;
        ctx.fillStyle = "#0F0F11";
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, figH * 0.2, figH * 0.022, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawMarcher(ctx, sx, baseY, scale, pPhase, {
          ink: ri === 2 ? INK : "#1B1C1E",
          edge: PAPER_HI,
          hat: row.hat,
          saber: row.sabers && li % 3 === 0,
          baton: ri === 2 && li === 2,
          flip: li % 5 === 0 ? -1 : 1,
          hatTip: isHover ? -0.35 : 0,
          alb: row.alpha,
        });
      }
      ctx.restore();
    });

    // drum major: a bigger front figure that answers the mouse
    const dmX = width * 0.43 + Math.sin(t * 0.4) * 16 + camX * 0.5;
    const dmScale = ((height / 720) * 335) / 100;
    drawMarcher(ctx, dmX, height * 0.965, dmScale, phase + 0.25, {
      ink: "#101012",
      edge: PAPER_HI,
      baton: true,
      saber: false,
      hatTip: stompAt > t - 0.5 ? -0.5 : -0.08,
    });

    // stomp flash + ground ink burst
    const st = clamp(1 - (t - stompAt) / 0.5, 0, 1);
    if (st > 0) {
      ctx.save();
      ctx.globalAlpha = st * 0.5;
      ctx.fillStyle = PAPER_HI;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = st * 0.7;
      ctx.strokeStyle = BLOOD;
      ctx.lineWidth = 2 + st * 4;
      ctx.beginPath();
      ctx.ellipse(dmX, height * 0.965, (1 - st) * width * 0.42 + 20, (1 - st) * height * 0.1 + 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // beat ink ticks along the top margin, like a metronome strip
    const tickCount = 16;
    const activeTick = ((snd.beatIndex % tickCount) + tickCount) % tickCount;
    for (let i = 0; i < tickCount; i++) {
      const tx = 26 + (i / (tickCount - 1)) * (width - 52);
      ctx.fillStyle = i === activeTick ? BLOOD : "rgba(20,20,22,0.18)";
      ctx.fillRect(tx, 8, i === activeTick ? 2.4 : 1.2, i === activeTick ? 12 + snd.beatPulse * 8 : 6);
    }
  }

  function paintAsh(t, snd) {
    const ctx = fitCanvas(ashCv, width, height, ratio);
    ctx.clearRect(0, 0, width, height);
    const n = 90;
    for (let i = 0; i < n; i++) {
      const sx = seeded(i * 3.1) * width;
      const sy = ((seeded(i * 7.7) * height + t * (18 + seeded(i) * 42)) % height + height) % height;
      const drift = Math.sin(t * 0.6 + i) * 18 + (pointer.state.nx || 0) * 12;
      const r = 0.7 + seeded(i * 11.3) * 2.1;
      ctx.globalAlpha = 0.16 + seeded(i * 5.5) * 0.35;
      ctx.fillStyle = i % 9 === 0 ? BLOOD : ASH;
      ctx.beginPath();
      ctx.arc(sx + drift, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // torn scrap confetti from the stomp
    for (let i = scraps.length - 1; i >= 0; i--) {
      const s = scraps[i];
      s.age += 1 / 60;
      s.x += s.vx * (1 / 60);
      s.y += s.vy * (1 / 60);
      s.vy += 420 * (1 / 60);
      s.rot += s.vr * (1 / 60);
      const a = clamp(1 - s.age / s.life, 0, 1);
      if (a <= 0) {
        scraps.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = s.w > 20 ? "#F4F4F0" : s.w > 13 ? BLOOD : "#2A2B2E";
      ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
      ctx.restore();
    }
  }

  function paintPress(t) {
    const ctx = fitCanvas(pressCv, width, height, ratio);
    ctx.clearRect(0, 0, width, height);
    drawGrain(ctx, width, height, t, 0.075, 150);
    // press misregistration ghosts
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = "#7E1A14";
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    // vignette so the paper never reads as a flat screen
    const vg = ctx.createRadialGradient(width * 0.5, height * 0.46, Math.min(width, height) * 0.32, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
    vg.addColorStop(0, "rgba(20,20,22,0)");
    vg.addColorStop(1, "rgba(20,20,22,0.28)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
  }

  let lastBanner = null;
  let lastSheet = -2;

  return {
    onClockStatus(label, isYt) {
      clockBtn.textContent = isYt ? "audio: yt" : "audio: visual";
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr || ratio;
      fitCanvas(ashCv, width, height, ratio);
      fitCanvas(pressCv, width, height, ratio);
    },
    draw(dt, t, snd, dur) {
      perfNow = t;
      pointer.update(dt);
      const trk = tracker.step(dt, t, snd);

      // camera follows the cursor horizontally: the whole parade looks at you
      const target = (pointer.state.inside ? pointer.state.nx : Math.sin(t * 0.2) * 0.25) * 46;
      camXV += (target - camX) * clamp(dt * 3.2, 0, 1);
      camX += camXV * dt * 60 * 0.06;
      camX *= 0.985;

      // active lyric line
      let idx = -1;
      if (cues.length) {
        for (let i = 0; i < cues.length; i++) {
          if (cues[i].t <= t + 0.12) idx = i;
          else break;
        }
      } else if (plainLines.length) {
        idx = Math.min(plainLines.length - 1, Math.floor((t / Math.max(1, track.duration || 200)) * plainLines.length));
      }
      const text = idx >= 0 ? (cues.length ? cues[idx].text : plainLines[idx]) || "" : "";
      const hot = trk.kickHit || snd.kick > 0.55;
      if (text !== lastBanner) {
        renderBanner(text, hot);
        lastBanner = text;
      }
      if (idx !== lastSheet) {
        lastSheet = idx;
        sheetLines.forEach((el, i) => {
          el.classList.toggle("now", i === idx);
          el.classList.toggle("past", i < idx);
        });
        const act = sheetLines[idx];
        if (act?.scrollIntoView) {
          try {
            act.scrollIntoView({ block: "nearest", behavior: "smooth" });
          } catch {}
        }
        prevLine.textContent = idx > 0 ? (cues.length ? cues[idx - 1].text : plainLines[idx - 1]) || "" : "";
        nextFade.textContent = idx >= 0 && idx + 1 < (cues.length || plainLines.length) ? (cues.length ? cues[idx + 1].text : plainLines[idx + 1]) || "" : "";
      }

      paint(t, snd, trk);
      paintAsh(t, snd);
      paintPress(t);

      const pct = dur > 0 ? clamp(t / dur, 0, 1) : 0;
      fillEl.style.width = `${(pct * 100).toFixed(2)}%`;
      knobEl.style.left = `${(pct * 100).toFixed(2)}%`;
      timeEl.textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")} / ${Math.floor(dur / 60)}:${String(Math.floor(dur % 60)).padStart(2, "0")}`;
      drawReplay(graphEl, track, pct);
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}

/* local smooth replay curve — same silhouette language as the wall's curve */
function drawReplay(canvas, track, progress) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 600;
  const h = canvas.clientHeight || 20;
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const raw = track?.heatmap && track.heatmap.length > 10
    ? track.heatmap
    : track?.analysis?.rms?.length > 10
    ? track.analysis.rms.filter((_, i) => i % Math.max(1, Math.floor(track.analysis.rms.length / 100)) === 0).slice(0, 100).map((v) => v / 255)
    : Array.from({ length: 80 }, (_, i) => 0.3 + 0.3 * Math.sin(i * 0.2));
  const split = clamp(progress, 0, 1) * w;
  const path = () => {
    ctx.beginPath();
    raw.forEach((v, i) => {
      const x = (i / (raw.length - 1)) * w;
      const y = h - clamp(v, 0.05, 1) * (h - 4) - 1;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
  };
  ctx.save();
  path();
  ctx.strokeStyle = "rgba(20,20,22,0.24)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(0, 0, split, h);
  ctx.clip();
  path();
  ctx.strokeStyle = BLOOD;
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.restore();
}
