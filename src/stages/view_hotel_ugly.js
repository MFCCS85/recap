// Flagship Album World: Hotel Ugly — "Shut up My Moms Calling" (#2 Sped Up & #12 Original)
// - Seamless grainy 35mm autumn woods extension of 002.jpg: dark pine canopy (#161C12) above + warm
//   copper pine-needle forest floor (#7D4322 -> #3B2011) below!
// - Three.js 3D Hero: Faceted Mirrored DISCO BALL suspended by a dark wire from an overhead pine branch,
//   reflecting a split-hemisphere procedural envMap (pale #CFE4EA overcast sky on top, copper #A4592E
//   leaves below — matching the real disco ball in 002.jpg!), sweeping crisp mirrorball light speckles
//   across the dark woods + subtle ransom-note magazine cutout typography & coiled phone-line pulse!

import * as THREE from "../lib/three.module.min.js";
import { clamp, makeBeatTracker, seeded } from "../rhythm.js";
import { cleanCues, wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-hotel-ugly-v1";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .hu-world { position: relative; width: 100%; height: 100%; overflow: hidden; background: #191f14;
      color: #EEF2EC; font-family: "Plus Jakarta Sans", system-ui, sans-serif; user-select: none; }
    .hu-bg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; }
    .hu-three { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; }
    .hu-three canvas { width: 100% !important; height: 100% !important; display: block; }
    .hu-cover-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 3; pointer-events: none; }

    .hu-top { position: absolute; top: 16px; right: 24px; z-index: 12; display: flex; gap: 10px; align-items: center; }
    .hu-status { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; letter-spacing: 0.1em;
      color: rgba(207, 228, 234, 0.78); text-transform: uppercase; }
    .hu-pill { appearance: none; cursor: pointer; background: rgba(18, 22, 16, 0.82); color: #EEF4F7;
      border: 1px solid rgba(207, 228, 234, 0.45); font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; padding: 5px 12px; border-radius: 2px; }
    .hu-pill:hover { background: #CFE4EA; color: #121610; }

    .hu-head { position: absolute; z-index: 8; }
    .hu-ransom-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .hu-tile-num {
      display: inline-block; background: #D6331F; color: #FFF8F0;
      font-family: "Bebas Neue", sans-serif; font-size: 20px; line-height: 1;
      padding: 4px 8px 3px; transform: rotate(-4deg);
      box-shadow: 2px 3px 0 rgba(0, 0, 0, 0.65);
    }
    .hu-tile-tag {
      display: inline-block; background: #1AA4B5; color: #0B1214;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; font-weight: 800;
      letter-spacing: 0.1em; text-transform: uppercase; padding: 4px 8px;
      transform: rotate(2deg); box-shadow: 2px 3px 0 rgba(0, 0, 0, 0.6);
    }
    .hu-tile-bpm {
      display: inline-block; background: #E28816; color: #121610;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; font-weight: 800;
      padding: 4px 7px; transform: rotate(-1.5deg); box-shadow: 2px 3px 0 rgba(0, 0, 0, 0.6);
    }
    .hu-title-link { color: inherit; text-decoration: none; display: block; margin-top: 8px; }
    .hu-title {
      font-family: "Bricolage Grotesque", "Syne", sans-serif;
      font-size: clamp(23px, 2.55vw, 35px); font-weight: 800; letter-spacing: -0.025em;
      line-height: 1.04; color: #F5F2EB; text-shadow: 0 3px 14px rgba(10, 12, 8, 0.9);
    }

    /* Clean upper-mid right lyrics well above the hanging 3D disco ball & copper floor */
    .hu-lyrics { position: absolute; z-index: 8; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
    .hu-ln {
      font-family: "Plus Jakarta Sans", system-ui, sans-serif; font-size: clamp(13.5px, 1.2vw, 16.5px);
      font-weight: 600; line-height: 1.26; color: rgba(226, 232, 224, 0.64); cursor: pointer;
      transition: color .18s ease;
    }
    .hu-ln:hover { color: #FFFFFF; }
    .hu-ln.past { color: rgba(206, 212, 204, 0.42); }
    .hu-ln.active {
      background: #F4EFE6; color: #161C12; font-family: "Bricolage Grotesque", sans-serif;
      font-size: clamp(18px, 1.8vw, 24px); font-weight: 800; line-height: 1.15;
      padding: 4px 10px; transform: rotate(-0.8deg);
      box-shadow: 4px 4px 0 #D6331F, 0 8px 20px rgba(0, 0, 0, 0.65);
    }

    .hu-dock { position: absolute; z-index: 12; display: flex; flex-direction: column; gap: 5px; }
    .hu-graph-wrap { width: 100%; height: 22px; cursor: pointer; }
    .hu-graph { width: 100%; height: 22px; display: block; }
    .hu-rail { position: relative; width: 100%; height: 2px; background: rgba(238, 244, 247, 0.28); cursor: pointer; }
    .hu-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: #CFE4EA; }
    .hu-knob { position: absolute; top: 50%; left: 0%; width: 10px; height: 10px; border-radius: 50%;
      background: #EEF4F7; border: 2px solid #D6331F; transform: translate(-50%, -50%); pointer-events: none; }
    .hu-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .hu-grp { display: flex; align-items: center; gap: 10px; }
    .hu-btn { appearance: none; border: none; background: transparent; color: #EEF4F7; cursor: pointer;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 600;
      letter-spacing: 0.06em; text-transform: uppercase; padding: 2px 5px; }
    .hu-btn:hover { color: #CFE4EA; }
    .hu-btn.primary { border: 1px solid rgba(207, 228, 234, 0.65); padding: 2px 10px; border-radius: 2px; }
    .hu-time { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; color: rgba(238, 244, 247, 0.8); font-variant-numeric: tabular-nums; }
    .hu-vol { -webkit-appearance: none; appearance: none; width: 68px; height: 3px; border-radius: 99px;
      background: rgba(207, 228, 234, 0.34); outline: none; cursor: pointer; }
    .hu-vol::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 10px; border-radius: 50%; background: #EEF4F7; }
  `;
  document.head.appendChild(st);
}

// Bright Split-Hemisphere Autumn Woods PMREM envMap (silver overcast #E5F5FA sky top + warm copper #B86432 leaves bottom!)
function buildWoodsEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x88999e);
  const panel = (col, x, y, z, pw, ph) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, ph),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  panel(0xffffff, 0, 6.0, 2.5, 16, 8);
  panel(0xdcf0f6, 5, 4.5, 4.5, 9, 6);
  panel(0xffffff, -5, 4.0, 5.0, 8, 6);
  panel(0xc7d6dc, 0, 2.5, -5.0, 14, 6);
  panel(0xc46b34, 0, -5.5, 2.0, 16, 9);
  panel(0x8b461f, 5, -3.5, 3.5, 10, 6);
  panel(0x1c2418, -5, -1.5, -4.0, 6, 4); // dark pine shadow band for authentic mirror contrast!
  const rt = pmrem.fromScene(sc, 0.015);
  pmrem.dispose();
  return rt.texture;
}

// Organic blurred 35mm autumn woods bokeh continuation (ZERO vertical barcode stripes, ZERO hard horizon line!)
function buildAutumnWoodsBg(wpx, hpx) {
  const c = document.createElement("canvas");
  c.width = wpx;
  c.height = hpx;
  const g = c.getContext("2d");

  // Smooth continuous twilight-pine to copper-leaf depth wash
  const grad = g.createLinearGradient(0, 0, 0, hpx);
  grad.addColorStop(0.0, "#171d13");
  grad.addColorStop(0.38, "#222b1d");
  grad.addColorStop(0.58, "#3a2c1c");
  grad.addColorStop(0.74, "#68371c");
  grad.addColorStop(0.90, "#462310");
  grad.addColorStop(1.0, "#231209");
  g.fillStyle = grad;
  g.fillRect(0, 0, wpx, hpx);

  // Soft out-of-focus overcast sky canopy bokeh & warm autumn foliage glows
  for (let i = 0; i < 24; i++) {
    const x = wpx * (0.48 + seeded(i * 5 + 1) * 0.52);
    const y = hpx * (0.04 + seeded(i * 5 + 2) * 0.56);
    const r = wpx * (0.045 + seeded(i * 5 + 3) * 0.085);
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    if (i % 3 === 0) {
      rg.addColorStop(0, "rgba(207, 228, 234, 0.13)");
      rg.addColorStop(1, "rgba(207, 228, 234, 0)");
    } else if (i % 3 === 1) {
      rg.addColorStop(0, "rgba(18, 24, 15, 0.42)");
      rg.addColorStop(1, "rgba(18, 24, 15, 0)");
    } else {
      rg.addColorStop(0, "rgba(148, 82, 38, 0.14)");
      rg.addColorStop(1, "rgba(148, 82, 38, 0)");
    }
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Soft defocused copper forest floor dapple
  for (let i = 0; i < 18; i++) {
    const x = wpx * (0.46 + seeded(i * 7 + 31) * 0.54);
    const y = hpx * (0.62 + seeded(i * 7 + 32) * 0.36);
    const rx = wpx * (0.04 + seeded(i * 7 + 33) * 0.07);
    const rg = g.createRadialGradient(x, y, 0, x, y, rx);
    rg.addColorStop(0, i % 2 === 0 ? "rgba(176, 98, 46, 0.18)" : "rgba(32, 16, 8, 0.25)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(x - rx, y - rx, rx * 2, rx * 2);
  }

  // Fine authentic 35mm film grain unified across the full spread
  const grain = Math.round((wpx * hpx) / 360);
  for (let i = 0; i < grain; i++) {
    const x = seeded(i * 3 + 81) * wpx;
    const y = seeded(i * 3 + 82) * hpx;
    g.fillStyle = i % 2 === 0 ? "rgba(238, 244, 247, 0.05)" : "rgba(12, 15, 10, 0.08)";
    g.fillRect(x, y, 1.3, 1.3);
  }
  return c;
}

function buildCoverLayer(img, S, ratio) {
  const px = Math.round(S * ratio);
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, px, px);
  g.globalCompositeOperation = "destination-in";
  const gr = g.createLinearGradient(0, 0, px, 0);
  gr.addColorStop(0, "#000");
  gr.addColorStop(0.84, "#000");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, px, px);
  return c;
}

// High-density gleaming silver mirrored 3D Disco Ball (~720 fine mirror facets + bright specular sparkle!)
function buildDiscoBall3D(radius = 0.96) {
  const grp = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.965, 28, 20),
    new THREE.MeshStandardMaterial({ color: 0x383e42, roughness: 0.7 })
  );
  grp.add(core);

  const mirrorMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6fafc,
    metalness: 0.96,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.55,
  });

  // Fine high-density mirror mosaic (22 latitude bands x up to 50 tiles = genuine disco-ball sparkle!)
  const tileGeo = new THREE.BoxGeometry(0.095, 0.095, 0.022);
  const matrices = [];
  const dummy = new THREE.Object3D();
  const rings = 22;
  for (let r = 1; r < rings; r++) {
    const phi = (r / rings) * Math.PI;
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);
    const count = Math.max(10, Math.round(sinP * 52));
    for (let k = 0; k < count; k++) {
      const theta = (k / count) * Math.PI * 2 + (r % 2) * 0.06;
      const x = Math.cos(theta) * sinP * radius;
      const y = cosP * radius;
      const z = Math.sin(theta) * sinP * radius;
      dummy.position.set(x, y, z);
      dummy.lookAt(x * 2, y * 2, z * 2);
      dummy.rotateX((seeded(r * 97 + k * 13) - 0.5) * 0.12);
      dummy.rotateY((seeded(r * 53 + k * 29) - 0.5) * 0.12);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    }
  }
  const inst = new THREE.InstancedMesh(tileGeo, mirrorMat, matrices.length);
  matrices.forEach((m, i) => inst.setMatrixAt(i, m));
  grp.add(inst);

  const hook = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.02, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x9aa4aa, metalness: 0.9, roughness: 0.25 })
  );
  hook.position.y = radius + 0.07;
  grp.add(hook);

  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 6.0, 6),
    new THREE.MeshBasicMaterial({ color: 0x20261e, transparent: true, opacity: 0.72 })
  );
  wire.position.y = radius + 3.05;
  grp.add(wire);

  return grp;
}

export function mount({ world, track, song, coverImg, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "hu-world";
  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "hu-bg-canvas";
  const threeWrap = document.createElement("div");
  threeWrap.className = "hu-three";
  const coverCanvas = document.createElement("canvas");
  coverCanvas.className = "hu-cover-canvas";

  const top = document.createElement("div");
  top.className = "hu-top";
  top.innerHTML = `<span class="hu-status" data-role="status">visual clock</span>
    <button type="button" class="hu-pill" data-act="close">← wall (esc)</button>`;

  const head = document.createElement("div");
  head.className = "hu-head";
  const ytHref = controls.ytUrl(track, song);
  head.innerHTML = `
    <div class="hu-ransom-row">
      <span class="hu-tile-num">${String(song.rank).padStart(2, "0")}</span>
      <span class="hu-tile-tag">HOTEL UGLY</span>
      <span class="hu-tile-bpm">${track.bpm || 171} BPM</span>
    </div>
    <a class="hu-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
      <div class="hu-title"></div>
    </a>`;
  head.querySelector(".hu-title").textContent = song.title;

  const cues = cleanCues(track.lyrics);
  const sung = cues.filter((c) => c.text);

  const lyr = document.createElement("div");
  lyr.className = "hu-lyrics";

  const dock = document.createElement("div");
  dock.className = "hu-dock";
  dock.innerHTML = `
    <div class="hu-graph-wrap" data-role="seek-area"><canvas class="hu-graph" data-role="graph"></canvas></div>
    <div class="hu-rail" data-role="rail"><div class="hu-fill" data-role="fill"></div><div class="hu-knob" data-role="knob"></div></div>
    <div class="hu-row">
      <div class="hu-grp">
        <button type="button" class="hu-btn" data-act="prev">← prev</button>
        <button type="button" class="hu-btn primary" data-act="play">pause</button>
        <button type="button" class="hu-btn" data-act="next">next →</button>
        <span class="hu-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="hu-grp">
        <button type="button" class="hu-btn" data-act="clock">audio: yt</button>
        <input type="range" class="hu-vol" data-role="vol" min="0" max="100" value="${controls.getVolume()}">
      </div>
    </div>`;

  root.append(bgCanvas, threeWrap, coverCanvas, head, lyr, top, dock);
  world.appendChild(root);

  const bgCtx = bgCanvas.getContext("2d");
  const covCtx = coverCanvas.getContext("2d");
  const statusEl = top.querySelector('[data-role="status"]');
  const transport = wireTransport(root, controls, { yt: "audio: yt", visual: "audio: visual" });
  const tracker = makeBeatTracker(4);

  // ============================================================
  // Three.js 3D Hanging Faceted Disco Ball + Sweeping Specular Light Speckles!
  // ============================================================
  let renderer = null;
  let scene = null;
  let camera = null;
  let ballPivot = null;
  let ballMesh = null;
  let speckles = null;
  let coiledRing = null;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    threeWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.environment = buildWoodsEnv(renderer);

    camera = new THREE.PerspectiveCamera(34, w / Math.max(1, h), 0.1, 50);
    camera.position.set(0.0, 0.35, 9.4);
    camera.lookAt(1.8, -0.35, 0);

    const skyLight = new THREE.DirectionalLight(0xe5f4f8, 2.2);
    skyLight.position.set(2, 6, 4);
    scene.add(skyLight);

    const copperBounce = new THREE.PointLight(0xb86230, 9, 18, 1.4);
    copperBounce.position.set(3.2, -2.8, 3.0);
    scene.add(copperBounce);

    // Hang the gleaming silver disco ball cleanly in the lower-right clearing (zero overlap with line 4!)
    ballPivot = new THREE.Group();
    ballPivot.position.set(5.15, 2.55, 0.25);
    scene.add(ballPivot);

    ballMesh = buildDiscoBall3D(0.78);
    ballMesh.position.set(0, -4.18, 0);
    ballPivot.add(ballMesh);

    // Subtle additive star glint snapping off the disco ball crown (zero Saturn ring!)
    const spC = document.createElement("canvas");
    spC.width = spC.height = 64;
    const sg = spC.getContext("2d");
    const rg = sg.createRadialGradient(32, 32, 0, 32, 32, 28);
    rg.addColorStop(0, "rgba(255,255,255,1)");
    rg.addColorStop(0.32, "rgba(218,242,248,0.72)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    sg.fillStyle = rg;
    sg.fillRect(0, 0, 64, 64);
    const spTex = new THREE.CanvasTexture(spC);

    coiledRing = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: spTex, color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.85 })
    );
    coiledRing.position.set(-0.34, -3.86, 0.78);
    coiledRing.scale.set(0.75, 0.75, 1);
    ballPivot.add(coiledRing);

    const spCount = 95;
    const spPos = new Float32Array(spCount * 3);
    for (let i = 0; i < spCount; i++) {
      const a = seeded(i * 7 + 1) * Math.PI * 2;
      const dist = 1.6 + seeded(i * 7 + 2) * 3.8;
      spPos[i * 3] = Math.cos(a) * dist;
      spPos[i * 3 + 1] = -3.45 + (seeded(i * 7 + 3) - 0.5) * 3.4;
      spPos[i * 3 + 2] = Math.sin(a) * dist - 1.2;
    }
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
    speckles = new THREE.Points(
      spGeo,
      new THREE.PointsMaterial({
        size: 0.16,
        map: spTex,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ballPivot.add(speckles);
  } catch (err) {
    console.warn("Three.js Hotel Ugly skipped:", err);
    renderer = null;
  }

  let width = w;
  let height = h;
  let ratio = dpr;
  let bgLayer = null;
  let coverLayer = null;

  function layout() {
    bgCanvas.width = Math.floor(width * ratio);
    bgCanvas.height = Math.floor(height * ratio);
    coverCanvas.width = Math.floor(width * ratio);
    coverCanvas.height = Math.floor(height * ratio);

    if (renderer && camera) {
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    }

    // Full-height 1:1 square cover (720x720 on 1280x720) -> ZERO top-left black strip!
    const S = Math.min(height, width * 0.5625);
    const RL = Math.round(S * 0.88);
    const margin = Math.round(Math.max(24, width * 0.026));
    const pw = Math.max(280, width - RL - margin);

    head.style.left = `${RL}px`;
    head.style.top = `${Math.round(height * 0.048)}px`;
    head.style.width = `${Math.round(pw * 0.72)}px`;

    // Lyrics sit strictly in upper-mid right above the lower-right disco ball!
    lyr.style.left = `${RL}px`;
    lyr.style.top = `${Math.round(height * 0.225)}px`;
    lyr.style.width = `${Math.round(pw * 0.74)}px`;

    dock.style.left = `${RL}px`;
    dock.style.width = `${pw}px`;
    dock.style.top = `${Math.round(height * 0.884)}px`;

    bgLayer = buildAutumnWoodsBg(Math.round(width * ratio), Math.round(height * ratio));
    coverLayer = coverImg ? buildCoverLayer(coverImg, S, ratio) : null;

    bgCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    bgCtx.drawImage(bgLayer, 0, 0, width, height);

    covCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    covCtx.clearRect(0, 0, width, height);
    if (coverLayer) covCtx.drawImage(coverLayer, 0, height - S, S, S);
    else if (coverImg) covCtx.drawImage(coverImg, 0, height - S, S, S);
  }
  layout();

  let lastIdx = -3;
  function renderLyrics(idx) {
    lyr.innerHTML = "";
    const start = clamp(idx < 0 ? 0 : idx - 1, 0, Math.max(0, sung.length - 4));
    for (let i = start; i < Math.min(sung.length, start + 4); i++) {
      const div = document.createElement("div");
      div.className = "hu-ln" + (i === idx ? " active" : i < idx ? " past" : "");
      div.textContent = sung[i].text;
      div.addEventListener("click", () => controls.seek(sung[i].t));
      lyr.appendChild(div);
    }
  }
  renderLyrics(0);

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
      tracker.step(dt, t, snd);

      if (renderer && scene && camera && ballMesh) {
        const isSped = (track.bpm || 120) > 140;
        const spinSpeed = isSped ? 0.85 : 0.48;
        ballMesh.rotation.y = t * spinSpeed;
        ballPivot.rotation.z = Math.sin(t * 0.95) * 0.055;
        ballMesh.scale.setScalar(1 + snd.kick * 0.07);

        const glintS = 0.58 + snd.beatPulse * 0.65 + snd.high * 0.35;
        coiledRing.scale.set(glintS, glintS, 1);
        coiledRing.material.opacity = clamp(0.45 + snd.beatPulse * 0.55, 0.25, 1);

        speckles.rotation.y = t * (spinSpeed * 1.15);
        speckles.material.opacity = 0.45 + snd.high * 0.45;

        renderer.render(scene, camera);
      }

      if (sung.length) {
        let idx = 0;
        for (let i = 0; i < sung.length; i++) {
          if (sung[i].t <= t + 0.14) idx = i;
          else break;
        }
        if (idx !== lastIdx) {
          lastIdx = idx;
          renderLyrics(idx);
        }
      }

      transport.update(track, t, dur, {
        fillUnplayed: "rgba(207, 228, 234, 0.16)",
        strokeUnplayed: "rgba(207, 228, 234, 0.45)",
        fillPlayed: "rgba(214, 51, 31, 0.48)",
        strokePlayed: "#EEF4F7",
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
