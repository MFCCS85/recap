// Flagship Album World: Moleque De Rua — "Moleque De Rua" (1992, prod. Charles Gavin, sleeve by Elifas Andreato)
// Tracks: #14 O Sósia (92 BPM), #36 Pagode Japonês (120 BPM), #56 Fim De Feira (120 BPM)
// - Seamless brick-maroon (#882F31) São Paulo painted street wall fused invisibly to 014.jpg on the left
// - Full Three.js 3D SUCATA / TRASH-AS-INSTRUMENTS Orchestra grounded on a weathered concrete curb with real shadows:
//   1. 55-Gallon Oil-Drum SURDO (caution-yellow hazard-chevron steel barrel + swinging rag-mallet + impact rings)
//   2. CHINELOFONE (7 ascending PVC plumbing pipes in a scrap rack + dual animated 3D flip-flops slapping pipe mouths!)
//   3. Galvanized Tin-Can (Lata) Drum Stack + Bottle-Cap Chocalho (broomstick + crimped caps rattling on hi-hats!)
// - Bold Elifas Andreato street-sign typography (caution-yellow #E9D430 + crisp #151412 outline + yellow diamond rank badge)

import * as THREE from "../lib/three.module.min.js";
import { clamp, makeBeatTracker, seeded } from "../rhythm.js";
import { cleanCues, wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-moleque-v1";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .mq-world { position: relative; width: 100%; height: 100%; overflow: hidden; background: #882F31;
      color: #E8DEDB; font-family: "Plus Jakarta Sans", system-ui, sans-serif; user-select: none; }
    .mq-bg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; }
    .mq-three { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; }
    .mq-three canvas { width: 100% !important; height: 100% !important; display: block; }
    .mq-cover-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 3; pointer-events: none; }

    .mq-top { position: absolute; top: 16px; right: 24px; z-index: 12; display: flex; gap: 10px; align-items: center; }
    .mq-status { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; letter-spacing: 0.1em;
      color: rgba(232, 222, 219, 0.82); text-transform: uppercase; }
    .mq-pill { appearance: none; cursor: pointer; background: #151412; color: #EBD127;
      border: 1.5px solid #EBD127; font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase;
      padding: 5px 12px; border-radius: 2px; transition: background .16s, color .16s; }
    .mq-pill:hover { background: #EBD127; color: #151412; }

    .mq-head { position: absolute; z-index: 8; display: flex; align-items: center; gap: 16px; }
    .mq-diamond {
      width: 46px; height: 46px; flex-shrink: 0; background: #EBD127; border: 2.5px solid #151412;
      box-shadow: 0 0 0 2px #EBD127, 4px 4px 0 rgba(21, 20, 18, 0.5);
      transform: rotate(45deg); display: grid; place-items: center; border-radius: 4px;
    }
    .mq-diamond span {
      transform: rotate(-45deg); font-family: "Bebas Neue", sans-serif; font-size: 24px;
      line-height: 1; color: #151412; letter-spacing: 0.03em;
    }
    .mq-title-wrap { display: flex; flex-direction: column; gap: 3px; }
    .mq-title-link { color: inherit; text-decoration: none; display: inline-block; }
    .mq-title-link:hover .mq-title { filter: brightness(1.08); }
    .mq-title {
      font-family: "Bebas Neue", "Bricolage Grotesque", sans-serif;
      font-size: clamp(34px, 4.1vw, 54px); line-height: 0.92; letter-spacing: 0.04em;
      color: #E9D430; -webkit-text-stroke: 1.4px #151412;
      text-shadow: 3px 3px 0 #151412;
    }
    .mq-sub {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10.5px; font-weight: 600;
      letter-spacing: 0.12em; text-transform: uppercase; color: #E8DEDB;
    }
    .mq-sub b { color: #EBD127; }

    /* Clean upper-right lyrics styled like São Paulo street-warning stencil strips */
    .mq-lyrics { position: absolute; z-index: 8; display: flex; flex-direction: column; gap: 5px; align-items: flex-start; }
    .mq-ln {
      font-family: "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif;
      font-size: clamp(14px, 1.25vw, 17px); font-weight: 600; line-height: 1.24;
      color: rgba(232, 222, 219, 0.72); cursor: pointer; padding: 1px 4px;
      transition: color .18s ease, background .18s ease;
    }
    .mq-ln:hover { color: #FFFFFF; }
    .mq-ln.past { color: rgba(232, 222, 219, 0.44); }
    .mq-ln.active {
      background: #EBD127; color: #151412; font-weight: 800;
      font-size: clamp(18px, 1.85vw, 25px); line-height: 1.16;
      padding: 4px 11px; border: 2px solid #151412; border-radius: 2px;
      box-shadow: 4px 4px 0 rgba(21, 20, 18, 0.65);
      letter-spacing: -0.015em;
    }
    .mq-inst-tag {
      display: inline-flex; align-items: center; gap: 8px;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10.5px; font-weight: 700;
      letter-spacing: 0.12em; text-transform: uppercase; color: #151412;
      background: #EBD127; padding: 3px 9px; border: 1.5px solid #151412;
      box-shadow: 3px 3px 0 rgba(21, 20, 18, 0.5);
    }

    .mq-dock { position: absolute; z-index: 12; display: flex; flex-direction: column; gap: 5px; }
    .mq-graph-wrap { width: 100%; height: 22px; cursor: pointer; }
    .mq-graph { width: 100%; height: 22px; display: block; }
    .mq-rail { position: relative; width: 100%; height: 3px; background: rgba(21, 20, 18, 0.55); cursor: pointer; }
    .mq-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: #EBD127; }
    .mq-knob {
      position: absolute; top: 50%; left: 0%; width: 11px; height: 11px;
      background: #EBD127; border: 2px solid #151412; transform: translate(-50%, -50%) rotate(45deg);
      pointer-events: none;
    }
    .mq-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .mq-grp { display: flex; align-items: center; gap: 10px; }
    .mq-btn {
      appearance: none; border: none; background: transparent; color: #E8DEDB; cursor: pointer;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 700;
      letter-spacing: 0.08em; text-transform: uppercase; padding: 2px 5px;
    }
    .mq-btn:hover { color: #EBD127; }
    .mq-btn.primary { background: #151412; color: #EBD127; border: 1.5px solid #EBD127; padding: 2px 10px; border-radius: 2px; }
    .mq-time { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; color: #E8DEDB; font-variant-numeric: tabular-nums; }
    .mq-vol { -webkit-appearance: none; appearance: none; width: 68px; height: 3px; border-radius: 99px;
      background: rgba(235, 209, 39, 0.36); outline: none; cursor: pointer; }
    .mq-vol::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 10px; border-radius: 50%;
      background: #EBD127; border: 1.5px solid #151412; }
  `;
  document.head.appendChild(st);
}

const WALL_FALLBACK = [136, 47, 49];

function avgColor(img, sx, sy, sw, sh) {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const g = c.getContext("2d");
    g.drawImage(img, sx * img.naturalWidth, sy * img.naturalHeight, sw * img.naturalWidth, sh * img.naturalHeight, 0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  } catch {
    return WALL_FALLBACK;
  }
}

// Matte brick-maroon São Paulo painted plaster wall calibrated 1:1 to 014.jpg's outer right edge
function buildStreetWall(wpx, hpx, base) {
  const c = document.createElement("canvas");
  c.width = wpx;
  c.height = hpx;
  const g = c.getContext("2d");
  g.fillStyle = `rgb(${base[0]}, ${base[1]}, ${base[2]})`;
  g.fillRect(0, 0, wpx, hpx);

  // Overhead-left daylight glow warming the upper wall + soft right-lower street shadow
  const lightGrad = g.createRadialGradient(wpx * 0.28, hpx * 0.14, 40, wpx * 0.55, hpx * 0.48, wpx * 0.85);
  lightGrad.addColorStop(0, "rgba(255, 226, 184, 0.09)");
  lightGrad.addColorStop(0.55, "rgba(0, 0, 0, 0)");
  lightGrad.addColorStop(1, "rgba(28, 8, 8, 0.24)");
  g.fillStyle = lightGrad;
  g.fillRect(0, 0, wpx, hpx);

  // Subtle painted-stucco plaster grain matching the 1992 sleeve texture
  const flecks = Math.round((wpx * hpx) / 420);
  for (let i = 0; i < flecks; i++) {
    const x = seeded(i * 5 + 17) * wpx;
    const y = seeded(i * 5 + 18) * hpx;
    const s = 0.8 + seeded(i * 5 + 19) * 1.8;
    g.fillStyle = i % 2 === 0 ? "rgba(232, 222, 219, 0.045)" : "rgba(42, 10, 11, 0.08)";
    g.fillRect(x, y, s, s);
  }

  // Subtle weathered concrete sidewalk apron along the bottom 12% anchoring the dock
  const curbY = Math.round(hpx * 0.865);
  const curbGrad = g.createLinearGradient(0, curbY, 0, hpx);
  curbGrad.addColorStop(0, "rgba(21, 20, 18, 0.68)");
  curbGrad.addColorStop(0.14, "rgba(38, 34, 32, 0.82)");
  curbGrad.addColorStop(1, "rgba(22, 20, 19, 0.92)");
  g.fillStyle = curbGrad;
  g.fillRect(0, curbY, wpx, hpx - curbY);

  // Painted yellow & black street-curb caution blocks along the curb lip
  const stripeH = Math.max(4, Math.round(hpx * 0.009));
  const segW = Math.round(wpx * 0.036);
  for (let x = Math.round(wpx * 0.44); x < wpx; x += segW) {
    const isY = Math.floor(x / segW) % 2 === 0;
    g.fillStyle = isY ? "rgba(235, 209, 39, 0.85)" : "rgba(21, 20, 18, 0.92)";
    g.fillRect(x, curbY, segW, stripeH);
  }
  return c;
}

function buildCoverLayer(img, S, ratio) {
  const px = Math.round(S * ratio);
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, px, px);
  // Tight right-edge feather (0.955 -> 1.0) so the 'A' in MOLEQUE DE RUA stays 100% razor-sharp yellow!
  g.globalCompositeOperation = "destination-in";
  const gr = g.createLinearGradient(0, 0, px, 0);
  gr.addColorStop(0, "#000");
  gr.addColorStop(0.955, "#000");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, px, px);
  return c;
}

// Sunlit São Paulo Street PMREM environment map so galvanized tin cans, steel hoops & bottle caps gleam!
function buildStreetEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x552224);
  const panel = (col, x, y, z, pw, ph) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, ph),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  panel(0xffffff, -4, 7, 5, 10, 5);
  panel(0xfff4d4, 5, 5, 4, 7, 5);
  panel(0xebd127, -6, 1, 2, 4, 4);
  panel(0xb23e40, 0, 1, -6, 10, 6);
  panel(0x6c6e72, 0, -5, 0, 12, 6);
  const rt = pmrem.fromScene(sc, 0.03);
  pmrem.dispose();
  return rt.texture;
}

// Weathered cool São Paulo street-concrete slab texture
function makeConcreteTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#5B5856";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    const x = seeded(i * 3 + 701) * 256;
    const y = seeded(i * 3 + 702) * 256;
    g.fillStyle = i % 2 === 0 ? "rgba(218, 214, 210, 0.14)" : "rgba(28, 26, 25, 0.18)";
    const s = 1 + seeded(i * 3 + 703) * 2.4;
    g.fillRect(x, y, s, s);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  return tex;
}

// Painted hazard-chevron & scuffed caution-yellow oil-drum texture!
function makeOilDrumTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#EBD127";
  g.fillRect(0, 0, 512, 512);

  // Broad black hazard band around the middle
  g.fillStyle = "#151412";
  g.fillRect(0, 188, 512, 136);
  g.fillStyle = "#EBD127";
  for (let i = -2; i < 12; i++) {
    g.beginPath();
    g.moveTo(i * 64, 324);
    g.lineTo(i * 64 + 34, 324);
    g.lineTo(i * 64 + 86, 188);
    g.lineTo(i * 64 + 52, 188);
    g.closePath();
    g.fill();
  }
  // Scuffed urban wear & rust scratches
  for (let i = 0; i < 650; i++) {
    const x = seeded(i * 7 + 1) * 512;
    const y = seeded(i * 7 + 2) * 512;
    g.fillStyle = i % 3 === 0 ? "rgba(106, 39, 33, 0.34)" : "rgba(21, 20, 18, 0.22)";
    g.fillRect(x, y, 2 + seeded(i * 7 + 3) * 14, 1 + seeded(i * 7 + 4) * 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// Brushed corrugated galvanized tin-can texture!
function makeTinCanTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#AEB4B8";
  g.fillRect(0, 0, 256, 256);
  for (let y = 18; y < 238; y += 16) {
    g.fillStyle = "rgba(45, 48, 52, 0.45)";
    g.fillRect(0, y, 256, 3);
    g.fillStyle = "rgba(248, 252, 255, 0.55)";
    g.fillRect(0, y + 3, 256, 2.5);
  }
  // Scratched label remnants in brick-red & yellow
  g.fillStyle = "rgba(136, 47, 49, 0.38)";
  g.fillRect(0, 96, 256, 48);
  g.fillStyle = "rgba(235, 209, 39, 0.42)";
  g.fillRect(0, 144, 256, 12);
  return new THREE.CanvasTexture(c);
}

// Build a stylized 3D Brazilian rubber flip-flop (chinelo!) for the Chinelofone!
function makeFlipFlop3D() {
  const grp = new THREE.Group();
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.14, -0.34);
  soleShape.quadraticCurveTo(-0.20, 0.0, -0.17, 0.30);
  soleShape.quadraticCurveTo(0.0, 0.44, 0.17, 0.30);
  soleShape.quadraticCurveTo(0.20, 0.0, 0.14, -0.34);
  soleShape.quadraticCurveTo(0.0, -0.42, -0.14, -0.34);
  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  soleGeo.rotateX(Math.PI / 2);
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x181716, roughness: 0.82 });
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.castShadow = true;
  grp.add(sole);

  // Iconic bright yellow Havaianas Y-strap!
  const strapMat = new THREE.MeshStandardMaterial({ color: 0xebd127, roughness: 0.55 });
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, -0.22),
      new THREE.Vector3(side * 0.08, 0.14, -0.04),
      new THREE.Vector3(side * 0.14, 0.02, 0.14),
    ]);
    const strap = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.024, 8, false), strapMat);
    strap.castShadow = true;
    grp.add(strap);
  }
  return grp;
}

export function mount({ world, track, song, coverImg, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "mq-world";
  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "mq-bg-canvas";
  const threeWrap = document.createElement("div");
  threeWrap.className = "mq-three";
  const coverCanvas = document.createElement("canvas");
  coverCanvas.className = "mq-cover-canvas";

  const top = document.createElement("div");
  top.className = "mq-top";
  top.innerHTML = `<span class="mq-status" data-role="status">visual clock</span>
    <button type="button" class="mq-pill" data-act="close">← wall (esc)</button>`;

  const head = document.createElement("div");
  head.className = "mq-head";
  const ytHref = controls.ytUrl(track, song);
  head.innerHTML = `
    <div class="mq-diamond"><span>${String(song.rank).padStart(2, "0")}</span></div>
    <div class="mq-title-wrap">
      <a class="mq-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
        <div class="mq-title"></div>
      </a>
      <div class="mq-sub"><b>MOLEQUE DE RUA</b> · VILA SANTA CATARINA '92 · ${song.scrobbles}× · ${track.bpm || 92} BPM</div>
    </div>`;
  head.querySelector(".mq-title").textContent = song.title.toUpperCase();

  const cues = cleanCues(track.lyrics);
  const sung = cues.filter((c) => c.text);

  const lyr = document.createElement("div");
  lyr.className = "mq-lyrics";

  const dock = document.createElement("div");
  dock.className = "mq-dock";
  dock.innerHTML = `
    <div class="mq-graph-wrap" data-role="seek-area"><canvas class="mq-graph" data-role="graph"></canvas></div>
    <div class="mq-rail" data-role="rail"><div class="mq-fill" data-role="fill"></div><div class="mq-knob" data-role="knob"></div></div>
    <div class="mq-row">
      <div class="mq-grp">
        <button type="button" class="mq-btn" data-act="prev">← prev</button>
        <button type="button" class="mq-btn primary" data-act="play">pause</button>
        <button type="button" class="mq-btn" data-act="next">next →</button>
        <span class="mq-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="mq-grp">
        <button type="button" class="mq-btn" data-act="clock">audio: yt</button>
        <input type="range" class="mq-vol" data-role="vol" min="0" max="100" value="${controls.getVolume()}">
      </div>
    </div>`;

  root.append(bgCanvas, threeWrap, coverCanvas, head, lyr, top, dock);
  world.appendChild(root);

  const bgCtx = bgCanvas.getContext("2d");
  const covCtx = coverCanvas.getContext("2d");
  const statusEl = top.querySelector('[data-role="status"]');
  const transport = wireTransport(root, controls, { yt: "audio: yt", visual: "audio: visual" });
  const tracker = makeBeatTracker(8);

  // ============================================================
  // Three.js 3D SUCATA / TRASH-AS-INSTRUMENTS STREET ORCHESTRA!
  // ============================================================
  let renderer = null;
  let scene = null;
  let camera = null;
  let rigRoot = null;
  let surdoGroup = null;
  let surdoMallet = null;
  let surdoRing = null;
  const pvcPipes = [];
  let chineloL = null;
  let chineloR = null;
  const tinCans = [];
  let stickL = null;
  let stickR = null;
  let chocalhoGroup = null;
  const chocalhoCaps = [];
  let sparkPoints = null;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    threeWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.environment = buildStreetEnv(renderer);

    camera = new THREE.PerspectiveCamera(32, w / Math.max(1, h), 0.1, 60);
    camera.position.set(-0.55, 2.45, 11.2);
    camera.lookAt(1.85, -0.72, 0.0);

    // Bright overhead-left São Paulo daylight + warm maroon wall bounce!
    scene.add(new THREE.HemisphereLight(0xfff7e2, 0x7d292b, 1.15));

    const key = new THREE.DirectionalLight(0xfff7dd, 2.75);
    key.position.set(-3.5, 8.2, 6.8);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 26;
    key.shadow.camera.left = -7;
    key.shadow.camera.right = 7;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    key.shadow.bias = -0.0014;
    scene.add(key);

    const maroonBounce = new THREE.PointLight(0xd94b4d, 7, 18, 1.5);
    maroonBounce.position.set(4.8, 1.4, -2.5);
    scene.add(maroonBounce);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.1);
    rimLight.position.set(5.5, 4.2, 4.0);
    scene.add(rimLight);

    // Anchor the entire 3D sucata rig cleanly in the lower-right zone (strictly below y=300px & right of cover!)
    rigRoot = new THREE.Group();
    rigRoot.position.set(3.25, -2.02, 0.05);
    rigRoot.scale.setScalar(0.74);
    scene.add(rigRoot);

    // 0) Weathered Cool Grey São Paulo Concrete Curb Slab (zero redundant double stripe!)
    const curbMat = new THREE.MeshStandardMaterial({
      map: makeConcreteTexture(),
      color: 0x8b8784,
      roughness: 0.92,
      metalness: 0.05,
    });
    const curb = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.34, 3.6), curbMat);
    curb.position.set(0.18, -0.17, -0.15);
    curb.receiveShadow = true;
    curb.castShadow = true;
    rigRoot.add(curb);

    // ------------------------------------------------------------
    // INSTRUMENT 1: 3D 55-Gallon Oil-Drum SURDO (Left of 3D rig!)
    // ------------------------------------------------------------
    surdoGroup = new THREE.Group();
    surdoGroup.position.set(-1.95, 0, 0.25);
    surdoGroup.rotation.z = -0.06;
    rigRoot.add(surdoGroup);

    const drumTex = makeOilDrumTexture();
    const drumBodyMat = new THREE.MeshStandardMaterial({ map: drumTex, roughness: 0.56, metalness: 0.42 });
    const steelRimMat = new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.4, metalness: 0.78 });
    const headSkinMat = new THREE.MeshStandardMaterial({ color: 0xdad2c4, roughness: 0.72, metalness: 0.08 });

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.90, 1.85, 32), drumBodyMat);
    barrel.position.y = 0.925;
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    surdoGroup.add(barrel);

    // 4 embossed steel rolling hoops on the oil drum
    for (const ry of [0.06, 0.64, 1.24, 1.82]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.925, 0.036, 10, 36), steelRimMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = ry;
      hoop.castShadow = true;
      surdoGroup.add(hoop);
    }
    // Stretched inner-tube / plastic tarp surdo drumhead
    const drumHead = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.87, 0.04, 32), headSkinMat);
    drumHead.position.y = 1.85;
    drumHead.receiveShadow = true;
    surdoGroup.add(drumHead);

    // Acoustic yellow shockwave ring expanding upward off the surdo head on kicks!
    surdoRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.025, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xebd127, transparent: true, opacity: 0.0 })
    );
    surdoRing.rotation.x = Math.PI / 2;
    surdoRing.position.y = 1.92;
    surdoGroup.add(surdoRing);

    // 3D Swinging Surdo Rag-Mallet (broomstick + taped yellow cloth ball!)
    surdoMallet = new THREE.Group();
    surdoMallet.position.set(1.18, 2.02, 0.35);
    const malletShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.036, 1.28, 10),
      new THREE.MeshStandardMaterial({ color: 0xb88b5a, roughness: 0.78 })
    );
    malletShaft.rotation.z = Math.PI / 2;
    malletShaft.position.set(-0.55, 0, 0);
    malletShaft.castShadow = true;
    surdoMallet.add(malletShaft);
    const malletHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xebd127, roughness: 0.85 })
    );
    malletHead.position.set(-1.14, 0, 0);
    malletHead.castShadow = true;
    surdoMallet.add(malletHead);
    surdoGroup.add(surdoMallet);

    // ------------------------------------------------------------
    // INSTRUMENT 2: 3D CHINELOFONE (7 Ascending PVC Pipes + 2 Flip-Flops!)
    // ------------------------------------------------------------
    const chinoGroup = new THREE.Group();
    chinoGroup.position.set(0.32, 0, -0.35);
    rigRoot.add(chinoGroup);

    const pvcMat = new THREE.MeshStandardMaterial({ color: 0xddd6cb, roughness: 0.42, metalness: 0.06 });
    const boreMat = new THREE.MeshBasicMaterial({ color: 0x151412 });
    const tapeMat = new THREE.MeshStandardMaterial({ color: 0xebd127, roughness: 0.65 });
    const rackWoodMat = new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.88 });

    // Scrap-wood crossbar frame holding the PVC pipes
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.14, 0.44), rackWoodMat);
    crossBar.position.set(0, 0.72, 0);
    crossBar.castShadow = true;
    chinoGroup.add(crossBar);
    for (const sx of [-1.14, 1.14]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.36), rackWoodMat);
      leg.position.set(sx, 0.56, 0);
      leg.castShadow = true;
      chinoGroup.add(leg);
    }

    const PIPE_COUNT = 7;
    for (let i = 0; i < PIPE_COUNT; i++) {
      const px = -0.96 + (i / (PIPE_COUNT - 1)) * 1.92;
      const pipeH = 1.98 - i * 0.165;
      const pg = new THREE.Group();
      pg.position.set(px, 0, 0);

      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, pipeH, 20), pvcMat);
      tube.position.y = pipeH * 0.5;
      tube.castShadow = true;
      tube.receiveShadow = true;
      pg.add(tube);

      // Dark hollow pipe opening
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 18), boreMat);
      bore.position.y = pipeH + 0.002;
      pg.add(bore);

      // Yellow caution-tape wrap near top of each PVC pipe
      const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.131, 0.131, 0.11, 20), tapeMat);
      tape.position.y = pipeH - 0.18;
      pg.add(tape);

      // Acoustic puff ring emitted when slapped by a flip-flop!
      const puff = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.018, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xebd127, transparent: true, opacity: 0.0 })
      );
      puff.rotation.x = Math.PI / 2;
      puff.position.y = pipeH + 0.06;
      pg.add(puff);

      chinoGroup.add(pg);
      pvcPipes.push({ group: pg, px, pipeH, puff, hit: 0 });
    }

    // Twin 3D Havaianas Flip-Flops slapping the Chinelofone pipes!
    chineloL = makeFlipFlop3D();
    chineloL.position.set(-0.5, 2.35, 0.25);
    chinoGroup.add(chineloL);

    chineloR = makeFlipFlop3D();
    chineloR.position.set(0.5, 1.95, 0.25);
    chinoGroup.add(chineloR);

    // ------------------------------------------------------------
    // INSTRUMENT 3: 3D Galvanized Tin-Can Stack (Latas) + Bottle-Cap Chocalho!
    // ------------------------------------------------------------
    const lataGroup = new THREE.Group();
    lataGroup.position.set(2.38, 0, 0.35);
    rigRoot.add(lataGroup);

    const tinTex = makeTinCanTexture();
    const tinMat = new THREE.MeshStandardMaterial({
      map: tinTex,
      color: 0xd8dfe4,
      roughness: 0.22,
      metalness: 0.88,
      envMapIntensity: 1.65,
    });
    const lidMat = new THREE.MeshStandardMaterial({
      color: 0xf0f4f7,
      roughness: 0.18,
      metalness: 0.94,
      envMapIntensity: 1.85,
    });

    // Broomstick stand pole
    const standPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 2.05, 12),
      new THREE.MeshStandardMaterial({ color: 0x8d633d, roughness: 0.82 })
    );
    standPole.position.set(0, 1.02, -0.18);
    standPole.castShadow = true;
    lataGroup.add(standPole);

    const canSpecs = [
      { x: -0.42, y: 1.08, z: 0.18, r: 0.36, h: 0.62, tilt: 0.24 },
      { x: 0.36, y: 1.38, z: 0.08, r: 0.29, h: 0.50, tilt: -0.22 },
      { x: -0.02, y: 0.52, z: 0.42, r: 0.42, h: 0.52, tilt: 0.12 },
    ];
    for (const cs of canSpecs) {
      const cg = new THREE.Group();
      cg.position.set(cs.x, cs.y, cs.z);
      cg.rotation.set(0.28, 0, cs.tilt);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(cs.r, cs.r, cs.h, 24), tinMat);
      can.castShadow = true;
      can.receiveShadow = true;
      cg.add(can);
      const topLid = new THREE.Mesh(new THREE.CylinderGeometry(cs.r * 0.96, cs.r * 0.96, 0.025, 24), lidMat);
      topLid.position.y = cs.h * 0.5 + 0.008;
      cg.add(topLid);
      lataGroup.add(cg);
      tinCans.push({ group: cg, baseY: cs.y, baseTilt: cs.tilt, hit: 0 });
    }

    // Twin Drumsticks tapping the galvanized tin cans on off-beats!
    const stickMat = new THREE.MeshStandardMaterial({ color: 0xe6d2ab, roughness: 0.7 });
    const makeStick = (x, y, z) => {
      const sg = new THREE.Group();
      sg.position.set(x, y, z);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.92, 8), stickMat);
      rod.rotation.z = Math.PI * 0.36;
      rod.position.set(-0.34, 0.14, 0);
      sg.add(rod);
      lataGroup.add(sg);
      return sg;
    };
    stickL = makeStick(-0.08, 1.55, 0.48);
    stickR = makeStick(0.75, 1.82, 0.38);

    // Bottle-Cap Chocalho (Broomstick wired with 12 gleaming metal bottle caps rattling on hi-hats!)
    chocalhoGroup = new THREE.Group();
    chocalhoGroup.position.set(0.68, 1.98, -0.35);
    chocalhoGroup.rotation.z = -0.35;
    const chocHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 1.32, 10), stickMat);
    chocHandle.castShadow = true;
    chocalhoGroup.add(chocHandle);
    const capGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.026, 12);
    const capMatY = new THREE.MeshStandardMaterial({ color: 0xebd127, roughness: 0.25, metalness: 0.85 });
    const capMatS = new THREE.MeshStandardMaterial({ color: 0xd9e0e5, roughness: 0.22, metalness: 0.92 });
    for (let i = 0; i < 12; i++) {
      const cap = new THREE.Mesh(capGeo, i % 2 === 0 ? capMatY : capMatS);
      const y = 0.05 + (i % 6) * 0.095;
      const side = i < 6 ? -1 : 1;
      cap.position.set(side * 0.11, y, 0);
      chocalhoGroup.add(cap);
      chocalhoCaps.push({ mesh: cap, baseX: side * 0.11, baseY: y, idx: i });
    }
    lataGroup.add(chocalhoGroup);

    // Floating street-sparks / sawdust motes in 3D depth
    const spCount = 75;
    const spPos = new Float32Array(spCount * 3);
    for (let i = 0; i < spCount; i++) {
      spPos[i * 3] = -3.8 + seeded(i * 5 + 1) * 7.8;
      spPos[i * 3 + 1] = 0.2 + seeded(i * 5 + 2) * 3.8;
      spPos[i * 3 + 2] = -2.4 + seeded(i * 5 + 3) * 4.2;
    }
    const spBuf = new THREE.BufferGeometry();
    spBuf.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
    sparkPoints = new THREE.Points(
      spBuf,
      new THREE.PointsMaterial({ color: 0xebd127, size: 0.055, transparent: true, opacity: 0.55 })
    );
    rigRoot.add(sparkPoints);
  } catch (err) {
    console.warn("Three.js Moleque rig skipped:", err);
    renderer = null;
  }

  let width = w;
  let height = h;
  let ratio = dpr;
  let L = {};
  let wallCanvas = null;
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

    const S = Math.min(height * 0.94, width * 0.48);
    const coverY = Math.round((height - S) * 0.5);
    const RL = Math.round(S + Math.max(12, width * 0.015));
    const margin = Math.round(Math.max(24, width * 0.026));
    const pw = Math.max(280, width - RL - margin);
    L = { S, coverY, RL, margin, pw };

    head.style.left = `${RL}px`;
    head.style.top = `${Math.round(height * 0.05)}px`;
    head.style.width = `${pw}px`;

    lyr.style.left = `${RL}px`;
    lyr.style.top = `${Math.round(height * 0.195)}px`;
    lyr.style.width = `${pw}px`;

    dock.style.left = `${RL}px`;
    dock.style.width = `${pw}px`;
    dock.style.top = `${Math.round(height * 0.882)}px`;

    const base = coverImg ? avgColor(coverImg, 0.92, 0.22, 0.07, 0.24) : WALL_FALLBACK;
    wallCanvas = buildStreetWall(Math.round(width * ratio), Math.round(height * ratio), base);
    coverLayer = coverImg ? buildCoverLayer(coverImg, S, ratio) : null;

    bgCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    bgCtx.drawImage(wallCanvas, 0, 0, width, height);

    covCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    covCtx.clearRect(0, 0, width, height);
    if (coverLayer) covCtx.drawImage(coverLayer, 0, coverY, S, S);
    else if (coverImg) covCtx.drawImage(coverImg, 0, coverY, S, S);
  }
  layout();

  let lastIdx = -3;
  let surdoImpulse = 0;
  let activePipeL = 1;
  let activePipeR = 5;
  let chineloSlapL = 0;
  let chineloSlapR = 0;

  function renderLyrics(idx) {
    lyr.innerHTML = "";
    if (!sung.length) {
      const tag = document.createElement("div");
      tag.className = "mq-inst-tag";
      tag.textContent = "⚡ SUCATA PERCUSSION SESSION · LATÃO · CHINELOFONE · CHOCALHO";
      lyr.appendChild(tag);
      return;
    }
    const start = clamp(idx < 0 ? 0 : idx - 1, 0, Math.max(0, sung.length - 4));
    for (let i = start; i < Math.min(sung.length, start + 4); i++) {
      const div = document.createElement("div");
      div.className = "mq-ln" + (i === idx ? " active" : i < idx ? " past" : "");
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
      const trk = tracker.step(dt, t, snd);

      // Drive physical scrap-instrument strikes from beats + FFT bands!
      if (trk.kickHit || trk.onDownbeat) {
        surdoImpulse = Math.min(1.25, surdoImpulse + (trk.onDownbeat ? 1.1 : 0.72));
      }
      surdoImpulse *= Math.exp(-dt * 7.5);

      if (trk.onBeat) {
        const bi = snd.beatIndex;
        if (bi % 2 === 0) {
          activePipeL = (bi * 2) % 4;
          pvcPipes[activePipeL].hit = 1.0;
          chineloSlapL = 1.0;
          tinCans[0].hit = 0.85;
        } else {
          activePipeR = 3 + ((bi * 3) % 4);
          pvcPipes[activePipeR].hit = 1.0;
          chineloSlapR = 1.0;
          tinCans[1].hit = 0.9;
        }
        if (trk.onDownbeat) tinCans[2].hit = 1.0;
      }
      chineloSlapL *= Math.exp(-dt * 9.5);
      chineloSlapR *= Math.exp(-dt * 9.5);

      if (renderer && scene && camera && rigRoot) {
        // Gentle street-level perspective camera sway — keeps full rig cleanly below lyrics & right of cover!
        camera.position.x = -0.52 + Math.sin(t * 0.36) * 0.42;
        camera.position.y = 2.42 + Math.cos(t * 0.28) * 0.14;
        camera.position.z = 11.15 - surdoImpulse * 0.16;
        camera.lookAt(1.88, -0.68, 0.05);

        // 1) 55-Gallon Oil-Drum SURDO squash-and-stretch + swinging rag mallet + yellow shockwave!
        const sq = clamp(surdoImpulse, 0, 1);
        surdoGroup.scale.set(1 + sq * 0.08, 1 - sq * 0.09, 1 + sq * 0.08);
        surdoMallet.rotation.z = -0.45 + sq * 0.62;
        surdoRing.scale.setScalar(1 + (1 - sq) * 0.85);
        surdoRing.position.y = 1.92 + (1 - sq) * 0.42;
        surdoRing.material.opacity = sq > 0.08 ? sq * 0.85 : 0;

        // 2) CHINELOFONE — PVC pipes jolt + twin 3D flip-flops slap directly onto struck pipes!
        for (let i = 0; i < pvcPipes.length; i++) {
          const p = pvcPipes[i];
          p.hit *= Math.exp(-dt * 6.8);
          p.group.position.y = -p.hit * 0.06;
          p.group.scale.set(1 + p.hit * 0.07, 1 - p.hit * 0.04, 1 + p.hit * 0.07);
          const puffScale = 1 + (1 - p.hit) * 1.45;
          p.puff.scale.setScalar(puffScale);
          p.puff.position.y = p.pipeH + 0.06 + (1 - p.hit) * 0.65;
          p.puff.material.opacity = p.hit > 0.08 ? p.hit * 0.88 : 0;
        }
        const pL = pvcPipes[activePipeL];
        chineloL.position.x += (pL.px - chineloL.position.x) * (1 - Math.exp(-dt * 18));
        chineloL.position.y = pL.pipeH + 0.38 - chineloSlapL * 0.30;
        chineloL.rotation.x = 0.25 - chineloSlapL * 0.48;

        const pR = pvcPipes[activePipeR];
        chineloR.position.x += (pR.px - chineloR.position.x) * (1 - Math.exp(-dt * 18));
        chineloR.position.y = pR.pipeH + 0.38 - chineloSlapR * 0.30;
        chineloR.rotation.x = 0.25 - chineloSlapR * 0.48;

        // 3) Galvanized Tin Cans rattle & tilt + drumsticks tap + bottle-cap chocalho shakes on hi-hats!
        for (let i = 0; i < tinCans.length; i++) {
          const tc = tinCans[i];
          tc.hit *= Math.exp(-dt * 8.5);
          tc.group.position.y = tc.baseY - tc.hit * 0.07;
          tc.group.rotation.z = tc.baseTilt + Math.sin(t * 68 + i * 2) * tc.hit * 0.14;
        }
        stickL.rotation.z = -0.35 + tinCans[0].hit * 0.55;
        stickR.rotation.z = -0.25 + tinCans[1].hit * 0.55;

        const shake = 0.25 + snd.high * 1.6 + snd.beatPulse * 0.55;
        chocalhoGroup.rotation.z = -0.35 + Math.sin(t * 44) * 0.12 * shake;
        chocalhoGroup.position.y = 1.98 + Math.cos(t * 38) * 0.045 * shake;
        for (const cp of chocalhoCaps) {
          cp.mesh.position.x = cp.baseX + Math.sin(t * 62 + cp.idx * 1.9) * 0.025 * shake;
          cp.mesh.rotation.z = Math.cos(t * 54 + cp.idx) * 0.28 * shake;
        }

        sparkPoints.rotation.y = t * 0.05;
        sparkPoints.position.y = Math.sin(t * 0.6) * 0.08;

        renderer.render(scene, camera);
      }

      // ---- Update street-sign lyrics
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
        fillUnplayed: "rgba(235, 209, 39, 0.14)",
        strokeUnplayed: "rgba(235, 209, 39, 0.45)",
        fillPlayed: "rgba(235, 209, 39, 0.48)",
        strokePlayed: "#EBD127",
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
