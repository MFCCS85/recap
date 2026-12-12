// Album World: Azumi Takahashi — "Full Moon Full Life" (Persona 3 Reload OST) · #41
//
// Concept: FULL MOON — a JRPG night sky. The cover is flat cyan blocks, white
// type, black slashes and red accents, so the world is that UI vocabulary laid
// over a real night: a huge 3D moon with true lunar relief, 3D cloud banks
// drifting in front of it, a cyan-lit city silhouette, and crisp 2D cut-in
// ribbons for the words.
//
// Typography: lyrics live inside slanted HUD bands that cut in from the screen
// edge — Anton for the line, JetBrains Mono for the telemetry strip and the
// ghost lines above/below.
//
// Interaction: drag = turn the sky (moon spins, clouds parallax, city drifts) ·
// hover the moon = it blooms · click = a shooting streak + a UI slash.
//
// Palette (from the cover): #31C8F0 cyan, #EAF6FD ice, #04070E ink, #E5233A red.

import * as THREE from "../lib/three.module.min.js";
import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, drawGrain } from "./album_kit.js";
import { cleanCues, wireTransport, activeCueIndex } from "./world_kit.js";

const STYLE_ID = "style-view-azumi";
const CYAN = "#31C8F0";
const CYAN_DEEP = "#0E7FA6";
const ICE = "#EAF6FD";
const INK = "#04070E";
const NIGHT0 = "#02050C";
const NIGHT1 = "#061426";
const NIGHT2 = "#0B2740";
const HORIZON = "#124A6B";
const RED = "#E5233A";

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .az-world { position:absolute; inset:0; overflow:hidden; background:${NIGHT0};
      font-family:"Oswald", "Plus Jakarta Sans", system-ui, sans-serif; color:${ICE};
      user-select:none; cursor:crosshair; }
    .az-bg, .az-fx { position:absolute; inset:0; width:100%; height:100%; display:block; }
    .az-bg { z-index:1; }
    .az-gl { position:absolute; inset:0; z-index:2; pointer-events:none; }
    .az-gl canvas { width:100% !important; height:100% !important; display:block; }
    .az-fx { z-index:5; pointer-events:none; }

    /* ---------- masthead: flat cyan/white JRPG menu blocks ---------- */
    .az-mast { position:absolute; z-index:12; left:26px; top:20px; pointer-events:none;
      max-width:min(46vw, 640px); }
    .az-kicker { display:inline-block; font-family:"JetBrains Mono", monospace; font-size:9.5px;
      letter-spacing:.34em; text-transform:uppercase; color:${CYAN}; background:rgba(4,7,14,.55);
      padding:3px 8px 2px 9px; border-left:3px solid ${CYAN}; }
    .az-title { font-family:"Anton", "Oswald", sans-serif; font-size:clamp(30px,4.1vw,54px);
      line-height:.92; letter-spacing:.005em; text-transform:uppercase; color:#F7FCFF;
      margin-top:9px; text-shadow:3px 3px 0 rgba(49,200,240,.85), 6px 6px 0 rgba(4,7,14,.75); }
    .az-artist { margin-top:8px; font-family:"Oswald", sans-serif; font-weight:500; font-size:11.5px;
      letter-spacing:.3em; text-transform:uppercase; color:rgba(234,246,253,.62); }
    .az-artist em { font-style:normal; color:${CYAN}; }
    .az-rule { margin-top:9px; width:min(30vw,300px); height:5px;
      background:linear-gradient(90deg, ${CYAN} 0 66%, transparent 66% 71%, ${CYAN} 71% 82%, transparent 82%); }

    /* ---------- top-right rank slab ---------- */
    .az-rank { position:absolute; z-index:12; right:24px; top:18px; display:flex; flex-direction:column;
      align-items:flex-end; gap:0; pointer-events:none; }
    .az-rank-a { background:${CYAN}; color:${INK}; padding:2px 14px 0 10px;
      clip-path:polygon(9% 0, 100% 0, 91% 100%, 0 100%); display:flex; align-items:center; gap:8px; }
    .az-rank-a b { font-family:"Anton", sans-serif; font-size:clamp(30px,3.2vw,42px); line-height:1.02;
      letter-spacing:.02em; }
    .az-rank-a span { font-family:"JetBrains Mono", monospace; font-size:9px; letter-spacing:.16em;
      text-transform:uppercase; padding-bottom:3px; }
    .az-rank-b { margin-top:3px; background:rgba(4,7,14,.72); border-right:3px solid ${RED};
      padding:4px 10px 3px 14px; font-family:"JetBrains Mono", monospace; font-size:9px;
      letter-spacing:.15em; text-transform:uppercase; color:rgba(234,246,253,.72);
      clip-path:polygon(6% 0, 100% 0, 94% 100%, 0 100%); }

    /* ---------- vertical telemetry strip ---------- */
    .az-tele { position:absolute; z-index:11; right:18px; top:34%; display:flex; flex-direction:column;
      align-items:center; gap:12px; pointer-events:none; writing-mode:vertical-rl; color:${CYAN};
      font-family:"JetBrains Mono", monospace; font-size:9px; letter-spacing:.24em; text-transform:uppercase; }
    .az-tele .az-tl { opacity:.72; }
    .az-tele .az-tv { color:rgba(234,246,253,.5); letter-spacing:.18em; }
    .az-meters { writing-mode:horizontal-tb; display:flex; align-items:flex-end; gap:3px; height:64px; }
    .az-meters i { display:block; width:4px; background:${CYAN}; opacity:.85; height:4px;
      box-shadow:0 0 6px rgba(49,200,240,.7); }
    .az-meters i:nth-child(4) { background:${RED}; box-shadow:0 0 6px rgba(229,35,58,.6); }

    /* ---------- lyric cut-in bands ---------- */
    .az-bandwrap { position:absolute; z-index:9; left:0; bottom:13.5%; width:min(58vw, 730px);
      display:flex; flex-direction:column; align-items:flex-start; gap:9px; pointer-events:none; }
    .az-prevline { margin-left:0; max-width:100%; background:${CYAN}; color:${INK};
      font-family:"JetBrains Mono", monospace; font-size:9.5px; font-weight:700; letter-spacing:.2em;
      text-transform:uppercase; padding:4px 26px 3px 14px; white-space:nowrap; overflow:hidden;
      text-overflow:ellipsis;
      clip-path:polygon(0 0, 100% 0, calc(100% - 14px) 100%, 0 100%); opacity:0; }
    .az-prevline.on { opacity:.72; }
    .az-band { position:relative; margin-left:4.6%; max-width:calc(100% - 4.6%); }
    .az-band-b { position:absolute; inset:0; background:${CYAN}; transform:translate(11px,9px);
      clip-path:polygon(0 9%, 100% 0, 100% 91%, 0 100%); }
    .az-band-b2 { position:absolute; inset:0; background:${RED}; transform:translate(-7px,5px);
      clip-path:polygon(0 9%, 100% 0, 100% 91%, 0 100%); opacity:.85; }
    .az-band-f { position:relative; display:flex; align-items:center; gap:0; min-height:64px;
      background:linear-gradient(100deg, #07131F 0%, #061019 58%, #0A1B29 100%);
      clip-path:polygon(0 9%, 100% 0, 100% 91%, 0 100%);
      padding:13px 40px 15px 26px; pointer-events:auto; cursor:pointer; }
    .az-band-f::before { content:""; position:absolute; left:0; top:0; bottom:0; width:6px;
      background:${CYAN}; }
    .az-band-f::after { content:""; position:absolute; right:12px; top:12px; width:16px; height:2px;
      background:${CYAN}; opacity:.5; }
    .az-txt { font-family:"Anton", "Oswald", sans-serif; text-transform:uppercase; color:#F8FDFF;
      line-height:1.04; letter-spacing:.006em; text-shadow:0 2px 0 rgba(0,0,0,.55); }
    .az-band:hover .az-band-b { transform:translate(13px,10px); }
    .az-nextline { margin-left:4.6%; font-family:"JetBrains Mono", monospace; font-size:9.5px;
      letter-spacing:.2em; text-transform:uppercase; color:rgba(234,246,253,.34);
      padding-left:20px; border-left:2px solid rgba(49,200,240,.3); max-width:calc(100% - 5.2%);
      line-height:1.5; }
    @keyframes azSweepL { from { opacity:0; transform:translateX(-58px) skewX(-9deg); }
      to { opacity:1; transform:none; } }
    .az-bandwrap.sweep .az-band { animation:azSweepL .26s cubic-bezier(.16,.9,.2,1) both; }
    .az-bandwrap.sweep .az-prevline { animation:azSweepL .3s cubic-bezier(.16,.9,.2,1) both; }

    .az-hint { position:absolute; z-index:11; left:26px; bottom:24px; font-family:"JetBrains Mono", monospace;
      font-size:9px; letter-spacing:.2em; text-transform:uppercase; color:rgba(49,200,240,.5);
      pointer-events:none; }
    .az-hint b { color:rgba(234,246,253,.75); font-weight:400; }

    /* ---------- dock: black HUD slab, cyan rail ---------- */
    .az-dock { position:absolute; z-index:20; right:22px; bottom:18px; width:min(400px, 40vw);
      background:linear-gradient(180deg, rgba(8,16,26,.94), rgba(4,8,14,.97));
      border:1px solid rgba(49,200,240,.34); border-right:3px solid ${CYAN};
      padding:7px 12px 8px; display:flex; flex-direction:column; gap:5px;
      clip-path:polygon(0 0, 100% 0, 100% 100%, 9px 100%, 0 calc(100% - 9px)); }
    .az-graph-wrap { width:100%; height:22px; cursor:pointer; }
    .az-graph { width:100%; height:22px; display:block; }
    .az-rail { position:relative; width:100%; height:2px; background:rgba(49,200,240,.2); cursor:pointer; }
    .az-fill { position:absolute; left:0; top:0; height:100%; width:0%; background:${CYAN};
      box-shadow:0 0 8px rgba(49,200,240,.8); }
    .az-knob { position:absolute; top:50%; left:0%; width:7px; height:7px; background:#fff;
      transform:translate(-50%,-50%) rotate(45deg); box-shadow:0 0 9px ${CYAN}; pointer-events:none; }
    .az-row { display:flex; justify-content:space-between; align-items:center; gap:8px; }
    .az-grp { display:flex; align-items:center; gap:8px; }
    .az-btn { appearance:none; border:none; background:transparent; color:rgba(234,246,253,.85);
      cursor:pointer; font-family:"JetBrains Mono", monospace; font-size:10px; font-weight:600;
      letter-spacing:.1em; text-transform:uppercase; padding:2px 4px; }
    .az-btn:hover { color:${CYAN}; }
    .az-btn.primary { border:1px solid rgba(49,200,240,.55); color:${CYAN}; padding:2px 9px; }
    .az-btn.primary:hover { background:rgba(49,200,240,.16); }
    .az-time { font-family:"JetBrains Mono", monospace; font-size:10px; color:rgba(234,246,253,.5);
      font-variant-numeric:tabular-nums; }
    .az-vol { -webkit-appearance:none; appearance:none; width:60px; height:3px; border-radius:99px;
      background:rgba(49,200,240,.25); outline:none; cursor:pointer; }
    .az-vol::-webkit-slider-thumb { -webkit-appearance:none; appearance:none; width:9px; height:9px;
      border-radius:50%; background:${CYAN}; }
    @media (max-width: 900px) {
      .az-bandwrap { width:min(74vw, 560px); }
      .az-tele { display:none; }
      .az-dock { width:min(64vw, 400px); }
    }
  `
  );
}

/* ------------------------------------------------------------- textures */

function moonTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#F7F6EA");
  g.addColorStop(0.5, "#EDF4F6");
  g.addColorStop(1, "#DDE7EC");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // maria — big soft grey-blue seas
  for (let i = 0; i < 16; i++) {
    const x = seeded(i * 5.3 + 1) * 1024;
    const y = 60 + seeded(i * 5.3 + 2) * 380;
    const r = 40 + seeded(i * 5.3 + 3) * 130;
    const rg = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    rg.addColorStop(0, "rgba(150,168,186,0.5)");
    rg.addColorStop(0.65, "rgba(160,178,196,0.24)");
    rg.addColorStop(1, "rgba(190,204,214,0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.55 + seeded(i * 7.1) * 0.5), seeded(i * 2.2) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // craters: dark bowl + bright rim
  for (let i = 0; i < 150; i++) {
    const x = seeded(i * 3.7 + 11) * 1024;
    const y = 20 + seeded(i * 3.7 + 12) * 472;
    const r = 2.5 + seeded(i * 3.7 + 13) * 15;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(138,154,172,${0.16 + seeded(i) * 0.26})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - r * 0.22, y - r * 0.24, r * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,248,0.2)";
    ctx.fill();
  }
  // faint cyan wash at the limb so the moon belongs to this sky
  const limb = ctx.createRadialGradient(512, 256, 120, 512, 256, 520);
  limb.addColorStop(0, "rgba(49,200,240,0)");
  limb.addColorStop(1, "rgba(24,120,150,0.24)");
  ctx.fillStyle = limb;
  ctx.fillRect(0, 0, 1024, 512);
  return c;
}

function cloudTexture(seed) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 512, 256);
  const blobs = 16;
  for (let i = 0; i < blobs; i++) {
    const x = 40 + seeded(seed + i * 2.1) * 432;
    const y = 90 + seeded(seed + i * 3.3) * 90;
    const r = 34 + seeded(seed + i * 4.7) * 66;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(214,238,250,${0.36 + seeded(seed + i * 9.1) * 0.24})`);
    rg.addColorStop(0.55, "rgba(150,192,214,0.18)");
    rg.addColorStop(1, "rgba(120,170,196,0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

function haloTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
  g.addColorStop(0, "rgba(226,247,255,0.85)");
  g.addColorStop(0.28, "rgba(120,214,244,0.34)");
  g.addColorStop(0.68, "rgba(40,150,200,0.12)");
  g.addColorStop(1, "rgba(10,60,100,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return c;
}

/* ------------------------------------------------------------------ world */

export function mount({ world, track, song, controls, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "az-world";

  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "az-bg";
  const glWrap = document.createElement("div");
  glWrap.className = "az-gl";
  const fxCanvas = document.createElement("canvas");
  fxCanvas.className = "az-fx";

  // ---- masthead
  const mast = document.createElement("div");
  mast.className = "az-mast";
  mast.innerHTML = `
    <div class="az-kicker">persona 3 reload · original soundtrack</div>
    <div class="az-title"></div>
    <div class="az-artist"><em>full moon</em> &nbsp;·&nbsp; azumi takahashi &nbsp;·&nbsp; ${track.bpm || 80} bpm</div>
    <div class="az-rule"></div>`;
  mast.querySelector(".az-title").textContent = song.title;

  // ---- rank slab
  const rank = document.createElement("div");
  rank.className = "az-rank";
  const mm = Math.floor((track.duration || 0) / 60);
  const ss = String(Math.round((track.duration || 0) % 60)).padStart(2, "0");
  rank.innerHTML = `
    <div class="az-rank-a"><span>no.</span><b>${String(song.rank).padStart(2, "0")}</b></div>
    <div class="az-rank-b">${song.scrobbles}× scrobbled · ${mm}:${ss}</div>`;

  // ---- telemetry strip
  const tele = document.createElement("div");
  tele.className = "az-tele";
  tele.innerHTML = `
    <span class="az-tl">full moon // live</span>
    <div class="az-meters"><i></i><i></i><i></i><i></i></div>
    <span class="az-tv" data-role="tele-beat">bpm --- · bar ---.--</span>
    <span class="az-tv" data-role="tele-cue">cue ---</span>`;
  const meterEls = [...tele.querySelectorAll(".az-meters i")];
  const teleBeat = tele.querySelector('[data-role="tele-beat"]');
  const teleCue = tele.querySelector('[data-role="tele-cue"]');

  // ---- lyric bands
  const bandWrap = document.createElement("div");
  bandWrap.className = "az-bandwrap";
  bandWrap.innerHTML = `
    <div class="az-prevline"></div>
    <div class="az-band">
      <i class="az-band-b2"></i>
      <i class="az-band-b"></i>
      <div class="az-band-f"><span class="az-txt"></span></div>
    </div>
    <div class="az-nextline"></div>`;
  const prevEl = bandWrap.querySelector(".az-prevline");
  const bandEl = bandWrap.querySelector(".az-band");
  const bandFace = bandWrap.querySelector(".az-band-f");
  const txtEl = bandWrap.querySelector(".az-txt");
  const nextEl = bandWrap.querySelector(".az-nextline");

  const hint = document.createElement("div");
  hint.className = "az-hint";
  hint.innerHTML = `<b>drag</b> turn the sky &nbsp;/&nbsp; <b>hover</b> the moon &nbsp;/&nbsp; <b>click</b> slash`;

  // ---- dock
  const dock = document.createElement("div");
  dock.className = "az-dock";
  dock.innerHTML = `
    <div class="az-graph-wrap" data-role="seek-area"><canvas class="az-graph" data-role="graph"></canvas></div>
    <div class="az-rail" data-role="rail"><div class="az-fill" data-role="fill"></div><div class="az-knob" data-role="knob"></div></div>
    <div class="az-row">
      <div class="az-grp">
        <button type="button" class="az-btn" data-act="prev">◀</button>
        <button type="button" class="az-btn primary" data-act="play">pause</button>
        <button type="button" class="az-btn" data-act="next">▶</button>
        <span class="az-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="az-grp">
        <button type="button" class="az-btn" data-act="clock">audio: yt</button>
        <input class="az-vol" type="range" data-role="vol" min="0" max="100" value="${controls.getVolume?.() ?? 80}">
        <button type="button" class="az-btn" data-act="close">← wall</button>
      </div>
    </div>`;

  root.append(bgCanvas, glWrap, fxCanvas, mast, rank, tele, bandWrap, hint, dock);
  world.appendChild(root);

  const transport = wireTransport(root, controls, { yt: "audio: yt", visual: "audio: visual" });

  /* --------------------------------------------------------------- lyrics */
  const cues = cleanCues(track.lyrics);
  const sung = cues.filter((c) => c.text);
  const plain = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];
  let lastIdx = -99;
  let firstLayout = true;

  function fitFont(text) {
    const avail = Math.max(180, bandFace.clientWidth - 74);
    const n = Math.max(3, text.length);
    return clamp(Math.round(avail / (n * 0.472)), 20, 46);
  }

  function renderLine(idx, animate) {
    const cur = idx >= 0 ? sung[idx] : null;
    const prev = idx > 0 ? sung[idx - 1] : null;
    const next = idx >= 0 && idx + 1 < sung.length ? sung[idx + 1] : idx < 0 ? sung[0] : null;
    const text = cur ? cur.text : "♪";
    txtEl.textContent = text;
    txtEl.style.fontSize = `${cur ? fitFont(text) : 38}px`;
    prevEl.textContent = prev ? prev.text : "";
    prevEl.classList.toggle("on", Boolean(prev));
    nextEl.textContent = next ? next.text : "";
    bandWrap.classList.remove("sweep");
    if (animate) {
      void bandWrap.offsetWidth;
      bandWrap.classList.add("sweep");
    }
  }

  /* --------------------------------------------------------------- three */
  let renderer = null;
  let scene = null;
  let camera = null;
  let moonMesh = null;
  let moonHalo = null;
  let skyGroup = null;
  const clouds = [];
  let moonReady = false;

  function buildScene() {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearAlpha(0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    glWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, -2000, 2000);

    // studio env so the physical moon material has something to reflect
    const pmrem = new THREE.PMREMGenerator(renderer);
    const es = new THREE.Scene();
    es.background = new THREE.Color(0x03070f);
    const panel = (col, x, y, z, pw, ph) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      es.add(m);
    };
    panel(0xffffff, 3, 5, 5, 7, 4);
    panel(0x9fdcf2, -5, 2, 3, 4, 6);
    panel(0x0a2b46, -2, -5, 4, 8, 3);
    panel(0x2f8fb0, 5, -2, 2, 3, 5);
    scene.environment = pmrem.fromScene(es, 0.02).texture;
    pmrem.dispose();
    es.traverse((o) => {
      o.geometry?.dispose?.();
      o.material?.dispose?.();
    });

    scene.add(new THREE.AmbientLight(0xa9d8ec, 0.85));
    const key = new THREE.DirectionalLight(0xffffff, 2.15);
    key.position.set(0.9, 1.2, 1);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x2fb9e6, 1.15);
    rim.position.set(-1.2, -0.4, 0.6);
    scene.add(rim);

    skyGroup = new THREE.Group();
    scene.add(skyGroup);

    const moonTex = new THREE.CanvasTexture(moonTexture());
    moonTex.anisotropy = 2;
    moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 56, 36),
      new THREE.MeshPhysicalMaterial({
        color: 0xf4f7ef,
        map: moonTex,
        bumpMap: moonTex,
        bumpScale: 1.1,
        roughness: 0.94,
        metalness: 0.0,
        clearcoat: 0,
        emissive: new THREE.Color(0x0a1622),
        envMapIntensity: 0.35,
      })
    );
    moonMesh.position.z = -320;
    skyGroup.add(moonMesh);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(haloTexture()),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        opacity: 0.7,
      })
    );
    halo.position.set(0, 0, -400);
    moonHalo = halo;
    skyGroup.add(halo);

    // three cloud banks, each one a couple of overlapping billboards
    const texA = new THREE.CanvasTexture(cloudTexture(1.7));
    const texB = new THREE.CanvasTexture(cloudTexture(9.3));
    const texC = new THREE.CanvasTexture(cloudTexture(21.1));
    const texes = [texA, texB, texC];
    for (let i = 0; i < 7; i++) {
      const tex = texes[i % 3];
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        opacity: 0.4 + seeded(i * 4.4) * 0.3,
        color: i % 3 === 0 ? new THREE.Color(0x3d7d9c) : new THREE.Color(0x24506e),
      });
      const w2 = 520 + seeded(i * 6.1) * 620;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w2, w2 * 0.42), mat);
      mesh.userData = {
        fx: (seeded(i * 2.3) - 0.5) * 1.15,
        fy: (seeded(i * 8.7) - 0.5) * 0.5,
        deep: 1 + i * 0.13,
        ph: seeded(i) * 6.28,
        base: 0.34 + seeded(i * 9.9) * 0.24,
      };
      mesh.position.z = -160 - i * 46;
      skyGroup.add(mesh);
      clouds.push(mesh);
    }
    moonReady = true;
  }

  /* --------------------------------------------------------------- pointer */
  let dragging = false;
  let dragX = 0;
  let dragY = 0;
  let dragVX = 0;
  let hoverMoon = 0;
  let hoverAmt = 0;
  let clickFlash = -9;

  const pointer = makePointer(root, {
    onDown: () => {
      dragging = true;
    },
    onUp: (st, e, moved) => {
      dragging = false;
      if (moved < 8) fireSlash();
    },
  });
  scope.add(() => pointer.dispose());

  /* ------------------------------------------------------------- geometry */
  let width = w;
  let height = h;
  let ratio = dpr;
  let moonR = 150;
  let moonCX = 0;
  let moonCY = 0;
  let farCity = null;
  let nearCity = null;
  let cityY = 0;

  function buildCityLayers() {
    const cw = Math.ceil(width * 1.4);
    const ch = Math.ceil(height * 0.34);
    farCity = document.createElement("canvas");
    farCity.width = cw;
    farCity.height = ch;
    const fctx = farCity.getContext("2d");
    fctx.fillStyle = "#08192B";
    let x = -20;
    let i = 0;
    while (x < cw + 40) {
      const bw = 26 + seeded(i * 3.1 + 2) * 84;
      const bh = 16 + seeded(i * 7.7 + 5) * ch * 0.6;
      fctx.fillRect(x, ch - bh, bw, bh);
      if (seeded(i * 5.5) > 0.72) fctx.fillRect(x + bw * 0.42, ch - bh - 16, 2, 16);
      x += bw + 6 + seeded(i * 2.2) * 18;
      i++;
    }

    nearCity = document.createElement("canvas");
    nearCity.width = cw;
    nearCity.height = ch;
    const nctx = nearCity.getContext("2d");
    nctx.fillStyle = "#020710";
    x = -30;
    i = 0;
    while (x < cw + 40) {
      const bw = 34 + seeded(i * 4.9 + 3) * 120;
      const bh = 30 + seeded(i * 6.3 + 7) * ch * 0.82;
      const top = ch - bh;
      nctx.fillRect(x, top, bw, bh);
      // rooftop details
      if (seeded(i * 8.1) > 0.55) {
        nctx.fillRect(x + bw * 0.2, top - 12, bw * 0.5, 12);
      }
      if (seeded(i * 9.4) > 0.68) {
        nctx.fillRect(x + bw * 0.5, top - 34, 2.4, 34);
        nctx.beginPath();
        nctx.arc(x + bw * 0.5 + 1.2, top - 36, 2.2, 0, Math.PI * 2);
        nctx.fillStyle = seeded(i) > 0.5 ? "rgba(229,35,58,0.9)" : "rgba(49,200,240,0.9)";
        nctx.fill();
        nctx.fillStyle = "#020710";
      }
      // windows
      const cols = Math.max(1, Math.floor(bw / 15));
      const rows = Math.max(1, Math.floor(bh / 17));
      for (let cc = 0; cc < cols; cc++) {
        for (let rr = 0; rr < rows; rr++) {
          const s = seeded(i * 31 + cc * 7.3 + rr * 3.1);
          if (s > 0.62) continue;
          const wx = x + 6 + cc * 15;
          const wy = top + 8 + rr * 17;
          if (wx > x + bw - 6 || wy > ch - 4) continue;
          const hot = seeded(i * 11 + cc * 5 + rr * 2.3);
          nctx.fillStyle =
            hot > 0.93 ? `rgba(229,35,58,${0.5 + hot * 0.4})` : `rgba(49,200,240,${0.16 + hot * 0.55})`;
          nctx.fillRect(wx, wy, 5, 7);
        }
      }
      x += bw + 4;
      i++;
    }
  }

  function layout() {
    const minDim = Math.min(width, height);
    moonR = Math.max(96, Math.min(minDim * 0.225, width * 0.16));
    moonCX = width * 0.715;
    moonCY = height * 0.305;
    cityY = height * 0.955;
    bandWrap.style.width = `${Math.min(width * 0.58, 730)}px`;
    bgCanvas.width = Math.floor(width * ratio);
    bgCanvas.height = Math.floor(height * ratio);
    bgCanvas.style.width = `${width}px`;
    bgCanvas.style.height = `${height}px`;
    fitCanvas(fxCanvas, width, height, ratio);
    buildCityLayers();
    if (renderer) {
      renderer.setPixelRatio(Math.min(2, ratio));
      renderer.setSize(width, height, false);
    }
    if (camera) {
      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.updateProjectionMatrix();
    }
    if (moonMesh) {
      moonMesh.position.x = moonCX - width / 2;
      moonMesh.position.y = height / 2 - moonCY;
      moonMesh.scale.setScalar(moonR);
      moonHalo.position.x = moonMesh.position.x;
      moonHalo.position.y = moonMesh.position.y;
      moonHalo.scale.setScalar(moonR * 4.4);
    }
    for (const c of clouds) {
      c.userData.x0 = c.userData.fx * width;
      c.userData.y0 = c.userData.fy * height;
      c.position.x = c.userData.x0;
      c.position.y = c.userData.y0;
    }
    if (sung.length) lastIdx = -99;
  }

  buildScene();
  layout();

  /* ------------------------------------------------------------ fx systems */
  let streaks = [];
  let slashes = [];
  let ambient = 0;
  let frame = 0;

  function fireSlash() {
    clickFlash = ambient;
    slashes.push({ age: 0, life: 0.52, tilt: (Math.random() - 0.5) * 0.35 });
    for (let i = 0; i < 3; i++) {
      streaks.push({
        x: moonCX + (Math.random() - 0.5) * width * 0.5,
        y: moonCY + (Math.random() - 0.5) * height * 0.3,
        vx: (Math.random() - 0.5) * 900 - 260,
        vy: (Math.random() - 0.5) * 420 + 120,
        len: 120 + Math.random() * 260,
        age: 0,
        life: 0.45 + Math.random() * 0.4,
        w: 1 + Math.random() * 2.2,
      });
    }
  }

  function paintBackground(t, snd) {
    const ctx = fitCanvas(bgCanvas, width, height, ratio);
    ctx.clearRect(0, 0, width, height);

    const sky = ctx.createLinearGradient(0, 0, width * 0.25, height);
    sky.addColorStop(0, NIGHT0);
    sky.addColorStop(0.42, NIGHT1);
    sky.addColorStop(0.76, NIGHT2);
    sky.addColorStop(1, "#0E3550");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // cyan bloom sitting on the horizon behind the city
    const glow = ctx.createRadialGradient(width * 0.62, height * 0.86, 20, width * 0.62, height * 0.86, width * 0.55);
    glow.addColorStop(0, `rgba(24,120,160,${0.36 + snd.low * 0.18})`);
    glow.addColorStop(0.5, "rgba(14,80,120,0.12)");
    glow.addColorStop(1, "rgba(6,20,38,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, height * 0.4, width, height * 0.6);

    // star field
    const pnx = pointer.state.nx * 10;
    const pny = pointer.state.ny * 6;
    for (let i = 0; i < 170; i++) {
      const sx = ((seeded(i * 2.7 + 1) * width * 1.2 - width * 0.1 + pnx * (1 + seeded(i) * 0.5)) + width) % width;
      const sy = seeded(i * 4.3 + 2) * height * 0.72 + pny * 0.4;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.7 + seeded(i * 3.1) * 1.6) + i));
      const r = seeded(i * 5.9 + 4) * 1.5 + 0.35;
      ctx.globalAlpha = (0.2 + seeded(i * 8.1) * 0.7) * tw;
      ctx.fillStyle = i % 17 === 0 ? CYAN : "#DCEEF8";
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // city: far haze, then two cached silhouette layers with parallax
    const dy = dragX * 0.4 + pnx * 0.6;
    if (farCity) {
      const fw = farCity.width;
      const off = -((fw - width) / 2) + dy * 0.5;
      ctx.globalAlpha = 0.85;
      ctx.drawImage(farCity, off, height * 0.68);
      ctx.globalAlpha = 1;
    }
    if (nearCity) {
      const nw2 = nearCity.width;
      const off = -((nw2 - width) / 2) - dy * 0.8;
      ctx.drawImage(nearCity, off, height * 0.735);
    }

    // ground shadow pool under the skyline
    const gr = ctx.createLinearGradient(0, height * 0.9, 0, height);
    gr.addColorStop(0, "rgba(1,4,9,0)");
    gr.addColorStop(1, "rgba(1,4,9,0.94)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, height * 0.86, width, height * 0.14);

    // speed lines (the P3 menu energy), behind the type layer
    ctx.save();
    ctx.globalAlpha = 0.1 + snd.high * 0.1;
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1;
    const slime = (t * 42) % 240;
    for (let i = 0; i < 16; i++) {
      const baseX = seeded(i * 3.3) * width * 1.2 - width * 0.1;
      const yy = height * (0.16 + seeded(i * 7.1) * 0.6) + Math.sin(t * 0.3 + i) * 6;
      const x0 = baseX - slime * (0.4 + seeded(i) * 0.7);
      ctx.beginPath();
      ctx.moveTo(x0, yy);
      ctx.lineTo(x0 + 120 + seeded(i * 2.2) * 260, yy);
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintFx(t, snd, trk) {
    const ctx = fitCanvas(fxCanvas, width, height, ratio);
    ctx.clearRect(0, 0, width, height);

    // moon parallax offset (same maths as the 3D placement)
    const mx = moonCX + dragX * -0.32;
    const my = moonCY + dragY * -0.2;
    const mrf = moonR;

    // bloom (additive so it reads as light, not a box)
    const bloom = 0.5 + hoverAmt * 0.75 + snd.kick * 0.16 + Math.max(0, 1 - (t - clickFlash) / 0.9) * 0.5;
    const bg2 = ctx.createRadialGradient(mx, my, mrf * 0.6, mx, my, mrf * (2.5 + hoverAmt * 0.5));
    bg2.addColorStop(0, `rgba(190,240,255,${0.16 + hoverAmt * 0.16})`);
    bg2.addColorStop(0.42, `rgba(70,200,240,${0.07 + hoverAmt * 0.09})`);
    bg2.addColorStop(1, "rgba(20,90,140,0)");
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = bg2;
    ctx.fillRect(mx - mrf * 3.2, my - mrf * 3.2, mrf * 6.4, mrf * 6.4);
    ctx.restore();

    // targeting reticle around the moon (2D UI over the 3D body)
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(t * 0.05);
    ctx.strokeStyle = `rgba(49,200,240,${0.34 + hoverAmt * 0.4})`;
    ctx.lineWidth = 1.4;
    for (let s = 0; s < 4; s++) {
      const a0 = (s / 4) * Math.PI * 2 + 0.22;
      ctx.beginPath();
      ctx.arc(0, 0, mrf * 1.24 + snd.kick * 5, a0, a0 + 1.02);
      ctx.stroke();
    }
    ctx.rotate(-t * 0.05);
    const ticks = 30;
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * Math.PI * 2;
      const on = i === ((trk.barBeat + 1) * 3) % ticks;
      const r0 = mrf * 1.42;
      const r1 = r0 + (on ? 12 + snd.beatPulse * 8 : i % 5 === 0 ? 7 : 3.5);
      ctx.beginPath();
      ctx.strokeStyle = on ? `rgba(229,35,58,${0.7})` : `rgba(49,200,240,${i % 5 === 0 ? 0.5 : 0.22})`;
      ctx.lineWidth = on ? 2 : 1;
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    // little corner brackets
    ctx.strokeStyle = `rgba(234,246,253,${0.5 + hoverAmt * 0.4})`;
    ctx.lineWidth = 2;
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2 + Math.PI / 4;
      const bx = Math.cos(a) * mrf * 1.62;
      const by = Math.sin(a) * mrf * 1.62;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a + Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(-9, 6);
      ctx.lineTo(-9, -6);
      ctx.lineTo(9, -6);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // shooting streaks
    for (let i = streaks.length - 1; i >= 0; i--) {
      const s = streaks[i];
      s.age += 1 / 60;
      s.x += s.vx / 60;
      s.y += s.vy / 60;
      const p = s.age / s.life;
      if (p >= 1) {
        streaks.splice(i, 1);
        continue;
      }
      const a = 1 - p;
      const ex = s.x - (s.vx / 60) * (s.len / 26);
      const ey = s.y - (s.vy / 60) * (s.len / 26);
      const g2 = ctx.createLinearGradient(s.x, s.y, ex, ey);
      g2.addColorStop(0, `rgba(255,255,255,${a})`);
      g2.addColorStop(0.18, `rgba(120,220,250,${a * 0.8})`);
      g2.addColorStop(1, "rgba(40,150,200,0)");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = g2;
      ctx.lineWidth = s.w;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.w * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // click slash: three offset ribbons sweeping across the frame
    for (let i = slashes.length - 1; i >= 0; i--) {
      const s = slashes[i];
      s.age += 1 / 60;
      const p = s.age / s.life;
      if (p >= 1) {
        slashes.splice(i, 1);
        continue;
      }
      const a = Math.sin(Math.min(1, p * 2.4) * Math.PI);
      const x0 = -width * 0.25 + p * width * 1.55;
      ctx.save();
      ctx.translate(x0, height * 0.5);
      ctx.rotate(-0.2 + s.tilt);
      ctx.globalCompositeOperation = "lighter";
      const cols = [
        ["rgba(255,255,255,0.9)", 22],
        ["rgba(49,200,240,0.85)", 7],
        ["rgba(229,35,58,0.8)", 3],
      ];
      for (let k = 0; k < cols.length; k++) {
        ctx.globalAlpha = a * (k === 0 ? 0.5 : 0.75);
        ctx.fillStyle = cols[k][0];
        ctx.fillRect(-cols[k][1] / 2 + k * 26, -height * 0.6, cols[k][1], height * 1.2);
      }
      ctx.restore();
    }

    drawGrain(ctx, width, height, t, 0.05, 150);
    // vignette + top/bottom UI shade
    const vg = ctx.createRadialGradient(width * 0.6, height * 0.42, Math.min(width, height) * 0.3, width * 0.55, height * 0.5, Math.max(width, height) * 0.8);
    vg.addColorStop(0, "rgba(2,6,12,0)");
    vg.addColorStop(1, "rgba(2,6,12,0.5)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
  }

  /* --------------------------------------------------------------- frame */
  const tracker = makeBeatTracker(4);
  let teleAcc = 0;
  let lastTele = "";

  function update3D(dt, t, snd) {
    if (!moonReady) return;
    // drag inertia → turns the whole sky
    dragVX *= Math.exp(-dt * 5);
    if (!dragging) {
      dragX += dragVX * dt * 60 * 0.5;
      dragX *= Math.exp(-dt * 3.4);
      dragY *= Math.exp(-dt * 3.4);
    }
    dragX = clamp(dragX, -70, 70);
    dragY = clamp(dragY, -48, 48);

    const spin = dragX * 0.011 + t * 0.028;
    moonMesh.rotation.y = spin;
    moonMesh.rotation.x = -dragY * 0.0022 + Math.sin(t * 0.22) * 0.04;
    moonMesh.position.x = moonCX - width / 2 - dragX * 0.32;
    moonMesh.position.y = height / 2 - moonCY - dragY * 0.2;
    moonMesh.scale.setScalar(moonR * (1 + hoverAmt * 0.02 + snd.kick * 0.012));

    moonHalo.position.x = moonMesh.position.x;
    moonHalo.position.y = moonMesh.position.y;
    moonHalo.material.opacity = 0.5 + hoverAmt * 0.45 + snd.kick * 0.12;
    moonHalo.scale.setScalar(moonR * (4.2 + hoverAmt * 1.5 + snd.low * 0.3));

    for (const c of clouds) {
      const u = c.userData;
      c.position.x = u.x0 - dragX * u.deep * 0.9 + Math.sin(t * 0.05 + u.ph) * 20;
      c.position.y = u.y0 - dragY * u.deep * 0.5 + Math.sin(t * 0.09 + u.ph * 1.7) * 6;
      c.material.opacity = u.base * (1 + snd.mid * 0.25);
    }
    renderer.render(scene, camera);
  }

  return {
    onClockStatus(label, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      if (ndpr) ratio = ndpr;
      layout();
      if (sung.length) {
        lastIdx = -99;
      }
    },
    draw(dt, t, snd, dur) {
      frame++;
      ambient = t;
      const trk = tracker.step(dt, t, snd);
      pointer.update(dt);

      if (dragging) {
        dragVX = dragVX * 0.6 + pointer.state.vx * 0.4;
      }

      // hover: screen-space distance to the moon disc
      const mx = moonCX + dragX * -0.32;
      const my = moonCY + dragY * -0.2;
      const d = Math.hypot(pointer.state.x - mx, pointer.state.y - my);
      hoverMoon = pointer.state.inside && d < moonR * 1.08 ? 1 : 0;
      hoverAmt += (hoverMoon - hoverAmt) * clamp(dt * 7, 0, 1);

      // lyrics
      let idx = -1;
      if (sung.length) idx = activeCueIndex(sung, t);
      if (plain.length && !sung.length) {
        idx = Math.min(plain.length - 1, Math.floor((t / Math.max(1, track.duration || 180)) * plain.length));
      }
      if (idx !== lastIdx) {
        lastIdx = idx;
        if (sung.length) {
          renderLine(Math.max(0, idx), frame > 4 && !firstLayout);
        } else if (plain.length) {
          txtEl.textContent = plain[idx] || "♪";
          txtEl.style.fontSize = `${fitFont(plain[idx] || "")}px`;
          prevEl.textContent = idx > 0 ? plain[idx - 1] : "";
          prevEl.classList.toggle("on", idx > 0);
          nextEl.textContent = idx + 1 < plain.length ? plain[idx + 1] : "";
        }
      }
      firstLayout = false;

      // 1. sky + city, 2. 3D moon & clouds, 3. crisp UI
      paintBackground(t, snd);
      update3D(dt, t, snd);
      paintFx(t, snd, trk);

      // telemetry strip + meters
      meterEls.forEach((el, i) => {
        const v =
          i === 0 ? snd.low : i === 1 ? snd.mid : i === 2 ? snd.high : clamp(snd.rawKick ?? 0, 0, 1);
        const h = Math.round(3 + v * 60 + (i === 3 ? snd.kick * 12 : 0));
        el.style.height = `${clamp(h, 3, 64)}px`;
      });
      teleAcc += dt;
      if (teleAcc > 0.1) {
        teleAcc = 0;
        const beatStr = `bpm ${String(track.bpm || 80).padStart(3, "0")} · bar ${String(trk.barIndex + 1).padStart(3, "0")}.${trk.barBeat + 1}`;
        if (beatStr !== lastTele) {
          teleBeat.textContent = beatStr;
          teleCue.textContent = `cue ${String(Math.max(0, idx + 1)).padStart(2, "0")}/${String(sung.length || plain.length).padStart(2, "0")}`;
          lastTele = beatStr;
        }
      }

      transport.update(track, t, dur, {
        fillUnplayed: "rgba(49,200,240,0.12)",
        strokeUnplayed: "rgba(49,200,240,0.4)",
        fillPlayed: "rgba(49,200,240,0.35)",
        strokePlayed: "#EAF6FD",
        lineWidth: 1.5,
      });
    },
    dispose() {
      scope.dispose();
      try {
        if (moonMesh) {
          moonMesh.geometry.dispose();
          moonMesh.material.map?.dispose();
          moonMesh.material.dispose();
        }
        clouds.forEach((c) => {
          c.geometry.dispose();
          c.material.map?.dispose();
          c.material.dispose();
        });
        moonHalo?.material.map?.dispose();
        moonHalo?.material.dispose();
        if (renderer) {
          renderer.dispose();
          renderer.forceContextLoss?.();
        }
      } catch {}
      root.remove();
    },
  };
}
