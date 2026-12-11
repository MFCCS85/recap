// Flagship Album World: Drake — "ICEMAN" (#11 Janice STFU, 171 BPM)
// Round 3 — Full 3D Spatial Depth + High-Fashion Editorial Typography Upgrade:
// - Full-viewport 3D Obsidian Luxury Studio Chamber (Three.js) with true Z-depth:
//   * Glossy wet-obsidian reflective floor with real inverted mirror reflection + refracted AB caustic light pool
//   * Receding 3D perspective studio rails & volumetric paparazzi flash-light cones sweeping on kicks
//   * Sculptural Brilliant-Cut AB Diamond + 42 orbiting pavé-rhinestone crystal facets + counter-rotating chrome bands
//   * 3-plane Z-depth floating bokeh crystal dust & slow breathing cinematic camera orbit
// - High-fashion luxury editorial typography: giant Bebas Neue rank + Bodoni Moda high-contrast serif title
//   + italic Bodoni Moda cinema-grade active lyrics with chromatic beat flare & receding depth lines

import * as THREE from "../lib/three.module.min.js";
import { drawSmoothReplay, fmtTime } from "../engine.js";
import { clamp, makeBeatTracker, seeded } from "../rhythm.js";

const STYLE_ID = "style-view-iceman-v3";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .ice-world {
      position: relative; width: 100%; height: 100%; overflow: hidden;
      background: #000000; color: #F5F8FA;
      font-family: "Plus Jakarta Sans", system-ui, sans-serif;
      user-select: none;
    }
    /* Full-stage 3D obsidian chamber fills right/background space with real depth */
    .ice-three-wrap {
      position: absolute; inset: 0; z-index: 1; pointer-events: none;
    }
    .ice-three-wrap canvas {
      width: 100% !important; height: 100% !important; display: block;
    }
    .ice-streak-canvas {
      position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 2; pointer-events: none;
    }
    .ice-cover-wrap {
      position: absolute; left: 0; bottom: 0; z-index: 3;
      width: min(86vh, 46vw); height: min(86vh, 46vw);
      pointer-events: none;
      mix-blend-mode: lighten;
      -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 84%, transparent 100%);
      mask-image: linear-gradient(90deg, #000 0%, #000 84%, transparent 100%);
    }
    .ice-cover {
      width: 100%; height: 100%; object-fit: contain; object-position: left bottom; display: block;
    }

    .ice-top {
      position: absolute; top: 20px; left: 26px; right: 26px; z-index: 12;
      display: flex; justify-content: space-between; align-items: center;
      pointer-events: none;
    }
    .ice-pill {
      pointer-events: auto; appearance: none; background: rgba(0, 0, 0, 0.72);
      border: 1px solid rgba(255, 255, 255, 0.24); color: #DCE6F0;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.14em; text-transform: uppercase; padding: 6px 13px;
      border-radius: 1px; cursor: pointer; backdrop-filter: blur(8px);
      transition: border-color 0.16s, color 0.16s;
    }
    .ice-pill:hover { border-color: #6CE5F0; color: #FFFFFF; }

    .ice-bracelet { display: flex; align-items: center; gap: 5px; pointer-events: auto; }
    .ice-bead {
      width: 23px; height: 23px; border-radius: 50%;
      background: radial-gradient(circle at 34% 28%, #FFFFFF 0%, #DCDFE4 55%, #757C84 100%);
      color: #111316; font-family: "Bebas Neue", sans-serif;
      font-size: 14px; letter-spacing: 0.03em; display: grid; place-items: center;
      box-shadow: 0 3px 12px rgba(0,0,0,0.9), inset 0 -2px 3px rgba(0,0,0,0.38);
    }

    /* Editorial luxury layout on right half — breathes around the 3D diamond showcase */
    .ice-panel {
      position: absolute; left: 46.5vw; right: 3.4vw; top: 8.2vh; bottom: 20px;
      z-index: 8; display: flex; flex-direction: column; justify-content: space-between;
      pointer-events: none;
    }
    .ice-head {
      pointer-events: auto; display: flex; align-items: flex-start; gap: 16px;
      max-width: 32vw;
    }
    .ice-rank {
      font-family: "Bebas Neue", sans-serif;
      font-size: clamp(54px, 5.8vw, 78px); line-height: 0.84;
      color: transparent;
      -webkit-text-stroke: 1.4px rgba(108, 229, 240, 0.92);
      text-shadow: 0 0 26px rgba(108, 229, 240, 0.28);
      letter-spacing: 0.02em; flex-shrink: 0;
    }
    .ice-title-block { display: flex; flex-direction: column; gap: 5px; }
    .ice-title-link { text-decoration: none; color: inherit; display: inline-block; }
    .ice-title-link:hover .ice-title { text-shadow: 0 0 22px rgba(108, 229, 240, 0.72); }
    .ice-title {
      font-family: "Bodoni Moda", Georgia, serif;
      font-size: clamp(28px, 3.2vw, 44px); font-weight: 700; letter-spacing: -0.02em;
      color: #FFFFFF; line-height: 0.96; text-transform: uppercase;
    }
    .ice-rule {
      width: 64px; height: 1px; margin: 3px 0;
      background: linear-gradient(90deg, #6CE5F0, rgba(245, 214, 142, 0.7), transparent);
    }
    .ice-sub {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10.5px;
      letter-spacing: 0.18em; text-transform: uppercase; color: rgba(217, 228, 236, 0.68);
    }
    .ice-sub em {
      font-family: "Bodoni Moda", Georgia, serif; font-style: italic; font-size: 13px;
      letter-spacing: 0.06em; text-transform: none; color: #F5D68E; margin-right: 6px;
    }

    /* Editorial cinema-grade lyric stack perched cleanly above the reflective floor dock */
    .ice-lyrics {
      pointer-events: auto; margin-top: auto; margin-bottom: 14px;
      display: flex; flex-direction: column; justify-content: flex-end;
      gap: 6px; max-width: 49vw; min-height: 172px;
      background: linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.62) 28%, rgba(0,0,0,0.82) 100%);
      padding: 22px 12px 6px 0;
    }
    .ice-line {
      font-family: "Plus Jakarta Sans", system-ui, sans-serif;
      font-size: clamp(12.5px, 1.05vw, 15px); font-weight: 500; line-height: 1.3;
      letter-spacing: 0.03em; color: rgba(154, 168, 184, 0.56); cursor: pointer;
      padding-left: 12px; border-left: 1px solid rgba(255,255,255,0.08);
      transition: color 0.18s ease, transform 0.2s ease, border-color 0.2s ease;
    }
    .ice-line:hover { color: #FFFFFF; }
    .ice-line.near {
      color: rgba(196, 210, 224, 0.78);
      border-left-color: rgba(108, 229, 240, 0.32);
    }
    .ice-line.active {
      font-family: "Bodoni Moda", Georgia, serif; font-style: italic; font-weight: 700;
      font-size: clamp(22px, 2.25vw, 31px); line-height: 1.14; letter-spacing: -0.01em;
      color: #FFFFFF; padding-left: 14px;
      border-left: 2px solid #6CE5F0;
      text-shadow: -2px 0 16px rgba(108, 229, 240, 0.62), 2px 0 14px rgba(242, 143, 184, 0.42);
    }

    .ice-dock { pointer-events: auto; width: 100%; display: flex; flex-direction: column; gap: 6px; }
    .ice-graph-wrap { width: 100%; height: 24px; cursor: pointer; }
    .ice-graph { width: 100%; height: 24px; display: block; }
    .ice-rail {
      position: relative; width: 100%; height: 2px; background: rgba(255, 255, 255, 0.18); cursor: pointer;
    }
    .ice-fill {
      position: absolute; left: 0; top: 0; height: 100%; width: 0%;
      background: linear-gradient(90deg, #6CE5F0, #FFFFFF 65%, #F5D68E);
    }
    .ice-knob {
      position: absolute; top: 50%; left: 0%; width: 9px; height: 9px;
      background: #FFFFFF; transform: translate(-50%, -50%) rotate(45deg);
      box-shadow: 0 0 14px #6CE5F0, 0 0 6px #FFFFFF; pointer-events: none;
    }
    .ice-ctrl-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 2px; }
    .ice-ctrl-grp { display: flex; align-items: center; gap: 10px; }
    .ice-btn {
      appearance: none; border: none; background: transparent; color: rgba(226, 236, 245, 0.8);
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 600;
      letter-spacing: 0.08em; text-transform: uppercase; padding: 2px 5px; cursor: pointer;
    }
    .ice-btn:hover { color: #FFFFFF; }
    .ice-btn.primary {
      border: 1px solid rgba(255, 255, 255, 0.42); color: #FFFFFF; padding: 3px 11px; border-radius: 1px;
    }
    .ice-btn.primary:hover { border-color: #6CE5F0; background: rgba(108, 229, 240, 0.14); }
    .ice-time {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px;
      color: rgba(226, 236, 245, 0.72); font-variant-numeric: tabular-nums;
    }
    .ice-vol {
      -webkit-appearance: none; appearance: none; width: 68px; height: 3px;
      background: rgba(255, 255, 255, 0.24); border-radius: 99px; outline: none; cursor: pointer;
    }
    .ice-vol::-webkit-slider-thumb {
      -webkit-appearance: none; appearance: none; width: 10px; height: 10px;
      border-radius: 50%; background: #FFFFFF; box-shadow: 0 0 6px #6CE5F0; cursor: pointer;
    }
  `;
  document.head.appendChild(st);
}

// Sharp jewelry-cut faceted brilliant diamond geometry (table + star/bezel crown + girdle + pavilion)
function makeBrilliantDiamondGeometry() {
  const segs = 12;
  const rTable = 0.56;
  const yTable = 0.58;
  const rGirdle = 1.08;
  const yGirdle = 0.18;
  const yCulet = -1.06;

  const pos = [];
  const pushTri = (a, b, c) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const ring = (r, y, offset = 0) =>
    Array.from({ length: segs }, (_, i) => {
      const a = (i / segs) * Math.PI * 2 + offset;
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    });

  const topCenter = [0, yTable, 0];
  const culet = [0, yCulet, 0];
  const tablePts = ring(rTable, yTable, 0);
  const midCrown = ring((rTable + rGirdle) * 0.52, (yTable + yGirdle) * 0.52, Math.PI / segs);
  const girdlePts = ring(rGirdle, yGirdle, 0);

  for (let i = 0; i < segs; i++) {
    const n = (i + 1) % segs;
    pushTri(topCenter, tablePts[n], tablePts[i]);
    pushTri(tablePts[i], tablePts[n], midCrown[i]);
    pushTri(tablePts[n], girdlePts[n], midCrown[i]);
    pushTri(tablePts[i], midCrown[i], girdlePts[i]);
    pushTri(midCrown[i], girdlePts[n], girdlePts[i]);
    pushTri(girdlePts[i], girdlePts[n], culet);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function makeGlintTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const cx = 64;
  const cy = 64;
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 34);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(0.25, "rgba(180,242,255,0.68)");
  core.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, 128, 128);

  const rays = [
    [0, 62, 3.0],
    [Math.PI / 2, 62, 3.0],
    [Math.PI / 4, 34, 1.8],
    [-Math.PI / 4, 34, 1.8],
  ];
  for (const [ang, len, thick] of rays) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    const g = ctx.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0, "rgba(108,229,240,0)");
    g.addColorStop(0.5, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(245,214,142,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-len, -thick * 0.5, len * 2, thick);
    ctx.restore();
  }
  return new THREE.CanvasTexture(c);
}

// Refracted prismatic caustic glow pool on the glossy obsidian studio floor
function makeCausticTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 256, 256);
  const g1 = ctx.createRadialGradient(128, 128, 6, 128, 128, 122);
  g1.addColorStop(0, "rgba(255, 255, 255, 0.55)");
  g1.addColorStop(0.28, "rgba(108, 229, 240, 0.36)");
  g1.addColorStop(0.58, "rgba(242, 143, 184, 0.16)");
  g1.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 256, 256);

  // Delicate diamond facet light rays projected across the studio floor
  ctx.save();
  ctx.translate(128, 128);
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    const rg = ctx.createLinearGradient(0, 0, 120, 0);
    const col = i % 3 === 0 ? "108,229,240" : i % 3 === 1 ? "245,214,142" : "242,143,184";
    rg.addColorStop(0, `rgba(${col}, 0.45)`);
    rg.addColorStop(0.6, `rgba(${col}, 0.14)`);
    rg.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(14, -2);
    ctx.lineTo(122, -9);
    ctx.lineTo(122, 9);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  return new THREE.CanvasTexture(c);
}

// High-contrast Studio-Flash PMREM environment map
function buildStudioFlashEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x000000);

  const addPanel = (col, x, y, z, w, h) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };

  addPanel(0xffffff, 0, 4.8, 4.4, 7.0, 2.2);
  addPanel(0xffffff, -4.6, 2.2, 3.6, 4.0, 3.4);
  addPanel(0x6ce5f0, 5.4, 1.5, 2.4, 3.4, 5.8);
  addPanel(0xf5d68e, -5.0, -2.4, 2.0, 3.6, 4.4);
  addPanel(0xf28fb8, 2.8, -4.5, 2.6, 4.4, 2.8);
  addPanel(0xd9e8f5, 0, 0, -6.2, 7.4, 2.2);

  const rt = pmrem.fromScene(envScene, 0.02);
  pmrem.dispose();
  return rt.texture;
}

export function mount({ world, track, song, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "ice-world";

  const threeWrap = document.createElement("div");
  threeWrap.className = "ice-three-wrap";

  const streakCanvas = document.createElement("canvas");
  streakCanvas.className = "ice-streak-canvas";

  const coverWrap = document.createElement("div");
  coverWrap.className = "ice-cover-wrap";
  coverWrap.innerHTML = `<img class="ice-cover" src="assets/covers/011.jpg" alt="Drake — ICEMAN">`;

  const topBar = document.createElement("div");
  topBar.className = "ice-top";
  topBar.innerHTML = `
    <button type="button" class="ice-pill" data-act="close">← WALL (ESC)</button>
    <div class="ice-bracelet" aria-label="ICEMAN">
      ${"ICEMAN".split("").map((ch) => `<span class="ice-bead">${ch}</span>`).join("")}
    </div>
  `;

  const panel = document.createElement("div");
  panel.className = "ice-panel";
  const ytHref = controls.ytUrl(track, song);
  panel.innerHTML = `
    <div class="ice-head">
      <div class="ice-rank">${String(song.rank).padStart(2, "0")}</div>
      <div class="ice-title-block">
        <a class="ice-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
          <span class="ice-title"></span>
        </a>
        <div class="ice-rule"></div>
        <div class="ice-sub"><em>Drake</em> ICEMAN · ${song.scrobbles}× · ${track.bpm || 171} BPM</div>
      </div>
    </div>
    <div class="ice-lyrics" data-role="lyrics"></div>
    <div class="ice-dock">
      <div class="ice-graph-wrap" data-role="seek-area">
        <canvas class="ice-graph" data-role="graph"></canvas>
      </div>
      <div class="ice-rail" data-role="rail">
        <div class="ice-fill" data-role="fill"></div>
        <div class="ice-knob" data-role="knob"></div>
      </div>
      <div class="ice-ctrl-row">
        <div class="ice-ctrl-grp">
          <button type="button" class="ice-btn" data-act="prev">← PREV</button>
          <button type="button" class="ice-btn primary" data-act="play">PAUSE</button>
          <button type="button" class="ice-btn" data-act="next">NEXT →</button>
          <span class="ice-time" data-role="time">0:00 / 0:00</span>
        </div>
        <div class="ice-ctrl-grp">
          <button type="button" class="ice-btn" data-act="clock">AUDIO: YT</button>
          <input type="range" class="ice-vol" min="0" max="100" value="${controls.getVolume()}">
        </div>
      </div>
    </div>
  `;
  panel.querySelector(".ice-title").textContent = song.title;

  root.append(threeWrap, streakCanvas, coverWrap, panel, topBar);
  world.appendChild(root);

  const sCtx = streakCanvas.getContext("2d");
  const lyrWrap = panel.querySelector('[data-role="lyrics"]');
  const graphEl = panel.querySelector('[data-role="graph"]');
  const seekArea = panel.querySelector('[data-role="seek-area"]');
  const railEl = panel.querySelector('[data-role="rail"]');
  const fillEl = panel.querySelector('[data-role="fill"]');
  const knobEl = panel.querySelector('[data-role="knob"]');
  const timeEl = panel.querySelector('[data-role="time"]');
  const playBtn = panel.querySelector('[data-act="play"]');
  const clockBtn = panel.querySelector('[data-act="clock"]');

  topBar.querySelector('[data-act="close"]').addEventListener("click", () => controls.close());
  panel.querySelector('[data-act="prev"]').addEventListener("click", () => controls.prev());
  panel.querySelector('[data-act="next"]').addEventListener("click", () => controls.next());
  playBtn.addEventListener("click", () => {
    playBtn.textContent = controls.togglePlay() ? "PAUSE" : "PLAY";
  });
  clockBtn.addEventListener("click", () => {
    clockBtn.textContent = controls.toggleClockSource() ? "AUDIO: YT" : "AUDIO: VISUAL";
  });
  panel.querySelector(".ice-vol").addEventListener("input", (e) => controls.setVolume(Number(e.target.value)));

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

  const synced = (track.lyrics || []).filter((l) => l.text && l.text.trim().length > 0);
  let lastRenderedIdx = -999;

  function renderLyricWindow(activeIdx) {
    lyrWrap.innerHTML = "";
    const start = Math.max(0, activeIdx - 1);
    const end = Math.min(synced.length - 1, Math.max(3, activeIdx + 2));
    for (let i = start; i <= end; i++) {
      const div = document.createElement("div");
      const dist = Math.abs(i - activeIdx);
      div.className = "ice-line" + (i === activeIdx ? " active" : dist === 1 ? " near" : "");
      div.textContent = synced[i].text;
      div.addEventListener("click", () => controls.seek(synced[i].t));
      lyrWrap.appendChild(div);
    }
  }
  if (synced.length) renderLyricWindow(0);

  // ============================================================
  // Full-Viewport 3D Obsidian Luxury Studio Chamber (Three.js)
  // ============================================================
  let renderer = null;
  let scene = null;
  let camera = null;
  let heroRoot = null;
  let diamondGroup = null;
  let reflectGroup = null;
  let ringBandA = null;
  let ringBandB = null;
  let paveRing = null;
  let causticMesh = null;
  let beamA = null;
  let beamB = null;
  let dustPoints = null;
  let flashLight = null;
  let glintA = null;
  let glintB = null;
  const pillars = [];

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearColor(0x000000, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.42;
    threeWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.068);
    scene.environment = buildStudioFlashEnv(renderer);

    camera = new THREE.PerspectiveCamera(35, w / Math.max(1, h), 0.1, 60);
    camera.position.set(0.25, 0.78, 8.6);
    camera.lookAt(1.55, -0.04, 0);

    // Direct paparazzi camera flash + AB spectral rim lights
    flashLight = new THREE.PointLight(0xffffff, 11.0, 28, 1.2);
    flashLight.position.set(0.2, 2.8, 5.2);
    scene.add(flashLight);

    const cyanRim = new THREE.PointLight(0x6ce5f0, 7.2, 24, 1.25);
    cyanRim.position.set(5.4, 1.8, 2.6);
    scene.add(cyanRim);

    const goldRim = new THREE.PointLight(0xf5d68e, 6.0, 22, 1.25);
    goldRim.position.set(-1.6, -0.6, 3.0);
    scene.add(goldRim);

    const roseRim = new THREE.PointLight(0xf28fb8, 5.2, 22, 1.25);
    roseRim.position.set(3.2, -1.8, 3.4);
    scene.add(roseRim);

    // Anchor the entire 3D showcase cleanly inside the mid-right pocket (zero title or lyric overlap!)
    heroRoot = new THREE.Group();
    heroRoot.position.set(2.15, 0.08, 0);
    scene.add(heroRoot);

    // --- 1) Deep Receding Obsidian Architecture (Z-depth perspective tunnel & glossy studio floor!) ---
    const floorY = -1.62;
    const floorMat = new THREE.MeshPhysicalMaterial({
      color: 0x05070a,
      metalness: 0.72,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 0.9,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 34), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, floorY, -5);
    heroRoot.add(floor);

    // Hairline chrome floor perspective rails receding into the black void
    const railMat = new THREE.MeshBasicMaterial({ color: 0x2d434e, transparent: true, opacity: 0.42 });
    for (let i = -3; i <= 3; i++) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.004, 24), railMat);
      rail.position.set(i * 1.45, floorY + 0.005, -6.5);
      heroRoot.add(rail);
    }
    for (let z = 1; z >= -14; z -= 2.2) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(11, 0.004, 0.012), railMat);
      cross.position.set(0, floorY + 0.005, z);
      heroRoot.add(cross);
    }

    // Receding glossy obsidian monolith columns framed cleanly on outer right depth (clear of STFU!)
    const pillarMat = new THREE.MeshPhysicalMaterial({
      color: 0x080a0e,
      metalness: 0.85,
      roughness: 0.16,
      envMapIntensity: 1.3,
    });
    const edgeLightMat = new THREE.MeshBasicMaterial({ color: 0x6ce5f0, transparent: true, opacity: 0.45 });
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      const pg = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.4, 0.28), pillarMat);
      pg.add(box);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.02, 5.4, 0.02), edgeLightMat.clone());
      trim.position.set(-side * 0.145, 0, 0.145);
      pg.add(trim);
      pg.position.set(side * (2.85 + tier * 1.35), floorY + 2.7, -3.4 - tier * 3.4);
      heroRoot.add(pg);
      pillars.push({ group: pg, trim, baseZ: pg.position.z });
    }

    // Refracted AB-crystal caustic light pool on the floor beneath the diamond
    const causticTex = makeCausticTexture();
    causticMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({
        map: causticTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    causticMesh.rotation.x = -Math.PI / 2;
    causticMesh.position.set(0, floorY + 0.012, 0);
    heroRoot.add(causticMesh);

    // Subtle volumetric paparazzi spotlight cones cutting diagonally through the dark depth
    const makeBeam = (col, x, rotZ) => {
      const g = new THREE.ConeGeometry(2.1, 10.5, 24, 1, true);
      const m = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.055,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(x, 2.2, -3.4);
      mesh.rotation.z = rotZ;
      heroRoot.add(mesh);
      return mesh;
    };
    beamA = makeBeam(0x6ce5f0, -1.3, -0.34);
    beamB = makeBeam(0xf5d68e, 1.9, 0.28);

    // --- 2) Hero Sculptural AB Diamond + Orbiting Pavé Rhinestones + Mirror-Chrome Bands ---
    const diamondMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      metalness: 0.95,
      roughness: 0.03,
      iridescence: 1.0,
      iridescenceIOR: 1.48,
      iridescenceThicknessRange: [160, 680],
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.8,
      flatShading: true,
    });
    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f2fa,
      metalness: 0.98,
      roughness: 0.06,
      envMapIntensity: 2.4,
    });

    const diamondGeo = makeBrilliantDiamondGeometry();

    diamondGroup = new THREE.Group();
    diamondGroup.position.set(0.32, 0.14, 0.15);
    heroRoot.add(diamondGroup);

    const diamondMesh = new THREE.Mesh(diamondGeo, diamondMat);
    diamondMesh.scale.setScalar(0.78);
    diamondMesh.rotation.x = 0.28;
    diamondGroup.add(diamondMesh);

    // Sleek elliptical orbital chrome bands (strictly framed inside y=185..455px — zero title/lyric overlap!)
    ringBandA = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.014, 12, 96), chromeMat);
    ringBandA.rotation.set(1.34, 0.24, 0);
    diamondGroup.add(ringBandA);

    ringBandB = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.01, 12, 96), chromeMat);
    ringBandB.rotation.set(1.22, -0.28, 0.18);
    diamondGroup.add(ringBandB);

    // 42 instanced miniature faceted pavé-rhinestone studs orbiting in a sleek low-profile elliptical ring!
    const studGeo = new THREE.OctahedronGeometry(0.048, 0);
    paveRing = new THREE.InstancedMesh(studGeo, diamondMat, 42);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const r = 1.24 + (i % 3) * 0.16;
      const y = Math.sin(a * 3) * 0.11;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.rotation.set(a, a * 1.7, i * 0.4);
      const sc = 0.65 + seeded(i * 11 + 3) * 0.8;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      paveRing.setMatrixAt(i, dummy.matrix);
    }
    paveRing.rotation.set(0.18, 0, -0.14);
    diamondGroup.add(paveRing);

    // Real inverted glossy-floor mirror reflection of the diamond
    const reflectMat = new THREE.MeshPhysicalMaterial({
      color: 0x8ccad8,
      metalness: 0.9,
      roughness: 0.16,
      iridescence: 0.85,
      transparent: true,
      opacity: 0.26,
      envMapIntensity: 1.5,
      flatShading: true,
    });
    reflectGroup = new THREE.Group();
    const refDiamond = new THREE.Mesh(diamondGeo, reflectMat);
    refDiamond.scale.set(0.78, -0.78, 0.78);
    refDiamond.rotation.x = -0.28;
    reflectGroup.add(refDiamond);
    const refRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.012, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0x6ce5f0, transparent: true, opacity: 0.14 })
    );
    refRing.rotation.set(-1.34, 0.24, 0);
    reflectGroup.add(refRing);
    reflectGroup.position.set(0.32, floorY * 2 - 0.14, 0.15);
    heroRoot.add(reflectGroup);

    // Additive paparazzi lens-flare star glints on diamond facets
    const glintTex = makeGlintTexture();
    const gMatA = new THREE.SpriteMaterial({
      map: glintTex,
      color: 0xffffff,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
    });
    const gMatB = gMatA.clone();
    gMatB.color = new THREE.Color(0x9ceeff);

    glintA = new THREE.Sprite(gMatA);
    glintA.position.set(-0.62, 0.62, 0.78);
    diamondGroup.add(glintA);

    glintB = new THREE.Sprite(gMatB);
    glintB.position.set(0.84, 0.18, 0.72);
    diamondGroup.add(glintB);

    // --- 3) Soft Circular Bokeh Crystal Dust Motes spanning mid/far Z planes (zero blocky squares!) ---
    const dustCount = 130;
    const dustPos = new Float32Array(dustCount * 3);
    const dustCol = new Float32Array(dustCount * 3);
    const palette = [new THREE.Color(0xffffff), new THREE.Color(0x6ce5f0), new THREE.Color(0xf5d68e), new THREE.Color(0xf28fb8)];
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (seeded(i * 7 + 1) - 0.5) * 12;
      dustPos[i * 3 + 1] = -0.9 + seeded(i * 7 + 2) * 4.4;
      dustPos[i * 3 + 2] = -10.5 + seeded(i * 7 + 3) * 11.2; // stays behind camera near-plane!
      const c = palette[i % palette.length];
      dustCol[i * 3] = c.r;
      dustCol[i * 3 + 1] = c.g;
      dustCol[i * 3 + 2] = c.b;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute("color", new THREE.BufferAttribute(dustCol, 3));
    dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        size: 0.14,
        map: glintTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    heroRoot.add(dustPoints);
  } catch (err) {
    console.warn("Three.js init skipped:", err);
  }

  // Sparse leftward shutter-drag chromatic flash streaks (kept clear of the lyric reading band)
  const streaks = Array.from({ length: 34 }, (_, i) => {
    const upperBand = i % 3 !== 0;
    return {
      x: 0.05 + seeded(i * 5 + 1) * 0.92,
      y: upperBand ? 0.04 + seeded(i * 5 + 2) * 0.34 : 0.40 + seeded(i * 5 + 2) * 0.45,
      avoidRight: !upperBand,
      len: 22 + seeded(i * 5 + 3) * 86,
      hue: i % 3 === 0 ? "#6CE5F0" : i % 3 === 1 ? "#F5D68E" : "#F28FB8",
    };
  });

  const tracker = makeBeatTracker(4);
  let width = w;
  let height = h;
  let ratio = dpr;
  let recoil = 0;
  let recoilVel = 0;
  let flashBurst = 0;

  function resizeAll() {
    streakCanvas.width = Math.floor(width * ratio);
    streakCanvas.height = Math.floor(height * ratio);
    if (renderer && camera) {
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    }
  }
  resizeAll();

  return {
    onClockStatus(_label, isYt) {
      clockBtn.textContent = isYt ? "AUDIO: YT" : "AUDIO: VISUAL";
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
      resizeAll();
    },
    draw(dt, t, snd, dur) {
      const trk = tracker.step(dt, t, snd);

      if (trk.kickHit || trk.onDownbeat) {
        recoilVel += (trk.onDownbeat ? 2.2 : 1.3) * (0.45 + snd.low);
        flashBurst = Math.min(1, flashBurst + (trk.onDownbeat ? 1.0 : 0.62));
      }
      recoilVel += (-125 * recoil - 15 * recoilVel) * dt;
      recoil = clamp(recoil + recoilVel * dt, -0.34, 0.34);
      flashBurst *= Math.exp(-dt * 9.0);

      // 1) Render Full-Viewport 3D Obsidian Luxury Chamber
      if (renderer && scene && camera && diamondGroup) {
        const camAngle = Math.sin(t * 0.24) * 0.36;
        camera.position.x = 0.25 + camAngle;
        camera.position.y = 0.76 + Math.cos(t * 0.32) * 0.12 - recoil * 0.06;
        camera.position.z = 8.55 - Math.max(0, recoil) * 0.24;
        camera.lookAt(1.85, -0.06, -0.5);

        const yHover = 0.14 + Math.sin(t * 1.05) * 0.06 - recoil * 0.10;
        const rotY = t * 0.45 + recoil * 0.48;
        const rotZ = Math.sin(t * 0.34) * 0.14;
        const sc = 1 + Math.max(0, recoil) * 0.11;

        diamondGroup.position.y = yHover;
        diamondGroup.rotation.y = rotY;
        diamondGroup.rotation.z = rotZ;
        diamondGroup.scale.setScalar(sc);

        ringBandA.rotation.z = t * 0.52;
        ringBandB.rotation.y = -t * 0.38;
        paveRing.rotation.y = -t * 0.65;

        // Sync inverted floor reflection seamlessly
        reflectGroup.position.y = -3.24 - yHover;
        reflectGroup.rotation.y = rotY;
        reflectGroup.rotation.z = -rotZ;
        reflectGroup.scale.setScalar(sc);

        causticMesh.rotation.z = t * 0.28;
        const cSc = 0.92 + flashBurst * 0.28 + snd.low * 0.18;
        causticMesh.scale.set(cSc, cSc, 1);
        causticMesh.material.opacity = clamp(0.46 + flashBurst * 0.45 + snd.low * 0.2, 0.25, 0.95);

        beamA.rotation.z = -0.32 + Math.sin(t * 0.6) * 0.12;
        beamA.material.opacity = 0.038 + flashBurst * 0.085 + snd.high * 0.03;
        beamB.rotation.z = 0.26 + Math.cos(t * 0.52) * 0.12;
        beamB.material.opacity = 0.032 + snd.beatPulse * 0.075;

        for (let i = 0; i < pillars.length; i++) {
          const p = pillars[i];
          const lit = (i % 4) === trk.barBeat;
          p.trim.material.opacity = lit ? 0.85 : 0.2 + snd.rms * 0.25;
        }

        dustPoints.rotation.y = t * 0.04;
        dustPoints.position.y = Math.sin(t * 0.4) * 0.12;

        flashLight.intensity = 8.5 + flashBurst * 13.5 + snd.high * 3.8;

        const gScaleA = 0.85 + flashBurst * 1.1 + snd.high * 0.5;
        const gScaleB = 0.55 + snd.beatPulse * 0.85 + snd.high * 0.38;
        glintA.scale.set(gScaleA, gScaleA, 1);
        glintA.material.opacity = clamp(0.45 + flashBurst * 0.55, 0.2, 1);
        glintB.scale.set(gScaleB, gScaleB, 1);
        glintB.material.opacity = clamp(0.32 + snd.beatPulse * 0.65, 0.15, 0.95);

        renderer.render(scene, camera);
      }

      // 2) Transparent Overlay: Slow-Shutter Leftward Chromatic Streaks
      sCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      sCtx.clearRect(0, 0, width, height);

      const dragStretch = 0.55 + snd.high * 1.35 + flashBurst * 1.25;
      for (let i = 0; i < streaks.length; i++) {
        const s = streaks[i];
        const xNorm = ((s.x - t * (0.014 + snd.rms * 0.03)) % 0.96 + 0.96) % 0.96;
        if (s.avoidRight && xNorm > 0.44) continue;

        const active = (i % 4) === trk.barBeat;
        const sx = xNorm * width;
        const sy = s.y * height;
        const len = s.len * dragStretch * (active ? 1.5 : 0.72);
        const alpha = clamp((active ? 0.42 + flashBurst * 0.42 : 0.1 + snd.high * 0.22), 0.03, 0.88);

        const grad = sCtx.createLinearGradient(sx, sy, sx - len, sy);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.28, s.hue);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");

        sCtx.save();
        sCtx.globalAlpha = alpha;
        sCtx.strokeStyle = grad;
        sCtx.lineWidth = active ? 2.0 : 1.0;
        sCtx.beginPath();
        sCtx.moveTo(sx, sy);
        sCtx.lineTo(sx - len, sy);
        sCtx.stroke();
        if (active) {
          sCtx.fillStyle = "#FFFFFF";
          sCtx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
        }
        sCtx.restore();
      }

      // 3) Synced editorial lyric stack
      if (synced.length) {
        let activeIdx = 0;
        for (let i = 0; i < synced.length; i++) {
          if (synced[i].t <= t + 0.14) activeIdx = i;
          else break;
        }
        if (activeIdx !== lastRenderedIdx) {
          lastRenderedIdx = activeIdx;
          renderLyricWindow(activeIdx);
        }
      }

      // 4) Smooth silver-diamond bottom scrubber & replay silhouette
      const pct = dur > 0 ? clamp(t / dur, 0, 1) : 0;
      fillEl.style.width = `${(pct * 100).toFixed(2)}%`;
      knobEl.style.left = `${(pct * 100).toFixed(2)}%`;
      timeEl.textContent = `${fmtTime(t)} / ${fmtTime(dur)}`;
      drawSmoothReplay(graphEl, track, pct, {
        fillUnplayed: "rgba(217, 228, 236, 0.12)",
        strokeUnplayed: "rgba(217, 228, 236, 0.30)",
        fillPlayed: "rgba(108, 229, 240, 0.32)",
        strokePlayed: "#FFFFFF",
        lineWidth: 1.6,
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
