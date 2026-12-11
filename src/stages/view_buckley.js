// Flagship Album World: Jeff Buckley — "Grace" (#1 Lover, You Should've Come Over)
// - Extends 001.jpg's exact #0D0B0E top bar across 16:9 & melts right half into deep indigo-violet
//   theatrical stage velvet curtains (#1B1626 -> #342C47) with warm tungsten dust & gold-sequin bokeh
// - Three.js 3D Hero: Sculpted Vintage Ribbed Chrome Shure 55SH Microphone on a chrome stage stand,
//   lit by cool violet theatrical rim + warm amber tungsten key + studio PMREM reflections, radiating
//   expanding golden vocal-formant rings & rising gold-sequin motes on Buckley's soaring falsetto swells!

import * as THREE from "../lib/three.module.min.js";
import { clamp, makeBeatTracker, seeded } from "../rhythm.js";
import { cleanCues, wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-buckley-v1";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .jb-world { position: relative; width: 100%; height: 100%; overflow: hidden; background: #14101d;
      color: #F2EFF5; font-family: "Plus Jakarta Sans", system-ui, sans-serif; user-select: none; }
    .jb-bg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; }
    .jb-three {
      position: absolute; z-index: 4; pointer-events: none;
      -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 84%, transparent 100%);
      mask-image: linear-gradient(180deg, #000 0%, #000 84%, transparent 100%);
    }
    .jb-three canvas { width: 100% !important; height: 100% !important; display: block; }
    .jb-cover-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 3; pointer-events: none; }

    /* Extends 001.jpg's exact y=0..5.9% matte #0D0B0E header bar full-width across 16:9 */
    .jb-top {
      position: absolute; top: 0; left: 0; right: 0; height: 5.9%; min-height: 40px; z-index: 12;
      display: flex; justify-content: flex-end; align-items: center; gap: 14px; padding: 0 24px;
      pointer-events: none;
    }
    .jb-status { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.14em; color: rgba(240, 213, 158, 0.72); text-transform: uppercase; }
    .jb-pill {
      pointer-events: auto; appearance: none; cursor: pointer; background: rgba(240, 213, 158, 0.08);
      color: #F2EFF5; border: 1px solid rgba(240, 213, 158, 0.42);
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.12em; text-transform: uppercase; padding: 5px 12px; border-radius: 2px;
      transition: background .16s, color .16s;
    }
    .jb-pill:hover { background: #F0D59E; color: #0D0B0E; }

    .jb-head { position: absolute; z-index: 8; }
    .jb-title-link { color: inherit; text-decoration: none; display: block; }
    .jb-title-link:hover .jb-title { text-shadow: 0 0 20px rgba(240, 213, 158, 0.55); }
    .jb-kicker {
      font-family: "Cormorant Garamond", Georgia, serif; font-size: 12px; font-weight: 600;
      letter-spacing: 0.36em; text-transform: uppercase; color: #F0D59E;
    }
    .jb-title {
      font-family: "Bodoni Moda", "Cormorant Garamond", Georgia, serif; font-style: italic;
      font-size: clamp(26px, 2.85vw, 39px); font-weight: 700; line-height: 1.04;
      color: #F5F2F8; letter-spacing: -0.015em; margin-top: 4px;
      text-shadow: 0 2px 18px rgba(13, 11, 14, 0.85);
    }
    .jb-sub {
      margin-top: 6px; font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.16em; text-transform: uppercase; color: rgba(226, 218, 240, 0.64);
    }

    /* Poetic smoky cabaret lyrics in upper-mid right, well clear of lower-right 3D chrome mic */
    .jb-lyrics {
      position: absolute; z-index: 8; display: flex; flex-direction: column; gap: 6px;
      pointer-events: auto;
    }
    .jb-ln {
      font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-weight: 600;
      font-size: clamp(16px, 1.45vw, 20px); line-height: 1.24; color: rgba(224, 216, 238, 0.48);
      cursor: pointer; transition: color .2s ease, text-shadow .2s ease;
    }
    .jb-ln:hover { color: #F2EFF5; }
    .jb-ln.past { color: rgba(224, 216, 238, 0.36); }
    .jb-ln.active {
      color: #FFF9EE; font-size: clamp(22px, 2.15vw, 30px); font-weight: 700; line-height: 1.15;
      text-shadow: 0 0 20px rgba(240, 213, 158, 0.5), 0 2px 10px rgba(13, 11, 14, 0.9);
      padding-left: 12px; border-left: 2px solid #F0D59E;
    }

    .jb-dock { position: absolute; z-index: 12; display: flex; flex-direction: column; gap: 5px; }
    .jb-graph-wrap { width: 100%; height: 22px; cursor: pointer; }
    .jb-graph { width: 100%; height: 22px; display: block; }
    .jb-rail { position: relative; width: 100%; height: 2px; background: rgba(240, 213, 158, 0.22); cursor: pointer; }
    .jb-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: linear-gradient(90deg, #B88B4D, #F0D59E); }
    .jb-knob { position: absolute; top: 50%; left: 0%; width: 9px; height: 9px; border-radius: 50%;
      background: #F0D59E; box-shadow: 0 0 12px #F0D59E; transform: translate(-50%, -50%); pointer-events: none; }
    .jb-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .jb-grp { display: flex; align-items: center; gap: 10px; }
    .jb-btn { appearance: none; border: none; background: transparent; color: rgba(242, 239, 245, 0.82); cursor: pointer;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 600;
      letter-spacing: 0.08em; text-transform: uppercase; padding: 2px 5px; }
    .jb-btn:hover { color: #F0D59E; }
    .jb-btn.primary { border: 1px solid rgba(240, 213, 158, 0.55); color: #F0D59E; padding: 2px 10px; border-radius: 2px; }
    .jb-time { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; color: rgba(242, 239, 245, 0.72); font-variant-numeric: tabular-nums; }
    .jb-vol { -webkit-appearance: none; appearance: none; width: 68px; height: 3px; border-radius: 99px;
      background: rgba(240, 213, 158, 0.28); outline: none; cursor: pointer; }
    .jb-vol::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 10px; border-radius: 50%; background: #F0D59E; }
  `;
  document.head.appendChild(st);
}

// Theatrical stage PMREM envMap (cool violet curtains + warm golden tungsten spotlights for realistic chrome!)
function buildStageEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x161124);
  const panel = (col, x, y, z, pw, ph) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, ph),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  panel(0xfff1cc, -4.5, 5.5, 4.5, 6.5, 4.0); // Warm tungsten key
  panel(0xf0d59e, 3.8, 3.2, 4.0, 4.2, 5.0);  // Gold sequin glow
  panel(0x7465a8, 5.5, 1.0, -2.5, 6.0, 6.0); // Violet velvet curtain bounce
  panel(0x9b8ec8, -5.0, -1.5, -3.0, 6.0, 5.0);
  panel(0x28213a, 0, -6.0, 0, 12.0, 6.0);
  const rt = pmrem.fromScene(sc, 0.025);
  pmrem.dispose();
  return rt.texture;
}

function buildVelvetCurtainBg(wpx, hpx, barPx) {
  const c = document.createElement("canvas");
  c.width = wpx;
  c.height = hpx;
  const g = c.getContext("2d");

  // Deep indigo-violet stage backdrop
  const base = g.createLinearGradient(0, barPx, wpx, hpx);
  base.addColorStop(0, "#1d172b");
  base.addColorStop(0.5, "#2b243f");
  base.addColorStop(1, "#120e1b");
  g.fillStyle = base;
  g.fillRect(0, 0, wpx, hpx);

  // Soft theatrical vertical velvet curtain pleats
  for (let i = 0; i < 18; i++) {
    const x = (i / 17) * wpx;
    const pleatW = wpx * (0.045 + seeded(i * 3 + 1) * 0.045);
    const pg = g.createLinearGradient(x - pleatW, 0, x + pleatW, 0);
    pg.addColorStop(0, "rgba(13, 11, 14, 0)");
    pg.addColorStop(0.45, i % 2 === 0 ? "rgba(86, 75, 124, 0.16)" : "rgba(10, 8, 14, 0.28)");
    pg.addColorStop(1, "rgba(13, 11, 14, 0)");
    g.fillStyle = pg;
    g.fillRect(x - pleatW, barPx, pleatW * 2, hpx - barPx);
  }

  // Subtle warm tungsten stage spotlight glow on right half
  const spot = g.createRadialGradient(wpx * 0.78, hpx * 0.62, 20, wpx * 0.78, hpx * 0.62, wpx * 0.36);
  spot.addColorStop(0, "rgba(240, 213, 158, 0.14)");
  spot.addColorStop(0.5, "rgba(116, 98, 166, 0.08)");
  spot.addColorStop(1, "rgba(13, 11, 14, 0)");
  g.fillStyle = spot;
  g.fillRect(0, barPx, wpx, hpx - barPx);

  // Subtle 35mm live-photo film grain
  const flecks = Math.round((wpx * hpx) / 550);
  for (let i = 0; i < flecks; i++) {
    const x = seeded(i * 5 + 31) * wpx;
    const y = barPx + seeded(i * 5 + 32) * (hpx - barPx);
    g.fillStyle = i % 2 === 0 ? "rgba(242, 239, 245, 0.04)" : "rgba(10, 8, 14, 0.07)";
    g.fillRect(x, y, 1.3, 1.3);
  }

  // Exact #0D0B0E matte black top header bar matching 001.jpg's y=0..5.9% strip
  g.fillStyle = "#0D0B0E";
  g.fillRect(0, 0, wpx, barPx);
  return c;
}

function buildCoverLayer(img, S, ratio) {
  const px = Math.round(S * ratio);
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, px, px);
  // Feather right edge smoothly into velvet drapes while keeping the black top strip razor sharp
  g.globalCompositeOperation = "destination-in";
  const gr = g.createLinearGradient(0, 0, px, 0);
  gr.addColorStop(0, "#000");
  gr.addColorStop(0.86, "#000");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, px, px);
  return c;
}

// Sculpted 3D Vintage Ribbed Chrome Shure 55SH Microphone!
function buildShureMic3D() {
  const mic = new THREE.Group();
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef1f8,
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMapIntensity: 2.0,
  });
  const innerScreenMat = new THREE.MeshStandardMaterial({
    color: 0x16141d,
    roughness: 0.88,
    metalness: 0.35,
  });
  const goldAccentMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0d59e,
    metalness: 0.9,
    roughness: 0.22,
    envMapIntensity: 1.7,
  });

  // Dark acoustic mesh inner core (capsule shape)
  const coreGeo = new THREE.SphereGeometry(0.64, 28, 22);
  coreGeo.scale(0.84, 1.18, 0.72);
  const core = new THREE.Mesh(coreGeo, innerScreenMat);
  core.position.y = 1.05;
  mic.add(core);

  // 9 iconic horizontal chrome louver ribs wrapping the Elvis/Shure 55SH head!
  for (let i = -4; i <= 4; i++) {
    const frac = i / 4.6;
    const rad = Math.sqrt(Math.max(0.08, 1 - frac * frac)) * 0.60;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.036, 12, 42), chromeMat);
    rib.rotation.x = Math.PI / 2;
    rib.scale.set(0.95, 0.82, 1);
    rib.position.y = 1.05 + frac * 0.68;
    rib.castShadow = true;
    mic.add(rib);
  }

  // Iconic central vertical chrome spine rib + side spine ribs
  const spine = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.044, 12, 40), chromeMat);
  spine.scale.set(0.84, 1.18, 0.85);
  spine.position.y = 1.05;
  mic.add(spine);

  const spineFront = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.046, 12, 40), chromeMat);
  spineFront.rotation.y = Math.PI / 2;
  spineFront.scale.set(0.76, 1.18, 0.88);
  spineFront.position.y = 1.05;
  mic.add(spineFront);

  // Swivel chrome neck collar & classic toggle switch
  const baseCup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.42, 24), chromeMat);
  baseCup.position.y = 0.20;
  mic.add(baseCup);

  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 10, 32), goldAccentMat);
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = 0.36;
  mic.add(goldRing);

  // Heavy chrome stage stand shaft extending cleanly downward
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 2.8, 18), chromeMat);
  stand.position.y = -1.35;
  mic.add(stand);

  return mic;
}

export function mount({ world, track, song, coverImg, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "jb-world";
  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "jb-bg-canvas";
  const threeWrap = document.createElement("div");
  threeWrap.className = "jb-three";
  const coverCanvas = document.createElement("canvas");
  coverCanvas.className = "jb-cover-canvas";

  const top = document.createElement("div");
  top.className = "jb-top";
  top.innerHTML = `<span class="jb-status" data-role="status">visual clock</span>
    <button type="button" class="jb-pill" data-act="close">← wall (esc)</button>`;

  const head = document.createElement("div");
  head.className = "jb-head";
  const ytHref = controls.ytUrl(track, song);
  head.innerHTML = `
    <div class="jb-kicker">${String(song.rank).padStart(2, "0")} · G R A C E · 1994</div>
    <a class="jb-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
      <div class="jb-title"></div>
    </a>
    <div class="jb-sub">JEFF BUCKLEY · ${track.bpm || 120} BPM · 6/8 WALTZ</div>`;
  head.querySelector(".jb-title").textContent = song.title;

  const cues = cleanCues(track.lyrics);
  const sung = cues.filter((c) => c.text);

  const lyr = document.createElement("div");
  lyr.className = "jb-lyrics";

  const dock = document.createElement("div");
  dock.className = "jb-dock";
  dock.innerHTML = `
    <div class="jb-graph-wrap" data-role="seek-area"><canvas class="jb-graph" data-role="graph"></canvas></div>
    <div class="jb-rail" data-role="rail"><div class="jb-fill" data-role="fill"></div><div class="jb-knob" data-role="knob"></div></div>
    <div class="jb-row">
      <div class="jb-grp">
        <button type="button" class="jb-btn" data-act="prev">← prev</button>
        <button type="button" class="jb-btn primary" data-act="play">pause</button>
        <button type="button" class="jb-btn" data-act="next">next →</button>
        <span class="jb-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="jb-grp">
        <button type="button" class="jb-btn" data-act="clock">audio: yt</button>
        <input type="range" class="jb-vol" data-role="vol" min="0" max="100" value="${controls.getVolume()}">
      </div>
    </div>`;

  root.append(bgCanvas, threeWrap, coverCanvas, head, lyr, top, dock);
  world.appendChild(root);

  const bgCtx = bgCanvas.getContext("2d");
  const covCtx = coverCanvas.getContext("2d");
  const statusEl = top.querySelector('[data-role="status"]');
  const transport = wireTransport(root, controls, { yt: "audio: yt", visual: "audio: visual" });
  const tracker = makeBeatTracker(6);

  // ============================================================
  // Three.js 3D Vintage Shure 55SH Chrome Microphone + Vocal Formant Rings
  // ============================================================
  let renderer = null;
  let scene = null;
  let camera = null;
  let micGroup = null;
  const vocalRings = [];
  let sequinPoints = null;
  let tungstenLight = null;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    threeWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.environment = buildStageEnv(renderer);

    camera = new THREE.PerspectiveCamera(32, 0.85, 0.1, 50);
    camera.position.set(0.0, 0.95, 6.2);
    camera.lookAt(0, 0.45, 0);

    tungstenLight = new THREE.PointLight(0xf5d69b, 14, 24, 1.3);
    tungstenLight.position.set(-2.2, 3.0, 4.2);
    scene.add(tungstenLight);

    const violetRim = new THREE.PointLight(0x8876cc, 10, 22, 1.3);
    violetRim.position.set(3.4, 2.2, -1.5);
    scene.add(violetRim);

    const amberBack = new THREE.DirectionalLight(0xf0d59e, 1.2);
    amberBack.position.set(-2, 4, -3);
    scene.add(amberBack);

    // Center the 3D chrome mic inside its dedicated lower-right stage showcase (zero lyric/dock collision!)
    micGroup = new THREE.Group();
    micGroup.position.set(0, -0.35, 0);
    micGroup.rotation.set(0.08, -0.45, 0.12);
    micGroup.scale.setScalar(0.86);
    scene.add(micGroup);

    micGroup.add(buildShureMic3D());

    // 4 Concentric Golden Vocal-Formant Acoustic Rings strictly contained around the mic grille!
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xf0d59e : 0xb7a6ec,
        transparent: true,
        opacity: 0.45,
      });
      const rMesh = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.011, 8, 64), mat);
      rMesh.position.set(0, 1.05, 0);
      micGroup.add(rMesh);
      vocalRings.push({ mesh: rMesh, phase: i / 4 });
    }

    // Drifting golden sequin bokeh & warm tungsten dust particles
    const dotC = document.createElement("canvas");
    dotC.width = dotC.height = 64;
    const dg = dotC.getContext("2d");
    const rad = dg.createRadialGradient(32, 32, 0, 32, 32, 30);
    rad.addColorStop(0, "rgba(255,244,214,1)");
    rad.addColorStop(0.4, "rgba(240,213,158,0.5)");
    rad.addColorStop(1, "rgba(0,0,0,0)");
    dg.fillStyle = rad;
    dg.fillRect(0, 0, 64, 64);
    const dotTex = new THREE.CanvasTexture(dotC);

    const sCount = 90;
    const sPos = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3] = (seeded(i * 5 + 1) - 0.5) * 4.5;
      sPos[i * 3 + 1] = -1.2 + seeded(i * 5 + 2) * 3.8;
      sPos[i * 3 + 2] = -2.2 + seeded(i * 5 + 3) * 3.0;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
    sequinPoints = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({
        size: 0.14,
        map: dotTex,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scene.add(sequinPoints);
  } catch (err) {
    console.warn("Three.js Buckley skipped:", err);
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

    // Full-height 1:1 square cover (720x720 on 1280x720) -> ZERO bottom indigo seam!
    const S = Math.min(height, width * 0.5625);
    const barPx = Math.round(S * 0.059 * ratio);
    const RL = Math.round(S * 0.90);
    const margin = Math.round(Math.max(26, width * 0.026));
    const pw = Math.max(280, width - RL - margin);

    head.style.left = `${RL}px`;
    head.style.top = `${Math.round(height * 0.09)}px`;
    head.style.width = `${pw}px`;

    // Lyrics cleanly sit in upper-mid right above/left of the dedicated 3D mic showcase!
    lyr.style.left = `${RL}px`;
    lyr.style.top = `${Math.round(height * 0.275)}px`;
    lyr.style.width = `${Math.round(pw * 0.64)}px`;

    // Dedicated lower-right 3D Shure 55SH showcase cleanly clear of lyrics AND transport dock!
    const tw = Math.round(pw * 0.44);
    const th = Math.round(height * 0.43);
    threeWrap.style.left = `${Math.round(width - margin - tw + 16)}px`;
    threeWrap.style.top = `${Math.round(height * 0.435)}px`;
    threeWrap.style.width = `${tw}px`;
    threeWrap.style.height = `${th}px`;

    if (renderer && camera) {
      renderer.setSize(tw, th, false);
      camera.aspect = tw / Math.max(1, th);
      camera.updateProjectionMatrix();
    }

    dock.style.left = `${RL}px`;
    dock.style.width = `${pw}px`;
    dock.style.top = `${Math.round(height * 0.884)}px`;

    bgLayer = buildVelvetCurtainBg(Math.round(width * ratio), Math.round(height * ratio), barPx);
    coverLayer = coverImg ? buildCoverLayer(coverImg, S, ratio) : null;

    bgCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    bgCtx.drawImage(bgLayer, 0, 0, width, height);

    covCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    covCtx.clearRect(0, 0, width, height);
    if (coverLayer) covCtx.drawImage(coverLayer, 0, 0, S, S);
    else if (coverImg) covCtx.drawImage(coverImg, 0, 0, S, S);
  }
  layout();

  let lastIdx = -3;
  function renderLyrics(idx) {
    lyr.innerHTML = "";
    const start = clamp(idx < 0 ? 0 : idx - 1, 0, Math.max(0, sung.length - 4));
    for (let i = start; i < Math.min(sung.length, start + 4); i++) {
      const div = document.createElement("div");
      div.className = "jb-ln" + (i === idx ? " active" : i < idx ? " past" : "");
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

      if (renderer && scene && camera && micGroup) {
        camera.position.x = Math.sin(t * 0.28) * 0.28;
        camera.position.y = 0.92 + Math.cos(t * 0.22) * 0.1;
        camera.lookAt(0, 0.45, 0);

        micGroup.rotation.y = -0.46 + Math.sin(t * 0.42) * 0.22;
        micGroup.rotation.z = 0.12 + Math.sin(t * 0.65) * 0.04;
        micGroup.position.y = -0.35 + Math.sin(t * 0.9) * 0.04 + snd.mid * 0.06;

        tungstenLight.intensity = 12.5 + snd.mid * 8.0 + snd.beatPulse * 4.5;

        const swell = 0.35 + snd.mid * 0.85 + snd.high * 0.4;
        for (const r of vocalRings) {
          r.phase = (r.phase + dt * (0.28 + snd.rms * 0.32)) % 1;
          const s = 0.72 + r.phase * (1.25 + swell * 0.42);
          r.mesh.scale.setScalar(s);
          r.mesh.rotation.x = Math.PI * 0.38 + Math.sin(t * 0.5 + r.phase * 3) * 0.16;
          r.mesh.rotation.y = t * 0.35;
          r.mesh.material.opacity = Math.sin(r.phase * Math.PI) * clamp(0.28 + swell * 0.42, 0.15, 0.8);
        }

        sequinPoints.position.y = Math.sin(t * 0.35) * 0.14;
        sequinPoints.rotation.y = t * 0.03;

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
        fillUnplayed: "rgba(240, 213, 158, 0.14)",
        strokeUnplayed: "rgba(240, 213, 158, 0.42)",
        fillPlayed: "rgba(240, 213, 158, 0.44)",
        strokePlayed: "#F0D59E",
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
