// Album World: ILLIT — "NOT CUTE ANYMORE" · #35 "NOT CUTE ANYMORE" (131 s, 100 BPM)
//
// Concept: CANDY LAB.
// The sleeve is a high-key packaging study, not a portrait: pale mint paper, a
// black vertical spine strip with a barcode, and a cluster of glossy hair
// hardware in lilac / mint / butter / sky. So this world is the inside of that
// package — a porcelain beauty studio whose turntable carries four oversized
// glossy props (lipstick, heart, bow, pearl) under a soft beauty dish.
// The turntable is a lyric instrument: when a line names something the props
// know (makeup, hair clip, shell, matcha cream…) the disc turns so that prop
// faces the camera and lifts into the key light.
// Type is lacquered printed packaging: heavy rounded grotesque, dark teal ink
// with a printed sheen that sweeps across the line as it lands.
//
// Interaction: drag spins the turntable (inertia, then it settles back on the
// line's prop) · hover makes a prop glimmer and tilt toward the camera ·
// click gives a soft pop with a gloss flare.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import {
  injectStyle,
  makeScope,
  makePointer,
  makeThreeKit,
  mountLyrics,
  mountTransport,
  fitCanvas,
  drawGrain,
} from "./album_kit.js";

const STYLE_ID = "style-view-illit";

// Palette lifted straight off assets/covers/035.jpg
const P = {
  porcelain: "#F1F8F4",
  porcelainHi: "#FCFEFC",
  porcelainLo: "#DDEBE3",
  ink: "#22332F",
  inkDeep: "#101C19",
  lilac: "#BFA3E4",
  lilacDeep: "#8B6FC2",
  mint: "#C4E6D4",
  butter: "#EBDCB4",
  sky: "#7FAFD8",
  rose: "#E58FA8",
  black: "#14171A",
};

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .illit-world { position:absolute; inset:0; overflow:hidden; background:${P.porcelain};
      font-family:"Bricolage Grotesque","Plus Jakarta Sans",system-ui,sans-serif;
      color:${P.ink}; user-select:none; cursor:grab; }
    .illit-world.dragging { cursor:grabbing; }
    .illit-cv { position:absolute; inset:0; width:100%; height:100%; display:block; pointer-events:none; }
    .illit-bg { z-index:1; }
    .illit-glwrap { position:absolute; z-index:2; pointer-events:none; }
    .illit-gl { width:100%; height:100%; display:block; }
    .illit-fx { z-index:3; }

    /* the sleeve's spine: pale printed edge with vertical black type + barcode */
    .illit-spine { position:absolute; z-index:7; left:0; top:0; bottom:0; width:47px;
      background:linear-gradient(180deg, ${P.porcelainHi} 0%, #F6FBF8 62%, ${P.porcelainLo} 100%);
      border-right:1px solid rgba(34,51,47,.16); display:flex; flex-direction:column;
      align-items:center; justify-content:space-between; padding:15px 0 13px;
      box-shadow:1px 0 0 rgba(255,255,255,.9); pointer-events:none; }
    .illit-spine .v { writing-mode:vertical-rl; font-family:"JetBrains Mono",monospace;
      font-size:8px; letter-spacing:.34em; text-transform:uppercase; color:${P.ink}; opacity:.86; }
    .illit-spine .v.up { transform:rotate(180deg); }
    .illit-spine .barcode { width:27px; height:104px; display:block; }

    /* head: glossy rank sticker + printed title block */
    .illit-head { position:absolute; z-index:8; left:78px; top:24px; display:flex; gap:16px;
      align-items:center; pointer-events:none; }
    .illit-sticker { width:58px; height:58px; border-radius:50%; position:relative;
      background:radial-gradient(circle at 32% 24%, #FFFFFF 0%, ${P.porcelain} 46%, ${P.lilac} 78%, ${P.lilacDeep} 100%);
      box-shadow:0 6px 15px rgba(34,51,47,.16), inset 0 -3px 7px rgba(139,111,194,.36),
        inset 0 3px 6px rgba(255,255,255,.9); display:grid; place-items:center; flex:0 0 auto; }
    .illit-sticker b { font-family:"Bricolage Grotesque",sans-serif; font-weight:800; font-size:23px;
      line-height:1; letter-spacing:-0.02em; color:${P.ink};
      text-shadow:0 1px 0 rgba(255,255,255,.85), 0 -1px 0 rgba(34,51,47,.28); }
    .illit-sticker i { position:absolute; inset:5px; border-radius:50%;
      background:linear-gradient(150deg, rgba(255,255,255,.85) 0%, rgba(255,255,255,0) 46%); }
    .illit-meta .ttl { font-family:"Bricolage Grotesque",sans-serif; font-weight:800;
      font-size:clamp(19px,2.1vw,27px); line-height:.98; letter-spacing:-0.022em;
      text-transform:uppercase; color:${P.ink}; }
    .illit-meta .sub { margin-top:5px; font-family:"JetBrains Mono",monospace; font-size:9px;
      letter-spacing:.2em; text-transform:uppercase; color:rgba(34,51,47,.56); }
    .illit-meta .chip { display:inline-block; margin-top:7px; padding:2px 8px 3px;
      border-radius:99px; background:${P.lilac}; color:#fff; font-family:"JetBrains Mono",monospace;
      font-size:8px; letter-spacing:.2em; text-transform:uppercase;
      box-shadow:inset 0 1px 0 rgba(255,255,255,.6), 0 2px 5px rgba(139,111,194,.3); }

    /* lacquered lyric panel */
    .illit-lyr { position:absolute; z-index:8; pointer-events:none; }
    .illit-lyr .ak-lyrics { text-align:left; }
    .illit-lyr .ak-line { pointer-events:auto; cursor:pointer; }
    .illit-lyr .ak-cur {
      font-family:"Bricolage Grotesque","Plus Jakarta Sans","Malgun Gothic",system-ui,sans-serif;
      font-weight:800; font-size:var(--ak-size); line-height:1.03; letter-spacing:-0.018em;
      color:${P.inkDeep};
      background-image:linear-gradient(97deg, ${P.inkDeep} 0%, ${P.ink} 22%, #4E7A70 38%,
        #8FBDB0 47%, #3B625A 56%, ${P.ink} 70%, ${P.inkDeep} 100%);
      background-size:250% 100%; background-position:12% 0;
      -webkit-background-clip:text; background-clip:text;
      -webkit-text-fill-color:transparent; color:transparent;
      text-shadow:none; }
    .illit-lyr .is-in .ak-cur { animation:illitSheen .95s cubic-bezier(.22,.9,.2,1) both; }
    .illit-lyr .ak-prev, .illit-lyr .ak-next {
      font-family:"Bricolage Grotesque","Plus Jakarta Sans","Malgun Gothic",sans-serif;
      font-weight:600; font-size:calc(var(--ak-size) * .52); line-height:1.2;
      color:rgba(34,51,47,.3); text-transform:none; }
    .illit-lyr .ak-next { color:rgba(34,51,47,.2); }
    .illit-lyr .ak-progress { display:none; }
    @keyframes illitSheen {
      0% { background-position:186% 0; }
      100% { background-position:12% 0; }
    }

    .illit-hint { position:absolute; z-index:9; left:78px; font-family:"JetBrains Mono",monospace;
      font-size:8.5px; letter-spacing:.2em; text-transform:uppercase;
      color:rgba(34,51,47,.42); pointer-events:none; }
    .illit-badge { position:absolute; z-index:9; right:20px; top:22px; text-align:right;
      font-family:"JetBrains Mono",monospace; font-size:8px; letter-spacing:.22em;
      text-transform:uppercase; color:rgba(34,51,47,.42); pointer-events:none; line-height:1.9; }

    /* transport: a porcelain box-bottom */
    .illit-world .ak-dock-bar { border-radius:4px !important; }
    .illit-world .ak-btn { font-family:"JetBrains Mono",monospace !important; font-size:9px !important;
      letter-spacing:.2em !important; color:${P.ink} !important; }
    .illit-world .ak-btn:hover { color:${P.lilacDeep} !important; }
    .illit-world .ak-time { letter-spacing:.12em; color:rgba(34,51,47,.6) !important; }
    @media (max-width: 980px) {
      .illit-head { left:62px; top:18px; gap:11px; }
      .illit-spine { width:34px; }
      .illit-spine .v { font-size:7px; }
      .illit-spine .barcode { width:20px; height:76px; }
    }
  `
  );
}

/* --------------------------------------------------------------- props */

// A cylinder whose top cap has been sheared into a lipstick's slant.
function slantedTip(T, r, h, slant) {
  const g = new T.CylinderGeometry(r, r, h, 30, 1, false);
  const pos = g.attributes.position;
  const yTop = h / 2 - 1e-4;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) >= yTop) pos.setY(i, pos.getY(i) + pos.getX(i) * slant);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

function heartGeo(T, scale = 0.5) {
  const s = new T.Shape();
  s.moveTo(0, 0.5);
  s.bezierCurveTo(0.1, 0.95, 0.95, 0.8, 0.7, 0.1);
  s.bezierCurveTo(0.55, -0.28, 0.16, -0.6, 0, -0.82);
  s.bezierCurveTo(-0.16, -0.6, -0.55, -0.28, -0.7, 0.1);
  s.bezierCurveTo(-0.95, 0.8, -0.1, 0.95, 0, 0.5);
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.3,
    bevelEnabled: true,
    bevelSize: 0.09,
    bevelThickness: 0.09,
    bevelSegments: 5,
    curveSegments: 26,
  });
  g.center();
  g.scale(scale, scale, scale);
  return g;
}

const PROP_DEFS = [
  {
    key: "lipstick",
    label: "lipstick",
    match: /makeup|lip|coke|cherry|suede|rock/i,
    build(T, mat) {
      const g = new T.Group();
      const caseMat = mat(P.butter, { metalness: 1, roughness: 0.24, clearcoat: 0.6, env: 1.4 });
      const bulletMat = mat(P.rose, { roughness: 0.08, clearcoat: 1, env: 1.2 });
      const body = new T.Mesh(new T.CylinderGeometry(0.3, 0.31, 0.56, 30), caseMat);
      body.position.y = 0.28;
      g.add(body);
      const collar = new T.Mesh(new T.TorusGeometry(0.3, 0.035, 12, 40), caseMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.57;
      g.add(collar);
      const bullet = new T.Mesh(slantedTip(T, 0.255, 0.68, 1.05), bulletMat);
      bullet.position.y = 0.9;
      bullet.rotation.y = -0.5;
      g.add(bullet);
      const capRing = new T.Mesh(new T.TorusGeometry(0.315, 0.018, 8, 40), mat(P.lilac, { roughness: 0.14 }));
      capRing.rotation.x = Math.PI / 2;
      capRing.position.y = 0.06;
      g.add(capRing);
      return g;
    },
  },
  {
    key: "heart",
    label: "heart",
    match: /cute|love|heart|좋아|외계인|정답|느슨한/i,
    build(T, mat) {
      const g = new T.Group();
      const h = new T.Mesh(heartGeo(T, 0.52), mat("#E88BA8", { roughness: 0.05, clearcoat: 1, env: 1.3 }));
      h.position.y = 0.62;
      h.rotation.set(-0.12, 0.34, 0.1);
      g.add(h);
      // a little chrome pin so the heart reads as a hair charm, not a valentine
      const pin = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.34, 10), mat("#D9DEE0", { metalness: 1, roughness: 0.18 }));
      pin.position.set(0.02, 1.02, 0.02);
      pin.rotation.z = 0.5;
      g.add(pin);
      const bead = new T.Mesh(new T.SphereGeometry(0.055, 16, 12), mat(P.lilacDeep, { roughness: 0.06, iridescence: 0.6 }));
      bead.position.set(0.11, 1.16, 0.02);
      g.add(bead);
      return g;
    },
  },
  {
    key: "bow",
    label: "bow",
    match: /bag|mirror|keyring|hair|vinyl|동화|가방|자장가|새/i,
    build(T, mat) {
      const g = new T.Group();
      const m = mat(P.lilac, { roughness: 0.1, clearcoat: 1, env: 1.25 });
      const mDeep = mat(P.lilacDeep, { roughness: 0.12, clearcoat: 1 });
      for (const s of [-1, 1]) {
        const loop = new T.Mesh(new T.SphereGeometry(1, 22, 16), m);
        loop.scale.set(0.34, 0.23, 0.15);
        loop.position.set(s * 0.32, 0.72, 0);
        loop.rotation.z = s * 0.42;
        g.add(loop);
        const tail = new T.Mesh(new T.BoxGeometry(0.15, 0.5, 0.07), mDeep);
        tail.position.set(s * 0.16, 0.4, -0.02);
        tail.rotation.z = s * 0.3;
        g.add(tail);
      }
      const knot = new T.Mesh(new T.SphereGeometry(0.16, 20, 14), mDeep);
      knot.position.y = 0.74;
      g.add(knot);
      const shine = new T.Mesh(new T.SphereGeometry(0.05, 12, 10), mat("#FFFFFF", { roughness: 0.1 }));
      shine.position.set(-0.1, 0.82, 0.13);
      g.add(shine);
      return g;
    },
  },
  {
    key: "pearl",
    label: "pearl",
    match: /matcha|kong|shy|공포|해파리|jelly|콩국수|밤|oh/i,
    build(T, mat) {
      const g = new T.Group();
      const cushion = new T.Mesh(
        new T.CylinderGeometry(0.52, 0.56, 0.16, 40),
        mat(P.mint, { roughness: 0.72, clearcoat: 0.2, env: 0.7 })
      );
      cushion.position.y = 0.08;
      g.add(cushion);
      const rim = new T.Mesh(new T.TorusGeometry(0.53, 0.045, 10, 48), mat("#FFFFFF", { roughness: 0.55 }));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.17;
      g.add(rim);
      const pearl = new T.Mesh(
        new T.SphereGeometry(0.36, 40, 30),
        mat("#F7F4EC", {
          roughness: 0.24,
          clearcoat: 0.9,
          clearcoatRoughness: 0.12,
          iridescence: 1,
          iridescenceIOR: 1.6,
          thickness: [260, 720],
          env: 1.5,
        })
      );
      pearl.position.y = 0.52;
      g.add(pearl);
      return g;
    },
  },
];

/* --------------------------------------------------------------- world */

export function mount({ world, track, song, controls, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "illit-world";

  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "illit-cv illit-bg";
  const glWrap = document.createElement("div");
  glWrap.className = "illit-glwrap";
  const glCanvas = document.createElement("canvas");
  glCanvas.className = "illit-gl";
  glWrap.appendChild(glCanvas);
  const fxCv = document.createElement("canvas");
  fxCv.className = "illit-cv illit-fx";

  const spine = document.createElement("div");
  spine.className = "illit-spine";
  spine.innerHTML = `
    <span class="v">ILLIT</span>
    <canvas class="barcode" width="54" height="208"></canvas>
    <span class="v up">not cute anymore</span>
  `;

  const head = document.createElement("div");
  head.className = "illit-head";
  head.innerHTML = `
    <div class="illit-sticker"><i></i><b>${String(song.rank).padStart(2, "0")}</b></div>
    <div class="illit-meta">
      <div class="ttl"></div>
      <div class="sub"></div>
      <div class="chip">candy lab</div>
    </div>
  `;
  head.querySelector(".ttl").textContent = song.title;
  head.querySelector(".sub").textContent =
    `${song.artist} · ${track.bpm || 100} bpm · ${song.scrobbles}× · ${Math.floor((track.duration || 131) / 60)}:${String(
      Math.round((track.duration || 131) % 60)
    ).padStart(2, "0")}`;

  const lyrCol = document.createElement("div");
  lyrCol.className = "illit-lyr";

  const hint = document.createElement("div");
  hint.className = "illit-hint";
  hint.textContent = "drag the turntable · hover a prop · click to pop";

  const badge = document.createElement("div");
  badge.className = "illit-badge";
  badge.innerHTML = `seoul · 2026<br>sleeve no. 035`;

  root.append(bgCanvas, glWrap, fxCv, spine, head, lyrCol, badge, hint);
  world.appendChild(root);

  /* barcode on the spine — printed, not decorative filler: same odd bar rhythm */
  (function drawBarcode() {
    const c = spine.querySelector(".barcode");
    const cx = c.getContext("2d");
    cx.setTransform(2, 0, 0, 2, 0, 0);
    cx.fillStyle = P.ink;
    let x = 1;
    for (let i = 0; i < 26 && x < 26; i++) {
      const bw = seeded(i * 3.1) > 0.62 ? 2 : 1;
      cx.fillRect(x, 3, bw, 98);
      x += bw + (seeded(i * 7.7) > 0.5 ? 1.4 : 2.4);
    }
    cx.fillRect(1, 104, 22, 1);
    cx.font = '6px "JetBrains Mono", monospace';
    cx.fillText("8809 0351", 1, 113);
  })();

  /* ------------------------------------------------------------- lyrics */
  const lyric = mountLyrics(lyrCol, track, controls, {
    style: "stack",
    align: "left",
    size: "clamp(23px, 2.9vw, 38px)",
    ink: P.inkDeep,
    dim: "rgba(34,51,47,.34)",
    accent: P.lilacDeep,
  });
  scope.add(() => lyric.dispose?.());

  // make the printed lines seekable (stack style has no built-in cue clicks)
  const cues = (() => {
    const out = [];
    for (const c of track.lyrics || []) {
      const text = (c.text || "").trim();
      if (!text) continue;
      if (out.length && Math.abs(out[out.length - 1].t - c.t) < 0.3) continue;
      out.push({ t: c.t, text });
    }
    return out;
  })();
  const cueAt = (t) => {
    let idx = -1;
    for (let i = 0; i < cues.length; i++) if (cues[i].t <= t + 0.12) idx = i;
    return idx;
  };
  lyrCol.addEventListener("click", () => {
    const idx = cueAt(nowT);
    if (idx >= 0) controls.seek?.(cues[idx].t + 0.02);
  });

  const transport = mountTransport({
    root,
    controls,
    track,
    song,
    variant: "bar",
    theme: {
      ink: P.ink,
      dim: "rgba(34,51,47,.52)",
      accent: P.lilacDeep,
      accent2: P.mint,
      bg: "rgba(250,254,252,.84)",
      border: "rgba(34,51,47,.14)",
      font: '"JetBrains Mono", ui-monospace, monospace',
    },
  });
  scope.add(() => transport.dispose());

  /* --------------------------------------------------------------- state */
  let width = w;
  let height = h;
  let ratio = dpr || 1;
  let glRect = { x: 0, y: 0, w: 1, h: 1 };
  let nowT = 0;

  const bgCtx = bgCanvas.getContext("2d");
  const fxCtx = fxCv.getContext("2d");

  let kit = null;
  let THREE = null;
  let disc = null;
  let pin = null;
  let props = [];
  let propMeshes = [];
  let ray = null;
  const ndc = { x: 0, y: 0 };

  let spin = 0;
  let spinVel = 0;
  let spinGoal = 0;
  let lastPX = 0;
  let dragging = false;
  let heroKey = null;
  let hoverKey = null;
  let discTop = 0.16;

  const flares = []; // 2D gloss pops

  const pointer = makePointer(root, {
    onDown(st) {
      dragging = true;
      lastPX = st.x;
      root.classList.add("dragging");
    },
    onUp(st, e, moved) {
      dragging = false;
      root.classList.remove("dragging");
      if (moved < 7) popAtPointer();
    },
    onLeave() {
      dragging = false;
      hoverKey = null;
      root.classList.remove("dragging");
    },
  });
  scope.add(() => pointer.dispose());

  function proj(v3) {
    if (!kit) return null;
    const v = v3.clone().project(kit.camera);
    if (!Number.isFinite(v.x) || !Number.isFinite(v.y)) return null;
    return {
      x: glRect.x + (v.x * 0.5 + 0.5) * glRect.w,
      y: glRect.y + (-v.y * 0.5 + 0.5) * glRect.h,
    };
  }

  let tmpV = null;
  const scratch = { v: null };
  function projXYZ(x, y, z) {
    if (!kit || !scratch.v) return null;
    scratch.v.set(x, y, z);
    return proj(scratch.v);
  }
  function popAtPointer() {
    if (!kit) return;
    const p = pickProp();
    const obj = p || (props.find((q) => q.userData.key === heroKey) ?? props[0]);
    if (!obj) return;
    obj.userData.pop = 1;
    if (tmpV) {
      obj.getWorldPosition(tmpV);
      const s = proj(tmpV);
      if (s) sparks(s.x, s.y, p ? P.lilacDeep : P.sky);
    }
  }

  function sparks(x, y, color) {
    flares.push({ x, y, age: 0, life: 0.85, color, seed: Math.random() * 10 });
  }

  function pickProp() {
    if (!kit || !pointer.state.inside) return null;
    const px = pointer.state.x;
    const py = pointer.state.y;
    if (px < glRect.x || py < glRect.y || px > glRect.x + glRect.w || py > glRect.y + glRect.h) return null;
    ndc.x = ((px - glRect.x) / glRect.w) * 2 - 1;
    ndc.y = -(((py - glRect.y) / glRect.h) * 2 - 1);
    ray.setFromCamera(ndc, kit.camera);
    const hits = ray.intersectObjects(propMeshes, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !o.userData.prop) o = o.parent;
    return o || null;
  }

  /* --------------------------------------------------------------- three */
  let flareTex = null;

  function makeFlareTexture(T) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 40);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.22, "rgba(255,255,255,.62)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    for (const a of [0, Math.PI / 2]) {
      x.save();
      x.translate(64, 64);
      x.rotate(a);
      const lg = x.createLinearGradient(-58, 0, 58, 0);
      lg.addColorStop(0, "rgba(255,255,255,0)");
      lg.addColorStop(0.5, "rgba(255,255,255,.9)");
      lg.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = lg;
      x.fillRect(-58, -1.6, 116, 3.2);
      x.restore();
    }
    return new T.CanvasTexture(c);
  }

  async function initGl() {
    kit = await makeThreeKit({
      container: glWrap,
      canvas: glCanvas,
      alpha: true,
      antialias: true,
      fov: 33,
      near: 0.1,
      far: 40,
      w: Math.max(1, Math.round(glRect.w)),
      h: Math.max(1, Math.round(glRect.h)),
      toneMapping: undefined,
      exposure: 1.02,
      cameraPosition: [0, 2.72, 4.95],
    });
    THREE = kit.THREE;
    kit.camera.lookAt(0, 0.62, 0);
    kit.renderer.setClearAlpha(0);
    tmpV = new THREE.Vector3();
    scratch.v = new THREE.Vector3();
    ray = kit.raycaster();

    // soft beauty-dish studio env: bright porcelain panels, a cool mint bounce,
    // one lilac flag and one butter reflector. High key, no black void.
    kit.addStudioEnv(["#FFFFFF", "#D8C4F0", "#EAF7EF", "#F7E7BE", "#BFE0F5"], {
      base: "#CFE5DC",
      dist: 8.5,
      size: 9,
      height: 3.4,
      y: 0.9,
      topColor: "#FFFFFF",
    });

    kit.scene.add(new THREE.HemisphereLight(new THREE.Color("#FFFFFF"), new THREE.Color(P.mint), 1.25));
    const key = new THREE.DirectionalLight(new THREE.Color("#FFF8EC"), 2.1);
    key.position.set(-2.6, 5.2, 4.6);
    kit.scene.add(key);
    const rim = new THREE.DirectionalLight(new THREE.Color(P.lilac), 1.1);
    rim.position.set(4.2, 2.0, -4.0);
    kit.scene.add(rim);
    const fill = new THREE.PointLight(new THREE.Color(P.sky), 1.4, 16, 1.6);
    fill.position.set(3.6, 1.4, 3.2);
    kit.scene.add(fill);

    const mat = (color, o = {}) =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),
        roughness: o.roughness ?? 0.14,
        metalness: o.metalness ?? 0,
        clearcoat: o.clearcoat ?? 0.85,
        clearcoatRoughness: o.clearcoatRoughness ?? 0.08,
        envMapIntensity: o.env ?? 1.1,
        iridescence: o.iridescence ?? 0,
        iridescenceIOR: o.iridescenceIOR ?? 1.35,
        iridescenceThicknessRange: o.thickness ?? [180, 620],
      });

    discTop = 0.17;

    // ---- the turntable: a porcelain lazy-susan with a printed top
    disc = new THREE.Group();
    disc.position.y = 0;
    kit.scene.add(disc);

    const plateTex = (() => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const x = c.getContext("2d");
      x.fillStyle = P.porcelainHi;
      x.fillRect(0, 0, 512, 512);
      const rings = [
        [0.94, 3, "rgba(34,51,47,.14)"],
        [0.86, 1.4, "rgba(34,51,47,.1)"],
        [0.62, 1.2, "rgba(34,51,47,.09)"],
        [0.34, 5, "rgba(191,163,228,.5)"],
        [0.2, 2, "rgba(34,51,47,.1)"],
      ];
      for (const [r, lw, col] of rings) {
        x.strokeStyle = col;
        x.lineWidth = lw;
        x.beginPath();
        x.arc(256, 256, 256 * r, 0, Math.PI * 2);
        x.stroke();
      }
      // printed microtype arc, like the packaging fine print
      x.fillStyle = "rgba(34,51,47,.42)";
      x.font = '11px "JetBrains Mono", monospace';
      const label = "NOT CUTE ANYMORE · ILLIT · CANDY LAB · 035 · ";
      for (let i = 0; i < label.length; i++) {
        const a = (i / label.length) * Math.PI * 1.55 - Math.PI / 2 - 0.3;
        x.save();
        x.translate(256 + Math.cos(a) * 178, 256 + Math.sin(a) * 178);
        x.rotate(a + Math.PI / 2);
        x.fillText(label[i], -3, 0);
        x.restore();
      }
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        x.fillStyle = i % 3 === 0 ? P.lilac : "rgba(34,51,47,.22)";
        x.beginPath();
        x.arc(256 + Math.cos(a) * 224, 256 + Math.sin(a) * 224, i % 3 === 0 ? 4 : 2, 0, Math.PI * 2);
        x.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    })();

    const plateMat = [
      mat(P.porcelain, { roughness: 0.1, clearcoat: 1 }),
      new THREE.MeshPhysicalMaterial({
        map: plateTex,
        roughness: 0.16,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1,
      }),
      mat(P.porcelainLo, { roughness: 0.3 }),
    ];
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.5, 0.17, 72), plateMat);
    plate.position.y = discTop - 0.085;
    disc.add(plate);

    const skirt = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.052, 14, 96),
      mat(P.lilac, { roughness: 0.08, clearcoat: 1, env: 1.3 })
    );
    skirt.rotation.x = Math.PI / 2;
    skirt.position.y = discTop - 0.005;
    disc.add(skirt);

    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.16, 0.14, 56),
      mat(P.porcelainLo, { roughness: 0.34, clearcoat: 0.4 })
    );
    foot.position.y = -0.075;
    disc.add(foot);

    const pinMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.13, 0.34, 28),
      mat(P.sky, { metalness: 0.9, roughness: 0.2, clearcoat: 0.7, env: 1.5 })
    );
    pinMesh.position.y = discTop + 0.16;
    disc.add(pinMesh);
    const pinCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 26, 18),
      mat("#FFFFFF", { metalness: 0.9, roughness: 0.12, env: 1.6 })
    );
    pinCap.position.y = discTop + 0.35;
    disc.add(pinCap);
    pin = pinCap;

    // sugar sprinkles scattered on the plate (one instanced draw call)
    const sprinkleGeo = new THREE.CapsuleGeometry(0.022, 0.075, 4, 8);
    const sprinkleMat = mat("#FFFFFF", { roughness: 0.24, clearcoat: 0.8 });
    const sprinkles = new THREE.InstancedMesh(sprinkleGeo, sprinkleMat, 26);
    const dummy = new THREE.Object3D();
    const sprinkleCols = [P.lilac, P.mint, P.rose, P.butter, P.sky];
    sprinkles.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(26 * 3), 3);
    for (let i = 0; i < 26; i++) {
      const a = seeded(i * 5.7) * Math.PI * 2;
      const r = 0.5 + seeded(i * 3.3) * 0.92;
      dummy.position.set(Math.cos(a) * r, discTop + 0.024, Math.sin(a) * r);
      dummy.rotation.set(Math.PI / 2, seeded(i * 2.1) * 6.28, seeded(i * 9.1) * 3.14);
      dummy.updateMatrix();
      sprinkles.setMatrixAt(i, dummy.matrix);
      const col = new THREE.Color(sprinkleCols[i % sprinkleCols.length]);
      sprinkles.setColorAt(i, col);
    }
    sprinkleMat.vertexColors = false;
    sprinkles.instanceColor.needsUpdate = true;
    disc.add(sprinkles);

    // ---- the four props
    flareTex = makeFlareTexture(THREE);
    props = PROP_DEFS.map((def, i) => {
      const g = def.build(THREE, mat);
      const a = (i / PROP_DEFS.length) * Math.PI * 2 + Math.PI / 4;
      g.position.set(Math.cos(a) * 1.06, discTop, Math.sin(a) * 1.06);
      const holder = new THREE.Group();
      holder.add(g);
      holder.rotation.y = Math.PI / 2 - a;
      holder.userData.prop = true;
      holder.userData.key = def.key;
      holder.userData.baseAngle = a;
      holder.userData.lift = 0;
      holder.userData.pop = 0;
      holder.userData.hover = 0;
      holder.userData.spin = seeded(i * 4.4) * 6.28;
      g.userData.prop = true;
      g.userData.key = def.key;
      disc.add(holder);

      const flare = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: flareTex,
          color: new THREE.Color("#FFFFFF"),
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          depthTest: false,
        })
      );
      flare.scale.setScalar(0.9);
      flare.position.set(0, 0.62, 0.2);
      holder.add(flare);
      holder.userData.flare = flare;

      propMeshes.push(holder);
      return holder;
    });

    // a whisper of printed dust so the air has volume
    const moteGeo = new THREE.BufferGeometry();
    const moteCount = 90;
    const pos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      pos[i * 3] = (seeded(i * 6.1) - 0.5) * 7;
      pos[i * 3 + 1] = seeded(i * 2.7) * 3.4 - 0.2;
      pos[i * 3 + 2] = (seeded(i * 8.3) - 0.5) * 5;
    }
    moteGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({
        size: 0.045,
        map: flareTex,
        color: new THREE.Color("#FFFFFF"),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    kit.scene.add(motes);
    motesRef = motes;

    // initial pose: already settled on the line's prop (no entrance animation)
    const idx0 = cueAt(nowT);
    const key0 = idx0 >= 0 ? matchProp(cues[idx0].text) : null;
    heroKey = key0 || PROP_DEFS[0].key;
    const hp = props.find((p) => p.userData.key === heroKey);
    spinGoal = hp.userData.baseAngle - Math.PI / 2;
    spin = spinGoal;
    hp.userData.lift = 1;
  }

  let motesRef = null;

  function matchProp(text) {
    if (!text) return null;
    for (const d of PROP_DEFS) if (d.match.test(text)) return d.key;
    return null;
  }

  /* ------------------------------------------------------------ layout */
  function computeLayout() {
    const narrow = width < 900;
    const spineW = narrow ? 34 : 47;
    glRect = narrow
      ? { x: 0, y: Math.round(height * 0.05), w: width, h: Math.round(height * 0.52) }
      : { x: Math.round(width * 0.4), y: Math.round(height * 0.02), w: Math.round(width * 0.6), h: Math.round(height * 0.79) };
    glWrap.style.left = `${glRect.x}px`;
    glWrap.style.top = `${glRect.y}px`;
    glWrap.style.width = `${glRect.w}px`;
    glWrap.style.height = `${glRect.h}px`;
    lyrCol.style.left = `${spineW + 31}px`;
    lyrCol.style.width = `${narrow ? width - spineW - 50 : Math.min(520, width * 0.41)}px`;
    lyrCol.style.top = `${Math.round(height * (narrow ? 0.62 : 0.515))}px`;
    hint.style.top = `${Math.round(height * (narrow ? 0.58 : 0.72))}px`;
    hint.style.left = `${spineW + 31}px`;
    if (kit) kit.resize(glRect.w, glRect.h, ratio);
  }

  computeLayout();
  initGl().catch((err) => {
    console.warn("candy lab: three.js unavailable", err);
  });
  scope.add(() => {
    if (kit) kit.dispose();
    kit = null;
  });

  /* --------------------------------------------------------- 2D backdrop */
  const motes2 = Array.from({ length: 46 }, (_, i) => ({
    x: seeded(i * 3.1),
    y: seeded(i * 5.7),
    r: 0.8 + seeded(i * 7.3) * 2.6,
    sp: 0.05 + seeded(i * 11.7) * 0.12,
  }));

  function paintBackdrop(t, snd, trk) {
    const ctx = fitCanvas(bgCanvas, width, height, ratio);
    ctx.clearRect(0, 0, width, height);

    // porcelain ground, high key, warmer behind the studio
    const base = ctx.createLinearGradient(0, 0, width * 0.35, height);
    base.addColorStop(0, P.porcelainHi);
    base.addColorStop(0.45, P.porcelain);
    base.addColorStop(1, P.porcelainLo);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);

    // the beauty dish: a huge soft pool of light right behind the turntable
    const cx = glRect.x + glRect.w * 0.5;
    const cy = glRect.y + glRect.h * 0.44;
    const dish = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.62);
    dish.addColorStop(0, `rgba(255,255,255,${0.9 + snd.rms * 0.05})`);
    dish.addColorStop(0.26, "rgba(255,255,255,0.62)");
    dish.addColorStop(0.55, "rgba(228,241,234,0.34)");
    dish.addColorStop(1, "rgba(196,230,212,0)");
    ctx.fillStyle = dish;
    ctx.fillRect(0, 0, width, height);

    // a lilac flag on the right edge — the cover's hair clips bleeding light
    const flag = ctx.createLinearGradient(width, 0, width * 0.66, height * 0.9);
    flag.addColorStop(0, "rgba(191,163,228,0.3)");
    flag.addColorStop(0.5, "rgba(191,163,228,0.09)");
    flag.addColorStop(1, "rgba(191,163,228,0)");
    ctx.fillStyle = flag;
    ctx.fillRect(0, 0, width, height);

    // printed dieline hairlines + crop marks (packaging, not decoration)
    ctx.save();
    ctx.strokeStyle = "rgba(34,51,47,0.13)";
    ctx.lineWidth = 1;
    const m = 12;
    const corners = [
      [m, m, 1, 1],
      [width - m, m, -1, 1],
      [m, height - m, 1, -1],
      [width - m, height - m, -1, -1],
    ];
    for (const [x, y, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x + sx * 0, y + sy * 16);
      ctx.lineTo(x, y);
      ctx.lineTo(x + sx * 16, y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(width * 0.4 - 1, 0);
    ctx.lineTo(width * 0.4 - 1, height);
    ctx.setLineDash([2, 7]);
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.restore();

    // sugar dust drifting in the light
    ctx.save();
    for (const m2 of motes2) {
      const y = ((m2.y + t * m2.sp) % 1) * height;
      const x = m2.x * width + Math.sin(t * 0.35 + m2.x * 9) * 9 + (pointer.state.nx || 0) * 7;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(x, y, m2.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // contact shadow beneath the disc so the plate sits on something
    if (kit) {
      const c0 = projXYZ(0, 0, 0);
      const e0 = projXYZ(1.56, 0, 0);
      const e1 = projXYZ(-1.56, 0, 0);
      if (c0 && e0 && e1) {
        const rw = Math.abs(e0.x - e1.x) * 0.52;
        const rh = rw * 0.34;
        const sh = ctx.createRadialGradient(c0.x, c0.y + rh * 0.5, 4, c0.x, c0.y + rh * 0.5, rw);
        sh.addColorStop(0, "rgba(52,82,72,0.28)");
        sh.addColorStop(0.55, "rgba(52,82,72,0.12)");
        sh.addColorStop(1, "rgba(52,82,72,0)");
        ctx.save();
        ctx.translate(c0.x, c0.y + rh * 0.5);
        ctx.scale(1, rh / rw);
        ctx.fillStyle = sh;
        ctx.beginPath();
        ctx.arc(0, 0, rw, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // beat bloom on the dish
    if (trk && trk.onBeat) {
      ctx.save();
      ctx.globalAlpha = 0.1 + snd.kick * 0.1;
      ctx.strokeStyle = P.lilac;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy + glRect.h * 0.2, glRect.w * 0.24, glRect.w * 0.075, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawGrain(ctx, width, height, t, 0.05, 150);
  }

  /* ------------------------------------------------------------ per-frame */
  const tracker = makeBeatTracker(4);
  let lastCueText = null;
  let lastCueIdx = -2;

  function draw(dt, t, snd, dur) {
    nowT = t;
    const trk = tracker.step(dt, t, snd);
    pointer.update(dt);
    lyric.update(t, snd);
    transport.update(t, dur);

    // ---- which prop does this line name?
    const idx = cueAt(t);
    const text = idx >= 0 ? cues[idx].text : "";
    if (text !== lastCueText) {
      lastCueText = text;
      const k = matchProp(text);
      if (k) heroKey = k;
      const hp = props.find((p) => p.userData.key === heroKey);
      if (hp) spinGoal = hp.userData.baseAngle - Math.PI / 2;
    }
    lastCueIdx = idx;

    // ---- turntable physics: drag inertia, then settle on the line's prop
    if (kit) {
      if (dragging) {
        const dx = pointer.state.x - lastPX;
        lastPX = pointer.state.x;
        spin += dx * 0.011;
        spinVel = clamp((dx * 0.011) / Math.max(dt, 0.008), -14, 14);
      } else {
        spin += spinVel * dt;
        spinVel *= Math.exp(-dt * 1.9);
        if (Math.abs(spinVel) < 0.35) {
          // ease-to-goal the short way round
          const d = ((spinGoal - spin + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          spin += d * (1 - Math.exp(-dt * 2.6));
        }
      }
      disc.rotation.y = spin;
      pin.rotation.y = -spin * 1.8;
      // ---- props: hover, lift, pop, glimmer
      const hovered = pickProp();
      hoverKey = hovered ? hovered.userData.key : null;
      for (const p of props) {
        const ud = p.userData;
        const isHero = ud.key === heroKey;
        const isHover = ud.key === hoverKey;
        ud.lift += ((isHero ? 1 : 0) - ud.lift) * (1 - Math.exp(-dt * 4.2));
        ud.hover += ((isHover ? 1 : 0) - ud.hover) * (1 - Math.exp(-dt * 7));
        ud.pop = Math.max(0, ud.pop - dt * 2.6);
        ud.spin += dt * (0.18 + snd.mid * 0.7);

        const child = p.children[0];
        const popK = ud.pop > 0 ? Math.sin(ud.pop * Math.PI) * 0.16 : 0;
        child.position.y = ud.lift * 0.34 + Math.sin(t * 1.15 + ud.baseAngle) * 0.014;
        child.rotation.y = ud.spin * 0.6;
        child.rotation.x = -0.16 * ud.hover + Math.sin(t * 0.9 + ud.baseAngle) * 0.02;
        child.rotation.z = Math.sin(t * 0.7 + ud.baseAngle * 2) * 0.02;
        const sc = 1 + ud.lift * 0.1 + ud.hover * 0.06 + popK + snd.kick * 0.012;
        child.scale.setScalar(sc);

        const fl = ud.flare;
        const glow = 0.1 + ud.hover * 0.75 + ud.pop * 0.9 + snd.high * 0.12 + ud.lift * 0.16;
        fl.material.opacity = clamp(glow, 0, 1);
        const fs = 0.55 + ud.hover * 0.55 + ud.pop * 1.1 + snd.beatPulse * 0.18;
        fl.scale.set(fs, fs, 1);
        fl.position.y = 0.62 + ud.lift * 0.34;
      }

      if (motesRef) {
        motesRef.rotation.y = t * 0.03;
        motesRef.position.y = Math.sin(t * 0.42) * 0.1;
      }

      try {
        kit.render();
      } catch (err) {
        console.warn("candy lab render", err);
      }
    }

    paintBackdrop(t, snd, trk);

    // ---- gloss overlay: click flares + printed sheen along the dish edge
    const fx = fitCanvas(fxCv, width, height, ratio);
    fx.clearRect(0, 0, width, height);
    for (let i = flares.length - 1; i >= 0; i--) {
      const f = flares[i];
      f.age += dt;
      const k = f.age / f.life;
      if (k >= 1) {
        flares.splice(i, 1);
        continue;
      }
      const a = 1 - k;
      const r = 12 + k * 130;
      fx.save();
      fx.globalAlpha = a * 0.75;
      fx.strokeStyle = f.color;
      fx.lineWidth = 2.2 * a + 0.4;
      fx.beginPath();
      fx.arc(f.x, f.y, r, 0, Math.PI * 2);
      fx.stroke();
      fx.globalAlpha = a * 0.5;
      fx.strokeStyle = "#FFFFFF";
      fx.lineWidth = 1;
      fx.beginPath();
      fx.arc(f.x, f.y, r * 0.66, 0, Math.PI * 2);
      fx.stroke();
      // a printed glint star
      for (let s = 0; s < 4; s++) {
        const ang = (s / 4) * Math.PI * 2 + f.seed;
        const l0 = r * 0.5;
        const l1 = r * (1.1 + Math.sin(f.age * 6 + s) * 0.15);
        fx.globalAlpha = a * 0.5;
        fx.strokeStyle = "#FFFFFF";
        fx.lineWidth = 1.6 * a;
        fx.beginPath();
        fx.moveTo(f.x + Math.cos(ang) * l0, f.y + Math.sin(ang) * l0);
        fx.lineTo(f.x + Math.cos(ang) * l1, f.y + Math.sin(ang) * l1);
        fx.stroke();
      }
      fx.restore();
    }

    // glossy top-edge sheen across the whole stage (the sleeve's varnish)
    const sheen = fx.createLinearGradient(0, 0, width * 0.7, height * 0.5);
    sheen.addColorStop(0, "rgba(255,255,255,0.3)");
    sheen.addColorStop(0.42, "rgba(255,255,255,0)");
    fx.fillStyle = sheen;
    fx.fillRect(0, 0, width, height);
  }

  return {
    onClockStatus(label, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr || ratio;
      computeLayout();
      paintBackdrop(0, { rms: 0, kick: 0, high: 0, beatPulse: 0 }, null);
      fitCanvas(fxCv, width, height, ratio);
    },
    draw,
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
