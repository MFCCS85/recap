// Flagship Album World: Selvagens à Procura de Lei — "Selvagens à Procura de Lei" (2013)
// Tracks: #7 Despedida, #57 Enquanto Eu Passar Na Sua Rua, #72 Adeus é Tudo... (Modo Ana) + #68 (Default)
// - Seamless aged cotton sketchbook paper (#EAE2D5) with vintage teacup rings & crosshatch grain
//   fused borderlessly to 007.jpg on the left!
// - Three.js 3D Hero (lower-right open paper space, strictly below lyrics): Sculptural 3D Folded
//   Cream-Paper Farewell Letter & Origami Paper-Plane sealed with a spinning Vermilion-Red Wax Stamp
//   (#CE2B1E) + delicate #241A15 BackSide sepia-charcoal ink outlines, banking gracefully above 4 taut
//   ink-drawn guitar strings vibrating on Fortaleza indie-rock beats!

import * as THREE from "../lib/three.module.min.js";
import { clamp, makeBeatTracker, seeded } from "../rhythm.js";
import { cleanCues, wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-selvagens-v1";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .sv-world { position: relative; width: 100%; height: 100%; overflow: hidden; background: #EAE2D5;
      color: #241A15; font-family: "Plus Jakarta Sans", system-ui, sans-serif; user-select: none; }
    .sv-bg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; }
    .sv-three { position: absolute; z-index: 2; pointer-events: none; }
    .sv-three canvas { width: 100% !important; height: 100% !important; display: block; }
    .sv-cover-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 3; pointer-events: none; }

    .sv-top { position: absolute; top: 16px; right: 24px; z-index: 12; display: flex; gap: 10px; align-items: center; }
    .sv-status { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; letter-spacing: 0.1em;
      color: #7D6D5E; text-transform: uppercase; }
    .sv-pill { appearance: none; cursor: pointer; background: transparent; color: #241A15;
      border: 1.5px solid #241A15; font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase;
      padding: 5px 12px; border-radius: 2px; transition: background .16s, color .16s; }
    .sv-pill:hover { background: #CE2B1E; border-color: #CE2B1E; color: #F5EFE4; }

    .sv-head { position: absolute; z-index: 8; }
    .sv-stamp-row { display: flex; align-items: center; gap: 10px; }
    .sv-stamp-num {
      display: inline-block; background: #CE2B1E; color: #F2ECE2;
      font-family: "Bebas Neue", sans-serif; font-size: 20px; line-height: 1;
      padding: 4px 9px 2px; border-radius: 2px; transform: rotate(-2.5deg);
      box-shadow: 2px 2px 0 rgba(36, 26, 21, 0.25);
    }
    .sv-band {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10.5px; font-weight: 700;
      letter-spacing: 0.14em; text-transform: uppercase; color: #CE2B1E;
    }
    .sv-title-link { color: inherit; text-decoration: none; display: block; margin-top: 6px; }
    .sv-title-link:hover .sv-title { color: #CE2B1E; }
    .sv-title {
      font-family: "Bebas Neue", "Bricolage Grotesque", sans-serif;
      font-size: clamp(32px, 3.8vw, 50px); line-height: 0.94; letter-spacing: 0.03em;
      color: #241A15;
    }

    /* Handwritten-zine lyrics on open cotton paper well above lower-right 3D origami letter */
    .sv-lyrics { position: absolute; z-index: 8; display: flex; flex-direction: column; gap: 5px; }
    .sv-ln {
      font-family: "Cormorant Garamond", Georgia, serif; font-weight: 600;
      font-size: clamp(15.5px, 1.38vw, 19px); line-height: 1.24; color: rgba(77, 59, 49, 0.56);
      cursor: pointer; transition: color .18s ease;
    }
    .sv-ln:hover { color: #241A15; }
    .sv-ln.past { color: rgba(77, 59, 49, 0.42); }
    .sv-ln.active {
      color: #241A15; font-style: italic; font-weight: 700;
      font-size: clamp(21px, 2.05vw, 28px); line-height: 1.14;
    }
    .sv-ln.active span {
      border-bottom: 2.5px solid #CE2B1E; padding-bottom: 1px;
    }

    .sv-dock { position: absolute; z-index: 12; display: flex; flex-direction: column; gap: 5px; }
    .sv-graph-wrap { width: 100%; height: 22px; cursor: pointer; }
    .sv-graph { width: 100%; height: 22px; display: block; }
    .sv-rail { position: relative; width: 100%; height: 2px; background: rgba(36, 26, 21, 0.22); cursor: pointer; }
    .sv-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: #CE2B1E; }
    .sv-knob { position: absolute; top: 50%; left: 0%; width: 10px; height: 10px; border-radius: 50%;
      background: #CE2B1E; border: 2px solid #EAE2D5; transform: translate(-50%, -50%); pointer-events: none; }
    .sv-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .sv-grp { display: flex; align-items: center; gap: 10px; }
    .sv-btn { appearance: none; border: none; background: transparent; color: #241A15; cursor: pointer;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 700;
      letter-spacing: 0.06em; text-transform: uppercase; padding: 2px 5px; }
    .sv-btn:hover { color: #CE2B1E; }
    .sv-btn.primary { border: 1.5px solid #CE2B1E; color: #CE2B1E; padding: 2px 10px; border-radius: 2px; }
    .sv-time { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; color: #6E5D4E; font-variant-numeric: tabular-nums; }
    .sv-vol { -webkit-appearance: none; appearance: none; width: 66px; height: 3px; border-radius: 99px;
      background: rgba(36, 26, 21, 0.24); outline: none; cursor: pointer; }
    .sv-vol::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 10px; border-radius: 50%; background: #CE2B1E; }
  `;
  document.head.appendChild(st);
}

const PAPER_FALLBACK = [234, 226, 213];

function avgColor(img, sx, sy, sw, sh) {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const g = c.getContext("2d");
    g.drawImage(img, sx * img.naturalWidth, sy * img.naturalHeight, sw * img.naturalWidth, sh * img.naturalHeight, 0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  } catch {
    return PAPER_FALLBACK;
  }
}

function buildCottonPaperBg(wpx, hpx, base) {
  const c = document.createElement("canvas");
  c.width = wpx;
  c.height = hpx;
  const g = c.getContext("2d");
  g.fillStyle = `rgb(${base[0]}, ${base[1]}, ${base[2]})`;
  g.fillRect(0, 0, wpx, hpx);

  // Subtle vintage warm teacup stains & aged cotton paper mottling matching 007.jpg
  for (let i = 0; i < 3; i++) {
    const cx = wpx * (0.62 + seeded(i * 5 + 1) * 0.30);
    const cy = hpx * (0.22 + seeded(i * 5 + 2) * 0.56);
    const r = wpx * (0.06 + seeded(i * 5 + 3) * 0.05);
    g.strokeStyle = "rgba(182, 160, 134, 0.22)";
    g.lineWidth = 3.2;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }

  // Fine cotton rag fibers & ink specks
  const specks = Math.round((wpx * hpx) / 420);
  for (let i = 0; i < specks; i++) {
    const x = seeded(i * 3 + 51) * wpx;
    const y = seeded(i * 3 + 52) * hpx;
    g.fillStyle = i % 2 === 0 ? "rgba(252, 248, 240, 0.35)" : "rgba(130, 112, 92, 0.14)";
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
  // Wide soft right feather (0.86 -> 1.0) so the bare cotton paper edges vanish 100%!
  g.globalCompositeOperation = "destination-in";
  const gr = g.createLinearGradient(0, 0, px, 0);
  gr.addColorStop(0, "#000");
  gr.addColorStop(0.86, "#000");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, px, px);
  return c;
}

// Sculpted 3D Cream-Paper Origami Farewell Plane + Sealed Vermilion Wax Stamp!
function buildOrigamiPlane3D() {
  const grp = new THREE.Group();

  // Sharp faceted origami paper dart geometry
  const pos = new Float32Array([
    // Left top wing
    0, 0.06, 1.65,   -1.25, 0.14, -1.15,   -0.14, 0.08, -1.05,
    // Right top wing
    0, 0.06, 1.65,    0.14, 0.08, -1.05,    1.25, 0.14, -1.15,
    // Left inner keel fold
    0, 0.06, 1.65,   -0.14, 0.08, -1.05,    0, -0.38, -0.92,
    // Right inner keel fold
    0, 0.06, 1.65,    0, -0.38, -0.92,      0.14, 0.08, -1.05,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();

  // Crosshatched paper ink texture on the folded letter!
  const texC = document.createElement("canvas");
  texC.width = texC.height = 256;
  const tg = texC.getContext("2d");
  tg.fillStyle = "#F4ECE0";
  tg.fillRect(0, 0, 256, 256);
  tg.strokeStyle = "rgba(36, 26, 21, 0.18)";
  tg.lineWidth = 1.2;
  for (let y = 18; y < 250; y += 16) {
    tg.beginPath();
    tg.moveTo(16, y);
    tg.lineTo(240, y);
    tg.stroke();
  }
  const paperTex = new THREE.CanvasTexture(texC);

  const paperMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    color: 0xf4ede0,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const planeMesh = new THREE.Mesh(geo, paperMat);
  planeMesh.castShadow = true;
  planeMesh.receiveShadow = true;
  grp.add(planeMesh);

  // Hand-drawn sepia-charcoal sketch edges along every origami crease!
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo, 8),
    new THREE.LineBasicMaterial({ color: 0x241a15 })
  );
  grp.add(edges);

  // Iconic Vermilion-Red Wax Seal Stamp (#CE2B1E) pressed onto the left wing!
  const sealMat = new THREE.MeshPhysicalMaterial({
    color: 0xce2b1e,
    roughness: 0.34,
    clearcoat: 0.55,
  });
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.06, 22), sealMat);
  seal.position.set(-0.46, 0.14, -0.35);
  seal.rotation.z = -0.06;
  seal.castShadow = true;
  grp.add(seal);

  const sealRim = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.028, 10, 28), sealMat);
  sealRim.rotation.x = Math.PI / 2;
  sealRim.position.set(-0.46, 0.17, -0.35);
  grp.add(sealRim);

  return grp;
}

export function mount({ world, track, song, coverImg, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "sv-world";
  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "sv-bg-canvas";
  const threeWrap = document.createElement("div");
  threeWrap.className = "sv-three";
  const coverCanvas = document.createElement("canvas");
  coverCanvas.className = "sv-cover-canvas";

  const top = document.createElement("div");
  top.className = "sv-top";
  top.innerHTML = `<span class="sv-status" data-role="status">visual clock</span>
    <button type="button" class="sv-pill" data-act="close">← wall (esc)</button>`;

  const head = document.createElement("div");
  head.className = "sv-head";
  const ytHref = controls.ytUrl(track, song);
  head.innerHTML = `
    <div class="sv-stamp-row">
      <span class="sv-stamp-num">${String(song.rank).padStart(2, "0")}</span>
      <span class="sv-band">SELVAGENS À PROCURA DE LEI · FORTALEZA</span>
    </div>
    <a class="sv-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
      <div class="sv-title"></div>
    </a>`;
  head.querySelector(".sv-title").textContent = song.title.toUpperCase();

  const cues = cleanCues(track.lyrics);
  const sung = cues.filter((c) => c.text);

  const lyr = document.createElement("div");
  lyr.className = "sv-lyrics";

  const dock = document.createElement("div");
  dock.className = "sv-dock";
  dock.innerHTML = `
    <div class="sv-graph-wrap" data-role="seek-area"><canvas class="sv-graph" data-role="graph"></canvas></div>
    <div class="sv-rail" data-role="rail"><div class="sv-fill" data-role="fill"></div><div class="sv-knob" data-role="knob"></div></div>
    <div class="sv-row">
      <div class="sv-grp">
        <button type="button" class="sv-btn" data-act="prev">← prev</button>
        <button type="button" class="sv-btn primary" data-act="play">pause</button>
        <button type="button" class="sv-btn" data-act="next">next →</button>
        <span class="sv-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="sv-grp">
        <button type="button" class="sv-btn" data-act="clock">audio: yt</button>
        <input type="range" class="sv-vol" data-role="vol" min="0" max="100" value="${controls.getVolume()}">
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
  // Three.js 3D Folded Cream-Paper Farewell Plane + Vermilion Wax Seal + Guitar Ink Strings!
  // ============================================================
  let renderer = null;
  let scene = null;
  let camera = null;
  let planeGroup = null;
  let shadowDisc = null;
  let trailLine = null;
  const inkStrings = [];
  const strPluck = [0, 0, 0, 0];

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    threeWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(32, 1.6, 0.1, 40);
    camera.position.set(0.3, 2.25, 6.2);
    camera.lookAt(0, -0.1, 0);

    scene.add(new THREE.HemisphereLight(0xfff9f0, 0xb8a48c, 1.1));
    const key = new THREE.DirectionalLight(0xfff5e4, 1.75);
    key.position.set(3.5, 6.0, 4.5);
    scene.add(key);

    planeGroup = new THREE.Group();
    planeGroup.position.set(0.12, 0.34, 0.12);
    planeGroup.rotation.set(0.18, 0.58, -0.14);
    planeGroup.scale.setScalar(1.22);
    scene.add(planeGroup);
    planeGroup.add(buildOrigamiPlane3D());

    // Curved dashed-look vermilion flight arc trailing behind the farewell paper plane!
    const arcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.8, -0.35, -0.9),
      new THREE.Vector3(-1.6, -0.05, -0.45),
      new THREE.Vector3(-0.6, 0.25, -0.15),
      new THREE.Vector3(0.05, 0.32, 0.05),
    ]);
    trailLine = new THREE.Mesh(
      new THREE.TubeGeometry(arcCurve, 36, 0.016, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xce2b1e, transparent: true, opacity: 0.72 })
    );
    scene.add(trailLine);

    // 4 taut sepia-ink guitar strings receding underneath the floating origami plane
    const strMat = new THREE.MeshBasicMaterial({ color: 0x3b2c24, transparent: true, opacity: 0.52 });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 6.4, 6), strMat.clone());
      m.rotation.z = Math.PI / 2;
      const baseZ = -0.65 + i * 0.45;
      m.position.set(0, -0.95, baseZ);
      scene.add(m);
      inkStrings.push({ mesh: m, baseZ });
    }

    // Soft diffused shadow on the aged cotton paper beneath the origami plane
    const shC = document.createElement("canvas");
    shC.width = shC.height = 128;
    const sg = shC.getContext("2d");
    const rg = sg.createRadialGradient(64, 64, 4, 64, 64, 56);
    rg.addColorStop(0, "rgba(77, 59, 49, 0.24)");
    rg.addColorStop(1, "rgba(234, 226, 213, 0)");
    sg.fillStyle = rg;
    sg.fillRect(0, 0, 128, 128);
    shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.4),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.set(0.15, -1.02, 0.1);
    scene.add(shadowDisc);
  } catch (err) {
    console.warn("Three.js Selvagens skipped:", err);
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

    // Full-height 1:1 square cover (720x720 on 1280x720) -> erases faint top shade seam completely!
    const S = Math.min(height, width * 0.5625);
    const RL = Math.round(S * 0.94);
    const margin = Math.round(Math.max(26, width * 0.026));
    const pw = Math.max(280, width - RL - margin);

    head.style.left = `${RL}px`;
    head.style.top = `${Math.round(height * 0.055)}px`;
    head.style.width = `${pw}px`;

    // Crisp 4-line lyrics strictly in upper-right paper band (y=21%..45%)
    lyr.style.left = `${RL}px`;
    lyr.style.top = `${Math.round(height * 0.22)}px`;
    lyr.style.width = `${pw}px`;

    // 3D Origami Paper-Plane & Wax Stamp lives cleanly in lower-right open paper space (y=47%..85%)!
    const tw = pw;
    const th = Math.round(height * 0.37);
    threeWrap.style.left = `${RL}px`;
    threeWrap.style.top = `${Math.round(height * 0.48)}px`;
    threeWrap.style.width = `${tw}px`;
    threeWrap.style.height = `${th}px`;

    if (renderer && camera) {
      renderer.setSize(tw, th, false);
      camera.aspect = tw / Math.max(1, th);
      camera.updateProjectionMatrix();
    }

    dock.style.left = `${RL}px`;
    dock.style.width = `${pw}px`;
    dock.style.top = `${Math.round(height * 0.882)}px`;

    const base = coverImg ? avgColor(coverImg, 0.92, 0.16, 0.06, 0.24) : PAPER_FALLBACK;
    bgLayer = buildCottonPaperBg(Math.round(width * ratio), Math.round(height * ratio), base);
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
      div.className = "sv-ln" + (i === idx ? " active" : i < idx ? " past" : "");
      const sp = document.createElement("span");
      sp.textContent = sung[i].text;
      div.appendChild(sp);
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
      for (let i = 0; i < 4; i++) strPluck[i] *= Math.exp(-dt * 5.8);
      if (trk.onBeat) strPluck[trk.barBeat % 4] = 1.0;

      if (renderer && scene && camera && planeGroup) {
        const hoverY = 0.34 + Math.sin(t * 1.4) * 0.14 + snd.kick * 0.12;
        planeGroup.position.y = hoverY;
        planeGroup.rotation.y = 0.56 + Math.sin(t * 0.55) * 0.26;
        planeGroup.rotation.z = -0.14 + Math.cos(t * 0.8) * 0.12 + snd.beatPulse * 0.06;
        planeGroup.rotation.x = 0.16 + Math.sin(t * 1.1) * 0.08;

        shadowDisc.scale.setScalar(1.06 - (hoverY - 0.34) * 0.35);
        trailLine.material.opacity = 0.45 + snd.rms * 0.45;

        for (let i = 0; i < inkStrings.length; i++) {
          const st = inkStrings[i];
          const p = strPluck[i];
          st.mesh.position.y = -0.95 + Math.sin(t * 72 + i * 2) * p * 0.08;
          st.mesh.material.color.setHex(p > 0.25 ? 0xce2b1e : 0x3b2c24);
          st.mesh.material.opacity = 0.42 + p * 0.55;
        }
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
        fillUnplayed: "rgba(36, 26, 21, 0.10)",
        strokeUnplayed: "rgba(36, 26, 21, 0.35)",
        fillPlayed: "rgba(206, 43, 30, 0.34)",
        strokePlayed: "#CE2B1E",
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
