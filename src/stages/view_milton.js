// Flagship Album World: Milton Nascimento — "Pietà" (#3 Quem Sabe Isso Quer Dizer Amor)
// - HIGH-IMPACT LAYOUT INVERSION: Pure #FFFFFF Minas Gerais Baroque gallery sanctuary with 003.jpg
//   anchored FLUSH BOTTOM-RIGHT so the polychrome wood Pietà sculpture emerges naturally from the
//   right edge with 0% seam into infinite white negative space on the left!
// - Three.js 3D Hero (lower-left white gallery, strictly below lyrics): Sculptural Minas Gerais Baroque
//   Burnished Gold-Leaf & Lapis-Cerulean Filigree Sunburst Halo (#E5B324 aged gold + #1B7FB6 Marian
//   ceramic inner ring) casting whisper-soft shadows onto the white gallery floor!

import * as THREE from "../lib/three.module.min.js";
import { clamp, makeBeatTracker, seeded } from "../rhythm.js";
import { cleanCues, wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-milton-v1";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .mn-world { position: relative; width: 100%; height: 100%; overflow: hidden; background: #FFFFFF;
      color: #1F1B1A; font-family: "Plus Jakarta Sans", system-ui, sans-serif; user-select: none; }
    .mn-cover-wrap {
      position: absolute; right: 0; bottom: 0; z-index: 2; pointer-events: none;
      width: min(94vh, 52vw); height: min(94vh, 52vw);
    }
    .mn-cover { width: 100%; height: 100%; object-fit: contain; object-position: right bottom; display: block; }
    .mn-three { position: absolute; z-index: 3; pointer-events: none; }
    .mn-three canvas { width: 100% !important; height: 100% !important; display: block; }

    .mn-top { position: absolute; top: 18px; left: 32px; right: 26px; z-index: 12;
      display: flex; justify-content: space-between; align-items: center; pointer-events: none; }
    .mn-top-grp { display: flex; align-items: center; gap: 12px; pointer-events: auto; }
    .mn-pill {
      appearance: none; cursor: pointer; background: #FFFFFF; color: #1F1B1A;
      border: 1px solid rgba(31, 27, 26, 0.24); font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; padding: 5px 12px; border-radius: 2px;
      transition: border-color .16s, color .16s;
    }
    .mn-pill:hover { border-color: #1B7FB6; color: #1B7FB6; }
    .mn-status { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.12em; color: #8A96A4; text-transform: uppercase; }

    /* Left White Sanctuary Typography matching 003.jpg's thin tracked caps + airy blue pietà */
    .mn-head { position: absolute; z-index: 8; }
    .mn-artist {
      font-family: "Plus Jakarta Sans", system-ui, sans-serif; font-weight: 400; font-size: 12px;
      letter-spacing: 0.34em; text-transform: uppercase; color: #1F1B1A;
    }
    .mn-artist span { color: #5D7A9C; font-family: "Cormorant Garamond", Georgia, serif; font-style: italic;
      font-size: 17px; letter-spacing: 0.04em; text-transform: lowercase; margin-left: 8px; }
    .mn-title-link { color: inherit; text-decoration: none; display: block; margin-top: 6px; }
    .mn-title-link:hover .mn-title { color: #1B7FB6; }
    .mn-title {
      font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-weight: 600;
      font-size: clamp(27px, 2.95vw, 41px); line-height: 1.04; color: #1F1B1A; letter-spacing: -0.015em;
    }
    .mn-rule { width: 52px; height: 1.5px; background: linear-gradient(90deg, #E5B324, #1B7FB6); margin-top: 9px; }

    /* Crisp gallery lyrics on upper-left pure white — well above the lower-left 3D Baroque gold halo */
    .mn-lyrics { position: absolute; z-index: 8; display: flex; flex-direction: column; gap: 5px; }
    .mn-ln {
      font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-weight: 600;
      font-size: clamp(15.5px, 1.38vw, 19px); line-height: 1.24; color: rgba(93, 122, 156, 0.56);
      cursor: pointer; transition: color .2s ease;
    }
    .mn-ln:hover { color: #1F1B1A; }
    .mn-ln.past { color: rgba(93, 122, 156, 0.42); }
    .mn-ln.active {
      color: #1F1B1A; font-size: clamp(21px, 2.05vw, 28px); font-weight: 700; line-height: 1.16;
    }
    .mn-ln.active span {
      background: linear-gradient(transparent 74%, rgba(229, 179, 36, 0.34) 74%, rgba(229, 179, 36, 0.34) 96%, transparent 96%);
      padding: 0 2px;
    }

    .mn-dock { position: absolute; z-index: 12; display: flex; flex-direction: column; gap: 5px; }
    .mn-graph-wrap { width: 100%; height: 22px; cursor: pointer; }
    .mn-graph { width: 100%; height: 22px; display: block; }
    .mn-rail { position: relative; width: 100%; height: 2px; background: rgba(27, 127, 182, 0.20); cursor: pointer; }
    .mn-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: linear-gradient(90deg, #1B7FB6, #E5B324); }
    .mn-knob { position: absolute; top: 50%; left: 0%; width: 10px; height: 10px; border-radius: 50%;
      background: #E5B324; border: 2px solid #FFFFFF; box-shadow: 0 1px 6px rgba(166, 110, 14, 0.55);
      transform: translate(-50%, -50%); pointer-events: none; }
    .mn-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .mn-grp { display: flex; align-items: center; gap: 10px; }
    .mn-btn { appearance: none; border: none; background: transparent; color: #1F1B1A; cursor: pointer;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 600;
      letter-spacing: 0.06em; text-transform: lowercase; padding: 2px 5px; }
    .mn-btn:hover { color: #1B7FB6; }
    .mn-btn.primary { border: 1px solid #1B7FB6; color: #1B7FB6; padding: 2px 10px; border-radius: 2px; }
    .mn-time { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; color: #5D7A9C; font-variant-numeric: tabular-nums; }
    .mn-vol { -webkit-appearance: none; appearance: none; width: 66px; height: 3px; border-radius: 99px;
      background: rgba(27, 127, 182, 0.26); outline: none; cursor: pointer; }
    .mn-vol::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 10px; border-radius: 50%; background: #1B7FB6; }
  `;
  document.head.appendChild(st);
}

// High-contrast Minas Gerais Baroque Sanctuary PMREM envMap (rich dark antique shadows + warm gold highlights!)
function buildGalleryEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x3a2a1c);
  const panel = (col, x, y, z, pw, ph) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, ph),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  panel(0xfff6dd, -3, 6, 4, 8, 4);    // Warm cathedral clerestory light
  panel(0xffe69c, 5, 3, 5, 4, 5);     // Bright gold specular strip
  panel(0x165e8a, 6, -1, 2, 4, 5);    // Deep Marian lapis bounce
  panel(0x523110, -6, -3, 2, 7, 5);   // Antique dark bronze shadow band!
  panel(0x1e140c, 0, -6, -2, 10, 6);
  const rt = pmrem.fromScene(sc, 0.02);
  pmrem.dispose();
  return rt.texture;
}

export function mount({ world, track, song, coverImg, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "mn-world";

  const coverWrap = document.createElement("div");
  coverWrap.className = "mn-cover-wrap";
  const coverSrc = track.cover || "assets/covers_ana/003.jpg";
  coverWrap.innerHTML = `<img class="mn-cover" src="${coverSrc}" alt="Milton Nascimento — Pietà">`;

  const threeWrap = document.createElement("div");
  threeWrap.className = "mn-three";

  const top = document.createElement("div");
  top.className = "mn-top";
  top.innerHTML = `
    <div class="mn-top-grp">
      <button type="button" class="mn-pill" data-act="close">← wall (esc)</button>
      <span class="mn-status" data-role="status">visual clock</span>
    </div>
    <div></div>`;

  const head = document.createElement("div");
  head.className = "mn-head";
  const ytHref = controls.ytUrl(track, song);
  head.innerHTML = `
    <div class="mn-artist">${String(song.rank).padStart(2, "0")} · MILTON NASCIMENTO <span>pietà</span></div>
    <a class="mn-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
      <div class="mn-title"></div>
    </a>
    <div class="mn-rule"></div>`;
  head.querySelector(".mn-title").textContent = song.title;

  const cues = cleanCues(track.lyrics);
  const sung = cues.filter((c) => c.text);

  const lyr = document.createElement("div");
  lyr.className = "mn-lyrics";

  const dock = document.createElement("div");
  dock.className = "mn-dock";
  dock.innerHTML = `
    <div class="mn-graph-wrap" data-role="seek-area"><canvas class="mn-graph" data-role="graph"></canvas></div>
    <div class="mn-rail" data-role="rail"><div class="mn-fill" data-role="fill"></div><div class="mn-knob" data-role="knob"></div></div>
    <div class="mn-row">
      <div class="mn-grp">
        <button type="button" class="mn-btn" data-act="prev">← prev</button>
        <button type="button" class="mn-btn primary" data-act="play">pause</button>
        <button type="button" class="mn-btn" data-act="next">next →</button>
        <span class="mn-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="mn-grp">
        <button type="button" class="mn-btn" data-act="clock">audio: yt</button>
        <input type="range" class="mn-vol" data-role="vol" min="0" max="100" value="${controls.getVolume()}">
      </div>
    </div>`;

  root.append(coverWrap, threeWrap, head, lyr, top, dock);
  world.appendChild(root);

  const statusEl = top.querySelector('[data-role="status"]');
  const transport = wireTransport(root, controls, { yt: "audio: yt", visual: "audio: visual" });
  const tracker = makeBeatTracker(6);

  // ============================================================
  // Three.js 3D Minas Gerais Baroque Burnished Gold-Leaf & Lapis Ceramic Halo!
  // ============================================================
  let renderer = null;
  let scene = null;
  let camera = null;
  let haloRoot = null;
  let innerLapis = null;
  let raysGroup = null;
  let outerArch = null;
  let shadowDisc = null;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    threeWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.environment = buildGalleryEnv(renderer);

    camera = new THREE.PerspectiveCamera(32, 1.4, 0.1, 40);
    camera.position.set(0, 0.55, 6.2);
    camera.lookAt(0, -0.05, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xe8d5c0, 1.0));
    const key = new THREE.DirectionalLight(0xfff5de, 2.0);
    key.position.set(-3, 5, 4);
    scene.add(key);

    haloRoot = new THREE.Group();
    haloRoot.position.set(0, 0.12, 0);
    scene.add(haloRoot);

    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd49b1a,
      metalness: 0.94,
      roughness: 0.24,
      clearcoat: 0.35,
      envMapIntensity: 1.95,
      flatShading: true,
    });
    const lapisMat = new THREE.MeshPhysicalMaterial({
      color: 0x176899,
      metalness: 0.16,
      roughness: 0.32,
      clearcoat: 0.65,
      envMapIntensity: 1.1,
    });
    const terracottaMat = new THREE.MeshStandardMaterial({
      color: 0x9e4b28,
      roughness: 0.58,
      metalness: 0.18,
    });

    // Slender faceted Baroque 24k burnished gold-leaf cathedral filigree ring
    outerArch = new THREE.Group();
    const mainRing = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.042, 8, 64), goldMat);
    outerArch.add(mainRing);
    const fineOuter = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.014, 8, 64), goldMat);
    outerArch.add(fineOuter);

    // 24 Carved baroque beads along the slender golden rim
    const beadGeo = new THREE.OctahedronGeometry(0.042, 0);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const bead = new THREE.Mesh(beadGeo, i % 3 === 0 ? terracottaMat : goldMat);
      bead.position.set(Math.cos(a) * 1.16, Math.sin(a) * 1.16, 0.046);
      outerArch.add(bead);
    }
    haloRoot.add(outerArch);

    // Slender counter-rotating Marian Lapis-Cerulean ceramic inner ring
    innerLapis = new THREE.Group();
    const lapisTorus = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.048, 16, 64), lapisMat);
    innerLapis.add(lapisTorus);
    const innerGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.016, 8, 64), goldMat);
    innerLapis.add(innerGoldTrim);
    haloRoot.add(innerLapis);

    // 16 Delicate Radiating Ouro Preto Baroque Gold-Leaf Sunburst Spires!
    raysGroup = new THREE.Group();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const isLong = i % 2 === 0;
      const len = isLong ? 0.52 : 0.28;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(isLong ? 0.032 : 0.022, len, 4), goldMat);
      const rDist = 1.32 + len * 0.45;
      ray.position.set(Math.cos(a) * rDist, Math.sin(a) * rDist, -0.02);
      ray.rotation.z = a - Math.PI / 2;
      raysGroup.add(ray);
    }
    haloRoot.add(raysGroup);

    // Soft diffused shadow beneath the floating sculpture on the white gallery ground
    const shC = document.createElement("canvas");
    shC.width = shC.height = 128;
    const sg = shC.getContext("2d");
    const rg = sg.createRadialGradient(64, 64, 4, 64, 64, 58);
    rg.addColorStop(0, "rgba(130, 96, 56, 0.22)");
    rg.addColorStop(1, "rgba(255, 255, 255, 0)");
    sg.fillStyle = rg;
    sg.fillRect(0, 0, 128, 128);
    shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.9),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.set(0, -1.52, 0);
    scene.add(shadowDisc);
  } catch (err) {
    console.warn("Three.js Milton skipped:", err);
    renderer = null;
  }

  let width = w;
  let height = h;

  function layout() {
    const leftPad = Math.round(Math.max(32, width * 0.038));
    const leftColW = Math.round(Math.min(width * 0.47, 600));

    head.style.left = `${leftPad}px`;
    head.style.top = `${Math.round(height * 0.09)}px`;
    head.style.width = `${leftColW}px`;

    lyr.style.left = `${leftPad}px`;
    lyr.style.top = `${Math.round(height * 0.265)}px`;
    lyr.style.width = `${leftColW}px`;

    // 3D Baroque Gold-Leaf Halo lives cleanly in the lower-left white gallery pocket (below lyrics, above dock!)
    const tw = Math.round(leftColW * 0.88);
    const th = Math.round(height * 0.34);
    threeWrap.style.left = `${leftPad}px`;
    threeWrap.style.top = `${Math.round(height * 0.515)}px`;
    threeWrap.style.width = `${tw}px`;
    threeWrap.style.height = `${th}px`;

    if (renderer && camera) {
      renderer.setSize(tw, th, false);
      camera.aspect = tw / Math.max(1, th);
      camera.updateProjectionMatrix();
    }

    dock.style.left = `${leftPad}px`;
    dock.style.width = `${leftColW}px`;
    dock.style.top = `${Math.round(height * 0.882)}px`;
  }
  layout();

  let lastIdx = -3;
  function renderLyrics(idx) {
    lyr.innerHTML = "";
    const start = clamp(idx < 0 ? 0 : idx - 1, 0, Math.max(0, sung.length - 4));
    for (let i = start; i < Math.min(sung.length, start + 4); i++) {
      const div = document.createElement("div");
      div.className = "mn-ln" + (i === idx ? " active" : i < idx ? " past" : "");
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
    resize(nw, nh) {
      width = nw;
      height = nh;
      layout();
      lastIdx = -3;
    },
    draw(dt, t, snd, dur) {
      tracker.step(dt, t, snd);

      if (renderer && scene && camera && haloRoot) {
        const breath = 0.08 * Math.sin(t * 1.1) + snd.mid * 0.09;
        haloRoot.position.y = 0.10 + breath;
        outerArch.rotation.y = Math.sin(t * 0.38) * 0.42;
        outerArch.rotation.z = t * 0.14;
        innerLapis.rotation.x = Math.sin(t * 0.52) * 0.55;
        innerLapis.rotation.y = -t * 0.34;
        raysGroup.rotation.z = -t * 0.22;
        raysGroup.scale.setScalar(1 + snd.beatPulse * 0.09 + snd.mid * 0.06);
        shadowDisc.scale.setScalar(1 - breath * 0.5);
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
        fillUnplayed: "rgba(27, 127, 182, 0.10)",
        strokeUnplayed: "rgba(27, 127, 182, 0.36)",
        fillPlayed: "rgba(229, 179, 36, 0.38)",
        strokePlayed: "#1B7FB6",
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
