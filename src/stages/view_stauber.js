// Album World: Jack Stauber's Micropop — "Shop: A Pop Opera" · #96 "Cheese" (35 s)
//
// Concept: CLAY SHOP — a tiny clay diorama photographed in a 1970s TV studio.
// The cover is a hand-pressed clay milk carton with big googly eyes against pure
// black, so the world is the same material: matte clay with thumbprints and
// soft, slightly melted edges, lit by a warm soft box plus one bare practical.
//
// The words live on the shop's A-board: the song title is spelled in raised clay
// letter blocks, and each lyric line is hand-painted beneath it in Bhalu… (Baloo 2)
// with per-letter wobble, repainted line by line.
//
// Everything animates at 12 fps — stop-motion judder — with squash and stretch on
// the kick.
//
// Interaction: drag nudges the whole diorama (it springs back rubbery) · hover a
// clay letter and it lifts off the board · click makes the cheese wobble and the
// sign swing.
//
// Palette (from the cover): #E9DFC9 bone clay, #0A0908 studio black, #2B2B46
// painted navy, #E8B84A cheese, #C0452F one warm red.

import * as THREE from "../lib/three.module.min.js";
import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, drawGrain } from "./album_kit.js";
import { cleanCues, wireTransport, activeCueIndex } from "./world_kit.js";

const STYLE_ID = "style-view-stauber";
const BONE = "#E9DFC9";
const BONE_HI = "#F4EBD8";
const NAVY = "#2B2B46";
const CHEESE = "#E8B84A";
const RUST = "#C0452F";
const STUDIO = "#0A0908";

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .cl-world { position:absolute; inset:0; overflow:hidden; background:${STUDIO};
      font-family:"Baloo 2", "Plus Jakarta Sans", system-ui, sans-serif; color:${BONE};
      user-select:none; cursor:grab; }
    .cl-world.grabbing { cursor:grabbing; }
    .cl-gl { position:absolute; inset:0; z-index:2; }
    .cl-gl canvas { width:100% !important; height:100% !important; display:block; }
    .cl-fx { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:5; pointer-events:none; }

    /* ---------- hand-lettered shop label ---------- */
    .cl-mast { position:absolute; z-index:10; left:34px; top:26px; pointer-events:none;
      transform:rotate(-1.4deg); max-width:min(40vw, 460px); }
    .cl-mast .who { font-family:"Baloo 2", sans-serif; font-weight:700; font-size:11px;
      letter-spacing:.24em; text-transform:uppercase; color:rgba(233,223,201,.62); }
    .cl-mast .t { font-family:"Baloo 2", sans-serif; font-weight:800; font-size:clamp(30px,3.7vw,46px);
      line-height:.96; color:${BONE_HI}; letter-spacing:.005em; margin-top:1px;
      text-shadow:3px 3px 0 rgba(0,0,0,.55); }
    .cl-mast .t i { font-style:normal; color:${CHEESE}; }
    .cl-mast .swipe { height:7px; width:min(28vw,280px); margin-top:6px; background:${RUST};
      clip-path:polygon(0 22%, 96% 0, 100% 74%, 4% 100%); }
    .cl-mast .sub { margin-top:7px; font-family:"Baloo 2", sans-serif; font-weight:600; font-size:12px;
      letter-spacing:.14em; color:rgba(233,223,201,.55); }
    .cl-mast .sub b { color:rgba(233,223,201,.82); font-weight:700; }

    .cl-stamp { position:absolute; z-index:10; right:30px; top:26px; text-align:right;
      pointer-events:none; transform:rotate(1.8deg); }
    .cl-stamp .no { font-family:"Baloo 2", sans-serif; font-weight:800; font-size:44px; line-height:.86;
      color:${CHEESE}; text-shadow:2px 3px 0 rgba(0,0,0,.55); }
    .cl-stamp .lbl { font-family:"Baloo 2", sans-serif; font-weight:700; font-size:10.5px;
      letter-spacing:.2em; text-transform:uppercase; color:rgba(233,223,201,.5); margin-top:2px; }
    .cl-stamp .take { display:inline-block; margin-top:6px; font-family:"Baloo 2", sans-serif;
      font-weight:700; font-size:10px; letter-spacing:.16em; color:${RUST}; padding:2px 8px;
      border:2px solid rgba(192,69,47,.65); border-radius:2px; transform:rotate(-2deg); }

    .cl-hint { position:absolute; z-index:10; left:34px; bottom:22px; max-width:38vw;
      font-family:"Baloo 2", sans-serif; font-weight:600; font-size:11px; letter-spacing:.1em;
      color:rgba(233,223,201,.4); pointer-events:none; }
    .cl-hint b { color:rgba(233,223,201,.72); font-weight:700; }

    .cl-dock { pointer-events:auto; }
    @media (max-width: 940px) {
      .cl-mast { max-width:56vw; }
      .cl-hint { display:none; }
    }
  `
  );
}

/* ------------------------------------------------------------ clay helpers */

function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const rr = Math.min(r, w / 2, h / 2);
  s.moveTo(x + rr, y);
  s.lineTo(x + w - rr, y);
  s.quadraticCurveTo(x + w, y, x + w, y + rr);
  s.lineTo(x + w, y + h - rr);
  s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  s.lineTo(x + rr, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - rr);
  s.lineTo(x, y + rr);
  s.quadraticCurveTo(x, y, x + rr, y);
  return s;
}

function slab(w, h, depth, radius, bevel, amt) {
  const geo = new THREE.ExtrudeGeometry(roundedShape(w, h, radius), {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth / 2);
  return clayify(geo, amt ?? 0.012, 5.5);
}

// push vertices along their normals with a smooth field so edges look pressed,
// not machined. Position-hashed, so duplicated seam vertices stay welded.
function clayify(geo, amt = 0.012, freq = 5) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      Math.sin(x * freq + 1.7) * Math.sin(y * freq * 0.83 + 0.4) * Math.sin(z * freq * 1.31 + 2.2) +
      0.5 * Math.sin(x * freq * 2.3 + y * freq * 1.7 + 0.9);
    const d = n * amt;
    pos.setXYZ(i, x + nor.getX(i) * d, y + nor.getY(i) * d, z + nor.getZ(i) * d);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// one shared clay surface: grain + thumbprints + pressed pits
function clayBumpTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 512, 512);
  const img = ctx.getImageData(0, 0, 512, 512);
  const px = img.data;
  for (let i = 0; i < px.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 42;
    px[i] = px[i + 1] = px[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  // thumbprints: concentric ridges with a lighter rim
  for (let k = 0; k < 7; k++) {
    const cx = 60 + seeded(k * 3.1) * 400;
    const cy = 60 + seeded(k * 5.7) * 400;
    const rr = 26 + seeded(k * 7.3) * 30;
    const rot = seeded(k * 9.1) * Math.PI;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(1, 1.28);
    for (let i = 2; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, (rr * i) / 9, 0.35, Math.PI * 1.5);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = i % 2 ? "rgba(96,96,96,0.5)" : "rgba(186,186,186,0.4)";
      ctx.stroke();
    }
    ctx.restore();
  }
  // small pressed pits
  for (let i = 0; i < 90; i++) {
    const x = seeded(i * 2.3 + 4) * 512;
    const y = seeded(i * 6.7 + 8) * 512;
    const r = 1 + seeded(i * 4.4) * 3.2;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(70,70,70,0.55)");
    g.addColorStop(1, "rgba(140,140,140,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

function softShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(8,6,4,0.62)");
  g.addColorStop(0.55, "rgba(8,6,4,0.26)");
  g.addColorStop(1, "rgba(8,6,4,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 124);
  g.addColorStop(0, "rgba(255,236,196,0.95)");
  g.addColorStop(0.22, "rgba(255,196,124,0.5)");
  g.addColorStop(0.6, "rgba(255,150,70,0.14)");
  g.addColorStop(1, "rgba(120,60,20,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return c;
}

/* -------------------------------------------------------------- the board */

// A hand-painted sign face: clay ground, thumbprints, then marker type with a
// per-letter wobble so nothing lines up perfectly.
function makeBoardPainter(texture, painter) {
  const base = document.createElement("canvas");
  base.width = 2048;
  base.height = 1024;
  const bctx = base.getContext("2d");
  bctx.fillStyle = "#EADFC6";
  bctx.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 2048;
    const y = Math.random() * 1024;
    const r = 1 + Math.random() * 3.4;
    bctx.fillStyle = Math.random() > 0.5 ? "rgba(214,200,172,0.4)" : "rgba(248,240,222,0.5)";
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }
  // thumbprints smudged on the board
  for (let k = 0; k < 5; k++) {
    const cx = 170 + seeded(k * 4.3) * 1700;
    const cy = 120 + seeded(k * 7.9) * 780;
    const rr = 62 + seeded(k * 2.7) * 34;
    bctx.save();
    bctx.translate(cx, cy);
    bctx.rotate(seeded(k * 5.5) * Math.PI);
    bctx.scale(1, 1.3);
    for (let i = 1; i < 8; i++) {
      bctx.beginPath();
      bctx.arc(0, 0, (rr * i) / 8, 0.4, Math.PI * 1.55);
      bctx.strokeStyle = i % 2 ? "rgba(168,150,120,0.3)" : "rgba(214,200,172,0.26)";
      bctx.lineWidth = 6;
      bctx.stroke();
    }
    bctx.restore();
  }
  // painted margin rule + smiley + a little star, the shop's signature
  bctx.strokeStyle = "rgba(43,43,70,0.16)";
  bctx.lineWidth = 7;
  bctx.beginPath();
  bctx.moveTo(120, 952);
  bctx.quadraticCurveTo(1024, 940, 1930, 956);
  bctx.stroke();

  const face = (cx, cy, s, alpha) => {
    bctx.save();
    bctx.globalAlpha = alpha;
    bctx.strokeStyle = NAVY;
    bctx.lineWidth = s * 0.11;
    bctx.fillStyle = NAVY;
    bctx.beginPath();
    bctx.arc(cx - s * 0.34, cy - s * 0.22, s * 0.09, 0, Math.PI * 2);
    bctx.arc(cx + s * 0.34, cy - s * 0.22, s * 0.09, 0, Math.PI * 2);
    bctx.fill();
    bctx.beginPath();
    bctx.arc(cx, cy + s * 0.1, s * 0.52, 0.32, Math.PI - 0.32);
    bctx.stroke();
    bctx.beginPath();
    bctx.arc(cx, cy - s * 0.02, s * 0.86, 0, Math.PI * 2);
    bctx.lineWidth = s * 0.045;
    bctx.globalAlpha = alpha * 0.55;
    bctx.stroke();
    bctx.restore();
  };
  face(1800, 250, 118, 0.5);
  bctx.save();
  bctx.strokeStyle = "rgba(192,69,47,0.55)";
  bctx.lineWidth = 9;
  bctx.lineCap = "round";
  const sx = 240;
  const sy = 250;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    bctx.beginPath();
    bctx.moveTo(sx, sy);
    bctx.lineTo(sx + Math.cos(a) * 54, sy + Math.sin(a) * 54);
    bctx.stroke();
  }
  bctx.restore();
  // faint shop doodles in the corners (a knife, a coin)
  bctx.save();
  bctx.globalAlpha = 0.16;
  bctx.strokeStyle = NAVY;
  bctx.lineWidth = 8;
  bctx.beginPath();
  bctx.moveTo(1830, 640);
  bctx.lineTo(1900, 760);
  bctx.stroke();
  bctx.restore();

  painter.base = base;
  return (lines, sub) => {
    const ctx = texture.image.getContext("2d");
    ctx.clearRect(0, 0, 2048, 1024);
    ctx.drawImage(base, 0, 0);
    const drawText = (size) => {
      ctx.save();
      ctx.letterSpacing = "0px";
      const maxW = 1740;
      const font = `800 ${size}px "Baloo 2", "Plus Jakarta Sans", sans-serif`;
      ctx.font = font;
      // greedy wrap
      const out = [];
      for (const src of lines) {
        const words = src.split(/\s+/);
        let line = "";
        for (const wd of words) {
          const test = line ? `${line} ${wd}` : wd;
          if (ctx.measureText(test).width > maxW && line) {
            out.push(line);
            line = wd;
          } else line = test;
        }
        if (line) out.push(line);
      }
      const lh = size * 1.14;
      const blockH = out.length * lh;
      let y = Math.min(1010 - blockH, 640) + size * 0.86;
      ctx.fillStyle = NAVY;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "center";
      let ci = 0;
      for (const line of out) {
        // per-letter wobble: the paint was done by hand
        const chars = [...line];
        const widths = chars.map((ch) => ctx.measureText(ch).width);
        const total = widths.reduce((a, b) => a + b, 0);
        let x = 1024 - total / 2;
        for (let i = 0; i < chars.length; i++) {
          const ch = chars[i];
          const jr = (seeded(ci * 13.1 + i * 7.7) - 0.5) * 0.055;
          const jy = (seeded(ci * 5.3 + i * 3.1) - 0.5) * size * 0.05;
          const sc = 1 + (seeded(ci * 2.2 + i * 11.3) - 0.5) * 0.045;
          ctx.save();
          ctx.translate(x + widths[i] / 2, y + jy);
          ctx.rotate(jr);
          ctx.scale(sc, sc);
          ctx.fillText(ch, 0, 0);
          ctx.restore();
          x += widths[i];
        }
        y += lh;
        ci++;
      }
      ctx.restore();
      return out.length;
    };
    let size = 148;
    while (size > 62 && drawText(size) > 3) size -= 8;
    texture.needsUpdate = true;
  };
}

/* ------------------------------------------------------------------ world */

export function mount({ world, track, song, controls, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "cl-world";
  const glWrap = document.createElement("div");
  glWrap.className = "cl-gl";
  const fxCanvas = document.createElement("canvas");
  fxCanvas.className = "cl-fx";

  const mast = document.createElement("div");
  mast.className = "cl-mast";
  const titleWords = (song.title || "").split(/\s+/);
  mast.innerHTML = `
    <div class="who">jack stauber's micropop</div>
    <div class="t"></div>
    <div class="swipe"></div>
    <div class="sub"><b>${song.album || "shop: a pop opera"}</b> · stop-motion · take 12</div>`;
  const titleEl = mast.querySelector(".t");
  titleEl.textContent = song.title;
  if (titleWords.length > 1) {
    titleEl.innerHTML = "";
    titleEl.append(document.createTextNode(titleWords.slice(0, -1).join(" ") + " "));
    const it = document.createElement("i");
    it.textContent = titleWords[titleWords.length - 1];
    titleEl.appendChild(it);
  }

  const stamp = document.createElement("div");
  stamp.className = "cl-stamp";
  stamp.innerHTML = `
    <div class="no">№${String(song.rank).padStart(2, "0")}</div>
    <div class="lbl">${song.scrobbles}× scrobbled</div>
    <div class="take">${Math.round(track.duration || 35)}s</div>`;

  const hint = document.createElement("div");
  hint.className = "cl-hint";
  hint.innerHTML = `<b>drag</b> nudge the set &nbsp;·&nbsp; <b>hover</b> a letter &nbsp;·&nbsp; <b>click</b> the cheese`;

  root.append(glWrap, fxCanvas, mast, stamp, hint);
  world.appendChild(root);

  /* --------------------------------------------------------- renderer */
  const bumpCanvas = clayBumpTexture();
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(2.4, 2.4);

  let renderer = null;
  let scene = null;
  let camera = null;
  let setGroup = null;
  let signGroup = null;
  let cheeseGroup = null;
  let cheeseMesh = null;
  let customerGroup = null;
  let custHead = null;
  let lampLight = null;
  let bulbGlow = null;
  const letterBlocks = [];
  const boardTex = new THREE.CanvasTexture(document.createElement("canvas"));
  boardTex.image.width = 2048;
  boardTex.image.height = 1024;
  const painter = makeBoardPainter(boardTex, {});
  let signBoardEl = null;

  function clayMat(color, opts = {}) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(color),
      roughness: opts.roughness ?? 0.82,
      metalness: 0.02,
      clearcoat: opts.clearcoat ?? 0.08,
      clearcoatRoughness: 0.85,
      sheen: opts.sheen ?? 0.5,
      sheenRoughness: 0.9,
      sheenColor: new THREE.Color(opts.sheenColor || 0xffe9c9),
      bumpMap: opts.bump === false ? null : bumpTex,
      bumpScale: opts.bumpScale ?? 0.022,
      envMapIntensity: opts.env ?? 0.55,
      flatShading: false,
    });
  }

  const matBone = clayMat(BONE);
  const matCheese = clayMat(CHEESE, { roughness: 0.78, bumpScale: 0.03 });
  const matNavy = clayMat(NAVY, { roughness: 0.86, sheen: 0.3 });
  const matRust = clayMat(RUST, { roughness: 0.8 });
  const matWood = clayMat("#8A5A3C", { roughness: 0.88, bumpScale: 0.03 });
  const matDark = clayMat("#4A3225", { roughness: 0.9 });

  function buildScene() {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearColor(0x0a0908, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    glWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(26, width / Math.max(1, height), 0.1, 80);
    camera.position.set(0, 1.72, 13.6);
    camera.lookAt(0, 1.02, 0);

    // 1970s studio env: one big warm soft box, one hot practical, dark wrap
    const pmrem = new THREE.PMREMGenerator(renderer);
    const es = new THREE.Scene();
    es.background = new THREE.Color(0x140d08);
    const envPanel = (col, x, y, z, pw, ph) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      es.add(m);
    };
    envPanel(0xfff1dc, -3, 5.4, 4.4, 6.4, 4.2);
    envPanel(0xffc98a, 5.2, 1.8, 3.4, 3.2, 4.4);
    envPanel(0xff8f45, 3.6, -3.4, 2.6, 3.4, 3.2);
    envPanel(0x3a281c, -4.6, -4, 2.2, 5, 3.6);
    scene.environment = pmrem.fromScene(es, 0.03).texture;
    pmrem.dispose();
    es.traverse((o) => {
      o.geometry?.dispose?.();
      o.material?.dispose?.();
    });

    scene.add(new THREE.AmbientLight(0xffd9b4, 0.5));
    const key = new THREE.DirectionalLight(0xfff2dc, 2.1);
    key.position.set(-3.4, 6.2, 5.4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffb877, 0.7);
    fill.position.set(4.6, 2.4, 3.2);
    scene.add(fill);

    // ---- studio set: floor + back wall
    const floor = new THREE.Mesh(clayify(new THREE.PlaneGeometry(24, 14, 24, 14), 0.03, 1.6), matWood);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -1);
    scene.add(floor);

    const wallTex = new THREE.CanvasTexture((() => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const x = c.getContext("2d");
      const g = x.createRadialGradient(300, 330, 20, 300, 330, 380);
      g.addColorStop(0, "#553521");
      g.addColorStop(0.45, "#2E1C11");
      g.addColorStop(1, "#120D09");
      x.fillStyle = g;
      x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) {
        x.fillStyle = `rgba(0,0,0,${Math.random() * 0.25})`;
        x.beginPath();
        x.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 5, 0, Math.PI * 2);
        x.fill();
      }
      return c;
    })());
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 13),
      new THREE.MeshBasicMaterial({ map: wallTex })
    );
    wall.position.set(0, 4.4, -4.8);
    scene.add(wall);

    setGroup = new THREE.Group();
    scene.add(setGroup);

    // ---- counter
    const counterBody = new THREE.Mesh(slab(6.1, 1.02, 1.34, 0.1, 0.055, 0.02), matWood);
    counterBody.position.set(-2.3, 0.5, 0.3);
    counterBody.rotation.y = 0.02;
    setGroup.add(counterBody);

    const counterTop = new THREE.Mesh(slab(6.34, 1.48, 0.14, 0.08, 0.045, 0.014), matBone);
    counterTop.rotation.x = -Math.PI / 2;
    counterTop.position.set(-2.3, 1.03, 0.3);
    setGroup.add(counterTop);

    // a painted band on the counter front, like a ticket strip
    const band = new THREE.Mesh(slab(5.2, 0.2, 0.03, 0.04, 0.012, 0.006), matRust);
    band.position.set(-2.3, 0.74, 0.985);
    setGroup.add(band);

    // ---- cheese wheel with a wedge cut out
    cheeseGroup = new THREE.Group();
    cheeseGroup.position.set(-2.55, 1.12, 0.45);
    setGroup.add(cheeseGroup);

    const R = 0.62;
    const H = 0.4;
    const cut = 0.62;
    const wheelGeo = new THREE.CylinderGeometry(R, R, H, 44, 2, false, 0, Math.PI * 2 - cut);
    cheeseMesh = new THREE.Mesh(clayify(wheelGeo, 0.016, 3.2), matCheese);
    cheeseGroup.add(cheeseMesh);

    // the two exposed cut faces (axis → rind)
    for (let i = 0; i < 2; i++) {
      const a = i === 0 ? 0 : Math.PI * 2 - cut;
      const faceMat = clayMat("#F0CC77", { roughness: 0.8, bumpScale: 0.035 });
      const face = new THREE.Mesh(new THREE.BoxGeometry(R, H, 0.03), faceMat);
      face.position.set(Math.cos(a) * R * 0.5, 0, Math.sin(a) * R * 0.5);
      face.rotation.y = -a;
      cheeseGroup.add(face);
      // a couple of pressed holes on the exposed cheese
      for (let k = 0; k < 3; k++) {
        const hole = new THREE.Mesh(new THREE.SphereGeometry(0.055 + seeded(k + i * 3) * 0.03, 12, 10), clayMat("#C79B36"));
        const u = 0.24 + seeded(k * 3.1 + i) * 0.5;
        hole.position.set(Math.cos(a) * R * u, (seeded(k * 5.3 + i) - 0.5) * H * 0.6, Math.sin(a) * R * u + (i ? -0.03 : 0.03));
        cheeseGroup.add(hole);
      }
    }

    // a cut wedge lying on the counter
    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(0, 0);
    wedgeShape.lineTo(0.46, 0);
    wedgeShape.lineTo(0.46, 0.3);
    wedgeShape.lineTo(0, 0);
    const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, { depth: 0.24, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    wedgeGeo.center();
    const wedge = new THREE.Mesh(clayify(wedgeGeo, 0.014), matCheese);
    wedge.position.set(-1.62, 1.13, 0.72);
    wedge.rotation.set(0, 0.5, Math.PI / 2);
    setGroup.add(wedge);

    // ---- knife leaning on the wheel
    const knife = new THREE.Group();
    const blade = new THREE.Mesh(slab(0.72, 0.15, 0.02, 0.05, 0.012, 0.004), clayMat("#C9C3B4", { roughness: 0.5, sheen: 0.7 }));
    blade.position.set(0.1, 0.1, 0);
    knife.add(blade);
    const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 6, 12), matDark);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(-0.4, 0.1, 0);
    knife.add(handle);
    knife.position.set(-1.18, 1.22, 0.85);
    knife.rotation.set(0, 0.14, -0.52);
    setGroup.add(knife);

    // ---- the customer: a clay blob peering over the counter
    customerGroup = new THREE.Group();
    customerGroup.position.set(-4.55, 0, -0.5);
    setGroup.add(customerGroup);

    const body = new THREE.Mesh(clayify(new THREE.SphereGeometry(0.62, 24, 18), 0.02, 4), clayMat("#D9CDB4"));
    body.scale.set(1, 1.35, 0.92);
    body.position.set(0, 1.15, 0);
    customerGroup.add(body);

    custHead = new THREE.Group();
    custHead.position.set(0, 1.95, 0.12);
    customerGroup.add(custHead);
    const head = new THREE.Mesh(clayify(new THREE.SphereGeometry(0.44, 26, 20), 0.018, 4.4), clayMat("#E4D8BF"));
    custHead.add(head);
    // the cover's googly eyes, but clay
    for (let s = -1; s <= 1; s += 2) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), clayMat("#F6EFE0", { roughness: 0.62 }));
      eye.position.set(s * 0.17, 0.1, 0.34);
      custHead.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), matNavy);
      pupil.position.set(s * 0.17, 0.1, 0.45);
      custHead.add(pupil);
      pupil.userData.isPupil = true;
      pupil.userData.side = s;
      custHead.userData.pupils = custHead.userData.pupils || [];
      custHead.userData.pupils.push(pupil);
    }
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 8, 20, Math.PI), matRust);
    mouth.position.set(0, -0.12, 0.4);
    mouth.rotation.set(0, 0, Math.PI);
    custHead.add(mouth);
    // arms resting on the counter
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.52, 6, 12), clayMat("#D9CDB4"));
      arm.position.set(s * 0.42, 1.05, 0.34);
      arm.rotation.set(-0.7, 0, s * 0.55);
      customerGroup.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), clayMat("#E4D8BF"));
      hand.position.set(s * 0.55, 1.06, 0.63);
      customerGroup.add(hand);
    }

    // ---- the A-board sign (lyrics live here)
    signGroup = new THREE.Group();
    signGroup.position.set(2.5, 0, -0.1);
    setGroup.add(signGroup);

    const postL = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 1.05, 6, 12), matWood);
    postL.position.set(-1.85, 0.55, -0.06);
    postL.rotation.z = 0.06;
    signGroup.add(postL);
    const postR = postL.clone();
    postR.position.x = 1.85;
    postR.rotation.z = -0.06;
    signGroup.add(postR);

    const hinge = new THREE.Group();
    hinge.position.set(0, 1.06, 0);
    signGroup.add(hinge);
    signGroup.userData.hinge = hinge;

    const boardSlab = new THREE.Mesh(slab(5.06, 2.72, 0.16, 0.09, 0.055, 0.02), matBone);
    boardSlab.position.set(0, 1.36, 0);
    boardSlab.rotation.x = -0.04;
    hinge.add(boardSlab);

    const boardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.94, 2.6),
      new THREE.MeshPhysicalMaterial({
        map: boardTex,
        roughness: 0.78,
        metalness: 0.0,
        clearcoat: 0.05,
        sheen: 0.35,
        sheenRoughness: 0.9,
        sheenColor: new THREE.Color(0xffe9c9),
        bumpMap: bumpTex,
        bumpScale: 0.012,
        envMapIntensity: 0.5,
      })
    );
    boardFace.position.set(0, 1.37, 0.093);
    boardFace.rotation.x = -0.04;
    hinge.add(boardFace);
    signBoardEl = boardFace;

    // raised clay letters spelling the song title along the top of the board
    const initials = (song.title || "cheese").replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 9) || "CHEESE";
    const n = initials.length;
    const bw = Math.min(0.5, 4.5 / n);
    const gap = bw * 0.22;
    const totalW = n * bw + (n - 1) * gap;
    const letterCanvases = [];
    for (let i = 0; i < n; i++) {
      const lc = document.createElement("canvas");
      lc.width = 256;
      lc.height = 256;
      letterCanvases.push(lc);
      const ltex = new THREE.CanvasTexture(lc);
      ltex.anisotropy = 4;
      const block = new THREE.Group();
      const geo = slab(bw, bw * 1.2, 0.12, 0.055, 0.03, 0.01);
      const mesh = new THREE.Mesh(geo, matCheese);
      block.add(mesh);
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(bw * 0.92, bw * 1.12),
        new THREE.MeshPhysicalMaterial({
          map: ltex,
          transparent: true,
          roughness: 0.72,
          sheen: 0.4,
          sheenRoughness: 0.9,
          envMapIntensity: 0.45,
        })
      );
      face.position.z = 0.075;
      block.add(face);
      const x = -totalW / 2 + bw / 2 + i * (bw + gap);
      block.position.set(x, 2.06, 0.1);
      block.userData = { letter: initials[i], baseY: 2.06, canvas: lc, tex: ltex, x, i, lift: 0, vel: 0, target: 0 };
      hinge.add(block);
      letterBlocks.push(block);
    }
    paintLetters();

    // ---- bare bulb practical, top right of the set
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), new THREE.MeshBasicMaterial({ color: 0xfff0cd }));
    bulb.position.set(4.4, 4.35, 0.6);
    scene.add(bulb);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.6, 6), new THREE.MeshBasicMaterial({ color: 0x2a1a12 }));
    wire.position.set(4.4, 5.7, 0.6);
    scene.add(wire);
    bulbGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(glowTexture()),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    bulbGlow.position.set(4.4, 4.35, 0.6);
    bulbGlow.scale.set(6.2, 6.2, 1);
    scene.add(bulbGlow);

    lampLight = new THREE.PointLight(0xffb066, 6.2, 14, 1.5);
    lampLight.position.set(4.2, 3.9, 1.6);
    scene.add(lampLight);

    // ---- soft contact shadows
    const shadowTex = new THREE.CanvasTexture(softShadowTexture());
    const contact = (x, z, sx, sz, y = 0.012) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(sx, sz),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      setGroup.add(m);
    };
    contact(-2.55, 0.45, 2.1, 1.6, 1.115);
    contact(-2.3, 0.6, 8.2, 3.2, 0.02);
    contact(2.5, 0.1, 6.4, 2.6, 0.022);

    // ---- dust motes in the light
    const dustGeo = new THREE.BufferGeometry();
    const dc = 90;
    const dp = new Float32Array(dc * 3);
    for (let i = 0; i < dc; i++) {
      dp[i * 3] = (seeded(i * 3.1) - 0.5) * 13;
      dp[i * 3 + 1] = 0.3 + seeded(i * 5.7) * 4.6;
      dp[i * 3 + 2] = -3 + seeded(i * 8.3) * 5;
    }
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
    const dust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        color: 0xffd9a8,
        size: 0.045,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(dust);
    scene.userData.dust = dust;
  }

  function paintLetters() {
    for (const b of letterBlocks) {
      const c = b.userData.canvas;
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, 256, 256);
      ctx.fillStyle = "rgba(234,223,198,0)";
      ctx.fillRect(0, 0, 256, 256);
      ctx.font = '800 190px "Baloo 2", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = NAVY;
      ctx.save();
      ctx.translate(128, 138);
      ctx.rotate((seeded(b.userData.i * 7.7) - 0.5) * 0.06);
      ctx.fillText(b.userData.letter, 0, 0);
      ctx.restore();
      b.userData.tex.needsUpdate = true;
    }
  }

  /* ---------------------------------------------------------------- layout */
  let width = w;
  let height = h;
  let ratio = dpr;

  function layout() {
    const bw = Math.floor(width * ratio);
    const bh = Math.floor(height * ratio);
    fxCanvas.width = bw;
    fxCanvas.height = bh;
    fxCanvas.style.width = `${width}px`;
    fxCanvas.style.height = `${height}px`;
    if (renderer) {
      renderer.setPixelRatio(Math.min(2, ratio));
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    }
  }

  buildScene();
  layout();

  /* --------------------------------------------------------------- lyrics */
  const cues = cleanCues(track.lyrics);
  const sung = cues.filter((c) => c.text);
  const plain = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];
  let lastIdx = -99;

  function showLine(idx) {
    if (sung.length) {
      const text = idx >= 0 ? sung[Math.max(0, idx)].text : "♪";
      painter(text ? [text] : ["♪"], "");
    } else if (plain.length) {
      painter([plain[Math.max(0, idx)] || "♪"], "");
    } else {
      painter(["♪"], "");
    }
  }

  // repaint once the webfont is actually available
  if (document.fonts?.load) {
    document.fonts.load('800 120px "Baloo 2"').then(() => {
      paintLetters();
      lastIdx = -99;
    }).catch(() => {});
  }

  /* --------------------------------------------------------------- pointer */
  let hoverLetter = null;
  let dragMoved = 0;
  let pointerNX = 0;
  let pointerNY = 0;

  const pointer = makePointer(root, {
    onDown: () => {
      root.classList.add("grabbing");
      dragMoved = 0;
    },
    onMove: (st) => {
      pointerNX = st.nx;
      pointerNY = st.ny;
      dragMoved = Math.max(dragMoved, Math.hypot(st.vx, st.vy));
    },
    onUp: (st, e, moved) => {
      root.classList.remove("grabbing");
      if (moved < 9) {
        cheeseWobble = 0.55;
        signSwing = 0.42;
      }
    },
    onLeave: () => {
      root.classList.remove("grabbing");
    },
  });
  scope.add(() => pointer.dispose());

  /* ------------------------------------------------------------- physics */
  const STEP = 1 / 12;
  let simAcc = 0;
  let simT = 0;
  let lastQ = -1;
  let cheeseWobble = 0;
  let signSwing = 0;
  let nudgeX = 0;
  let nudgeRot = 0;
  let nudgeVX = 0;
  let nudgeVR = 0;
  let liftLast = null;
  let blinkAt = 1.2;
  let blink = 0;
  let glowKick = 0;
  let firstRender = true;

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function stepSim() {
    // rubbery settle of the whole diorama
    const targetRot = pointer.state.inside ? -pointerNX * 0.14 : 0;
    const targetX = pointer.state.inside ? pointerNX * 0.06 : 0;
    nudgeVR += (targetRot - nudgeRot) * 34 * STEP - nudgeVR * 5.4 * STEP;
    nudgeRot += nudgeVR * STEP;
    nudgeVX += (targetX - nudgeX) * 34 * STEP - nudgeVX * 5.4 * STEP;
    nudgeX += nudgeVX * STEP;

    if (setGroup) {
      setGroup.rotation.y = nudgeRot;
      setGroup.position.x = nudgeX;
      setGroup.rotation.z = Math.sin(simT * 0.7) * 0.004 + nudgeRot * 0.08;
    }

    // cheese wobble / sign swing springs
    cheeseWobble *= Math.exp(-STEP * 2.6);
    signSwing *= Math.exp(-STEP * 1.9);
    if (cheeseGroup) {
      const w = cheeseWobble;
      const sq = 1 + (snd.kick || 0) * 0.16 + Math.sin(simT * 22) * w * 0.1;
      cheeseGroup.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      cheeseGroup.rotation.z = Math.sin(simT * 15) * w * 0.18;
      cheeseGroup.position.y = 1.12 + Math.abs(Math.sin(simT * 12)) * w * 0.12;
    }
    if (signGroup?.userData.hinge) {
      const hinge = signGroup.userData.hinge;
      hinge.rotation.z = Math.sin(simT * 4.4) * 0.012 + Math.sin(simT * 9.5) * signSwing * 0.16;
      hinge.rotation.x = -Math.sin(simT * 7.1) * signSwing * 0.05;
    }

    // customer idle: bob, blink, pupils follow the pointer a little
    if (custHead) {
      custHead.position.y = 1.95 + Math.sin(simT * 1.9) * 0.035;
      custHead.rotation.z = Math.sin(simT * 1.3) * 0.03 + nudgeRot * 0.3;
      custHead.rotation.y = pointerNX * 0.22;
      const pupils = custHead.userData.pupils || [];
      for (const p of pupils) {
        p.position.x = p.userData.side * 0.17 + pointerNX * 0.032;
        p.position.y = 0.1 - pointerNY * 0.022;
      }
    }
    if (simT > blinkAt) {
      blink = 1;
      blinkAt = simT + 2.4 + seeded(simT) * 2.6;
    }
    blink *= Math.exp(-STEP * 9);
    if (custHead) custHead.scale.y = 1 - blink * 0.06;

    // letters: dashed hover lift
    for (const b of letterBlocks) {
      b.userData.vel += (b.userData.target - b.userData.lift) * 260 * STEP - b.userData.vel * 12 * STEP;
      b.userData.lift += b.userData.vel * STEP;
      b.position.y = b.userData.baseY + b.userData.lift * 0.34;
      b.position.z = 0.1 + b.userData.lift * 0.35;
      b.rotation.z = b.userData.lift * 0.32 * Math.sin(simT * 3 + b.userData.i);
      b.rotation.x = b.userData.lift * 0.18;
      const sc = 1 + b.userData.lift * 0.06;
      b.scale.set(sc, sc, sc);
    }

    // lamp: practical flickers on the kick like a hot bulb
    const flick = 1 + (snd.kick || 0) * 0.5 + Math.sin(simT * 31) * 0.03;
    if (lampLight) lampLight.intensity = 5.4 * flick;
    if (bulbGlow) {
      bulbGlow.material.opacity = clamp(0.7 + (snd.kick || 0) * 0.3, 0.5, 1);
      const gs = 6.0 + (snd.kick || 0) * 1.1 + cheeseWobble * 0.6;
      bulbGlow.scale.set(gs, gs, 1);
    }
    if (scene?.userData.dust) {
      scene.userData.dust.rotation.y = simT * 0.04;
      scene.userData.dust.position.y = Math.sin(simT * 0.5) * 0.08;
    }
  }

  function pickLetters() {
    if (!renderer || !letterBlocks.length) return;
    ndc.set(pointerNX, -pointerNY);
    ray.setFromCamera(ndc, camera);
    const meshes = letterBlocks.flatMap((b) => b.children);
    const hit = ray.intersectObjects(meshes, false)[0];
    let found = null;
    if (hit) {
      found = letterBlocks.find((b) => b.children.includes(hit.object)) || null;
    }
    if (found !== hoverLetter) {
      if (hoverLetter) hoverLetter.userData.target = 0;
      hoverLetter = found;
      if (hoverLetter) hoverLetter.userData.target = 1;
    }
  }

  let snd = { kick: 0, low: 0, mid: 0, high: 0, rms: 0, rawKick: 0, beatPulse: 0, beatPhase: 0, beatIndex: 0, bpm: 120 };
  let lastT = 0;

  /* ---------------------------------------------------------------- frame */
  const tracker = makeBeatTracker(4);

  return {
    onClockStatus(label, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      if (ndpr) ratio = ndpr;
      layout();
    },
    draw(dt, t, s2, dur) {
      snd = s2 || snd;
      lastT = t;
      tracker.step(dt, t, snd);
      pointer.update(dt);

      // 12 fps stop-motion clock
      simAcc += dt;
      let stepped = false;
      if (simAcc >= STEP) {
        while (simAcc >= STEP) {
          simAcc -= STEP;
          simT += STEP;
          stepped = true;
        }
      }
      if (stepped) {
        pickLetters();
        stepSim();
      }

      // lyrics: repaint the painted sign on cue change only
      let idx = -1;
      if (sung.length) idx = activeCueIndex(sung, t);
      else if (plain.length) idx = Math.min(plain.length - 1, Math.floor((t / Math.max(1, track.duration || 35)) * plain.length));
      if (idx !== lastIdx) {
        lastIdx = idx;
        showLine(idx);
      }

      if (renderer && scene && camera && (stepped || firstRender)) {
        firstRender = false;
        renderer.render(scene, camera);
      }

      // 2D studio overlay: warm haze, dust, grain, vignette
      const ctx = fitCanvas(fxCanvas, width, height, ratio);
      ctx.clearRect(0, 0, width, height);
      const warm = ctx.createRadialGradient(width * 0.72, height * 0.16, 40, width * 0.72, height * 0.16, width * 0.8);
      warm.addColorStop(0, `rgba(255,178,96,${0.1 + (snd.kick || 0) * 0.05})`);
      warm.addColorStop(0.4, "rgba(255,140,60,0.03)");
      warm.addColorStop(1, "rgba(40,20,8,0)");
      ctx.fillStyle = warm;
      ctx.fillRect(0, 0, width, height);
      // soft 16mm-ish vignette
      const vg = ctx.createRadialGradient(width * 0.5, height * 0.48, Math.min(width, height) * 0.3, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
      vg.addColorStop(0, "rgba(10,9,8,0)");
      vg.addColorStop(1, "rgba(10,9,8,0.62)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, width, height);
      drawGrain(ctx, width, height, t, 0.06, 140);

      transport.update(track, t, dur, {
        fillUnplayed: "rgba(233,223,201,0.10)",
        strokeUnplayed: "rgba(233,223,201,0.34)",
        fillPlayed: "rgba(232,184,74,0.34)",
        strokePlayed: "#E9DFC9",
        lineWidth: 1.5,
      });
    },
    dispose() {
      scope.dispose();
      try {
        scene?.traverse((o) => {
          o.geometry?.dispose?.();
          const m = o.material;
          if (Array.isArray(m)) m.forEach((mm) => mm.dispose?.());
          else m?.dispose?.();
          if (m?.map) m.map.dispose?.();
        });
        boardTex.dispose();
        bumpTex.dispose();
        if (renderer) {
          renderer.dispose();
          renderer.forceContextLoss?.();
        }
      } catch {}
      root.remove();
    },
  };
}
