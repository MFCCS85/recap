// Album World: Doopees — "Doopee Time" · #92 "My Spinning Wheel"
// (210 s, 100 BPM, plain lyrics, NO audio analysis in the data)
//
// Concept: WIND-UP.
// The sleeve is a hot-magenta card with a white clock face, black numerals, a
// child's portrait in the middle and a hand-drawn circle round the 3. So the
// world is a tabletop stop-motion set: cardboard, painted wood and chintz on a
// cream cyclorama, framed by the sleeve's magenta card. The town is built
// around the song's title — a real spinning wheel drives a yarn cop, a clock
// tower quotes the cover's dial, a weathervane answers the wind, and a sweet-shop
// front carries the words on its swinging sign.
// Because the track has no analysis, the mechanism is wound by hand and by the
// bpm grid: every moving part is stepped at 12 fps (with a hand-animated boil)
// while the backdrop, the sign and the interface stay smooth.
//
// Interaction: drag winds the wheel (it spins up and slowly unwinds) ·
// hover a toy and it wobbles · click sets off the bell and the weathervane.

import { clamp, seeded } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, makeThreeKit, fitCanvas, drawGrain } from "./album_kit.js";

const STYLE_ID = "style-view-doopees";

// Palette: assets/covers/092.jpg — magenta card, warm white dial, black type.
const C = {
  pink: "#F1288C",
  pinkDeep: "#C31070",
  pinkPale: "#FBD9EA",
  cream: "#FBF2E0",
  creamHi: "#FFFCF3",
  card: "#E6D3AE",
  cardDeep: "#C7AE85",
  ink: "#1A1216",
  wood: "#B98A63",
  woodDeep: "#8A5F3C",
  mint: "#9FD8C4",
  sky: "#8FC4E0",
  butter: "#F2CF4B",
  red: "#DE4A3C",
};

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .doop-world { position:absolute; inset:0; overflow:hidden; background:${C.cream};
      font-family:"Baloo 2","Plus Jakarta Sans",system-ui,sans-serif; color:${C.ink};
      user-select:none; cursor:grab; }
    .doop-world.dragging { cursor:grabbing; }
    .doop-cv { position:absolute; inset:0; width:100%; height:100%; display:block; pointer-events:none; }
    .doop-bg { z-index:1; }
    .doop-gl { position:absolute; inset:0; width:100%; height:100%; display:block;
      z-index:2; pointer-events:none; }
    .doop-fx { z-index:3; }

    /* masthead, set like a toy box lid */
    .doop-head { position:absolute; z-index:8; left:34px; top:22px; pointer-events:none; }
    .doop-head .kick { font-family:"JetBrains Mono",monospace; font-size:8.5px;
      letter-spacing:.36em; text-transform:uppercase; color:${C.pinkDeep}; }
    .doop-head .band { font-family:"Baloo 2",sans-serif; font-weight:800;
      font-size:clamp(30px,3.9vw,50px); line-height:.88; letter-spacing:-0.01em;
      color:${C.ink}; text-transform:uppercase; margin-top:3px; }
    .doop-head .ttl { font-family:"Fraunces",Georgia,serif; font-weight:600; font-style:italic;
      font-size:clamp(14px,1.45vw,19px); color:${C.ink}; margin-top:5px; }
    .doop-head .ttl b { font-style:normal; font-weight:700; }
    .doop-head .meta { margin-top:7px; font-family:"JetBrains Mono",monospace; font-size:8.5px;
      letter-spacing:.18em; text-transform:uppercase; color:rgba(26,18,22,.55); }
    .doop-head .stamp { display:inline-block; margin-top:9px; padding:3px 9px 4px;
      border:1.5px dashed ${C.pink}; border-radius:3px; color:${C.pinkDeep};
      font-family:"JetBrains Mono",monospace; font-size:8px; letter-spacing:.22em;
      text-transform:uppercase; transform:rotate(-1.4deg); }

    /* the shop sign: the words live here, painted, hanging, swinging */
    .doop-signwrap { position:absolute; z-index:9; right:52px; top:96px; width:min(31vw,392px);
      transform-origin:50% -34px; animation:doopSwing 7.4s ease-in-out infinite;
      pointer-events:auto; }
    .doop-signwrap::before, .doop-signwrap::after { content:""; position:absolute; top:-34px;
      width:2px; height:34px; background:rgba(26,18,22,.34); }
    .doop-signwrap::before { left:22%; transform:rotate(6deg); }
    .doop-signwrap::after { right:22%; transform:rotate(-6deg); }
    .doop-sign { position:relative; padding:15px 20px 17px; border-radius:3px;
      background:
        radial-gradient(120% 90% at 30% 0%, ${C.creamHi} 0%, ${C.cream} 58%, #F0E2C8 100%);
      box-shadow:0 0 0 5px ${C.pink}, 0 0 0 7px ${C.creamHi},
        0 16px 26px -14px rgba(26,18,22,.6), inset 0 0 22px rgba(199,174,133,.35);
      cursor:pointer; }
    .doop-sign .nails { position:absolute; left:11px; right:11px; top:7px; display:flex;
      justify-content:space-between; }
    .doop-sign .nails i { width:5px; height:5px; border-radius:50%;
      background:radial-gradient(circle at 34% 30%, #fff, #9C8355); }
    .doop-sign .shop { font-family:"JetBrains Mono",monospace; font-size:7.5px;
      letter-spacing:.3em; text-transform:uppercase; color:${C.pinkDeep};
      display:flex; justify-content:space-between; gap:8px; margin-top:1px; }
    .doop-sign .line { font-family:"Baloo 2","Fraunces",sans-serif; font-weight:700;
      font-size:clamp(17px,1.72vw,23px); line-height:1.12; letter-spacing:-0.005em;
      color:${C.ink}; margin-top:7px; min-height:2.2em; text-wrap:balance;
      transition:opacity .22s ease, transform .22s ease; }
    .doop-sign .line.is-in { animation:doopLine .32s cubic-bezier(.2,.9,.2,1) both; }
    @keyframes doopLine { from { opacity:.15; transform:translateY(4px); } to { opacity:1; transform:none; } }
    .doop-sign .ghost { position:absolute; left:20px; right:20px; bottom:9px;
      font-family:"Baloo 2",sans-serif; font-weight:600; font-size:11px; line-height:1.15;
      color:rgba(26,18,22,.22); pointer-events:none; white-space:nowrap; overflow:hidden;
      text-overflow:ellipsis; }
    .doop-sign .tick { position:absolute; right:14px; bottom:11px; width:38px; height:3px;
      border-radius:2px; background:rgba(199,174,133,.9); overflow:hidden; }
    .doop-sign .tick i { display:block; height:100%; width:0%; background:${C.pink}; }
    .doop-sign .rule { height:1px; margin-top:8px; background:
      repeating-linear-gradient(90deg, rgba(26,18,22,.3) 0 3px, transparent 3px 7px); }
    .doop-tagwrap { position:absolute; z-index:9; right:14px; top:278px; transform:rotate(8deg);
      pointer-events:none; }
    .doop-tag { background:${C.butter}; border-radius:2px; padding:5px 9px 6px;
      box-shadow:0 4px 10px rgba(26,18,22,.22); position:relative;
      font-family:"JetBrains Mono",monospace; font-size:9px; letter-spacing:.16em;
      text-transform:uppercase; color:${C.ink}; }
    .doop-tag::before { content:""; position:absolute; left:4px; top:50%; width:4px; height:4px;
      border-radius:50%; background:${C.cream}; transform:translateY(-50%); }
    .doop-tag b { font-size:13px; letter-spacing:.02em; }
    @keyframes doopSwing {
      0%, 100% { transform:rotate(-1.5deg); }
      50% { transform:rotate(1.7deg); }
    }

    /* cardboard shelf transport */
    .doop-dock { position:absolute; z-index:12; left:0; right:0; bottom:0; height:56px;
      display:flex; align-items:center; gap:14px; padding:0 22px;
      background:linear-gradient(180deg, ${C.card} 0%, ${C.cardDeep} 100%);
      border-top:3px solid ${C.pink};
      box-shadow:0 -8px 18px -12px rgba(26,18,22,.55), inset 0 2px 0 rgba(255,255,255,.5);
      font-family:"JetBrains Mono",monospace; font-size:9.5px; letter-spacing:.16em;
      text-transform:uppercase; color:${C.ink}; }
    .doop-dock button { appearance:none; border:none; background:transparent; color:${C.ink};
      font:inherit; letter-spacing:inherit; text-transform:uppercase; cursor:pointer;
      padding:3px 5px; }
    .doop-dock button:hover { color:${C.pinkDeep}; }
    .doop-dock .play { border:2px solid ${C.ink}; background:${C.ink}; color:${C.cream};
      padding:3px 12px; border-radius:2px; }
    .doop-dock .play:hover { background:${C.pinkDeep}; border-color:${C.pinkDeep}; color:${C.creamHi}; }
    .doop-dock .rail { position:relative; flex:1; height:5px; cursor:pointer;
      background:repeating-linear-gradient(90deg, rgba(26,18,22,.26) 0 4px, transparent 4px 9px); }
    .doop-dock .rail .fill { position:absolute; inset:0 auto 0 0; width:0%; background:${C.pink}; }
    .doop-dock .rail .knob { position:absolute; top:50%; left:0%; width:11px; height:11px;
      border-radius:50%; background:${C.creamHi}; border:2px solid ${C.ink};
      transform:translate(-50%,-50%); }
    .doop-dock .time { font-variant-numeric:tabular-nums; letter-spacing:.08em; }
    .doop-dock .vol { width:58px; accent-color:${C.pinkDeep}; }
    .doop-hint { position:absolute; z-index:9; left:34px; font-family:"JetBrains Mono",monospace;
      font-size:8.5px; letter-spacing:.2em; text-transform:uppercase;
      color:rgba(26,18,22,.42); pointer-events:none; }
    @media (max-width: 980px) {
      .doop-signwrap { width:min(46vw,330px); right:22px; top:82px; }
      .doop-head .band { font-size:28px; }
      .doop-head { left:20px; }
    }
  `
  );
}

/* ------------------------------------------------------------- materials */
function makeMat(T, color, o = {}) {
  return new T.MeshStandardMaterial({
    color: new T.Color(color),
    roughness: o.roughness ?? 1,
    metalness: o.metalness ?? 0,
    flatShading: Boolean(o.flat),
    emissive: new T.Color(o.emissive ?? "#000000"),
    emissiveIntensity: o.emissiveIntensity ?? 1,
  });
}

// A gable roof prism, so the houses are painted wood, not stacked boxes.
function gableRoof(T, w, d, h, mat) {
  const s = new T.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -d / 2);
  return new T.Mesh(g, mat);
}

function paperTexture(T, w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

/* ---------------------------------------------------------------- world */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "doop-world";

  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "doop-cv doop-bg";
  const glCanvas = document.createElement("canvas");
  glCanvas.className = "doop-gl";
  const fxCv = document.createElement("canvas");
  fxCv.className = "doop-cv doop-fx";

  const head = document.createElement("div");
  head.className = "doop-head";
  head.innerHTML = `
    <div class="kick">doopee time · 1995</div>
    <div class="band">Doopees</div>
    <div class="ttl"><b></b> · wind-up toy town</div>
    <div class="meta">${String(track.bpm || 100)} bpm · hand wound · ${Math.floor((track.duration || 210) / 60)}:${String(
      Math.round((track.duration || 210) % 60)
    ).padStart(2, "0")}</div>
    <div class="stamp">wind me</div>
  `;
  head.querySelector(".ttl b").textContent = song.title;

  const signWrap = document.createElement("div");
  signWrap.className = "doop-signwrap";
  signWrap.innerHTML = `
    <div class="doop-sign">
      <div class="nails"><i></i><i></i></div>
      <div class="shop"><span>the sugar shop</span><span id="doopIdx">01 / 39</span></div>
      <div class="line"></div>
      <div class="rule"></div>
      <div class="ghost"></div>
      <div class="tick"><i></i></div>
    </div>
  `;
  const signEl = signWrap.querySelector(".doop-sign");
  const lineEl = signWrap.querySelector(".line");
  const ghostEl = signWrap.querySelector(".ghost");
  const idxEl = signWrap.querySelector("#doopIdx");
  const tickEl = signWrap.querySelector(".tick i");

  const tagWrap = document.createElement("div");
  tagWrap.className = "doop-tagwrap";
  tagWrap.innerHTML = `<div class="doop-tag">rank <b>#${String(song.rank).padStart(2, "0")}</b> · ${song.scrobbles}×</div>`;

  const hint = document.createElement("div");
  hint.className = "doop-hint";
  hint.textContent = "drag the wheel to wind it · hover a toy · click for the bell";

  root.append(bgCanvas, glCanvas, fxCv, head, signWrap, tagWrap, hint);
  world.appendChild(root);

  /* --------------------------------------------------------------- dock */
  const dock = document.createElement("div");
  dock.className = "doop-dock";
  dock.innerHTML = `
    <button type="button" data-act="close">← wall</button>
    <button type="button" data-act="prev">◀◀</button>
    <button type="button" class="play" data-act="play">pause</button>
    <button type="button" data-act="next">▶▶</button>
    <span class="time" data-role="time">0:00 / 0:00</span>
    <div class="rail" data-role="rail"><div class="fill" data-role="fill"></div><div class="knob" data-role="knob"></div></div>
    <button type="button" data-act="clock">audio: yt</button>
    <input class="vol" type="range" data-role="vol" min="0" max="100" value="${controls.getVolume?.() ?? 80}">
  `;
  root.appendChild(dock);
  const playBtn = dock.querySelector('[data-act="play"]');
  const clockBtn = dock.querySelector('[data-act="clock"]');
  const timeEl = dock.querySelector('[data-role="time"]');
  const fillEl = dock.querySelector('[data-role="fill"]');
  const knobEl = dock.querySelector('[data-role="knob"]');
  const railEl = dock.querySelector('[data-role="rail"]');

  const bindSeek = (el) => {
    let down = false;
    const go = (cx) => {
      const r = el.getBoundingClientRect();
      controls.seek?.(clamp((cx - r.left) / r.width, 0, 1) * (controls.duration?.() || 210));
    };
    el.addEventListener("pointerdown", (e) => {
      down = true;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      go(e.clientX);
    });
    el.addEventListener("pointermove", (e) => {
      if (down) go(e.clientX);
    });
    el.addEventListener("pointerup", () => {
      down = false;
    });
  };
  bindSeek(railEl);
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

  /* -------------------------------------------------------- plain lyrics */
  const plain = Array.isArray(track.plainLyrics) ? track.plainLyrics.filter(Boolean) : [];
  const duration = track.duration || 210;
  const lineTime = (i) => (i / Math.max(1, plain.length)) * duration;
  const lineAt = (t) => (plain.length ? Math.min(plain.length - 1, Math.floor((t / duration) * plain.length)) : -1);
  let shownIdx = -2;

  function showLine(idx, instant) {
    if (!plain.length) return;
    const text = plain[Math.max(0, idx)] || "";
    lineEl.classList.remove("is-in");
    void lineEl.offsetWidth;
    lineEl.textContent = text;
    ghostEl.textContent = idx > 0 ? plain[idx - 1] : "";
    idxEl.textContent = `${String(idx + 1).padStart(2, "0")} / ${plain.length}`;
    if (!instant) {
      lineEl.style.transform = "translateY(4px)";
      lineEl.classList.add("is-in");
      requestAnimationFrame(() => {
        lineEl.style.transform = "";
      });
    }
  }

  signEl.addEventListener("click", () => {
    const next = lineAt(nowT) + 1;
    controls.seek?.(next >= plain.length ? 0 : lineTime(next) + 0.05);
  });

  /* ------------------------------------------------------------- pointer */
  const pointer = makePointer(root, {
    onDown(st) {
      dragging = true;
      lastPX = st.x;
      root.classList.add("dragging");
    },
    onUp(st, e, moved) {
      dragging = false;
      root.classList.remove("dragging");
      if (moved < 8) clonk();
    },
    onLeave() {
      dragging = false;
      hoverKey = null;
      root.classList.remove("dragging");
    },
  });
  scope.add(() => pointer.dispose());

  let width = w;
  let height = h;
  let ratio = dpr || 1;
  let nowT = 0;
  let dragging = false;
  let lastPX = 0;
  let hoverKey = null;
  const rings = [];

  const bgCtx = bgCanvas.getContext("2d");
  const fxCtx = fxCv.getContext("2d");

  /* --------------------------------------------------------------- three */
  let kit = null;
  let THREE = null;
  let camera = null;
  let ray = null;
  let wheelPivot = null;
  let yarnCop = null;
  let vaneArrow = null;
  let vaneFlag = null;
  let clockMinute = null;
  let clockHour = null;
  let bellMesh = null;
  let shopAwning = null;
  const windKey = { mesh: null };
  const toys = [];
  const toyMeshes = [];

  let wheelAngle = 0.7;
  let windVel = 0;
  let lastFrameIdx = -1;
  let lastT = 0;
  let bellAt = -99;
  let vaneKick = 0;

  const STEP_12 = 1 / 12;
  const boil = (salt) => {
    const v = Math.sin(lastFrameIdx * 127.1 + salt * 311.7) * 43758.5453;
    return (v - Math.floor(v) - 0.5) * 2;
  };

  function clonk() {
    bellAt = nowT;
    vaneKick = 1;
    rings.push({
      x: pointer.state.x,
      y: pointer.state.y,
      age: 0,
      life: 0.9,
    });
  }

  async function initGl() {
    kit = await makeThreeKit({
      container: root,
      canvas: glCanvas,
      alpha: true,
      antialias: true,
      fov: 28,
      near: 0.1,
      far: 80,
      w: width,
      h: height,
      cameraPosition: [0.9, 4.3, 9.7],
      exposure: 1.06,
    });
    THREE = kit.THREE;
    kit.renderer.setClearAlpha(0);
    camera = kit.camera;
    camera.lookAt(0.05, 1.28, -0.35);
    ray = kit.raycaster();

    // No PMREM here on purpose: the set is matte clay and paper, so it is lit
    // by one warm key and a magenta bounce off the sleeve, not by reflections.
    const hemi = new THREE.HemisphereLight(new THREE.Color("#FFF6E4"), new THREE.Color(C.pink), 0.72);
    kit.scene.add(hemi);
    const key = new THREE.DirectionalLight(new THREE.Color("#FFF1D6"), 1.55);
    key.position.set(-5.2, 7.5, 5.6);
    kit.scene.add(key);
    const fill = new THREE.DirectionalLight(new THREE.Color("#DCEBFF"), 0.42);
    fill.position.set(4.5, 2.6, 4.2);
    kit.scene.add(fill);
    const rim = new THREE.DirectionalLight(new THREE.Color(C.pink), 0.5);
    rim.position.set(1.5, 2.0, -6.5);
    kit.scene.add(rim);

    const mat = (col, o) => makeMat(THREE, col, o);

    // shared soft contact shadow
    const shadowTex = paperTexture(THREE, 128, 128, (x) => {
      const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
      g.addColorStop(0, "rgba(52,30,24,0.62)");
      g.addColorStop(0.5, "rgba(52,30,24,0.3)");
      g.addColorStop(1, "rgba(52,30,24,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const shadow = (r, x, z, sx = 1) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), shadowMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x + r * 0.22, 0.055, z - r * 0.16);
      m.scale.set(sx, 1, 1);
      kit.scene.add(m);
      return m;
    };

    /* ---- the cardboard base */
    const baseTex = paperTexture(THREE, 256, 256, (x, ww) => {
      x.fillStyle = C.card;
      x.fillRect(0, 0, ww, ww);
      for (let i = 0; i < 2600; i++) {
        const s = seeded(i * 1.7);
        x.fillStyle = s > 0.5 ? "rgba(140,110,70,0.16)" : "rgba(255,250,235,0.5)";
        x.fillRect(Math.random() * ww, Math.random() * ww, 1.6, 1.2);
      }
      x.strokeStyle = "rgba(140,110,70,0.24)";
      x.lineWidth = 0.7;
      for (let i = 0; i < 26; i++) {
        x.beginPath();
        const y = (i / 26) * ww + seeded(i) * 5;
        x.moveTo(0, y);
        x.bezierCurveTo(ww * 0.3, y + 3, ww * 0.6, y - 3, ww, y + 1);
        x.stroke();
      }
    });
    baseTex.wrapS = baseTex.wrapT = THREE.RepeatWrapping;
    baseTex.repeat.set(3, 3);

    const groundTex = paperTexture(THREE, 512, 512, (x) => {
      x.fillStyle = "#EFE3C6";
      x.fillRect(0, 0, 512, 512);
      // painted lawn ring + the road through town
      x.fillStyle = "rgba(159,216,196,0.55)";
      x.beginPath();
      x.arc(256, 256, 250, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = "rgba(255,255,255,0.5)";
      x.lineWidth = 3;
      x.beginPath();
      x.arc(256, 256, 236, 0, Math.PI * 2);
      x.stroke();
      x.fillStyle = "#F7EDD6";
      x.beginPath();
      x.moveTo(120, 512);
      x.bezierCurveTo(180, 340, 330, 300, 300, 130);
      x.lineTo(360, 120);
      x.bezierCurveTo(400, 320, 240, 360, 210, 512);
      x.closePath();
      x.fill();
      // little painted flowers
      for (let i = 0; i < 90; i++) {
        const a = seeded(i * 3.3) * Math.PI * 2;
        const r = 60 + seeded(i * 7.1) * 180;
        x.fillStyle = i % 4 === 0 ? "#F2CF4B" : i % 4 === 1 ? "#F1288C" : "#FFFCF3";
        x.beginPath();
        x.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 1.6 + seeded(i) * 2.2, 0, Math.PI * 2);
        x.fill();
      }
    });

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(4.62, 4.8, 0.44, 64),
      [makeMat(THREE, "#DCC9A4", { roughness: 1 }), new THREE.MeshStandardMaterial({ map: baseTex, roughness: 1 }), makeMat(THREE, C.cardDeep)]
    );
    base.position.y = -0.22;
    kit.scene.add(base);

    const ground = new THREE.Mesh(new THREE.CircleGeometry(4.58, 64), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.012;
    kit.scene.add(ground);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.075, 8, 96), makeMat(THREE, C.pink, { roughness: 1 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    kit.scene.add(rim);

    /* ---- helpers */
    const put = (mesh, x, y, z, ry = 0) => {
      mesh.position.set(x, y, z);
      mesh.rotation.y = ry;
      kit.scene.add(mesh);
      return mesh;
    };
    const boxMesh = (bw, bh, bd, col, o) => new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat(col, o));
    const cyl = (r0, r1, hh, col, seg = 16, o) => new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, hh, seg), mat(col, o));

    /* ---- the spinning wheel (the song's title, literally) */
    const wheel = new THREE.Group();
    put(wheel, -1.62, 0.02, 0.55, 0.18);
    const legMat = mat(C.woodDeep);
    for (const sx of [-0.44, 0.44]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.02, 0.16), legMat);
      leg.position.set(sx, 0.51, 0);
      leg.rotation.z = sx > 0 ? -0.07 : 0.07;
      wheel.add(leg);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 0.19), mat(C.wood));
    beam.position.y = 0.98;
    wheel.add(beam);

    wheelPivot = new THREE.Group();
    wheelPivot.position.set(0, 1.34, 0);
    wheel.add(wheelPivot);
    const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.062, 10, 44), mat(C.wood));
    wheelPivot.add(rimMesh);
    const hub = cyl(0.1, 0.1, 0.2, C.woodDeep, 14);
    hub.rotation.x = Math.PI / 2;
    wheelPivot.add(hub);
    for (let i = 0; i < 8; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.5, 0.05), mat(C.cream));
      spoke.rotation.z = (i / 8) * Math.PI;
      wheelPivot.add(spoke);
    }
    // treadle + a pink yarn cop the wheel actually turns
    const treadle = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.34), mat(C.pink));
    treadle.position.set(0, 0.1, 0.08);
    wheel.add(treadle);
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 10), mat(C.woodDeep));
    spindle.rotation.z = Math.PI / 2;
    spindle.position.set(0.82, 0.86, 0.02);
    wheel.add(spindle);
    yarnCop = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.46, 14), mat(C.pink));
    yarnCop.position.set(1.02, 0.86, 0.02);
    yarnCop.rotation.z = -Math.PI / 2;
    wheel.add(yarnCop);

    // the wind-up key that is doing all this work
    const keyGrp = new THREE.Group();
    const keyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 10), mat(C.butter, { metalness: 0.35, roughness: 0.62 }));
    keyShaft.rotation.z = Math.PI / 2;
    keyGrp.add(keyShaft);
    const keyBow = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 20), mat(C.butter, { metalness: 0.35, roughness: 0.6 }));
    keyGrp.add(keyBow);
    keyGrp.position.set(-0.72, 0.66, 0.1);
    keyGrp.rotation.z = -0.2;
    wheel.add(keyGrp);
    windKey.mesh = keyGrp;
    toyMeshes.push(wheel);
    toys.push({ key: "wheel", obj: wheel, wob: 0 });

    /* ---- clock tower: the sleeve's dial, standing in the square */
    const tower = new THREE.Group();
    put(tower, -3.0, 0.02, -0.95, 0.12);
    const tBody = boxMesh(0.74, 2.05, 0.74, "#F3E4C6");
    tBody.position.y = 1.02;
    tower.add(tBody);
    const tBand = boxMesh(0.8, 0.09, 0.8, C.pink);
    tBand.position.y = 1.92;
    tower.add(tBand);
    const tRoof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.5, 4), mat(C.pinkDeep));
    tRoof.position.y = 2.28;
    tRoof.rotation.y = Math.PI / 4;
    tower.add(tRoof);
    const tFinial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), mat(C.butter, { metalness: 0.4, roughness: 0.5 }));
    tFinial.position.y = 2.58;
    tower.add(tFinial);
    // the dial
    const dialTex = paperTexture(THREE, 256, 256, (x) => {
      x.fillStyle = C.creamHi;
      x.beginPath();
      x.arc(128, 128, 126, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = C.ink;
      x.lineWidth = 5;
      x.beginPath();
      x.arc(128, 128, 122, 0, Math.PI * 2);
      x.stroke();
      x.fillStyle = C.ink;
      x.font = 'bold 34px "Baloo 2", sans-serif';
      x.textAlign = "center";
      x.textBaseline = "middle";
      for (let i = 1; i <= 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        x.fillText(String(i), 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
      }
    });
    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(0.3, 32),
      new THREE.MeshStandardMaterial({ map: dialTex, roughness: 1 })
    );
    dial.position.set(0, 1.46, 0.375);
    tower.add(dial);
    clockMinute = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.22, 0.012), mat(C.ink));
    clockMinute.position.set(0, 1.46, 0.383);
    clockMinute.geometry.translate(0, 0.1, 0);
    tower.add(clockMinute);
    clockHour = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.012), mat(C.ink));
    clockHour.position.set(0, 1.46, 0.381);
    clockHour.geometry.translate(0, 0.06, 0);
    tower.add(clockHour);
    const dialPin = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), mat(C.pink));
    dialPin.position.set(0, 1.46, 0.39);
    tower.add(dialPin);
    toyMeshes.push(tower);
    toys.push({ key: "tower", obj: tower, wob: 0 });

    /* ---- houses */
    const mkHouse = (cx, cz, ry, bw, bh, bd, roofH, bodyCol, roofCol, winCol) => {
      const g = new THREE.Group();
      put(g, cx, 0.02, cz, ry);
      const body = boxMesh(bw, bh, bd, bodyCol);
      body.position.y = bh / 2;
      g.add(body);
      const roof = gableRoof(THREE, bw, bd + 0.1, roofH, mat(roofCol));
      roof.position.y = bh;
      g.add(roof);
      const door = boxMesh(bw * 0.24, bh * 0.44, 0.05, C.woodDeep);
      door.position.set(-bw * 0.22, bh * 0.22, bd / 2 + 0.02);
      g.add(door);
      for (const wx of [0.16, 0.34]) {
        const win = boxMesh(bw * 0.2, bh * 0.24, 0.05, winCol);
        win.position.set(bw * wx, bh * 0.6, bd / 2 + 0.02);
        g.add(win);
        const sill = boxMesh(bw * 0.24, 0.04, 0.08, C.creamHi);
        sill.position.set(bw * wx, bh * 0.47, bd / 2 + 0.03);
        g.add(sill);
      }
      const chim = boxMesh(0.14, 0.34, 0.14, C.cardDeep);
      chim.position.set(bw * 0.28, bh + roofH * 0.55, -bd * 0.2);
      g.add(chim);
      toyMeshes.push(g);
      toys.push({ key: `house${cx}`, obj: g, wob: 0 });
      shadow(bw * 0.78, cx, cz);
      return g;
    };
    mkHouse(0.72, -1.62, 0.16, 1.02, 0.86, 0.86, 0.56, "#F7E9CE", C.red, C.sky);
    mkHouse(2.5, -0.55, -0.24, 0.8, 0.66, 0.72, 0.44, "#F2DCC0", C.mint, C.pink);

    /* ---- the sweet shop with a striped awning */
    const shop = new THREE.Group();
    put(shop, 2.52, 0.02, 1.55, -0.12);
    const sBody = boxMesh(1.46, 1.06, 0.86, "#F9EDD6");
    sBody.position.y = 0.53;
    shop.add(sBody);
    const sRoof = gableRoof(THREE, 1.46, 0.96, 0.42, mat(C.pink));
    sRoof.position.y = 1.06;
    shop.add(sRoof);
    const sWin = boxMesh(0.62, 0.4, 0.05, C.sky);
    sWin.position.set(-0.26, 0.62, 0.45);
    shop.add(sWin);
    const sDoor = boxMesh(0.34, 0.6, 0.05, C.mint);
    sDoor.position.set(0.42, 0.3, 0.45);
    shop.add(sDoor);
    shopAwning = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.05, 0.46),
        mat(i % 2 === 0 ? C.pink : C.creamHi)
      );
      slab.position.set(-0.66 + i * 0.22, 0.9, 0.56);
      slab.rotation.x = -0.3;
      shopAwning.add(slab);
    }
    shop.add(shopAwning);
    // a shop bell
    bellMesh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.butter, { metalness: 0.4, roughness: 0.55 }));
    bellMesh.position.set(0.42, 1.0, 0.5);
    bellMesh.rotation.x = Math.PI;
    shop.add(bellMesh);
    const bellArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6), mat(C.ink));
    bellArm.position.set(0.42, 1.1, 0.5);
    shop.add(bellArm);
    toyMeshes.push(shop);
    toys.push({ key: "shop", obj: shop, wob: 0 });
    shadow(0.9, 2.52, 1.55);

    /* ---- weathervane */
    const vane = new THREE.Group();
    put(vane, -0.15, 0.02, -2.36, 0);
    const pole = cyl(0.032, 0.04, 2.1, C.woodDeep, 10);
    pole.position.y = 1.05;
    vane.add(pole);
    const barA = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.028, 0.028), mat(C.ink));
    barA.position.y = 1.66;
    vane.add(barA);
    const barB = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.72), mat(C.ink));
    barB.position.y = 1.66;
    vane.add(barB);
    vaneArrow = new THREE.Group();
    vaneArrow.position.y = 2.16;
    vane.add(vaneArrow);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.026, 0.026), mat(C.creamHi));
    vaneArrow.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 4), mat(C.creamHi));
    tip.position.x = 0.4;
    tip.rotation.z = -Math.PI / 2;
    vaneArrow.add(tip);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.02), mat(C.creamHi));
    fin.position.x = -0.3;
    fin.rotation.z = 0.5;
    vaneArrow.add(fin);
    vaneFlag = new THREE.Group();
    vaneFlag.position.set(-0.2, -0.02, 0);
    vaneArrow.add(vaneFlag);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.012), mat(C.pink));
    flag.position.x = -0.2;
    vaneFlag.add(flag);
    toyMeshes.push(vane);
    toys.push({ key: "vane", obj: vane, wob: 0 });
    shadow(0.34, -0.15, -2.36);

    /* ---- trees, fence, lamp */
    const mkTree = (cx, cz, s) => {
      const g = new THREE.Group();
      put(g, cx, 0.02, cz, seeded(cx * 7) * 3);
      const trunk = cyl(0.05 * s, 0.07 * s, 0.42 * s, C.woodDeep, 8);
      trunk.position.y = 0.21 * s;
      g.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.34 * s, 0.72 * s, 9), mat(C.mint));
      crown.position.y = 0.76 * s;
      g.add(crown);
      const crown2 = new THREE.Mesh(new THREE.ConeGeometry(0.24 * s, 0.5 * s, 9), mat("#87C8B2"));
      crown2.position.y = 1.08 * s;
      g.add(crown2);
      toys.push({ key: `tree${cx}`, obj: g, wob: 0 });
      toyMeshes.push(g);
      shadow(0.3 * s, cx, cz);
      return g;
    };
    mkTree(-2.9, 1.62, 1.05);
    mkTree(3.5, 0.55, 0.9);
    mkTree(-0.9, 2.3, 0.72);

    // fence
    for (let i = 0; i < 7; i++) {
      const post = boxMesh(0.055, 0.26 + seeded(i) * 0.05, 0.055, C.creamHi);
      const x = -3.72 + i * 0.24;
      const z = 2.95 - i * 0.06;
      put(post, x, 0.14, z, seeded(i * 3) * 0.2);
    }
    const railF = boxMesh(1.72, 0.05, 0.04, "#F7EBD2");
    railF.position.set(-3.0, 0.19, 2.92);
    railF.rotation.y = -0.12;
    kit.scene.add(railF);

    // lamppost
    const lamp = new THREE.Group();
    put(lamp, 1.25, 0.02, 2.58, 0);
    const lp = cyl(0.032, 0.042, 1.24, C.woodDeep, 8);
    lp.position.y = 0.62;
    lamp.add(lp);
    const lhead = boxMesh(0.17, 0.2, 0.17, C.butter, { emissive: C.butter, emissiveIntensity: 0.35 });
    lhead.position.y = 1.3;
    lamp.add(lhead);
    const lcap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.12, 4), mat(C.pink));
    lcap.position.y = 1.46;
    lcap.rotation.y = Math.PI / 4;
    lamp.add(lcap);
    toys.push({ key: "lamp", obj: lamp, wob: 0 });
    toyMeshes.push(lamp);
    shadow(0.22, 1.25, 2.58);

    // the two toy children of the sleeve: small painted pegs on the path
    for (const [px, pz, col] of [
      [0.05, 1.15, C.pink],
      [0.42, 1.42, C.mint],
    ]) {
      const peg = new THREE.Group();
      put(peg, px, 0.02, pz, seeded(px) * 3);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.14, 6, 12), mat(col));
      body.position.y = 0.2;
      peg.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), mat("#F6D9BC"));
      head.position.y = 0.4;
      peg.add(head);
      toys.push({ key: `peg${px}`, obj: peg, wob: 0 });
      toyMeshes.push(peg);
      shadow(0.16, px, pz);
    }
  }

  /* --------------------------------------------------------- 2D backdrop */
  const clouds = Array.from({ length: 4 }, (_, i) => ({
    x: 0.1 + seeded(i * 5.1) * 0.8,
    y: 0.1 + seeded(i * 8.3) * 0.24,
    s: 0.6 + seeded(i * 2.9) * 0.7,
    sp: 0.004 + seeded(i * 4.4) * 0.006,
  }));

  function paperEdge(ctx, x0, x1, y, amp, seed, dir) {
    ctx.beginPath();
    const n = 42;
    ctx.moveTo(x0, y);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const j = (seeded(seed + i * 2.7) - 0.5) * amp + Math.sin(i * 1.9 + seed) * amp * 0.4;
      ctx.lineTo(x0 + (x1 - x0) * u, y + j);
    }
    ctx.lineTo(x1, dir > 0 ? 0 : 720);
    ctx.lineTo(x0, dir > 0 ? 0 : 720);
    ctx.closePath();
    ctx.fill();
  }

  function paintBg(t, snd) {
    const ctx = fitCanvas(bgCanvas, width, height, ratio);
    ctx.clearRect(0, 0, width, height);

    // the sleeve's magenta card, all the way to the edges
    ctx.fillStyle = C.pink;
    ctx.fillRect(0, 0, width, height);
    const pg = ctx.createLinearGradient(0, 0, 0, height);
    pg.addColorStop(0, C.pinkDeep);
    pg.addColorStop(0.35, C.pink);
    pg.addColorStop(1, "#FF57A6");
    ctx.fillStyle = pg;
    ctx.fillRect(0, 0, width, height);

    // halftone dots on the card, like the cover's printed screen
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = "#FFD3E7";
    const step = 11;
    for (let y = step / 2; y < height; y += step) {
      for (let x = ((y / step) % 2) * (step / 2); x < width; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // the cream cyclorama: a torn-paper window onto the set
    const m = Math.round(Math.min(width, height) * 0.035) + 10;
    const x0 = m;
    const x1 = width - m;
    const y0 = m * 0.7;
    const y1 = height - Math.round(m * 0.55);
    ctx.fillStyle = C.cream;
    ctx.beginPath();
    const n = 46;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const j = (seeded(i * 3.7) - 0.5) * 7;
      pts.push([x0 + (x1 - x0) * u, y0 + j]);
    }
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const j = (seeded(50 + i * 5.3) - 0.5) * 7;
      ctx.lineTo(x1 - (x1 - x0) * u, y1 + j);
    }
    ctx.closePath();
    ctx.fill();

    // cyclorama light: warm from the left, pink bounce at the bottom
    const warm = ctx.createLinearGradient(x0, y0, x1, y1);
    warm.addColorStop(0, "rgba(255,252,240,0.95)");
    warm.addColorStop(0.5, "rgba(251,242,224,0.2)");
    warm.addColorStop(1, "rgba(251,222,232,0.6)");
    ctx.fillStyle = warm;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);

    // paper-cut clouds drifting behind the town
    ctx.save();
    for (const c of clouds) {
      const cw = 130 * c.s;
      const cx = x0 + ((c.x + t * c.sp) % 1.2) * (x1 - x0) - 40;
      const cy = y0 + c.y * (y1 - y0) * 0.8 + 30;
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = C.creamHi;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.5, cw * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx - cw * 0.2, cy - cw * 0.1, cw * 0.26, cw * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + cw * 0.18, cy - cw * 0.08, cw * 0.22, cw * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // the sun: a white dial disc, echoing the sleeve's clock, behind the tower
    const sx = x0 + (x1 - x0) * 0.2;
    const sy = y0 + (y1 - y0) * 0.2;
    const sr = Math.min(width, height) * 0.1;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = C.creamHi;
    ctx.beginPath();
    ctx.ellipse(sx, sy, sr, sr * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = C.pinkPale;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 0.02;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * sr * 0.82, sy + Math.sin(a) * sr * 0.78);
      ctx.lineTo(sx + Math.cos(a) * sr * 0.94, sy + Math.sin(a) * sr * 0.9);
      ctx.stroke();
    }
    ctx.restore();

    // soft warm pool under the whole set so the base is not floating
    const pool = ctx.createRadialGradient(
      width * 0.5,
      height * 0.86,
      20,
      width * 0.5,
      height * 0.86,
      Math.min(width, height) * 0.55
    );
    pool.addColorStop(0, "rgba(120,80,40,0.2)");
    pool.addColorStop(0.6, "rgba(120,80,40,0.06)");
    pool.addColorStop(1, "rgba(120,80,40,0)");
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, width, height);

    drawGrain(ctx, width, height, t, 0.06, 130);
  }

  /* -------------------------------------------------------------- frame */
  function draw(dt, t, snd, dur) {
    nowT = t;
    pointer.update(dt);

    const frameIdx = Math.floor(t / STEP_12 + 1e-4);
    const stepped = frameIdx !== lastFrameIdx;

    // ---- plain lyric index
    if (plain.length) {
      const idx = lineAt(t);
      if (idx !== shownIdx) {
        const instant = shownIdx === -2 || Math.abs(idx - shownIdx) > 1;
        shownIdx = idx;
        showLine(idx, instant);
      }
      const local = (t / duration) * plain.length - lineAt(t);
      tickEl.style.width = `${clamp(local, 0, 1) * 100}%`;
    }

    // ---- wheel: hand-wound, bpm-stepped, slow to unwind
    if (kit) {
      const dT = clamp(t - lastT, 0, 0.3);
      if (dragging) {
        const dx = pointer.state.x - lastPX;
        lastPX = pointer.state.x;
        wheelAngle += dx * 0.016;
        windVel = clamp((dx * 0.016) / Math.max(dt, 0.008), -16, 16);
      } else {
        wheelAngle += windVel * dT;
        windVel *= Math.exp(-dT * 0.85);
      }
      if (stepped) {
        const beats = (snd.bpm || 100) / 60;
        wheelAngle += dTStep(lastT, t) * (0.55 + (snd.kick || 0) * 1.35) * beats * 0.42;
      }
      lastT = t;

      if (stepped) {
        lastFrameIdx = frameIdx;
        wheelPivot.rotation.z = -wheelAngle;
        windKey.mesh.rotation.x = wheelAngle * 0.55;
        yarnCop.rotation.z = -Math.PI / 2 + Math.sin(wheelAngle * 0.5) * 0.05;

        // clock hands run on the same 12 fps step
        const minutes = t / 6;
        clockMinute.rotation.z = -minutes * (Math.PI * 2) / 12;
        clockHour.rotation.z = -minutes * (Math.PI * 2) / 144;

        // weathervane answers the wind in visible little increments
        const swing = Math.sin(t * 0.42) * 0.42 + Math.sin(t * 0.13 + 1.7) * 0.24;
        vaneArrow.rotation.y = swing + boil(1) * 0.02 + vaneKick * 0.6;
        vaneFlag.rotation.y = Math.sin(t * 5.2) * 0.32 + boil(3) * 0.1;
        vaneFlag.scale.x = 0.9 + Math.sin(t * 6.5) * 0.14;

        // bell
        const since = Math.max(0, t - bellAt);
        if (bellMesh) {
          const amp = since < 1.6 ? Math.exp(-since * 3.2) : 0;
          bellMesh.rotation.z = Math.sin(since * 26) * 0.5 * amp;
          bellMesh.rotation.x = Math.PI + Math.sin(since * 19) * 0.2 * amp;
        }
        shopAwning.rotation.z = Math.sin(t * 1.1) * 0.012 + boil(5) * 0.004;

        vaneKick *= 0.94;
      }

      // ---- hover boil + wobble, on toylike damping
      let hovered = null;
      if (pointer.state.inside && ray) {
        const ndc = { x: pointer.state.nx, y: -pointer.state.ny };
        ray.setFromCamera(ndc, camera);
        const hits = ray.intersectObjects(toyMeshes, true);
        if (hits.length) {
          let o = hits[0].object;
          while (o && !toyMeshes.includes(o)) o = o.parent;
          if (o) {
            const toy = toys.find((q) => q.obj === o);
            if (toy) hovered = toy;
          }
        }
      }
      hoverKey = hovered ? hovered.key : null;
      for (const toy of toys) {
        const target = toy.key === hoverKey ? 1 : 0;
        toy.wob += (target - toy.wob) * (1 - Math.exp(-dt * 9));
        if (toy.wob > 0.001 && stepped) {
          const w = toy.wob;
          toy.obj.rotation.z = Math.sin(t * 16) * 0.055 * w + boil(toy.key.length) * 0.006 * w;
          toy.obj.rotation.x = Math.sin(t * 13 + 1) * 0.03 * w;
        } else if (toy.wob <= 0.001 && stepped) {
          toy.obj.rotation.z = boil(toy.key.length) * 0.004;
          toy.obj.rotation.x = 0;
        }
        if (stepped) toy.obj.position.y = 0.02 + toy.wob * 0.02 + boil(toy.key.length + 9) * 0.0035;
      }

      try {
        kit.render();
      } catch (err) {
        console.warn("wind-up render", err);
      }
    }

    paintBg(t, snd);

    // ---- fx: paint flourishes, clonk ring
    const fx = fitCanvas(fxCv, width, height, ratio);
    fx.clearRect(0, 0, width, height);
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.age += dt;
      const k = r.age / r.life;
      if (k >= 1) {
        rings.splice(i, 1);
        continue;
      }
      const a = 1 - k;
      fx.save();
      fx.globalAlpha = a * 0.85;
      fx.strokeStyle = C.pink;
      fx.lineWidth = 3 * a + 0.6;
      fx.beginPath();
      fx.arc(r.x, r.y, 10 + k * 90, 0, Math.PI * 2);
      fx.stroke();
      fx.globalAlpha = a * 0.6;
      fx.strokeStyle = C.ink;
      fx.lineWidth = 1;
      fx.beginPath();
      fx.arc(r.x, r.y, 6 + k * 54, 0, Math.PI * 2);
      fx.stroke();
      fx.restore();
    }

    // vignette so the magenta card frames the set like a sleeve
    const vg = fx.createRadialGradient(
      width * 0.5,
      height * 0.52,
      Math.min(width, height) * 0.3,
      width * 0.5,
      height * 0.54,
      Math.max(width, height) * 0.78
    );
    vg.addColorStop(0, "rgba(26,18,22,0)");
    vg.addColorStop(1, "rgba(26,18,22,0.2)");
    fx.fillStyle = vg;
    fx.fillRect(0, 0, width, height);

    // ---- transport
    const pct = dur > 0 ? clamp(t / dur, 0, 1) : 0;
    fillEl.style.width = `${(pct * 100).toFixed(2)}%`;
    knobEl.style.left = `${(pct * 100).toFixed(2)}%`;
    timeEl.textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")} / ${Math.floor(dur / 60)}:${String(
      Math.floor(dur % 60)
    ).padStart(2, "0")}`;
    const playing = controls.isPlaying?.() !== false;
    if (playBtn.textContent !== (playing ? "pause" : "play")) playBtn.textContent = playing ? "pause" : "play";
    hint.style.top = `${height - 88}px`;
  }

  // integral of the wind speed over one 12 fps step, from the bpm grid
  function dTStep(from, to) {
    const d = clamp(to - from, 0, 0.25);
    return d;
  }

  function computeResize() {
    hint.style.top = `${height - 88}px`;
    const narrow = width < 900;
    head.style.left = narrow ? "20px" : "34px";
    if (kit) kit.resize(width, height, ratio);
  }
  computeResize();
  initGl().catch((err) => {
    console.warn("wind-up: three.js unavailable", err);
  });
  scope.add(() => {
    if (kit) kit.dispose();
    kit = null;
  });

  paintBg(0, { rms: 0, kick: 0 });

  return {
    onClockStatus(label, isYt) {
      clockBtn.textContent = isYt ? "audio: yt" : "audio: visual";
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr || ratio;
      computeResize();
      paintBg(0, { rms: 0, kick: 0 });
      fitCanvas(fxCv, width, height, ratio);
    },
    draw,
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
