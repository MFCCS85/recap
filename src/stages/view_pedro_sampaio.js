// Album World: PEDRO SAMPAIO — "Sequências #1 (Instrumentals)" / "BATE COXA"
// Ranks  #78 SEQUÊNCIA FEITICEIRA (129 s · 133 BPM · first cue 1.42 s)
//        #98 BATE COXA (127 s · 86 BPM · first cue 2.37 s)
//
// Covers 078.jpg (acid lemon field, iridescent chrome CD, black cables) and 098.jpg
// (warm cream, burnt orange, lime-yellow star sticker) are two halves of one palette:
// ACID LEMON + LIME + hot white strobe in a pitch-black room. Nothing soft in here.
//
// Concept — "SUBWOOFER". The stage is the inside of a bass bin the size of a room: a
// real 3D wall of mirror-chrome speaker cones leaning over a low, wide camera, each
// driver punching toward the lens on every kick, strobes hammering white through
// volumetric haze, and the lyric running as a hard LED dot-matrix ticker bolted under
// the wall — plus the same dot-matrix line spilling across the cone faces as light.
//
// Chrome is a MeshPhysicalMaterial fed by kit.addStudioEnv() thin strip panels, so
// every cone is a mirror of the room's lights — never flat grey.
//
// INTERACTION  click = strobe + sub-impact (cones punch in, dust jumps) · drag = orbits
//              the wall a little · hover a cone = it spins up and leans out of the baffle.

import * as THREE from "../lib/three.module.min.js";
import { clamp, makeBeatTracker, seeded } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, makePicker, makeThreeKit } from "./album_kit.js";
import { wireTransport, cleanCues, activeCueIndex } from "./world_kit.js";

const STYLE_ID = "style-view-pedro-subwoofer";
const LEMON = "#F2E93B";
const LIME = "#A6E82C";
const HOT = "#F0591A";
const WHITE = "#FFFFFF";
const F_LED = '"JetBrains Mono", ui-monospace, monospace';
const F_TITLE = '"Syne", "Bricolage Grotesque", sans-serif';
const F_MONO = '"JetBrains Mono", ui-monospace, monospace';

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .ps-world { position:absolute; inset:0; overflow:hidden; background:#04050a;
      color:#F3F6F8; user-select:none; cursor:crosshair; font-family:${F_TITLE}; }
    .ps-gl, .ps-led { position:absolute; inset:0; width:100%; height:100%; display:block; }
    .ps-gl { z-index:1; }
    .ps-led { z-index:4; pointer-events:none; }

    .ps-plate { position:absolute; z-index:7; left:22px; top:20px; padding:9px 13px 10px;
      background:rgba(2,3,6,.82); border-left:3px solid ${LIME}; pointer-events:none; }
    .ps-plate .who { font-family:${F_MONO}; font-size:9px; letter-spacing:.34em;
      text-transform:uppercase; color:${LIME}; }
    .ps-plate .ttl { font-family:${F_TITLE}; font-weight:800; font-size:clamp(17px,2.1vw,27px);
      line-height:.98; letter-spacing:-.015em; text-transform:uppercase; color:#F6F9FA;
      margin-top:4px; max-width:min(46vw,520px); }
    .ps-plate .sub { font-family:${F_MONO}; font-size:9px; letter-spacing:.2em;
      text-transform:uppercase; color:rgba(243,246,248,.5); margin-top:5px; }

    .ps-rank { position:absolute; z-index:7; right:20px; top:20px; text-align:right;
      pointer-events:none; }
    .ps-rank b { display:block; font-family:${F_TITLE}; font-weight:800; font-size:clamp(30px,3.6vw,46px);
      line-height:.86; color:${LEMON}; letter-spacing:-.03em; }
    .ps-rank i { display:block; font-family:${F_MONO}; font-style:normal; font-size:8.5px;
      letter-spacing:.28em; text-transform:uppercase; color:rgba(243,246,248,.55); margin-top:3px; }

    /* club-tech dock: black strip, acid hairlines, mono only */
    .ps-dock { position:absolute; left:0; right:0; bottom:0; height:56px; z-index:9;
      display:flex; align-items:center; gap:14px; padding:0 18px;
      background:#04050a; border-top:1px solid rgba(166,232,44,.42);
      font-family:${F_MONO}; font-size:9px; letter-spacing:.2em; text-transform:uppercase;
      color:rgba(243,246,248,.8); pointer-events:auto; }
    .ps-btn { appearance:none; border:1px solid rgba(243,246,248,.24); background:transparent;
      color:#F3F6F8; font:inherit; letter-spacing:inherit; text-transform:inherit;
      padding:5px 9px; cursor:pointer; }
    .ps-btn:hover { border-color:${LIME}; color:${LIME}; }
    .ps-btn.pri { border-color:${LIME}; background:${LIME}; color:#04050a; font-weight:700; }
    .ps-btn.pri:hover { background:${LEMON}; border-color:${LEMON}; }
    .ps-graph { display:block; width:100%; height:14px; }
    .ps-rail { position:relative; height:4px; cursor:pointer;
      background:repeating-linear-gradient(90deg, rgba(243,246,248,.24) 0 2px, transparent 2px 5px); }
    .ps-rail i { position:absolute; left:0; top:0; height:100%; width:0%;
      background:repeating-linear-gradient(90deg, ${LIME} 0 2px, transparent 2px 5px); }
    .ps-rail u { position:absolute; top:50%; left:0%; width:2px; height:12px; background:${LEMON};
      transform:translate(-50%,-50%); }
    .ps-time { color:rgba(243,246,248,.62); font-variant-numeric:tabular-nums; }
    .ps-vol { -webkit-appearance:none; appearance:none; width:56px; height:3px;
      background:rgba(243,246,248,.28); cursor:pointer; }
    .ps-vol::-webkit-slider-thumb { -webkit-appearance:none; appearance:none; width:6px;
      height:12px; background:${LIME}; }
  `
  );
}

/* ---------------------------------------------------------------- dot matrix */
const dotTiles = new Map();
function dotTile(pitch, radius) {
  const key = `${pitch.toFixed(2)}:${radius.toFixed(2)}`;
  if (dotTiles.has(key)) return dotTiles.get(key);
  const s = Math.max(3, Math.round(pitch));
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, Math.max(0.6, radius), 0, Math.PI * 2);
  ctx.fill();
  dotTiles.set(key, c);
  return c;
}

// Turn a string into a real LED dot-matrix strip (glyph mask ∩ dot lattice).
function makeLedStrip(text, size, color, pitch, weight = 700) {
  const probe = makeLedStrip.probe || (makeLedStrip.probe = document.createElement("canvas").getContext("2d"));
  probe.font = `${weight} ${size}px ${F_LED}`;
  const tw = Math.ceil(probe.measureText(text).width) + pitch * 2;
  const th = Math.ceil(size * 1.5);
  const cv = document.createElement("canvas");
  cv.width = Math.max(4, tw);
  cv.height = Math.max(4, th);
  const c = cv.getContext("2d");
  c.font = `${weight} ${size}px ${F_LED}`;
  c.fillStyle = color;
  c.textBaseline = "middle";
  c.textAlign = "left";
  c.fillText(text, pitch, th / 2 + 1);
  c.globalCompositeOperation = "destination-in";
  const pat = c.createPattern(dotTile(pitch, pitch * 0.34), "repeat");
  if (pat) {
    c.fillStyle = pat;
    c.fillRect(0, 0, cv.width, cv.height);
  }
  c.globalCompositeOperation = "source-over";
  return { cv, w: cv.width, h: cv.height };
}

export async function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "ps-world";
  const glCanvas = document.createElement("canvas");
  glCanvas.className = "ps-gl";
  const ledCanvas = document.createElement("canvas");
  ledCanvas.className = "ps-led";
  root.append(glCanvas, ledCanvas);

  const hasCues = (track.lyrics || []).filter((l) => (l.text || "").trim()).length > 1;
  const cues = hasCues ? cleanCues(track.lyrics || []) : [];
  const plain = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];

  const plate = document.createElement("div");
  plate.className = "ps-plate";
  const ytHref = controls.ytUrl?.(track, song) || "#";
  plate.innerHTML = `
    <div class="who">${song.artist}</div>
    <div class="ttl"></div>
    <div class="sub">${(track.album || song.album || "").toUpperCase()} · ${track.bpm || 120} BPM · ${song.scrobbles}×</div>
  `;
  plate.querySelector(".ttl").textContent = song.title;

  const rank = document.createElement("div");
  rank.className = "ps-rank";
  rank.innerHTML = `<b>${String(song.rank).padStart(2, "0")}</b><i>top 100 / 2026</i>`;

  const dock = document.createElement("div");
  dock.className = "ps-dock";
  dock.innerHTML = `
    <button type="button" class="ps-btn" data-act="close">← wall</button>
    <button type="button" class="ps-btn" data-act="prev">◀◀</button>
    <button type="button" class="ps-btn pri" data-act="play">pause</button>
    <button type="button" class="ps-btn" data-act="next">▶▶</button>
    <span class="ps-time" data-role="time">0:00 / 0:00</span>
    <div style="flex:1;display:flex;flex-direction:column;gap:5px;min-width:90px">
      <div data-role="seek-area" style="cursor:pointer"><canvas class="ps-graph" data-role="graph"></canvas></div>
      <div class="ps-rail" data-role="rail"><i data-role="fill"></i><u data-role="knob"></u></div>
    </div>
    <a href="${ytHref}" target="_blank" rel="noopener" class="ps-btn" style="text-decoration:none">yt ↗</a>
    <button type="button" class="ps-btn" data-act="clock">audio: yt</button>
    <input class="ps-vol" type="range" min="0" max="100" data-role="vol"
      value="${controls.getVolume?.() ?? 80}">
  `;
  root.append(plate, rank, dock);
  world.appendChild(root);

  const transport = wireTransport(dock, controls, { pause: "pause", play: "play", yt: "audio: yt", visual: "audio: visual" });
  const clockBtn = dock.querySelector('[data-act="clock"]');

  let W = Math.max(320, w);
  let H = Math.max(240, h);
  let RATIO = dpr || 1;
  const led = ledCanvas.getContext("2d");

  /* ------------------------------------------------------------------ three */
  const kit = await makeThreeKit({
    container: root,
    canvas: glCanvas,
    antialias: true,
    alpha: false,
    background: "#04050a",
    fov: 66,
    near: 0.1,
    far: 70,
    cameraPosition: [0, -0.62, 7.6],
    exposure: 1.06,
    w: W,
    h: H,
  });
  scope.add(() => {
    try {
      kit.dispose();
    } catch {}
  });

  const { THREE: T, scene, camera } = kit;
  scene.fog = new T.FogExp2(0x04050a, 0.033);

  // studio strip environment: thin bright bands ring the room so chrome has
  // something real to mirror (never flat grey)
  kit.addStudioEnv(["#ffffff", LEMON, "#dfe9ff", WHITE, LIME, "#ffffff"], {
    size: 11,
    height: 0.95,
    dist: 8.6,
    y: 1.6,
    gaps: 6,
    base: "#000000",
    topColor: "#141821",
  });

  const wall = new T.Group();
  wall.position.set(0, 0.35, 0);
  scene.add(wall);

  const chrome = new T.MeshPhysicalMaterial({
    color: 0xf4f8ff,
    metalness: 1,
    roughness: 0.075,
    envMapIntensity: 2.15,
    clearcoat: 0.6,
    clearcoatRoughness: 0.09,
  });
  const chromeDeep = new T.MeshPhysicalMaterial({
    color: 0xd7e2ee,
    metalness: 1,
    roughness: 0.19,
    envMapIntensity: 1.5,
    side: T.DoubleSide,
  });
  const basket = new T.MeshPhysicalMaterial({
    color: 0x15181f,
    metalness: 0.92,
    roughness: 0.42,
    envMapIntensity: 0.8,
  });
  const glowMat = new T.MeshBasicMaterial({ color: new T.Color(LIME), transparent: true, opacity: 0.9 });
  const markerMat = new T.MeshBasicMaterial({ color: new T.Color(LEMON) });

  const drivers = [];
  const pickMeshes = [];

  function buildDriver(R, opt = {}) {
    const g = new T.Group();
    const h = R * 0.72;
    // funnel: wide rim toward the lens, narrowing away — a driver looking at you
    const coneGeo = new T.CylinderGeometry(R, R * 0.3, h, 40, 1, false);
    coneGeo.rotateX(Math.PI / 2);
    coneGeo.translate(0, 0, -h / 2);
    const cone = new T.Mesh(coneGeo, chromeDeep);
    g.add(cone);
    // dust cap domed at the back of the funnel, bulging toward the lens
    const capGeo = new T.SphereGeometry(R * 0.32, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.62);
    capGeo.rotateX(Math.PI / 2);
    const cap = new T.Mesh(capGeo, chrome);
    cap.position.z = -h + R * 0.02;
    cap.scale.set(1, 1, 0.7);
    g.add(cap);
    // front rim + mounting flange
    const rim = new T.Mesh(new T.TorusGeometry(R, R * 0.05, 8, 46), chrome);
    g.add(rim);
    const flange = new T.Mesh(new T.CylinderGeometry(R * 1.12, R * 1.12, R * 0.12, 44, 1, true), basket);
    flange.rotation.x = Math.PI / 2;
    flange.position.z = -R * 0.16;
    g.add(flange);
    // acid marker so the spin reads
    const marker = new T.Mesh(new T.TorusGeometry(R * 0.995, R * 0.022, 6, 12, Math.PI * 0.34), markerMat);
    g.add(marker);
    // lime ring that lights on hover / kick
    const ring = new T.Mesh(
      new T.TorusGeometry(R * 1.19, R * 0.012, 6, 44),
      new T.MeshBasicMaterial({ color: new T.Color(LIME), transparent: true, opacity: 0.16 })
    );
    ring.position.z = -R * 0.06;
    g.add(ring);

    for (const m of [cone, cap, rim, flange, marker, ring]) m.userData.drv = drivers.length;
    pickMeshes.push(cone, cap, rim, flange);

    const d = {
      group: g,
      R,
      z0: opt.z ?? 0,
      y0: opt.y ?? 0,
      x0: opt.x ?? 0,
      punch: 0,
      punchV: 0,
      spin: 0,
      spinV: 0,
      hover: 0,
      ring,
      marker,
      kapow: 0,
    };
    g.position.set(d.x0, d.y0, d.z0);
    wall.add(g);
    drivers.push(d);
    return d;
  }

  // the wall: 5 across, 3 deep — centre column presses closest
  const colsX = [-6.2, -3.25, 0, 3.25, 6.2];
  const rowsY = [0.55, 2.25, 3.95];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      const centre = 2 - Math.abs(c - 2);
      buildDriver(1.16 - r * 0.1, {
        x: colsX[c],
        y: rowsY[r],
        z: -1.1 - r * 0.85 + centre * 0.72,
      });
    }
  }
  // two foreground subs leaning into the lens
  buildDriver(2.05, { x: -5.2, y: -1.5, z: 2.5 });
  buildDriver(2.05, { x: 5.2, y: -1.5, z: 2.5 });

  // floor + back wall slab, so the room has a bottom and a depth
  const floorMat = new T.MeshPhysicalMaterial({
    color: 0x0a0c12,
    metalness: 0.82,
    roughness: 0.36,
    envMapIntensity: 0.55,
  });
  const floor = new T.Mesh(new T.PlaneGeometry(50, 40), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -2.6, -8);
  scene.add(floor);
  const backWall = new T.Mesh(new T.PlaneGeometry(46, 26), new T.MeshStandardMaterial({ color: 0x070910, metalness: 0.4, roughness: 0.85 }));
  backWall.position.set(0, 2, -13);
  scene.add(backWall);

  // lights: hard white key from the lens side, acid wash left, lime wash right
  const key = new T.PointLight(0xffffff, 26, 30, 1.6);
  key.position.set(0, 3.4, 7.5);
  scene.add(key);
  const washL = new T.PointLight(new T.Color(LEMON), 20, 26, 1.8);
  washL.position.set(-6.4, 1.2, 4.6);
  scene.add(washL);
  const washR = new T.PointLight(new T.Color(LIME), 18, 26, 1.8);
  washR.position.set(6.4, 0.8, 4.2);
  scene.add(washR);
  const rim = new T.DirectionalLight(0xdfe9ff, 1.3);
  rim.position.set(1.5, 6, -4);
  scene.add(rim);

  // volumetric haze cones from the truss above
  const beams = [];
  for (let i = 0; i < 3; i++) {
    const bg = new T.ConeGeometry(3.4 - i * 0.5, 15, 22, 1, true);
    const bm = new T.MeshBasicMaterial({
      color: new T.Color(i === 1 ? WHITE : i === 0 ? LEMON : LIME),
      transparent: true,
      opacity: 0.045,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const m = new T.Mesh(bg, bm);
    m.position.set(-4.6 + i * 4.6, 4.2, -2.6 + i * 0.6);
    m.rotation.z = -0.18 + i * 0.18;
    m.rotation.x = 0.22;
    scene.add(m);
    beams.push(m);
  }

  // dust in the air — one instanced cloud, so the strobe has something to hit
  const dustCount = 240;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (seeded(i * 3.1) - 0.5) * 17;
    dustPos[i * 3 + 1] = -2.2 + seeded(i * 7.7) * 8.4;
    dustPos[i * 3 + 2] = -9 + seeded(i * 5.3) * 12;
    dustSeed[i] = seeded(i * 11.3);
  }
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute("position", new T.BufferAttribute(dustPos, 3));
  const dustTex = (() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(236,246,226,.65)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  })();
  const dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({
      size: 0.13,
      map: dustTex,
      transparent: true,
      opacity: 0.4,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: new T.Color(0xdfeccd),
    })
  );
  scene.add(dust);

  scene.add(new T.AmbientLight(0x2a3140, 0.9));

  /* ---------------------------------------------------------------- pointer */
  let px = -1;
  let py = -1;
  let strobe = 0;
  let kickPunch = 0;
  let orbitYaw = 0;
  let orbitPitch = 0;
  let yawGoal = 0;
  let pitchGoal = 0;
  let dragFrom = null;
  let hovered = -1;

  const onChrome = (e) => {
    const tgt = e?.target;
    return Boolean(tgt && tgt.closest && tgt.closest(".ps-dock, .ps-plate"));
  };

  const pointer = makePointer(root, {
    onMove: (st, e) => {
      if (onChrome(e)) {
        px = -1;
        py = -1;
        return;
      }
      px = st.x;
      py = st.y;
      if (dragFrom) {
        yawGoal = clamp(dragFrom.yaw + (st.x - dragFrom.x) * 0.0024, -0.3, 0.3);
        pitchGoal = clamp(dragFrom.pitch + (st.y - dragFrom.y) * 0.0016, -0.16, 0.16);
      }
    },
    onDown: (st, e) => {
      if (onChrome(e)) return;
      dragFrom = { x: st.x, y: st.y, yaw: yawGoal, pitch: pitchGoal };
    },
    onUp: (st, e, moved) => {
      dragFrom = null;
      if (onChrome(e)) return;
      if (moved < 9) {
        strobe = 1;
        kickPunch = 1;
        for (const d of drivers) {
          d.punchV -= 3.4 + Math.random() * 1.6;
          d.kapow = 1;
        }
        for (let i = 0; i < 26; i++) {
          burstDust(st.x, st.y, i);
        }
      }
    },
    onLeave: () => {
      px = -1;
      py = -1;
      dragFrom = null;
      yawGoal = 0;
      pitchGoal = 0;
    },
  });
  scope.add(() => pointer.dispose());

  /* ------------------------------------------------------- dust puff overlay */
  const puffs = [];
  function burstDust(sx, sy, i) {
    puffs.push({
      x: sx + (Math.random() - 0.5) * 90,
      y: sy + (Math.random() - 0.5) * 70,
      vx: (Math.random() - 0.5) * 220,
      vy: -30 - Math.random() * 150,
      r: 2 + Math.random() * 6,
      age: 0,
      life: 0.6 + Math.random() * 0.7,
      seed: i,
    });
  }

  /* --------------------------------------------------------- LED lyric state */
  let curStrip = null;
  let prevStrip = null;
  let lastCueIdx = -2;
  let ledLine = "";
  let ledPrev = "";

  function textFor(i) {
    if (i < 0) return "";
    if (hasCues) return (cues[i]?.text || "").trim();
    return plain[i] || "";
  }

  function buildStrips() {
    const cur = (ledLine || song.title || "").toUpperCase();
    const prev = (ledPrev || "").toUpperCase();
    curStrip = cur ? makeLedStrip(cur, 30, LIME, 4) : null;
    prevStrip = prev ? makeLedStrip(prev, 15, "rgba(166,232,44,.5)", 3) : null;
  }

  function fitStrip() {
    if (!curStrip) return;
    const avail = W - 96;
    if (curStrip.w > avail) {
      // shrink, then marquee if the line is genuinely enormous
      const k = Math.max(0.62, avail / curStrip.w);
      if (k < 0.999) {
        const scaled = makeLedStrip((ledLine || "").toUpperCase(), Math.round(30 * k), LIME, 3.4);
        curStrip = scaled;
      }
    }
  }

  let ledBuiltForW = 0;

  /* ---------------------------------------------------------------- drawing */
  const tracker = makeBeatTracker(4);
  const projV = new T.Vector3();
  const projEdge = new T.Vector3();

  function projectDriver(d) {
    d.group.getWorldPosition(projV);
    projEdge.copy(projV);
    projEdge.x += d.R;
    const a = projV.clone().project(camera);
    const b = projEdge.project(camera);
    if (a.z > 1) return null;
    return {
      x: (a.x * 0.5 + 0.5) * W,
      y: (-a.y * 0.5 + 0.5) * H,
      r: Math.abs(b.x - a.x) * 0.5 * W,
      depth: a.z,
    };
  }

  function paintLed(t, snd, trk) {
    led.setTransform(RATIO, 0, 0, RATIO, 0, 0);
    led.clearRect(0, 0, W, H);

    const boost = clamp(strobe * 0.9 + snd.beatPulse * 0.35 + snd.kick * 0.35, 0, 1);

    // --- dot matrix light spilling across the cone faces -----------------
    if (curStrip) {
      led.save();
      led.globalCompositeOperation = "lighter";
      for (const d of drivers) {
        const p = projectDriver(d);
        if (!p || p.r < 26 || p.depth > 0.9) continue;
        const wS = p.r * 3.2;
        const hS = p.r * 2.2;
        const x0 = p.x - wS * 0.5 + Math.sin(t * 0.7 + d.x0) * 6;
        const y0 = p.y - hS * 0.5;
        const a = clamp((p.r / 260) * (0.5 + boost * 0.7) * (0.6 + d.hover * 0.9), 0, 0.5);
        led.globalAlpha = a;
        led.save();
        led.beginPath();
        led.ellipse(p.x, p.y, p.r * 1.02, p.r * 0.98, 0, 0, Math.PI * 2);
        led.clip();
        led.drawImage(curStrip.cv, x0, y0, wS, hS);
        led.restore();
      }
      led.restore();
      led.globalAlpha = 1;
    }

    // --- the bolted ticker panel under the wall -------------------------
    const barH = Math.round(clamp(H * 0.17, 104, 136));
    const barY = H - 56 - barH;
    led.fillStyle = "#020305";
    led.fillRect(0, barY, W, barH);
    // faint lattice so it reads as a physical panel even where it is dark
    led.fillStyle = "rgba(166,232,44,.055)";
    for (let y = barY + 8; y < H - 56; y += 7) {
      for (let x = 4; x < W; x += 7) led.fillRect(x, y, 2, 2);
    }
    // panel seams + acid hairlines
    led.fillStyle = "rgba(166,232,44,.16)";
    for (let x = 0; x < W; x += 74) led.fillRect(x, barY, 1, barH);
    led.fillStyle = "rgba(242,233,59,.8)";
    led.fillRect(0, barY, W, 2);
    led.fillRect(0, H - 56 - 1, W, 1);

    // previous line, small + dim; current line, big + acid
    if (prevStrip) {
      led.globalAlpha = 0.85;
      led.drawImage(prevStrip.cv, 24, barY + 12, Math.min(prevStrip.w * 0.86, W - 60), prevStrip.h * 0.86);
      led.globalAlpha = 1;
    }
    if (curStrip) {
      const avail = W - 96;
      let ox = 32;
      if (curStrip.w > avail) {
        const span = curStrip.w + 90;
        ox = 32 - (((t * 46) % span));
      }
      led.save();
      led.beginPath();
      led.rect(0, barY + 18, W, barH - 34);
      led.clip();
      // the dots: bright pass + a shadow pass for LED bleed
      led.globalAlpha = 0.34 + boost * 0.2;
      led.drawImage(curStrip.cv, ox + 1.5, barY + barH * 0.42 + 2);
      led.globalAlpha = 1;
      led.drawImage(curStrip.cv, ox, barY + barH * 0.42);
      led.restore();
    } else {
      led.fillStyle = "rgba(166,232,44,.6)";
      led.font = `700 26px ${F_LED}`;
      led.textAlign = "left";
      led.textBaseline = "alphabetic";
      led.fillText("· · ·", 34, barY + barH * 0.62);
    }

    // cue progress as a dotted rail inside the panel
    let p = durSafe(t);
    const railY = H - 56 - 12;
    led.fillStyle = "rgba(166,232,44,.22)";
    for (let x = 0; x < W; x += 6) led.fillRect(x, railY, 3, 2);
    led.fillStyle = LEMON;
    for (let x = 0; x < W * p; x += 6) led.fillRect(x, railY, 3, 2);

    // --- strobe wash (hard white strobe, decays in ~80 ms) --------------
    if (strobe > 0.01) {
      led.save();
      led.globalCompositeOperation = "lighter";
      led.globalAlpha = clamp(strobe * 0.26, 0, 0.3);
      led.fillStyle = WHITE;
      led.fillRect(0, 0, W, H);
      led.restore();
    }

    // --- click dust -----------------------------------------------------
    for (let i = puffs.length - 1; i >= 0; i--) {
      const f = puffs[i];
      f.age += 1 / 60;
      f.x += f.vx * (1 / 60);
      f.y += f.vy * (1 / 60);
      f.vy += 90 * (1 / 60);
      f.vx *= 0.97;
      const a = clamp(1 - f.age / f.life, 0, 1);
      if (a <= 0) {
        puffs.splice(i, 1);
        continue;
      }
      led.save();
      led.globalCompositeOperation = "lighter";
      led.globalAlpha = a * 0.5;
      led.fillStyle = i % 4 === 0 ? LEMON : "#c9d8b8";
      led.beginPath();
      led.arc(f.x, f.y, f.r * (0.6 + a), 0, Math.PI * 2);
      led.fill();
      led.restore();
    }

    // --- sensor readouts -------------------------------------------------
    led.save();
    led.font = `700 8.5px ${F_LED}`;
    led.textAlign = "right";
    led.fillStyle = "rgba(242,233,59,.66)";
    led.fillText(
      `SUB ${String(Math.round(snd.low * 99)).padStart(2, "0")} · KICK ${String(Math.round(snd.kick * 99)).padStart(2, "0")} · HI ${String(Math.round(snd.high * 99)).padStart(2, "0")} · ${track.bpm || 120} BPM`,
      W - 22,
      barY - 10
    );
    led.restore();
    void trk;
  }

  function durSafe(t) {
    const d = controls.duration?.() || track.duration || 180;
    return clamp(t / Math.max(1, d), 0, 1);
  }

  /* ------------------------------------------------------------------ resize */
  function applySize() {
    kit.resize(W, H, RATIO);
    camera.aspect = W / Math.max(1, H);
    camera.updateProjectionMatrix();
    ledCanvas.width = Math.max(1, Math.floor(W * RATIO));
    ledCanvas.height = Math.max(1, Math.floor(H * RATIO));
    led.setTransform(RATIO, 0, 0, RATIO, 0, 0);
    if (ledBuiltForW !== Math.round(W)) {
      ledBuiltForW = Math.round(W);
      buildStrips();
      fitStrip();
    }
  }
  applySize();

  /* -------------------------------------------------------------------- draw */
  return {
    onClockStatus(_label, isYt) {
      if (clockBtn) clockBtn.textContent = isYt ? "audio: yt" : "audio: visual";
    },
    resize(nw, nh, ndpr) {
      W = Math.max(320, nw);
      H = Math.max(240, nh);
      RATIO = ndpr || RATIO;
      applySize();
    },
    draw(dt, t, snd, dur) {
      clockT = t;
      pointer.update(dt);
      const trk = tracker.step(dt, t, snd);

      // ---- lyric index -------------------------------------------------
      const idx = hasCues ? activeCueIndex(cues, t) : plain.length ? Math.min(plain.length - 1, Math.floor((t / Math.max(1, track.duration || 180)) * plain.length)) : -1;
      if (idx !== lastCueIdx) {
        lastCueIdx = idx;
        ledPrev = ledLine;
        ledLine = textFor(idx);
        if (!ledLine && idx < 0) ledLine = "";
        buildStrips();
        fitStrip();
      }

      // ---- strobe + driver knock ---------------------------------------
      if (trk.kickHit) {
        strobe = Math.max(strobe, 0.55 + snd.kick * 0.45);
        kickPunch = 1;
        for (const d of drivers) d.punchV -= 1.9 + snd.low * 2.6;
      }
      strobe *= Math.exp(-dt * 11);
      kickPunch *= Math.exp(-dt * 6);

      // ---- hover pick ---------------------------------------------------
      const hit = picker.pick(pickMeshes);
      hovered = hit ? hit.object.userData.drv ?? -1 : -1;
      for (let i = 0; i < drivers.length; i++) {
        const d = drivers[i];
        const target = i === hovered ? 1 : 0;
        d.hover += (target - d.hover) * clamp(dt * 7, 0, 1);
        // spring: the cone punches toward the lens and settles
        d.punchV += (-33 * d.punch - 7.4 * d.punchV) * dt;
        d.punch = clamp(d.punch + d.punchV * dt, -0.34, 0.42);
        d.group.position.z = d.z0 + d.punch * (0.6 + d.R * 0.35) + d.hover * d.R * 0.16;
        // spin-up on hover
        d.spinV += (d.hover * 11 - d.spinV * 1.9) * dt;
        d.spin += d.spinV * dt;
        d.group.rotation.z = d.spin;
        d.kapow *= Math.exp(-dt * 4.4);
        d.ring.material.opacity = clamp(0.1 + d.hover * 0.75 + d.kapow * 0.6 + snd.kick * 0.22, 0, 1);
        d.marker.scale.setScalar(1 + d.hover * 0.06 + d.kapow * 0.2);
        d.group.rotation.x = d.hover * -0.16;
        d.group.rotation.y = d.hover * 0.1;
      }

      // ---- wall orbit (drag), returns home on leave --------------------
      const k = 1 - Math.exp(-dt * 5.2);
      orbitYaw += (yawGoal - orbitYaw) * k;
      orbitPitch += (pitchGoal - orbitPitch) * k;
      const idleYaw = Math.sin(t * 0.19) * 0.045;
      const idlePitch = Math.cos(t * 0.15) * 0.016;
      wall.rotation.y = orbitYaw + idleYaw;
      wall.rotation.x = orbitPitch + idlePitch - kickPunch * 0.01;
      // the whole bin breathes forward on the low end
      wall.position.z = 0.35 * 0 - snd.low * 0.22 - kickPunch * 0.12;

      // ---- camera: low and wide, leaning up at the wall ---------------
      const sway = Math.sin(t * 0.23) * 0.16 + orbitYaw * 0.5;
      camera.position.set(sway, -0.62 + Math.cos(t * 0.27) * 0.09, 7.6 - Math.abs(orbitYaw) * 0.6);
      camera.lookAt(orbitYaw * 1.6, 2.05 + orbitPitch * 1.2, -3.2);

      // ---- lights react to the strobe ---------------------------------
      key.intensity = 22 + strobe * 34 + snd.high * 8;
      washL.intensity = 14 + snd.low * 18 + strobe * 9;
      washR.intensity = 12 + snd.mid * 16 + strobe * 7;
      for (let i = 0; i < beams.length; i++) {
        const b = beams[i];
        b.material.opacity = 0.03 + (i === 1 ? strobe * 0.1 : 0.02) + snd.high * 0.03;
        b.rotation.z = -0.18 + i * 0.18 + Math.sin(t * 0.4 + i) * 0.05;
      }
      // dust drifts + only shows when the strobe hits it
      const pos = dust.geometry.getAttribute("position");
      for (let i = 0; i < dustCount; i++) {
        const s = dustSeed[i];
        pos.array[i * 3 + 1] += (0.06 + s * 0.22) * dt;
        if (pos.array[i * 3 + 1] > 6.4) pos.array[i * 3 + 1] = -2.4;
        pos.array[i * 3] += Math.sin(t * 0.5 + s * 9) * dt * 0.1;
      }
      pos.needsUpdate = true;
      dust.material.opacity = clamp(0.12 + strobe * 0.75 + snd.high * 0.2, 0, 0.95);
      dust.material.size = 0.1 + strobe * 0.09;

      kit.render();
      paintLed(t, snd, trk);

      transport.update(track, t, dur, {
        fillPlayed: "rgba(166,232,44,.32)",
        strokePlayed: LIME,
        fillUnplayed: "rgba(243,246,248,.06)",
        strokeUnplayed: "rgba(243,246,248,.3)",
        lineWidth: 1.2,
      });
      void clockT;
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
