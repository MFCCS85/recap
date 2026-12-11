// Flagship Album World: NINATAHEC — "ninatahec+2" (#3 ënlhejda brhénmara, 120 BPM)
// Round 2 Visual Polish (incorporating visual critic QA):
// - ZERO CSS mix-blend-mode stacking traps! The cover is rendered directly onto canvas:
//   * Pink Acts (I, II, IV): crisp contrast-enhanced 003.jpg seamlessly on pure #FFFFFF
//   * Act III (3/4 Cathedral Peak): offscreen pixel-masked cover where white -> alpha 0 and
//     pink hearts/sparkles are mathematically recolored to exact moonlight ice-blue (#A8DEFF),
//     floating seamlessly over smooth semicircular Gothic cathedral arches (ZERO black box!)
// - Act I: removed awkward floating rectangles; pure airy Y2K hearts + 6-ray & 4-ray airbrush flares
// - Act II ("Fairy Punk Overdrive"): unmistakably escalated with radial 6-ray hot-magenta starburst
//   speed-beams, crisp pixel-sparkle shockwave rings, and double-stroked pixel-heart beat echoes
// - Custom pink/ice-blue volume slider track (zero dark grey/black pixels on white!)

import { drawSmoothReplay, fmtTime } from "../engine.js";
import { clamp, lerp, makeBeatTracker, seeded, smoothstep } from "../rhythm.js";

const STYLE_ID = "style-view-ninatahec";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .nina-world {
      position: relative; width: 100%; height: 100%; overflow: hidden;
      background: #ffffff; color: #FF62AD;
      font-family: "Plus Jakarta Sans", system-ui, sans-serif;
      user-select: none;
    }
    .nina-canvas {
      position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1;
    }

    .nina-top {
      position: absolute; top: 18px; left: 26px; right: 26px; z-index: 10;
      display: flex; justify-content: space-between; align-items: flex-start;
      pointer-events: none;
    }
    .nina-left-id { display: flex; flex-direction: column; gap: 4px; pointer-events: auto; }
    .nina-title-link { text-decoration: none; color: inherit; display: flex; align-items: baseline; gap: 10px; }
    .nina-rank {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 13px; font-weight: 700; opacity: 0.72;
    }
    .nina-title {
      font-family: "Syne", "Plus Jakarta Sans", sans-serif;
      font-size: clamp(20px, 2.3vw, 30px); font-weight: 700; letter-spacing: -0.02em; line-height: 1.05;
    }
    .nina-title.choral {
      font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-weight: 600; letter-spacing: 0.02em;
    }
    .nina-sub {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.75;
    }

    .nina-right-acts { display: flex; align-items: center; gap: 8px; pointer-events: auto; }
    .nina-act-badge {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.1em; text-transform: uppercase; padding: 5px 10px;
      border-radius: 99px; border: 1px solid currentColor; opacity: 0.85;
    }
    .nina-pill {
      appearance: none; background: transparent; color: inherit;
      border: 1px solid currentColor; border-radius: 99px;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.1em; text-transform: uppercase; padding: 5px 12px;
      cursor: pointer; transition: opacity 0.16s ease, transform 0.16s ease;
    }
    .nina-pill:hover { opacity: 0.7; transform: translateY(-1px); }

    .nina-dock {
      position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%);
      width: min(640px, 86vw); z-index: 10; display: flex; flex-direction: column; gap: 5px;
      pointer-events: auto;
    }
    .nina-graph-wrap { width: 100%; height: 26px; cursor: pointer; }
    .nina-graph { width: 100%; height: 26px; display: block; }
    .nina-rail {
      position: relative; width: 100%; height: 2px; cursor: pointer;
      background: rgba(255, 98, 173, 0.24);
    }
    .nina-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: currentColor; }
    .nina-knob {
      position: absolute; top: 50%; left: 0%; transform: translate(-50%, -50%);
      font-size: 13px; line-height: 1; pointer-events: none;
    }
    .nina-ctrl-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 2px; }
    .nina-ctrl-grp { display: flex; align-items: center; gap: 10px; }
    .nina-btn {
      appearance: none; border: none; background: transparent; color: inherit;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 600;
      letter-spacing: 0.06em; text-transform: lowercase; padding: 2px 5px; cursor: pointer;
    }
    .nina-btn.primary { border: 1px solid currentColor; border-radius: 99px; padding: 2px 11px; }
    .nina-time {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px;
      opacity: 0.82; font-variant-numeric: tabular-nums;
    }
    /* Custom track color so zero black/grey pixels ever appear on pure white! */
    .nina-vol {
      -webkit-appearance: none; appearance: none; width: 68px; height: 3px;
      background: #FFD8EC; border-radius: 99px; outline: none; cursor: pointer;
    }
    .nina-vol::-webkit-slider-thumb {
      -webkit-appearance: none; appearance: none; width: 10px; height: 10px;
      border-radius: 50%; background: #FF62AD; cursor: pointer;
    }
    .nina-vol.choral { background: rgba(168, 224, 255, 0.28); }
    .nina-vol.choral::-webkit-slider-thumb { background: #A8DEFF; }
  `;
  document.head.appendChild(st);
}

const PIXEL_HEART = [
  "0011100011100",
  "0100010100010",
  "1000001000001",
  "1000000000001",
  "1000000000001",
  "0100000000010",
  "0010000000100",
  "0001000001000",
  "0000100010000",
  "0000010100000",
  "0000001000000",
];

function drawPixelHeart(ctx, cx, cy, pxSize, color, haloColor, alpha) {
  const rows = PIXEL_HEART.length;
  const cols = PIXEL_HEART[0].length;
  const ox = Math.round(cx - (cols * pxSize) * 0.5);
  const oy = Math.round(cy - (rows * pxSize) * 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (haloColor) {
    ctx.fillStyle = haloColor;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (PIXEL_HEART[r][c] === "1") {
          ctx.fillRect(ox + c * pxSize - 1, oy + r * pxSize - 1, pxSize + 2, pxSize + 2);
        }
      }
    }
  }
  ctx.fillStyle = color;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (PIXEL_HEART[r][c] === "1") {
        ctx.fillRect(ox + c * pxSize, oy + r * pxSize, pxSize, pxSize);
      }
    }
  }
  ctx.restore();
}

function drawAirbrushFlare(ctx, cx, cy, radius, rays, coreCol, midCol, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;

  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.44);
  core.addColorStop(0, coreCol);
  core.addColorStop(0.45, midCol);
  core.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.44, 0, Math.PI * 2);
  ctx.fill();

  const angles = rays === 6
    ? [Math.PI / 2, -Math.PI / 2, Math.PI / 6, -Math.PI / 6, (5 * Math.PI) / 6, (-5 * Math.PI) / 6]
    : [Math.PI / 2, -Math.PI / 2, 0, Math.PI];

  for (let i = 0; i < angles.length; i++) {
    const a = angles[i];
    const isVert = i < 2;
    const len = isVert ? radius * 1.2 : radius * (rays === 6 ? 0.74 : 0.82);
    const thick = isVert ? Math.max(1.8, radius * 0.085) : Math.max(1.3, radius * 0.065);

    ctx.save();
    ctx.rotate(a);
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, coreCol);
    grad.addColorStop(0.45, midCol);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -thick);
    ctx.quadraticCurveTo(len * 0.45, -thick * 0.25, len, 0);
    ctx.quadraticCurveTo(len * 0.45, thick * 0.25, 0, thick);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// Pre-build 2 mathematically pure transparent cover layers from 003.jpg:
// 1) pinkSprite: pure #FFFFFF removed to alpha=0, pink hearts/sparkles boosted cleanly
// 2) blueSprite: exact same ink alpha recolored to cold cathedral moonlight blue (#A8DEFF)
// Zero black box, zero seam, zero green-teal inversion artifacts!
function buildCoverSprites(img) {
  const sz = 640;
  const pinkC = document.createElement("canvas");
  pinkC.width = sz;
  pinkC.height = sz;
  const pCtx = pinkC.getContext("2d");
  pCtx.drawImage(img, 0, 0, sz, sz);
  const src = pCtx.getImageData(0, 0, sz, sz);

  const blueC = document.createElement("canvas");
  blueC.width = sz;
  blueC.height = sz;
  const bCtx = blueC.getContext("2d");
  const pOut = pCtx.createImageData(sz, sz);
  const bOut = bCtx.createImageData(sz, sz);

  const d = src.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    // On pure white (255,255,255) g=255 -> ink=0; on hot pink (#FF62AD) g=98 -> ink=1
    const ink = clamp((252 - g) / 155, 0, 1);
    const a = Math.round(Math.pow(ink, 0.88) * 255);

    // Crisp hot-pink sprite (slightly boosted saturation so cover matches crisp wing hearts)
    pOut.data[i] = 255;
    pOut.data[i + 1] = Math.round(lerp(178, 86, ink));
    pOut.data[i + 2] = Math.round(lerp(218, 168, ink));
    pOut.data[i + 3] = a;

    // Cold nocturnal cathedral moonlight ice-blue sprite (#A8DEFF -> #EAF7FF core)
    bOut.data[i] = Math.round(lerp(148, 224, ink));
    bOut.data[i + 1] = Math.round(lerp(208, 244, ink));
    bOut.data[i + 2] = 255;
    bOut.data[i + 3] = Math.min(255, Math.round(a * 1.12));
  }
  pCtx.putImageData(pOut, 0, 0);
  bCtx.putImageData(bOut, 0, 0);
  return { pinkC, blueC };
}

export function mount({ world, track, song, coverImg, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "nina-world";

  const mainCanvas = document.createElement("canvas");
  mainCanvas.className = "nina-canvas";

  const topBar = document.createElement("div");
  topBar.className = "nina-top";
  const ytHref = controls.ytUrl(track, song);
  topBar.innerHTML = `
    <div class="nina-left-id">
      <a class="nina-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
        <span class="nina-rank">${String(song.rank).padStart(2, "0")}</span>
        <span class="nina-title" data-role="title"></span>
      </a>
      <div class="nina-sub">⋆｡°✩✧NINATAHEC✧✩°｡⋆ · ninatahec+2 · conlang · ${song.scrobbles}×</div>
    </div>
    <div class="nina-right-acts">
      <span class="nina-act-badge" data-role="act">ACT I · TOY-BOX</span>
      <button type="button" class="nina-pill" data-act="close">← wall</button>
    </div>
  `;
  topBar.querySelector('[data-role="title"]').textContent = song.title;

  const dock = document.createElement("div");
  dock.className = "nina-dock";
  dock.innerHTML = `
    <div class="nina-graph-wrap" data-role="seek-area">
      <canvas class="nina-graph" data-role="graph"></canvas>
    </div>
    <div class="nina-rail" data-role="rail">
      <div class="nina-fill" data-role="fill"></div>
      <div class="nina-knob" data-role="knob">♡</div>
    </div>
    <div class="nina-ctrl-row">
      <div class="nina-ctrl-grp">
        <button type="button" class="nina-btn" data-act="prev">← prev</button>
        <button type="button" class="nina-btn primary" data-act="play">pause</button>
        <button type="button" class="nina-btn" data-act="next">next →</button>
        <span class="nina-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="nina-ctrl-grp">
        <button type="button" class="nina-btn" data-act="clock">audio: yt</button>
        <input type="range" class="nina-vol" min="0" max="100" value="${controls.getVolume()}">
      </div>
    </div>
  `;

  root.append(mainCanvas, topBar, dock);
  world.appendChild(root);

  const ctx = mainCanvas.getContext("2d");
  const titleEl = topBar.querySelector('[data-role="title"]');
  const actEl = topBar.querySelector('[data-role="act"]');
  const graphEl = dock.querySelector('[data-role="graph"]');
  const seekArea = dock.querySelector('[data-role="seek-area"]');
  const railEl = dock.querySelector('[data-role="rail"]');
  const fillEl = dock.querySelector('[data-role="fill"]');
  const knobEl = dock.querySelector('[data-role="knob"]');
  const timeEl = dock.querySelector('[data-role="time"]');
  const playBtn = dock.querySelector('[data-act="play"]');
  const clockBtn = dock.querySelector('[data-act="clock"]');
  const volEl = dock.querySelector(".nina-vol");

  topBar.querySelector('[data-act="close"]').addEventListener("click", () => controls.close());
  dock.querySelector('[data-act="prev"]').addEventListener("click", () => controls.prev());
  dock.querySelector('[data-act="next"]').addEventListener("click", () => controls.next());
  playBtn.addEventListener("click", () => {
    playBtn.textContent = controls.togglePlay() ? "pause" : "play";
  });
  clockBtn.addEventListener("click", () => {
    clockBtn.textContent = controls.toggleClockSource() ? "audio: yt" : "audio: visual";
  });
  volEl.addEventListener("input", (e) => controls.setVolume(Number(e.target.value)));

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

  let sprites = coverImg ? buildCoverSprites(coverImg) : null;
  if (!sprites) {
    const img = new Image();
    img.onload = () => { sprites = buildCoverSprites(img); };
    img.src = "assets/covers/003.jpg";
  }

  const tracker = makeBeatTracker(4);

  const wingHearts = Array.from({ length: 16 }, (_, i) => {
    const leftSide = i % 2 === 0;
    return {
      x: leftSide ? 0.05 + seeded(i * 4 + 1) * 0.25 : 0.70 + seeded(i * 4 + 1) * 0.25,
      y: 0.14 + seeded(i * 4 + 2) * 0.64,
      px: i % 3 === 0 ? 4 : i % 3 === 1 ? 3 : 2,
      vy: 0.015 + seeded(i * 4 + 3) * 0.032,
      phase: seeded(i * 4 + 4) * Math.PI * 2,
    };
  });

  // Balanced 6-ray & 4-ray feathered starbursts matching 003.jpg's exact brush language
  const wingFlares = Array.from({ length: 30 }, (_, i) => {
    const leftSide = i % 2 === 0;
    return {
      x: leftSide ? 0.04 + seeded(i * 5 + 11) * 0.28 : 0.68 + seeded(i * 5 + 11) * 0.28,
      y: 0.12 + seeded(i * 5 + 12) * 0.68,
      r: 16 + seeded(i * 5 + 13) * 36,
      rays: i % 2 === 0 ? 6 : 4,
      phase: seeded(i * 5 + 14) * Math.PI * 2,
      speed: 1.4 + seeded(i * 5 + 15) * 2.4,
    };
  });

  const microDots = Array.from({ length: 48 }, (_, i) => ({
    x: seeded(i * 3 + 31),
    y: 0.08 + seeded(i * 3 + 32) * 0.74,
    sz: i % 3 === 0 ? 3 : 2,
    phase: seeded(i * 3 + 33) * Math.PI * 2,
  }));

  const burstHearts = [];

  let width = w;
  let height = h;
  let ratio = dpr;

  function sizeCanvas() {
    mainCanvas.width = Math.floor(width * ratio);
    mainCanvas.height = Math.floor(height * ratio);
  }
  sizeCanvas();

  return {
    onClockStatus(_label, isYt) {
      clockBtn.textContent = isYt ? "audio: yt" : "audio: visual";
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
      sizeCanvas();
    },
    draw(dt, t, snd, dur) {
      const trk = tracker.step(dt, t, snd);

      const punkAmt = smoothstep(43, 50, t) * (1 - smoothstep(182, 196, t));
      const choralAmt = smoothstep(182, 198, t) * (1 - smoothstep(234, 245, t));

      // Fairy Punk overdrive beat bursts: shockwave rings + double-stroked heart fountains!
      if ((trk.onBeat || trk.kickHit) && punkAmt > 0.25) {
        tracker.rings.push({
          age: 0,
          life: 0.85,
          strength: 0.65 + snd.kick * 0.55,
          accent: trk.onDownbeat,
        });
        const side = trk.barBeat % 2 === 0 ? -1 : 1;
        burstHearts.push({
          x: width * (0.5 + side * (0.14 + seeded(snd.beatIndex * 7) * 0.18)),
          y: height * (0.28 + seeded(snd.beatIndex * 11) * 0.34),
          vx: side * (48 + snd.kick * 85),
          vy: -(24 + seeded(snd.beatIndex * 13) * 55),
          px: trk.onDownbeat ? 5 : 4,
          age: 0,
          life: 1.05,
        });
      }
      for (let i = burstHearts.length - 1; i >= 0; i--) {
        const bh = burstHearts[i];
        bh.age += dt;
        bh.x += bh.vx * dt;
        bh.y += bh.vy * dt;
        if (bh.age >= bh.life) burstHearts.splice(i, 1);
      }

      // Sync UI colors smoothly from #FF62AD -> #A8DEFF moonlight blue
      const inkR = Math.round(lerp(255, 168, choralAmt));
      const inkG = Math.round(lerp(98, 222, choralAmt));
      const inkB = Math.round(lerp(173, 255, choralAmt));
      root.style.color = `rgb(${inkR}, ${inkG}, ${inkB})`;
      railEl.style.background = choralAmt > 0.45 ? "rgba(168, 222, 255, 0.24)" : "rgba(255, 98, 173, 0.24)";
      volEl.classList.toggle("choral", choralAmt > 0.45);
      titleEl.classList.toggle("choral", choralAmt > 0.45);
      actEl.textContent =
        choralAmt > 0.45
          ? "ACT III · NOCTURNAL CATHEDRAL CHORALS"
          : punkAmt > 0.35
          ? "ACT II · FAIRY PUNK OVERDRIVE"
          : t > 200
          ? "ACT IV · TOY-BOX RETURN"
          : "ACT I · BUBBLY TOY-BOX PRELUDE";

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // 1) Pure #FFFFFF background smoothly eclipsing into cold midnight cathedral blue (#060E22 -> #0F234A)
      const bgR0 = Math.round(lerp(255, 6, choralAmt));
      const bgG0 = Math.round(lerp(255, 14, choralAmt));
      const bgB0 = Math.round(lerp(255, 34, choralAmt));
      const bgR1 = Math.round(lerp(255, 15, choralAmt));
      const bgG1 = Math.round(lerp(255, 35, choralAmt));
      const bgB1 = Math.round(lerp(255, 74, choralAmt));
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, `rgb(${bgR0}, ${bgG0}, ${bgB0})`);
      bgGrad.addColorStop(1, `rgb(${bgR1}, ${bgG1}, ${bgB1})`);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.46;

      // 2) ACT II ("FAIRY PUNK OVERDRIVE") — energetic radial hot-magenta starburst beams & crisp pixel shockwave rings!
      if (punkAmt > 0.03) {
        ctx.save();
        ctx.globalAlpha = punkAmt;

        // Soft cotton-candy pink overdrive halo behind the center constellation
        const overdriveAura = ctx.createRadialGradient(cx, cy, 30, cx, cy, Math.min(width, height) * 0.58);
        overdriveAura.addColorStop(0, `rgba(255, 110, 186, ${(0.18 + snd.kick * 0.18).toFixed(3)})`);
        overdriveAura.addColorStop(0.55, `rgba(255, 188, 224, ${(0.09 + snd.mid * 0.1).toFixed(3)})`);
        overdriveAura.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = overdriveAura;
        ctx.fillRect(0, 0, width, height);

        // 12 crisp radial starburst speed-rays flashing out from center on 120 BPM kicks
        const rays = 12;
        const rot = t * 0.25 + trk.barBeat * 0.12;
        for (let i = 0; i < rays; i++) {
          const a = rot + (i / rays) * Math.PI * 2;
          const activeRay = (i % 4) === trk.barBeat;
          const r0 = Math.min(width, height) * 0.22;
          const r1 = r0 + Math.min(width, height) * (activeRay ? 0.28 + snd.kick * 0.22 : 0.14 + snd.high * 0.14);
          const grad = ctx.createLinearGradient(
            cx + Math.cos(a) * r0, cy + Math.sin(a) * r0,
            cx + Math.cos(a) * r1, cy + Math.sin(a) * r1
          );
          grad.addColorStop(0, activeRay ? "rgba(255, 46, 147, 0.58)" : "rgba(255, 148, 204, 0.34)");
          grad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = activeRay ? 4.5 : 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
          ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          ctx.stroke();
        }

        // Crisp pixelated concentric overdrive pulse rings expanding on beats
        for (const ring of tracker.rings) {
          const u = ring.age / ring.life;
          const rr = Math.min(width, height) * (0.2 + u * 0.42);
          ctx.save();
          ctx.strokeStyle = ring.accent ? "#FF2E93" : "#FF9ED0";
          ctx.globalAlpha = punkAmt * (1 - u) * 0.52 * ring.strength;
          ctx.lineWidth = ring.accent ? 2.5 : 1.5;
          ctx.setLineDash([6, 8]);
          ctx.beginPath();
          ctx.arc(cx, cy, rr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // 3) ACT III (3/4 PEAK — Cold Nocturnal Cathedral Chorals): Smooth circular Gothic arches!
      if (choralAmt > 0.02) {
        ctx.save();
        ctx.globalAlpha = choralAmt;

        // Cold lunar radiance behind the ice-blue constellation
        const aura = ctx.createRadialGradient(cx, cy, 18, cx, cy, Math.min(width, height) * 0.64);
        aura.addColorStop(0, `rgba(168, 224, 255, ${(0.28 + snd.rms * 0.24).toFixed(3)})`);
        aura.addColorStop(0.45, "rgba(56, 118, 212, 0.18)");
        aura.addColorStop(1, "rgba(6, 14, 34, 0)");
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, width, height);

        // Smooth semicircular/pointed cathedral choir arches (true ctx.arc — zero faceted polygons!)
        const archCount = 9;
        const archW = width / archCount;
        for (let i = 0; i < archCount; i++) {
          const dist = Math.abs(i - (archCount - 1) * 0.5) / ((archCount - 1) * 0.5);
          const colH = height * (0.46 + (1 - dist) * 0.34) * (0.88 + snd.mid * 0.16);
          const x0 = i * archW + 10;
          const x1 = (i + 1) * archW - 10;
          const xm = (x0 + x1) * 0.5;
          const rad = (x1 - x0) * 0.5;
          const topY = height - colH;

          const pGrad = ctx.createLinearGradient(xm, topY, xm, height);
          pGrad.addColorStop(0, `rgba(202, 240, 255, ${(0.26 + snd.beatPulse * 0.14).toFixed(3)})`);
          pGrad.addColorStop(0.5, "rgba(84, 152, 236, 0.11)");
          pGrad.addColorStop(1, "rgba(6, 14, 34, 0)");
          ctx.fillStyle = pGrad;

          ctx.beginPath();
          ctx.moveTo(x0, height);
          ctx.lineTo(x0, topY + rad);
          ctx.arc(xm, topY + rad, rad, Math.PI, 0, false);
          ctx.lineTo(x1, height);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = `rgba(180, 230, 255, ${(0.2 + (1 - dist) * 0.22).toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4) Transparent-Masked Cover Constellation (ZERO BLACK BOX EVER!)
      if (sprites) {
        const covSz = Math.min(height * 0.62, width * 0.44) * (1 + punkAmt * snd.beatPulse * 0.055 + choralAmt * snd.rms * 0.03);
        const dx = cx - covSz * 0.5;
        const dy = cy - covSz * 0.5;

        if (1 - choralAmt > 0.01) {
          ctx.save();
          ctx.globalAlpha = 1 - choralAmt;
          ctx.drawImage(sprites.pinkC, dx, dy, covSz, covSz);
          ctx.restore();
        }
        if (choralAmt > 0.01) {
          ctx.save();
          ctx.globalAlpha = choralAmt;
          ctx.globalCompositeOperation = "screen";
          ctx.drawImage(sprites.blueC, dx, dy, covSz, covSz);
          ctx.restore();
        }
      }

      // 5) Wing Dual-Material Extension (6-ray + 4-ray Airbrush Star-Flares & Chunky Pixel Hearts)
      const heartCol = choralAmt > 0.45 ? "#B8ECFF" : punkAmt > 0.35 ? "#FF2E93" : "#F45BA3";
      const heartHalo = choralAmt > 0.45 ? "rgba(128, 210, 255, 0.36)" : "rgba(255, 162, 210, 0.48)";
      const flareCore = choralAmt > 0.45 ? "#EAF8FF" : punkAmt > 0.35 ? "#FF389C" : "#FF62AD";
      const flareMid = choralAmt > 0.45 ? "rgba(136, 214, 255, 0.72)" : "#FFC8E5";

      for (let i = 0; i < wingFlares.length; i++) {
        const f = wingFlares[i];
        const fx = f.x * width;
        const fy = f.y * height + Math.sin(t * 0.8 + f.phase) * 6;
        const twinkle = 0.45 + 0.55 * Math.sin(t * f.speed + f.phase);
        const onBeatBoost = (i % 4) === trk.barBeat ? snd.beatPulse * (0.45 + punkAmt * 0.35) : 0;
        const rr = f.r * (0.55 + twinkle * 0.45 + snd.high * 0.48 + onBeatBoost);
        const alpha = clamp(0.28 + twinkle * 0.55 + onBeatBoost * 0.3, 0.16, 0.96);
        drawAirbrushFlare(ctx, fx, fy, rr, f.rays, flareCore, flareMid, alpha);
      }

      for (let i = 0; i < wingHearts.length; i++) {
        const hItem = wingHearts[i];
        const hx = hItem.x * width + Math.sin(t * 0.9 + hItem.phase) * 8;
        const hy = ((hItem.y - t * hItem.vy * (0.6 + punkAmt * 1.9)) % 0.72 + 0.72) % 0.72 * height + height * 0.1;
        const beatStep = (i % 4) === trk.barBeat && snd.beatPulse > 0.42 ? 1 : 0;
        const pxSize = hItem.px + beatStep;
        const alpha = clamp(0.48 + (beatStep ? 0.45 : 0.18) + punkAmt * 0.22, 0.32, 0.96);
        // Double-stroked jitter echo during Fairy Punk overdrive!
        if (punkAmt > 0.35 && beatStep) {
          drawPixelHeart(ctx, hx + 6, hy - 4, pxSize, "#FFC2E2", null, 0.65 * punkAmt);
        }
        drawPixelHeart(ctx, hx, hy, pxSize, heartCol, heartHalo, alpha);
      }

      for (const bh of burstHearts) {
        const u = bh.age / bh.life;
        drawPixelHeart(ctx, bh.x, bh.y, bh.px, heartCol, heartHalo, (1 - u) * 0.92);
      }

      ctx.fillStyle = choralAmt > 0.45 ? "#B8ECFF" : "#FF8DC4";
      for (const d of microDots) {
        ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(t * 2.2 + d.phase));
        ctx.fillRect(Math.round(d.x * width), Math.round(d.y * height), d.sz, d.sz);
      }
      ctx.globalAlpha = 1;

      // Clean dark-navy bottom veil during Act III so transport sits crisply above cathedral pillars
      if (choralAmt > 0.05) {
        const bVeil = ctx.createLinearGradient(0, height * 0.78, 0, height);
        bVeil.addColorStop(0, "rgba(6, 14, 34, 0)");
        bVeil.addColorStop(0.55, `rgba(6, 14, 34, ${(0.72 * choralAmt).toFixed(3)})`);
        bVeil.addColorStop(1, `rgba(6, 14, 34, ${(0.92 * choralAmt).toFixed(3)})`);
        ctx.fillStyle = bVeil;
        ctx.fillRect(0, height * 0.78, width, height * 0.22);
      }

      // 6) Update bottom scrubber & smooth replay curve
      const pct = dur > 0 ? clamp(t / dur, 0, 1) : 0;
      fillEl.style.width = `${(pct * 100).toFixed(2)}%`;
      knobEl.style.left = `${(pct * 100).toFixed(2)}%`;
      timeEl.textContent = `${fmtTime(t)} / ${fmtTime(dur)}`;
      drawSmoothReplay(graphEl, track, pct, {
        fillUnplayed: choralAmt > 0.45 ? "rgba(168, 222, 255, 0.14)" : "rgba(255, 98, 173, 0.10)",
        strokeUnplayed: choralAmt > 0.45 ? "rgba(168, 222, 255, 0.36)" : "rgba(255, 98, 173, 0.34)",
        fillPlayed: choralAmt > 0.45 ? "rgba(168, 222, 255, 0.36)" : "rgba(255, 98, 173, 0.28)",
        strokePlayed: choralAmt > 0.45 ? "#A8DEFF" : "#FF62AD",
        lineWidth: 1.5,
      });
    },
    dispose() {},
  };
}
