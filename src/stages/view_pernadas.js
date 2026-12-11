// Flagship Album World: Bruno Pernadas — "Those Who Throw Objects at the Crocodiles Will Be Asked to Retrieve Them"
// Song: #6 Problem Number 6 (133 BPM, Portuguese Tropicália / carnival / Tuareg guitars / art-pop)
// Round 3 — Full 3D Tactile Cardboard-Craft Shadowbox Diorama (Three.js + Seamless Kraft Gatefold):
// - Seamless flush bottom-left 006.jpg cover fused invisibly into colour-matched fibrous kraft cardboard
// - Full Three.js 3D shadowbox diorama spanning the right half with real cast shadows (PCFSoftShadowMap):
//   * 3 physically Z-separated extruded cut-paper risograph mountain planes casting layered shadows on each other
//   * 3D layered paper-cut marigold->vermilion sun disc with concentric brass orbit rings & radial cutouts
//   * 6 physical 3D Tuareg guitar strings strung between walnut bridge posts vibrating on beat plucks
//   * 3D triangular paper carnival pennants swaying in 3D space + 4 sculpted 3D folded-paper rainbow lorikeets
//     hopping and flapping their wings directly on the 3D guitar strings
//   * Gentle parallax 3D camera sway revealing the true depth between foreground birds, strings, ridges & sun
// - Upgraded 70s Portuguese Tropicália display typography (Bricolage Grotesque + Fraunces italic)

import * as THREE from "../lib/three.module.min.js";
import { clamp, makeBeatTracker, seeded, smoothstep } from "../rhythm.js";
import { cleanCues, wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-pernadas-v3";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .pn-world { position: relative; width: 100%; height: 100%; overflow: hidden; background: #805933;
      color: #FBEFB5; font-family: "Plus Jakarta Sans", system-ui, sans-serif; user-select: none; }
    .pn-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; }
    .pn-three { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; }
    .pn-three canvas { width: 100% !important; height: 100% !important; display: block; }
    .pn-cover-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 3; pointer-events: none; }

    .pn-top { position: absolute; top: 16px; right: 24px; z-index: 12; display: flex; gap: 10px; align-items: center; }
    .pn-pill { appearance: none; cursor: pointer; background: rgba(43, 26, 12, 0.78); color: #FBEFB5;
      border: 1px solid rgba(251, 239, 181, 0.44); font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; padding: 5px 11px; border-radius: 2px; }
    .pn-pill:hover { background: #FBEFB5; color: #2B1A0C; }
    .pn-status { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; letter-spacing: 0.1em;
      color: rgba(251, 239, 181, 0.84); text-transform: uppercase; }

    .pn-head { position: absolute; z-index: 8; }
    .pn-title-link { color: inherit; text-decoration: none; display: block; }
    .pn-title-link:hover .pn-title { text-decoration: underline; text-decoration-thickness: 2px; }
    .pn-rank { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11.5px; font-weight: 700;
      color: #F3D347; letter-spacing: 0.12em; }
    .pn-title { font-family: "Bricolage Grotesque", "Syne", sans-serif;
      font-size: clamp(27px, 3.3vw, 44px); font-weight: 800; letter-spacing: -0.03em; line-height: 0.98;
      color: #FBEFB5; text-transform: lowercase; text-shadow: 0 3px 0 rgba(43, 26, 12, 0.52); margin-top: 3px; }
    .pn-artist-row { display: flex; align-items: center; gap: 10px; margin-top: 7px; flex-wrap: wrap; }
    .pn-artist-bar { display: inline-block; color: #157E9F; font-family: "Bricolage Grotesque", sans-serif;
      font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; font-weight: 800;
      background: rgba(251, 239, 181, 0.94); padding: 2px 8px; border-radius: 1px;
      box-shadow: 2px 2px 0 rgba(43, 26, 12, 0.4); }
    .pn-album { font-family: "Fraunces", Georgia, serif; font-style: italic;
      font-size: 12px; font-weight: 500; color: #2D1B0C; line-height: 1.25; }

    .pn-lyrics { position: absolute; z-index: 8; display: flex; flex-direction: column; gap: 4px;
      justify-content: flex-start; overflow: visible; }
    .pn-ln { font-family: "Fraunces", Georgia, serif; font-size: clamp(14.5px, 1.32vw, 18px);
      font-weight: 500; line-height: 1.24; color: #362110; cursor: pointer;
      letter-spacing: -0.01em; transition: color .2s ease; }
    .pn-ln:hover { color: #FBEFB5; }
    .pn-ln.past { color: rgba(43, 26, 12, 0.72); }
    .pn-ln.active { font-family: "Bricolage Grotesque", sans-serif; color: #FBEFB5;
      font-size: clamp(21px, 2.2vw, 30px); font-weight: 800; letter-spacing: -0.025em;
      text-shadow: 0 3px 0 rgba(43, 26, 12, 0.56); }
    .pn-note { font-size: 22px; line-height: 1; color: #F3D347; text-shadow: 0 2px 0 rgba(43, 26, 12, 0.55);
      height: 22px; opacity: 0; transition: opacity .25s ease; transform-origin: left center; }
    .pn-note.show { opacity: 1; }

    .pn-dock { position: absolute; z-index: 12; display: flex; flex-direction: column; gap: 5px; }
    .pn-graph-wrap { width: 100%; height: 22px; cursor: pointer; }
    .pn-graph { width: 100%; height: 22px; display: block; }
    .pn-rail { position: relative; width: 100%; height: 2px; background: rgba(251, 239, 181, 0.32); cursor: pointer; }
    .pn-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: #FBEFB5; }
    .pn-knob { position: absolute; top: 50%; left: 0%; width: 11px; height: 11px; border-radius: 50%;
      background: #E8BA24; border: 2px solid #2B1A0C; transform: translate(-50%, -50%); pointer-events: none; }
    .pn-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .pn-grp { display: flex; align-items: center; gap: 10px; }
    .pn-btn { appearance: none; border: none; background: transparent; color: #FBEFB5; cursor: pointer;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 600; letter-spacing: 0.06em;
      text-transform: lowercase; padding: 2px 5px; }
    .pn-btn:hover { color: #F3D347; }
    .pn-btn.primary { border: 1px solid #FBEFB5; padding: 2px 10px; border-radius: 2px; }
    .pn-time { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; color: rgba(251, 239, 181, 0.9);
      font-variant-numeric: tabular-nums; }
    .pn-vol { -webkit-appearance: none; appearance: none; width: 66px; height: 3px; border-radius: 99px;
      background: rgba(251, 239, 181, 0.36); outline: none; cursor: pointer; }
    .pn-vol::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 10px; border-radius: 50%;
      background: #FBEFB5; }
  `;
  document.head.appendChild(st);
}

const KRAFT_FALLBACK = [129, 91, 52];

function avgColor(img, sx, sy, sw, sh) {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const g = c.getContext("2d");
    g.drawImage(img, sx * img.naturalWidth, sy * img.naturalHeight, sw * img.naturalWidth, sh * img.naturalHeight, 0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  } catch {
    return KRAFT_FALLBACK;
  }
}

function buildKraft(wpx, hpx, base) {
  const c = document.createElement("canvas");
  c.width = wpx;
  c.height = hpx;
  const g = c.getContext("2d");
  g.fillStyle = `rgb(${base[0]}, ${base[1]}, ${base[2]})`;
  g.fillRect(0, 0, wpx, hpx);

  for (let i = 0; i < 80; i++) {
    const x = seeded(i * 3 + 1) * wpx;
    const y = seeded(i * 3 + 2) * hpx;
    const r = 70 + seeded(i * 3 + 3) * 200;
    const light = i % 2 === 0;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, light ? "rgba(176, 134, 84, 0.08)" : "rgba(88, 58, 28, 0.07)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.lineCap = "round";
  const area = wpx * hpx;
  const fibres = Math.round(area / 280);
  for (let i = 0; i < fibres; i++) {
    const x = seeded(i * 5 + 11) * wpx;
    const y = seeded(i * 5 + 12) * hpx;
    const a = seeded(i * 5 + 13) * Math.PI;
    const len = 3 + seeded(i * 5 + 14) * 10;
    g.strokeStyle = i % 2 === 0 ? "rgba(168, 128, 82, 0.2)" : "rgba(96, 64, 30, 0.16)";
    g.lineWidth = 0.7 + seeded(i * 5 + 15) * 0.65;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }
  const flecks = Math.round(area / 1500);
  for (let i = 0; i < flecks; i++) {
    const x = seeded(i * 7 + 101) * wpx;
    const y = seeded(i * 7 + 102) * hpx;
    g.fillStyle = i % 3 === 0 ? "rgba(170, 132, 86, 0.44)" : "rgba(86, 56, 26, 0.42)";
    const s = 0.8 + seeded(i * 7 + 103) * 1.6;
    g.fillRect(x, y, s, s * (0.6 + seeded(i * 7 + 104)));
  }
  return c;
}

function buildCoverLayer(img, S, ratio) {
  const px = Math.round(S * ratio);
  const c = document.createElement("canvas");
  c.width = px;
  c.height = px;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, px, px);
  g.globalCompositeOperation = "destination-in";
  const gr = g.createLinearGradient(0, 0, px, 0);
  gr.addColorStop(0, "#000");
  gr.addColorStop(0.84, "#000");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, px, px);
  const gt = g.createLinearGradient(0, 0, 0, px);
  gt.addColorStop(0, "rgba(0,0,0,0)");
  gt.addColorStop(0.08, "#000");
  gt.addColorStop(1, "#000");
  g.fillStyle = gt;
  g.fillRect(0, 0, px, px);
  return c;
}

// Risograph screenprint paper-tooth texture for 3D cut-paper ridges
function makeRisoTexture(hexCol) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = hexCol;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = seeded(i * 3 + 501) * 256;
    const y = seeded(i * 3 + 502) * 256;
    g.fillStyle = i % 4 === 0 ? "rgba(25, 14, 6, 0.16)" : "rgba(251, 239, 181, 0.14)";
    const s = 0.8 + seeded(i * 3 + 503) * 1.8;
    g.fillRect(x, y, s, s);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  return tex;
}

// Build a 3D extruded wavy cardboard mountain sheet with real physical thickness!
function makeCutoutMountain(widthSpan, baseHeight, ampA, freqA, phaseA, depthThickness, hexCol) {
  const shape = new THREE.Shape();
  const half = widthSpan * 0.5;
  shape.moveTo(-half, -2.0);
  const segs = 40;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = -half + u * widthSpan;
    const y =
      baseHeight +
      Math.sin(u * Math.PI * freqA + phaseA) * ampA +
      Math.cos(u * Math.PI * (freqA * 1.65) + phaseA * 1.4) * (ampA * 0.42);
    shape.lineTo(x, y);
  }
  shape.lineTo(half, -2.0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depthThickness,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  const tex = makeRisoTexture(hexCol);
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xe6dc8f, // Warm exposed cut-cardboard paper edge!
    roughness: 0.92,
  });
  const mesh = new THREE.Mesh(geo, [faceMat, edgeMat]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Matte extruded hand-cut cardboard-collage rainbow lorikeet (with kraft paper edges & hinged flapping cutout wing!)
function makeLorikeet3D(scale = 1) {
  const bird = new THREE.Group();
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xa47c4c, roughness: 0.96, metalness: 0 });
  const cut = (pts, hex, depth, zOff) => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
    const face = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.95, metalness: 0 });
    const m = new THREE.Mesh(g, [face, edgeMat]);
    m.position.z = zOff - depth * 0.5;
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // Main silhouette (body + tail)
  bird.add(cut([[-0.48, 0.02], [-0.14, 0.30], [0.16, 0.38], [0.30, 0.24], [0.14, 0.06], [-0.18, 0.04], [-0.42, -0.08]], 0x248f35, 0.06, 0));
  // Vermilion breast paper overlay
  bird.add(cut([[0.04, 0.24], [0.22, 0.30], [0.28, 0.18], [0.14, 0.08]], 0xdf4b24, 0.072, 0));
  // Golden collar slip
  bird.add(cut([[0.12, 0.38], [0.24, 0.36], [0.22, 0.26], [0.12, 0.28]], 0xe8ba24, 0.076, 0));
  // Cobalt head cutout
  bird.add(cut([[0.16, 0.36], [0.28, 0.48], [0.38, 0.42], [0.32, 0.30]], 0x1d5a9a, 0.078, 0));
  // Orange paper beak
  bird.add(cut([[0.36, 0.44], [0.50, 0.38], [0.35, 0.34]], 0xeb7824, 0.06, 0));
  // Cream eye dot
  const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.09, 10), new THREE.MeshBasicMaterial({ color: 0xfbefb5 }));
  eye.rotation.x = Math.PI / 2;
  eye.position.set(0.30, 0.41, 0);
  bird.add(eye);

  // Hinged dark-green cardboard cutout wing
  const wingL = new THREE.Group();
  wingL.position.set(-0.02, 0.25, 0.045);
  wingL.add(cut([[-0.28, -0.02], [0.06, 0.14], [0.14, 0.02], [-0.16, -0.10]], 0x144d22, 0.028, 0.015));
  bird.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(-0.02, 0.25, -0.045);
  wingR.add(cut([[-0.28, -0.02], [0.06, 0.14], [0.14, 0.02], [-0.16, -0.10]], 0x144d22, 0.028, -0.015));
  bird.add(wingR);

  bird.scale.setScalar(scale);
  bird.userData = { wingL, wingR };
  return bird;
}

export function mount({ world, track, song, sound, coverImg, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "pn-world";
  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "pn-canvas";
  const threeWrap = document.createElement("div");
  threeWrap.className = "pn-three";
  const coverCanvas = document.createElement("canvas");
  coverCanvas.className = "pn-cover-canvas";

  const top = document.createElement("div");
  top.className = "pn-top";
  top.innerHTML = `<span class="pn-status" data-role="status">visual clock</span>
    <button type="button" class="pn-pill" data-act="close">← wall (esc)</button>`;

  const head = document.createElement("div");
  head.className = "pn-head";
  const ytHref = controls.ytUrl(track, song);
  head.innerHTML = `
    <a class="pn-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
      <div class="pn-rank">${String(song.rank).padStart(2, "0")} · ${song.scrobbles}× · ${track.bpm || 133} BPM</div>
      <div class="pn-title"></div>
    </a>
    <div class="pn-artist-row">
      <span class="pn-artist-bar">bruno pernadas</span>
      <span class="pn-album">those who throw objects at the crocodiles…</span>
    </div>`;
  head.querySelector(".pn-title").textContent = song.title;

  const cues = cleanCues(track.lyrics);
  const sung = cues.filter((c) => c.text);

  const lyr = document.createElement("div");
  lyr.className = "pn-lyrics";
  const noteEl = document.createElement("div");
  noteEl.className = "pn-note";
  noteEl.textContent = "♪ ♪ ♪";

  const dock = document.createElement("div");
  dock.className = "pn-dock";
  dock.innerHTML = `
    <div class="pn-graph-wrap" data-role="seek-area"><canvas class="pn-graph" data-role="graph"></canvas></div>
    <div class="pn-rail" data-role="rail"><div class="pn-fill" data-role="fill"></div><div class="pn-knob" data-role="knob"></div></div>
    <div class="pn-row">
      <div class="pn-grp">
        <button type="button" class="pn-btn" data-act="prev">← prev</button>
        <button type="button" class="pn-btn primary" data-act="play">pause</button>
        <button type="button" class="pn-btn" data-act="next">next →</button>
        <span class="pn-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="pn-grp">
        <button type="button" class="pn-btn" data-act="clock">audio: yt</button>
        <input type="range" class="pn-vol" data-role="vol" min="0" max="100" value="${controls.getVolume()}">
      </div>
    </div>`;

  root.append(bgCanvas, threeWrap, coverCanvas, head, lyr, top, dock);
  world.appendChild(root);

  const bgCtx = bgCanvas.getContext("2d");
  const covCtx = coverCanvas.getContext("2d");
  const statusEl = top.querySelector('[data-role="status"]');
  const transport = wireTransport(root, controls, { yt: "audio: yt", visual: "audio: visual" });
  const tracker = makeBeatTracker(6);

  const STRINGS = 6;
  const pluck = new Array(STRINGS).fill(0);

  // ============================================================
  // Three.js 3D Cardboard-Craft Shadowbox Diorama (Right Half!)
  // ============================================================
  let renderer = null;
  let scene = null;
  let camera = null;
  let stageRoot3D = null;
  let sunGroup = null;
  let sunCoreMat = null;
  let sunRingA = null;
  let sunRingB = null;
  let ridges3D = [];
  let stringMeshes = [];
  let pennantMeshes = [];
  let birds3D = [];
  let pollenPoints = null;

  const STRING_SPAN = 5.4;
  const STRING_X0 = -1.75;
  const STRING_Y0 = -0.02;
  const STRING_GAP = 0.135;
  const STRING_Z0 = 0.68;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    threeWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(34, w / Math.max(1, h), 0.1, 50);
    camera.position.set(-1.35, 1.32, 9.6);
    camera.lookAt(1.55, -0.35, -0.8);

    // Warm Lisbon afternoon studio lighting casting genuine crisp cut-paper shadows!
    scene.add(new THREE.HemisphereLight(0xfff1d6, 0x3a2412, 0.95));

    const sunLight = new THREE.DirectionalLight(0xffe7b8, 2.25);
    sunLight.position.set(4.5, 6.2, 5.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 22;
    sunLight.shadow.camera.left = -8;
    sunLight.shadow.camera.right = 8;
    sunLight.shadow.camera.top = 6;
    sunLight.shadow.camera.bottom = -6;
    sunLight.shadow.bias = -0.0015;
    scene.add(sunLight);

    const rimTeal = new THREE.DirectionalLight(0x52c8e8, 0.65);
    rimTeal.position.set(-4, 2, -4);
    scene.add(rimTeal);

    // Anchor diorama cleanly on the lower-right side so lyrics stay on 100% pure kraft cardboard!
    stageRoot3D = new THREE.Group();
    stageRoot3D.position.set(2.35, -1.12, 0);
    scene.add(stageRoot3D);

    // 1) Shadow-receiving stage floor deck in risograph-textured screenprint teal
    const floorMat = new THREE.MeshStandardMaterial({
      map: makeRisoTexture("#157E9F"),
      roughness: 0.94,
      metalness: 0.02,
    });
    const floorDeck = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), floorMat);
    floorDeck.rotation.x = -Math.PI / 2;
    floorDeck.position.set(0.6, -1.46, -1.6);
    floorDeck.receiveShadow = true;
    stageRoot3D.add(floorDeck);

    // 2) Three Z-separated 3D Extruded Cut-Paper Mountain Planes (wide enough to fill right edge seamlessly!)
    const rBack = makeCutoutMountain(15.2, -0.18, 0.58, 2.2, 0.5, 0.12, "#2A6DB3");
    rBack.position.set(0.85, -0.62, -3.45);
    stageRoot3D.add(rBack);

    const rMid = makeCutoutMountain(14.6, -0.44, 0.48, 2.7, 1.85, 0.14, "#1D5A9A");
    rMid.position.set(0.65, -0.72, -2.05);
    stageRoot3D.add(rMid);

    const rFront = makeCutoutMountain(14.2, -0.72, 0.30, 3.1, 3.1, 0.16, "#157E9F");
    rFront.position.set(0.55, -0.84, -0.65);
    stageRoot3D.add(rFront);

    ridges3D = [
      { mesh: rBack, baseY: -0.62, band: "low" },
      { mesh: rMid, baseY: -0.72, band: "mid" },
      { mesh: rFront, baseY: -0.84, band: "high" },
    ];

    // 3) 3D Layered Cut-Paper Sun Sculpture strictly nestled below y=300px (zero lyrics overlap!)
    sunGroup = new THREE.Group();
    sunGroup.position.set(2.85, 0.05, -4.15);
    stageRoot3D.add(sunGroup);

    sunCoreMat = new THREE.MeshStandardMaterial({
      color: 0xe8ba24,
      emissive: 0x6b3a08,
      emissiveIntensity: 0.36,
      roughness: 0.68,
    });
    const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.09, 40), sunCoreMat);
    sunDisc.rotation.x = Math.PI / 2;
    sunDisc.castShadow = true;
    sunGroup.add(sunDisc);

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbefb5, roughness: 0.52, metalness: 0.28 });
    sunRingA = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.018, 10, 64), brassMat);
    sunGroup.add(sunRingA);

    sunRingB = new THREE.Group();
    const outerLoop = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.013, 8, 64), brassMat);
    sunRingB.add(outerLoop);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.17, 4), brassMat);
      ray.position.set(Math.cos(a) * 1.19, Math.sin(a) * 1.19, 0);
      ray.rotation.z = a - Math.PI / 2;
      sunRingB.add(ray);
    }
    sunGroup.add(sunRingB);

    // 4) Wooden Walnut Bridge & Nut Posts framing the 6 3D Tuareg Guitar Strings!
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2210, roughness: 0.8 });
    const pegMat = new THREE.MeshStandardMaterial({ color: 0xfbefb5, roughness: 0.42, metalness: 0.2 });
    for (const px of [STRING_X0, STRING_X0 + STRING_SPAN]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.32, 0.24), woodMat);
      post.position.set(px, STRING_Y0 - 0.38, STRING_Z0);
      post.castShadow = true;
      post.receiveShadow = true;
      stageRoot3D.add(post);

      for (let i = 0; i < STRINGS; i++) {
        const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.28, 12), pegMat);
        peg.rotation.x = Math.PI / 2;
        peg.position.set(px, STRING_Y0 - i * STRING_GAP, STRING_Z0 + 0.04);
        stageRoot3D.add(peg);
      }
    }

    // 6 physical 3D brass/bronze guitar strings
    const strBaseMat = new THREE.MeshStandardMaterial({ color: 0x362010, roughness: 0.42, metalness: 0.55 });
    for (let i = 0; i < STRINGS; i++) {
      const mat = strBaseMat.clone();
      const geo = new THREE.CylinderGeometry(0.011 + i * 0.0018, 0.011 + i * 0.0018, STRING_SPAN, 8, 24);
      geo.rotateZ(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      const baseY = STRING_Y0 - i * STRING_GAP;
      mesh.position.set(STRING_X0 + STRING_SPAN * 0.5, baseY, STRING_Z0);
      mesh.castShadow = true;
      stageRoot3D.add(mesh);
      stringMeshes.push({ mesh, baseY, mat });
    }

    // 5) 14 3D Paper Carnival Pennants hanging & fluttering along the top string!
    const PENNANT_HEX = [0xe8ba24, 0xdf4b24, 0x157e9f, 0x248f35, 0xe6dc8f];
    const pShape = new THREE.Shape();
    pShape.moveTo(-0.14, 0);
    pShape.lineTo(0.14, 0);
    pShape.lineTo(0, -0.34);
    pShape.closePath();
    const pGeo = new THREE.ExtrudeGeometry(pShape, { depth: 0.014, bevelEnabled: false });
    for (let i = 0; i < 14; i++) {
      const u = 0.05 + (i / 13) * 0.9;
      const mat = new THREE.MeshStandardMaterial({
        color: PENNANT_HEX[i % PENNANT_HEX.length],
        roughness: 0.76,
        side: THREE.DoubleSide,
      });
      const flag = new THREE.Mesh(pGeo, mat);
      flag.position.set(STRING_X0 + u * STRING_SPAN, STRING_Y0, STRING_Z0 + 0.01);
      flag.castShadow = true;
      stageRoot3D.add(flag);
      pennantMeshes.push({ mesh: flag, u, idx: i });
    }

    // 6) 4 Sculpted 3D Folded-Paper Rainbow Lorikeets perched directly on the 3D guitar strings!
    const birdSpecs = [
      { u: 0.14, s: 1, face: 1, scale: 0.82 },
      { u: 0.36, s: 3, face: -1, scale: 0.92 },
      { u: 0.58, s: 0, face: 1, scale: 0.84 },
      { u: 0.78, s: 2, face: -1, scale: 0.88 },
    ];
    for (const bs of birdSpecs) {
      const b3d = makeLorikeet3D(bs.scale);
      const bx = STRING_X0 + bs.u * STRING_SPAN;
      const by = STRING_Y0 - bs.s * STRING_GAP;
      b3d.position.set(bx, by, STRING_Z0 + 0.04);
      b3d.rotation.y = bs.face > 0 ? 0.22 : Math.PI - 0.22;
      stageRoot3D.add(b3d);
      birds3D.push({ group: b3d, ...bs, baseX: bx, baseY: by });
    }

    // 7) Floating golden paper-pollen dust particles in true 3D depth
    const pCount = 90;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = -4 + seeded(i * 5 + 1) * 9.5;
      pPos[i * 3 + 1] = -1.2 + seeded(i * 5 + 2) * 3.8;
      pPos[i * 3 + 2] = -4.2 + seeded(i * 5 + 3) * 6.5;
    }
    const pBuf = new THREE.BufferGeometry();
    pBuf.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    pollenPoints = new THREE.Points(
      pBuf,
      new THREE.PointsMaterial({ color: 0xfbefb5, size: 0.06, transparent: true, opacity: 0.55 })
    );
    stageRoot3D.add(pollenPoints);
  } catch (err) {
    console.warn("Three.js Pernadas diorama skipped:", err);
    renderer = null;
  }

  let width = w;
  let height = h;
  let ratio = dpr;
  let L = {};
  let ground = null;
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

    const S = Math.min(height, width * 0.50);
    const RL = Math.round(S + Math.max(10, width * 0.012));
    const margin = Math.round(Math.max(26, width * 0.028));
    const pw = Math.max(260, width - RL - margin);
    L = { S, RL, margin, pw };

    head.style.left = `${RL}px`;
    head.style.top = `${Math.round(height * 0.045)}px`;
    head.style.width = `${pw}px`;

    lyr.style.left = `${RL}px`;
    lyr.style.top = `${Math.round(height * 0.215)}px`;
    lyr.style.width = `${pw}px`;

    dock.style.left = `${RL}px`;
    dock.style.width = `${pw}px`;
    dock.style.top = `${Math.round(height * 0.884)}px`;

    const base = coverImg ? avgColor(coverImg, 0.82, 0.18, 0.14, 0.26) : KRAFT_FALLBACK;
    ground = buildKraft(Math.round(width * ratio), Math.round(height * ratio), base);
    coverLayer = coverImg ? buildCoverLayer(coverImg, S, ratio) : null;

    // Render static kraft ground & feathered cover cleanly
    bgCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    bgCtx.drawImage(ground, 0, 0, width, height);

    covCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    covCtx.clearRect(0, 0, width, height);
    if (coverLayer) covCtx.drawImage(coverLayer, 0, height - S, S, S);
    else if (coverImg) covCtx.drawImage(coverImg, 0, height - S, S, S);
  }
  layout();

  let lastIdx = -3;
  let lastRest = null;

  function renderLyrics(idx, inRest) {
    lyr.innerHTML = "";
    lyr.appendChild(noteEl);
    const start = clamp(idx < 0 ? 0 : idx - 1, 0, Math.max(0, sung.length - 4));
    for (let i = start; i < Math.min(sung.length, start + 4); i++) {
      const div = document.createElement("div");
      div.className = "pn-ln" + (i === idx && !inRest ? " active" : i < idx || (i === idx && inRest) ? " past" : "");
      div.textContent = sung[i].text;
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

      for (let i = 0; i < STRINGS; i++) pluck[i] *= Math.exp(-dt * 5.0);
      if (trk.onBeat) pluck[trk.barBeat] = 1;
      if (trk.kickHit && !trk.onBeat) pluck[(trk.barBeat + 3) % STRINGS] = Math.max(pluck[(trk.barBeat + 3) % STRINGS], 0.65);

      const mountainLift = 1 + 0.24 * smoothstep(88, 96, t) * (1 - smoothstep(106, 118, t));
      const dusk = smoothstep(176, 196, t);

      if (renderer && scene && camera && stageRoot3D) {
        // Gentle parallax shadowbox camera breath so layers shift naturally in depth!
        camera.position.x = -1.25 + Math.sin(t * 0.34) * 0.52;
        camera.position.y = 1.24 + Math.cos(t * 0.26) * 0.16;
        camera.position.z = 9.55 - snd.kick * 0.16;
        camera.lookAt(1.38, -0.45, -1.1);

        // 3D Cut-paper mountain ridges breathe & lift rhythmically on bass/mid/high
        ridges3D.forEach((rg, ri) => {
          const e = snd[rg.band] || snd.rms;
          rg.mesh.position.y = rg.baseY + (e * 0.34 + snd.kick * 0.12) * mountainLift;
          rg.mesh.rotation.z = Math.sin(t * 0.4 + ri * 1.4) * 0.015;
        });

        // 3D Layered paper sun sinks gently toward dusk — stays strictly below lyrics!
        sunGroup.position.y = 0.05 - dusk * 0.72 + snd.kick * 0.06;
        sunGroup.scale.setScalar(1 + snd.kick * 0.06);
        sunRingA.rotation.x = Math.sin(t * 0.5) * 0.45;
        sunRingA.rotation.y = t * 0.42;
        sunRingB.rotation.z = -t * 0.28;
        sunCoreMat.color.setHex(dusk > 0.5 ? 0xdf4b24 : 0xe8ba24);

        // 3D Plucked guitar strings vibrate & flash warm cream on plucks
        for (let i = 0; i < STRINGS; i++) {
          const live = pluck[i];
          const sm = stringMeshes[i];
          sm.mesh.position.y = sm.baseY + Math.sin(t * 78 + i * 2.1) * live * 0.065;
          sm.mesh.position.z = STRING_Z0 + Math.cos(t * 64 + i) * live * 0.04;
          sm.mat.color.setHex(live > 0.22 ? 0xfbefb5 : 0x3a2210);
          sm.mat.emissive.setHex(live > 0.22 ? 0xe8ba24 : 0x000000);
          sm.mat.emissiveIntensity = live * 0.55;
        }

        // 3D Paper carnival pennants sway in 3D wind + pluck impulse
        for (const p of pennantMeshes) {
          const amp = pluck[0] * 0.45 + pluck[1] * 0.18;
          p.mesh.rotation.x = Math.sin(t * 2.6 + p.idx * 0.65) * 0.22 + amp * Math.sin(t * 26 + p.idx);
          p.mesh.rotation.z = Math.cos(t * 1.9 + p.idx * 0.5) * 0.12;
          p.mesh.position.y = STRING_Y0 + Math.sin(t * 78) * pluck[0] * 0.05;
        }

        // 3D Folded-paper lorikeets hop & flap their hinged wings on their string's beat!
        for (const b of birds3D) {
          const live = pluck[b.s];
          const hop = live * (0.28 + snd.kick * 0.14);
          b.group.position.y = b.baseY + hop;
          b.group.rotation.z = b.face * live * 0.18;
          const flap = 0.18 + live * 0.95 + Math.sin(t * 6 + b.u * 10) * 0.06;
          b.group.userData.wingL.rotation.x = flap;
          b.group.userData.wingR.rotation.x = -flap;
        }

        pollenPoints.rotation.y = t * 0.045;
        pollenPoints.position.y = Math.sin(t * 0.5) * 0.1;

        renderer.render(scene, camera);
      }

      // ---- Lyrics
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
      noteEl.classList.toggle("show", inRest);
      noteEl.style.transform = `scale(${(1 + snd.beatPulse * 0.22).toFixed(3)})`;

      transport.update(track, t, dur, {
        fillUnplayed: "rgba(251, 239, 181, 0.18)",
        strokeUnplayed: "rgba(251, 239, 181, 0.48)",
        fillPlayed: "rgba(232, 186, 36, 0.58)",
        strokePlayed: "#FBEFB5",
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
