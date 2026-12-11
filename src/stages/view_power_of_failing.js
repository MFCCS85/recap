// Flagship Album World: Mineral — "The Power of Failing" (1997)
// Ranks: #1 Gloria, #2 Parking Lot, #8 Five, Eight and Ten, #9 Slower
// Round 2 Visual Polish (incorporating visual critic QA):
// - Cover anchored FLUSH to left: 0 (zero artificial left-bleed gradient, zero vertical seam!)
// - Crisp high-contrast Swiss booklet lyrics (#6C87A0 upcoming, #4A6D8C past, #0B2235 active ★)
//   rendered strictly ABOVE snowfall so no particle ever collides with text
// - Velvety smooth Bezier cyanotype snow-drift ridges + 35mm darkroom grain aligned to exact bench band

import { drawSmoothReplay, fmtTime } from "../engine.js";
import { clamp, lerp, makeBeatTracker, seeded } from "../rhythm.js";

const STYLE_ID = "style-view-power-of-failing";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .pof-world {
      position: relative; width: 100%; height: 100%; overflow: hidden;
      background: #ffffff; color: #1E73B8;
      font-family: "Plus Jakarta Sans", "Helvetica Neue", Arial, sans-serif;
      user-select: none;
    }
    .pof-bg-canvas {
      position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1;
    }
    .pof-cover {
      position: absolute; left: 0; z-index: 2; display: block; object-fit: contain;
      pointer-events: none;
    }
    /* Snow strictly behind editorial typography so stars never overlap lyrics */
    .pof-snow-canvas {
      position: absolute; inset: 0; width: 100%; height: 100%; display: block;
      z-index: 3; pointer-events: none;
    }
    .pof-top-nav {
      position: absolute; top: 16px; left: 22px; right: 26px; z-index: 10;
      display: flex; justify-content: space-between; align-items: center;
      pointer-events: none;
    }
    .pof-pill {
      pointer-events: auto; appearance: none; background: rgba(255,255,255,0.92);
      border: 1px solid rgba(30, 115, 184, 0.34); color: #1E73B8;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.1em; text-transform: uppercase; padding: 5px 11px;
      border-radius: 2px; cursor: pointer; transition: all 0.16s ease;
    }
    .pof-pill:hover { background: #1E73B8; color: #ffffff; border-color: #1E73B8; }
    .pof-status {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.1em; color: #6E94B8; text-transform: uppercase;
      pointer-events: auto; background: rgba(255,255,255,0.9); padding: 4px 8px;
    }

    /* Right Swiss Editorial Column (above snowfall layer) */
    .pof-editorial {
      position: absolute; z-index: 6; display: flex; flex-direction: column;
      pointer-events: auto; background: rgba(255, 255, 255, 0.72);
    }
    .pof-head {
      display: flex; align-items: baseline; justify-content: space-between; gap: 12px;
      border-bottom: 1px solid rgba(30, 115, 184, 0.22); padding-bottom: 8px;
      margin-bottom: 12px;
    }
    .pof-title-link {
      text-decoration: none; color: inherit; display: flex; align-items: baseline; gap: 10px;
      min-width: 0;
    }
    .pof-title-link:hover .pof-track-name { text-decoration: underline; }
    .pof-rank {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 14px; font-weight: 700;
      color: #6E94B8; flex: 0 0 auto;
    }
    .pof-track-name {
      font-size: clamp(22px, 2.5vw, 33px); font-weight: 700; letter-spacing: -0.03em;
      color: #1E73B8; text-transform: lowercase; line-height: 1.04;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .pof-star-sep { color: #8BAFD0; font-size: 15px; flex: 0 0 auto; }
    .pof-meta-right {
      font-size: 12px; font-weight: 600; letter-spacing: -0.01em; color: #6E94B8;
      text-transform: lowercase; white-space: nowrap; flex: 0 0 auto;
    }

    /* Full-song two-column Swiss lyric sheet — crisp slate legibility, zero orphan wraps */
    .pof-sheet {
      flex: 1 1 auto; min-height: 0; overflow-y: auto; scrollbar-width: none;
      column-count: 2; column-gap: 28px; column-fill: auto;
      padding-right: 4px;
    }
    .pof-sheet::-webkit-scrollbar { display: none; }
    .pof-line {
      position: relative; break-inside: avoid;
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 15px; line-height: 1.38;
      color: #6E88A0;
      padding: 1.5px 0 1.5px 15px;
      text-wrap: pretty;
      cursor: pointer; transition: color 0.2s ease;
    }
    .pof-sheet.dense .pof-line {
      font-size: 13.5px; line-height: 1.3;
    }
    .pof-line:hover { color: #1E73B8; }
    .pof-line.past { color: #4A6A87; }
    .pof-line.active {
      color: #0B2235; font-weight: 700;
    }
    .pof-line::before {
      content: "★"; position: absolute; left: 0; top: 3px;
      font-size: 9px; color: #1E73B8; opacity: 0;
      transition: opacity 0.18s ease, transform 0.18s ease;
      transform: scale(0.6);
    }
    .pof-line.active::before { opacity: 1; transform: scale(1); }
    .pof-rest-pill {
      display: inline-block; margin-top: 4px;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.12em; color: #6E94B8; opacity: 0; transition: opacity 0.25s ease;
    }
    .pof-rest-pill.show { opacity: 1; }

    /* Bottom Swiss Margin Scrubber */
    .pof-dock {
      position: absolute; z-index: 10; display: flex; flex-direction: column; gap: 5px;
      pointer-events: auto;
    }
    .pof-graph-wrap { position: relative; width: 100%; height: 24px; cursor: pointer; }
    .pof-graph { width: 100%; height: 24px; display: block; }
    .pof-rail {
      position: relative; width: 100%; height: 2px; background: rgba(30, 115, 184, 0.2);
      cursor: pointer;
    }
    .pof-fill { position: absolute; left: 0; top: 0; height: 100%; background: #1E73B8; width: 0%; }
    .pof-knob {
      position: absolute; top: 50%; left: 0%; transform: translate(-50%, -50%);
      font-size: 13px; line-height: 1; color: #1E73B8; pointer-events: none;
      text-shadow: 0 0 6px #ffffff, 0 0 6px #ffffff;
    }
    .pof-ctrl-row {
      display: flex; justify-content: space-between; align-items: center; gap: 12px;
      margin-top: 2px;
    }
    .pof-ctrl-grp { display: flex; align-items: center; gap: 10px; }
    .pof-btn {
      appearance: none; border: none; background: transparent; color: #1E73B8;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 600;
      letter-spacing: 0.06em; text-transform: lowercase; padding: 2px 4px; cursor: pointer;
    }
    .pof-btn:hover { color: #0B2235; text-decoration: underline; }
    .pof-btn.primary {
      border: 1px solid #1E73B8; padding: 2px 9px; border-radius: 2px;
    }
    .pof-btn.primary:hover { background: #1E73B8; color: #ffffff; text-decoration: none; }
    .pof-time {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px;
      color: #4A6A87; font-variant-numeric: tabular-nums;
    }
    .pof-vol {
      -webkit-appearance: none; appearance: none; width: 68px; height: 3px;
      background: #D4E4F2; border-radius: 99px; outline: none; cursor: pointer;
    }
    .pof-vol::-webkit-slider-thumb {
      -webkit-appearance: none; appearance: none; width: 10px; height: 10px;
      border-radius: 50%; background: #1E73B8; cursor: pointer;
    }
  `;
  document.head.appendChild(st);
}

export function mount({ world, track, song, sound, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "pof-world";

  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "pof-bg-canvas";

  const coverEl = document.createElement("img");
  coverEl.className = "pof-cover";
  coverEl.src = "assets/covers/001.jpg";
  coverEl.alt = "Mineral — The Power of Failing";

  const snowCanvas = document.createElement("canvas");
  snowCanvas.className = "pof-snow-canvas";

  const topNav = document.createElement("div");
  topNav.className = "pof-top-nav";
  topNav.innerHTML = `
    <button type="button" class="pof-pill" data-act="close">← wall (esc)</button>
    <span class="pof-status" data-role="status">visual clock</span>
  `;

  const editorial = document.createElement("div");
  editorial.className = "pof-editorial";
  const ytHref = controls.ytUrl(track, song);
  editorial.innerHTML = `
    <div class="pof-head">
      <a class="pof-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
        <span class="pof-rank">${String(song.rank).padStart(2, "0")}</span>
        <span class="pof-track-name"></span>
        <span class="pof-star-sep">★</span>
      </a>
      <span class="pof-meta-right">mineral · the power of failing · ${song.scrobbles}×</span>
    </div>
    <div class="pof-sheet" data-role="sheet"></div>
    <div class="pof-rest-pill" data-role="rest">★ instrumental drift</div>
  `;
  editorial.querySelector(".pof-track-name").textContent = `${song.title.toLowerCase()}.`;

  const sheetEl = editorial.querySelector('[data-role="sheet"]');
  const restEl = editorial.querySelector('[data-role="rest"]');
  const synced = (track.lyrics || []).filter((l) => l.text && l.text.trim().length > 0);
  if (synced.length > 22) sheetEl.classList.add("dense");

  const lineEls = synced.map((cue) => {
    const div = document.createElement("div");
    div.className = "pof-line";
    div.textContent = cue.text;
    div.addEventListener("click", () => controls.seek(cue.t));
    sheetEl.appendChild(div);
    return { el: div, t: cue.t };
  });

  const dock = document.createElement("div");
  dock.className = "pof-dock";
  dock.innerHTML = `
    <div class="pof-graph-wrap" data-role="seek-area">
      <canvas class="pof-graph" data-role="graph"></canvas>
    </div>
    <div class="pof-rail" data-role="rail">
      <div class="pof-fill" data-role="fill"></div>
      <div class="pof-knob" data-role="knob">★</div>
    </div>
    <div class="pof-ctrl-row">
      <div class="pof-ctrl-grp">
        <button type="button" class="pof-btn" data-act="prev">← prev</button>
        <button type="button" class="pof-btn primary" data-act="play">pause</button>
        <button type="button" class="pof-btn" data-act="next">next →</button>
        <span class="pof-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="pof-ctrl-grp">
        <button type="button" class="pof-btn" data-act="clock">audio: yt</button>
        <input type="range" class="pof-vol" min="0" max="100" value="${controls.getVolume()}">
      </div>
    </div>
  `;

  root.append(bgCanvas, coverEl, snowCanvas, editorial, dock, topNav);
  world.appendChild(root);

  const bgCtx = bgCanvas.getContext("2d");
  const snowCtx = snowCanvas.getContext("2d");
  const graphEl = dock.querySelector('[data-role="graph"]');
  const seekArea = dock.querySelector('[data-role="seek-area"]');
  const railEl = dock.querySelector('[data-role="rail"]');
  const fillEl = dock.querySelector('[data-role="fill"]');
  const knobEl = dock.querySelector('[data-role="knob"]');
  const timeEl = dock.querySelector('[data-role="time"]');
  const playBtn = dock.querySelector('[data-act="play"]');
  const clockBtn = dock.querySelector('[data-act="clock"]');
  const statusEl = topNav.querySelector('[data-role="status"]');

  topNav.querySelector('[data-act="close"]').addEventListener("click", () => controls.close());
  dock.querySelector('[data-act="prev"]').addEventListener("click", () => controls.prev());
  dock.querySelector('[data-act="next"]').addEventListener("click", () => controls.next());
  playBtn.addEventListener("click", () => {
    playBtn.textContent = controls.togglePlay() ? "pause" : "play";
  });
  clockBtn.addEventListener("click", () => {
    clockBtn.textContent = controls.toggleClockSource() ? "audio: yt" : "audio: visual";
  });
  dock.querySelector(".pof-vol").addEventListener("input", (e) => controls.setVolume(Number(e.target.value)));

  const bindSeek = (el) => {
    let down = false;
    const go = (cx) => {
      const r = el.getBoundingClientRect();
      controls.seek(clamp((cx - r.left) / r.width, 0, 1) * controls.duration());
    };
    el.addEventListener("pointerdown", (e) => { down = true; el.setPointerCapture(e.pointerId); go(e.clientX); });
    el.addEventListener("pointermove", (e) => { if (down) go(e.clientX); });
    el.addEventListener("pointerup", () => { down = false; });
  };
  bindSeek(seekArea);
  bindSeek(railEl);

  const tracker = makeBeatTracker(4);

  const flakes = Array.from({ length: 76 }, (_, i) => ({
    x: seeded(i * 5 + 1),
    y: seeded(i * 5 + 2),
    sz: 1.2 + seeded(i * 5 + 3) * 2.4,
    vy: 0.018 + seeded(i * 5 + 4) * 0.042,
    phase: seeded(i * 5 + 5) * Math.PI * 2,
    isStar: i % 15 === 0,
  }));

  // Soft 35mm analog cyanotype film grain tile
  const grainTile = document.createElement("canvas");
  grainTile.width = 128;
  grainTile.height = 128;
  const gctx = grainTile.getContext("2d");
  const gimg = gctx.createImageData(128, 128);
  for (let i = 0; i < gimg.data.length; i += 4) {
    const n = Math.random();
    gimg.data[i] = n > 0.5 ? 210 : 12;
    gimg.data[i + 1] = n > 0.5 ? 232 : 38;
    gimg.data[i + 2] = n > 0.5 ? 248 : 64;
    gimg.data[i + 3] = Math.floor(Math.random() * 26);
  }
  gctx.putImageData(gimg, 0, 0);

  let width = w;
  let height = h;
  let ratio = dpr;
  let layout = {};

  function computeLayout() {
    bgCanvas.width = Math.floor(width * ratio);
    bgCanvas.height = Math.floor(height * ratio);
    snowCanvas.width = Math.floor(width * ratio);
    snowCanvas.height = Math.floor(height * ratio);

    // Anchor 001.jpg FLUSH to left: 0 so the real snow-bench bleeds naturally off the left edge!
    const coverSize = Math.min(height * 0.9, width * 0.45);
    const coverTop = (height - coverSize) * 0.44;

    coverEl.style.width = `${Math.round(coverSize)}px`;
    coverEl.style.height = `${Math.round(coverSize)}px`;
    coverEl.style.left = `0px`;
    coverEl.style.top = `${Math.round(coverTop)}px`;

    // Exact snow-bench photo strip band inside 001.jpg (y = 53.7% .. 87.0%)
    const bandTop = coverTop + coverSize * 0.537;
    const bandBot = coverTop + coverSize * 0.870;
    const bandH = bandBot - bandTop;

    const rightLeft = Math.round(coverSize + Math.max(16, width * 0.018));
    const rightMargin = Math.round(Math.max(28, width * 0.032));
    const rightWidth = Math.max(280, width - rightLeft - rightMargin);

    const edTop = Math.round(Math.max(46, coverTop + coverSize * 0.03));
    editorial.style.left = `${rightLeft}px`;
    editorial.style.top = `${edTop}px`;
    editorial.style.width = `${rightWidth}px`;
    editorial.style.height = `${Math.max(150, Math.round(bandTop - edTop - 14))}px`;

    dock.style.left = `${rightLeft}px`;
    dock.style.top = `${Math.round(bandBot + 14)}px`;
    dock.style.width = `${rightWidth}px`;

    layout = { bandTop, bandBot, bandH, rightLeft, rightWidth };
  }

  computeLayout();
  let lastActiveLine = -2;

  return {
    onClockStatus(label, isYt) {
      statusEl.textContent = label.toLowerCase();
      clockBtn.textContent = isYt ? "audio: yt" : "audio: visual";
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
      computeLayout();
    },
    draw(dt, t, snd, dur) {
      const trk = tracker.step(dt, t, snd);
      const { bandTop, bandH, rightLeft, rightWidth } = layout;

      bgCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      bgCtx.fillStyle = "#FFFFFF";
      bgCtx.fillRect(0, 0, width, height);

      // Right-side Soft-Focus Cyanotype Snow-Drift Print (aligned EXACTLY to y = bandTop .. bandBot!)
      bgCtx.save();
      bgCtx.beginPath();
      bgCtx.rect(rightLeft, bandTop, rightWidth, bandH);
      bgCtx.clip();

      // Velvety blue-hour overcast backdrop matching the bench snowfield tones
      const rGrad = bgCtx.createLinearGradient(rightLeft, bandTop, rightLeft, bandTop + bandH);
      rGrad.addColorStop(0, "#75A1C6");
      rGrad.addColorStop(0.36, "#4D7DA6");
      rGrad.addColorStop(0.72, "#193A57");
      rGrad.addColorStop(1, "#0B2235");
      bgCtx.fillStyle = rGrad;
      bgCtx.fillRect(rightLeft, bandTop, rightWidth, bandH);

      // 18 smooth, pillowy Bezier snow-drift ridges (soft analog contours, zero jagged sawtooths!)
      const layers = 18;
      const pts = 22;
      const bands = ["high", "mid", "rms", "low", "kick"];
      for (let l = 0; l < layers; l++) {
        const vFrac = l / (layers - 1);
        const baseY = bandTop + bandH * (0.18 + vFrac * 0.78);
        const lagOffset = (1 - vFrac) * 2.4;
        const bandName = bands[Math.floor(vFrac * (bands.length - 0.01))];
        const depth = Math.pow(vFrac, 1.25);

        const coords = [];
        for (let s = 0; s <= pts; s++) {
          const u = s / pts;
          const x = rightLeft + u * rightWidth;
          // Smooth 3-sample temporal average for velvety snow-mound curves
          const t0 = Math.max(0, t - lagOffset - (1 - u) * 1.6);
          const e = (sound.at(t0 - 0.12, bandName) + sound.at(t0, bandName) * 2 + sound.at(t0 + 0.12, bandName)) / 4;
          const swell =
            Math.sin(u * Math.PI * 2.2 + l * 0.65 + t * 0.28) * 5.5 +
            Math.cos(u * Math.PI * 4.1 - l * 1.1 + seeded(l + 5) * 4) * 2.8;
          const lift = (e * (22 + depth * 22) + (l === layers - 1 ? snd.kick * 10 : 0)) * (0.25 + 0.75 * Math.sin(u * Math.PI));
          coords.push([x, baseY - lift + swell * (0.5 + e * 0.6)]);
        }

        // Smooth quadratic midpoint Bezier curve through all drift control points
        bgCtx.beginPath();
        bgCtx.moveTo(rightLeft, bandTop + bandH + 6);
        bgCtx.lineTo(coords[0][0], coords[0][1]);
        for (let i = 1; i < coords.length - 1; i++) {
          const mx = (coords[i][0] + coords[i + 1][0]) * 0.5;
          const my = (coords[i][1] + coords[i + 1][1]) * 0.5;
          bgCtx.quadraticCurveTo(coords[i][0], coords[i][1], mx, my);
        }
        const last = coords[coords.length - 1];
        bgCtx.lineTo(last[0], last[1]);
        bgCtx.lineTo(rightLeft + rightWidth, bandTop + bandH + 6);
        bgCtx.closePath();

        // Soft frost-cyan upper mounds grading down into deep Prussian navy bench shadows
        const fillR = Math.round(lerp(214, 12, vFrac));
        const fillG = Math.round(lerp(232, 36, vFrac));
        const fillB = Math.round(lerp(246, 56, vFrac));
        bgCtx.fillStyle = `rgba(${fillR}, ${fillG}, ${fillB}, ${(0.22 + depth * 0.58).toFixed(3)})`;
        bgCtx.fill();

        // Delicate frosted crest glow (never harsh digital outline)
        const rimAlpha = clamp(0.14 + (1 - vFrac) * 0.38 + (l % 4 === trk.barBeat ? snd.beatPulse * 0.18 : 0), 0.08, 0.72);
        bgCtx.strokeStyle = vFrac < 0.5 ? `rgba(235, 246, 255, ${rimAlpha.toFixed(3)})` : `rgba(142, 182, 214, ${(rimAlpha * 0.65).toFixed(3)})`;
        bgCtx.lineWidth = 1.1;
        bgCtx.stroke();
      }

      // Soft analog cyanotype atmospheric mist veil + 35mm film grain over the whole strip
      const mist = bgCtx.createLinearGradient(rightLeft, bandTop, rightLeft, bandTop + bandH);
      mist.addColorStop(0, "rgba(226, 240, 250, 0.18)");
      mist.addColorStop(0.5, "rgba(110, 155, 194, 0.06)");
      mist.addColorStop(1, "rgba(11, 34, 53, 0.22)");
      bgCtx.fillStyle = mist;
      bgCtx.fillRect(rightLeft, bandTop, rightWidth, bandH);

      const gPat = bgCtx.createPattern(grainTile, "repeat");
      if (gPat) {
        bgCtx.fillStyle = gPat;
        bgCtx.fillRect(rightLeft, bandTop, rightWidth, bandH);
      }

      // Delicate beat-step ticks etched along the top margin of the cyanotype strip
      const tickCount = 16;
      const activeTick = ((snd.beatIndex % tickCount) + tickCount) % tickCount;
      for (let i = 0; i < tickCount; i++) {
        const tx = rightLeft + ((i + 0.5) / tickCount) * rightWidth;
        const lit = i === activeTick;
        bgCtx.fillStyle = lit ? "#FFFFFF" : "rgba(226, 240, 250, 0.28)";
        bgCtx.fillRect(tx - 1, bandTop + 5, lit ? 2.5 : 1.5, lit ? 8 + snd.beatPulse * 5 : 4.5);
      }
      bgCtx.restore();

      // Snowfall strictly on layer behind lyrics (crisp over cyanotype strip, delicate in margins)
      snowCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      snowCtx.clearRect(0, 0, width, height);
      const wind = 0.01 + snd.rms * 0.06 + snd.high * 0.035;
      for (const f of flakes) {
        const fx = ((f.x + t * wind + Math.sin(t * 0.7 + f.phase) * 0.012) % 1 + 1) % 1 * width;
        const fy = ((f.y + t * f.vy * (0.55 + snd.rms * 1.8)) % 1 + 1) % 1 * height;
        const overPhoto = fy >= bandTop && fy <= bandTop + bandH;
        const alpha = clamp((overPhoto ? 0.44 : 0.22) + snd.high * 0.3, 0.08, 0.82);
        snowCtx.globalAlpha = alpha;
        if (f.isStar) {
          snowCtx.font = `${Math.round(7 + f.sz * 1.8)}px sans-serif`;
          snowCtx.fillStyle = overPhoto ? "#E2F0FA" : "#8BAFD0";
          snowCtx.fillText("★", fx, fy);
        } else {
          snowCtx.fillStyle = overPhoto ? "#E2F0FA" : "#A6C5DF";
          snowCtx.beginPath();
          snowCtx.arc(fx, fy, f.sz, 0, Math.PI * 2);
          snowCtx.fill();
        }
      }
      snowCtx.globalAlpha = 1;

      // Full-Song Swiss Lyric Sheet highlight
      let activeIdx = -1;
      for (let i = 0; i < lineEls.length; i++) {
        if (lineEls[i].t <= t + 0.15) activeIdx = i;
        else break;
      }
      const rawLyrics = track.lyrics || [];
      let inRest = false;
      for (let i = rawLyrics.length - 1; i >= 0; i--) {
        if (rawLyrics[i].t <= t + 0.15) {
          inRest = !rawLyrics[i].text;
          break;
        }
      }
      restEl.classList.toggle("show", inRest);

      if (activeIdx !== lastActiveLine) {
        lastActiveLine = activeIdx;
        for (let i = 0; i < lineEls.length; i++) {
          lineEls[i].el.classList.toggle("active", i === activeIdx && !inRest);
          lineEls[i].el.classList.toggle("past", i < activeIdx || (i === activeIdx && inRest));
        }
      } else if (activeIdx >= 0) {
        lineEls[activeIdx].el.classList.toggle("active", !inRest);
      }

      // Bottom Swiss Scrubber & Smooth Replay Curve
      const pct = dur > 0 ? clamp(t / dur, 0, 1) : 0;
      fillEl.style.width = `${(pct * 100).toFixed(2)}%`;
      knobEl.style.left = `${(pct * 100).toFixed(2)}%`;
      timeEl.textContent = `${fmtTime(t)} / ${fmtTime(dur)}`;
      drawSmoothReplay(graphEl, track, pct, {
        fillUnplayed: "rgba(139, 175, 208, 0.18)",
        strokeUnplayed: "rgba(139, 175, 208, 0.45)",
        fillPlayed: "rgba(30, 115, 184, 0.3)",
        strokePlayed: "#1E73B8",
        lineWidth: 1.4,
      });
    },
    dispose() {},
  };
}
