// Album World: trhä — "tahaccet ga qëcha com ibajn" (Damián Ojeda, conlang black-metal/ambient)
// Ranks: #23 · #34 · #60 · #69 · #70 · #81 — every track instrumental, 92–150 BPM, up to 370 s.
//
// Concept: THE DROWNED CATHEDRAL. The sleeve is an amber-lit figure standing in a near-black
// wood, its conlang title running down a black margin. This world floods that scene: an
// immense colonnade of stone slabs sunk in umber water, each slab carrying one word of the
// track title carved letter-over-letter like a dedicatory inscription. Glyphs are painted
// into the slab's own stone texture (colour + bump + emissive mask) so they read as carved
// rock under real light — never as text pasted over the picture. Cold bone-gold shafts drop
// through the murk, silt drifts, caustics crawl on the floor, and the kick sends a pressure
// wave down the nave that lifts the silt off the flagstones.
//
// Palette (sleeve): umber #14100C · amber #B98444 · bone #E8D2AC · mauve #4A3548 · sepia #6B4A2E
//
// Interaction: drag = drift the camera through the colonnade (damped) · wheel = zoom toward
//              the glyphs · hover a slab = its carving lights from within · click a slab =
//              jump to that word's place in the piece.

import * as THREE from "../lib/three.module.min.js";
import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import {
  injectStyle,
  makeScope,
  makePointer,
  makeThreeKit,
  makeOrbitCam,
  makePicker,
  mountTransport,
} from "./album_kit.js";

const STYLE_ID = "style-view-trha-tahaccet";

const BONE = "#E8D2AC";
const AMBER = "#C08A46";
const MAUVE = "#6A4C68";
const MURK = "#0B0906";

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .thc-world { position:absolute; inset:0; overflow:hidden; background:${MURK};
      color:${BONE}; font-family:"JetBrains Mono", ui-monospace, monospace; user-select:none;
      cursor:grab; }
    .thc-world:active { cursor:grabbing; }
    .thc-veil { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:1; }
    .thc-gl { position:absolute; inset:0; width:100%; height:100%; display:block; z-index:2;
      pointer-events:none; }
    .thc-gl canvas { width:100% !important; height:100% !important; display:block; }

    /* a hairline water-light grade over the whole nave */
    .thc-air { position:absolute; inset:0; z-index:3; pointer-events:none;
      background:
        radial-gradient(120% 80% at 50% -10%, rgba(226,198,146,.14) 0%, rgba(226,198,146,0) 52%),
        radial-gradient(90% 70% at 50% 120%, rgba(0,0,0,.72) 0%, rgba(0,0,0,0) 60%),
        linear-gradient(180deg, rgba(72,44,24,.16) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,.42) 100%); }

    /* colophon: tiny, precise, bottom-left, well clear of the transport */
    .thc-colophon { position:absolute; z-index:6; left:34px; bottom:26px; max-width:min(46vw,420px);
      pointer-events:none; }
    .thc-colophon .rule { height:1px; width:100%; margin-bottom:9px;
      background:linear-gradient(90deg, rgba(232,210,172,.55), rgba(232,210,172,.14) 62%, rgba(232,210,172,0)); }
    .thc-album { font-family:"Cormorant Garamond", Georgia, serif; font-weight:700;
      text-transform:uppercase; letter-spacing:.34em; font-size:11.5px;
      color:rgba(232,210,172,.86); text-shadow:0 1px 0 rgba(0,0,0,.7); }
    .thc-artist { font-family:"Cormorant Garamond", Georgia, serif; font-style:italic;
      font-size:13px; letter-spacing:.12em; color:rgba(192,138,70,.92); margin-top:1px; }
    .thc-title { margin-top:8px; font-size:9.5px; line-height:1.72; letter-spacing:.06em;
      color:rgba(232,210,172,.5); word-break:break-word; }
    .thc-meta { margin-top:9px; font-size:9px; letter-spacing:.24em; text-transform:uppercase;
      color:rgba(140,116,96,.9); }
    .thc-meta b { color:rgba(192,138,70,.95); font-weight:400; }

    .thc-hint { position:absolute; z-index:6; right:26px; top:22px; text-align:right;
      pointer-events:none; font-size:9px; letter-spacing:.26em; text-transform:uppercase;
      color:rgba(232,210,172,.32); line-height:1.9; }
    .thc-hint i { font-style:normal; color:rgba(192,138,70,.6); }

    .thc-world .ak-dock-corner {
      background:rgba(11,9,6,.8) !important;
      border:1px solid rgba(192,138,70,.32) !important; border-radius:0 !important;
      box-shadow:inset 0 0 0 1px rgba(0,0,0,.6) !important; backdrop-filter:blur(3px) !important;
    }
  `
  );
}

/* ------------------------------------------------------------- stone textures */

// One slab face: mottled stone, strata, waterline, cracks — and the word carved into it.
// Returns the colour map plus an emissive mask that follows the letterforms exactly.
function makeSlabFace(word, seed, wide) {
  const W = 320;
  const H = 768;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d");
  const mask = document.createElement("canvas");
  mask.width = W;
  mask.height = H;
  const mg = mask.getContext("2d");
  mg.fillStyle = "#000000";
  mg.fillRect(0, 0, W, H);

  // 1 · stone ground
  g.fillStyle = "#3B3128";
  g.fillRect(0, 0, W, H);
  const grd = g.createLinearGradient(0, 0, W * 0.4, H);
  grd.addColorStop(0, "rgba(96,80,62,.35)");
  grd.addColorStop(0.45, "rgba(40,34,28,.1)");
  grd.addColorStop(1, "rgba(16,12,9,.55)");
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);

  // 2 · mottling
  for (let i = 0; i < 900; i++) {
    const x = seeded(i * 1.7 + seed) * W;
    const y = seeded(i * 3.3 + seed * 2) * H;
    const r = 2 + seeded(i * 5.1 + seed) * 22;
    const up = seeded(i * 7.7 + seed) > 0.48;
    g.fillStyle = up ? `rgba(122,104,80,${0.02 + seeded(i * 11.3) * 0.07})` : `rgba(12,10,8,${0.03 + seeded(i * 13.1) * 0.12})`;
    g.beginPath();
    g.ellipse(x, y, r, r * (0.5 + seeded(i * 2.9) * 0.9), seeded(i * 3.7) * 3.14, 0, 6.2832);
    g.fill();
  }

  // 3 · sedimentary strata
  for (let s = 0; s < 16; s++) {
    const y0 = (s / 16) * H + seeded(s * 3.1 + seed) * 18;
    g.strokeStyle = s % 3 === 0 ? "rgba(146,124,96,.11)" : "rgba(10,8,6,.2)";
    g.lineWidth = 1 + seeded(s * 7.3) * 2.4;
    g.beginPath();
    g.moveTo(-6, y0);
    for (let x = 0; x <= W + 6; x += 22) {
      g.lineTo(x, y0 + Math.sin(x * 0.021 + s * 1.7) * 5 + (seeded(x + s * 31) - 0.5) * 4);
    }
    g.stroke();
  }

  // 4 · cracks
  for (let c = 0; c < 3; c++) {
    let cx = seeded(c * 5.5 + seed) * W;
    let cy = seeded(c * 9.1 + seed) * H * 0.7;
    g.strokeStyle = "rgba(8,6,5,.5)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(cx, cy);
    for (let s = 0; s < 26; s++) {
      cx += (seeded(c * 3 + s * 1.7) - 0.5) * 14;
      cy += 6 + seeded(c * 7 + s) * 9;
      g.lineTo(cx, cy);
    }
    g.stroke();
  }

  // 5 · algae waterline
  const wl = H * 0.8;
  const wg = g.createLinearGradient(0, wl - 40, 0, H);
  wg.addColorStop(0, "rgba(34,44,30,0)");
  wg.addColorStop(1, "rgba(30,40,26,.72)");
  g.fillStyle = wg;
  g.fillRect(0, wl - 40, W, H - wl + 40);
  g.fillStyle = "rgba(72,86,52,.35)";
  g.fillRect(0, wl, W, 3);

  // 6 · the word, carved glyph over glyph, like a dedicatory stele
  const chars = Array.from(String(word || ""));
  const n = chars.length || 1;
  const padTop = H * 0.055;
  const padBot = H * 0.14;
  const zone = H - padTop - padBot;
  const step = zone / n;
  const size = Math.min(W * (wide ? 0.62 : 0.52), step * 1.06);
  g.textAlign = "center";
  g.textBaseline = "middle";
  mg.textAlign = "center";
  mg.textBaseline = "middle";
  const fam = '"Cormorant Garamond", "Bodoni Moda", "Segoe UI", "Tahoma", serif';
  g.font = `700 ${Math.round(size)}px ${fam}`;
  mg.font = `700 ${Math.round(size)}px ${fam}`;

  const positions = [];
  for (let i = 0; i < n; i++) {
    positions.push({ ch: chars[i], x: W / 2, y: padTop + step * (i + 0.5) });
  }

  // fake relief, lit from the upper left: light lip inside the top-left of the cut,
  // shadow inside the bottom-right, mid tone in the channel.
  for (const p of positions) {
    g.fillStyle = "rgba(150,128,98,.5)";
    g.fillText(p.ch, p.x - 2.5, p.y - 3.2);
  }
  for (const p of positions) {
    g.fillStyle = "rgba(8,6,5,.72)";
    g.fillText(p.ch, p.x + 2.5, p.y + 3.2);
  }
  for (const p of positions) {
    g.fillStyle = "rgba(82,68,52,.95)";
    g.fillText(p.ch, p.x, p.y);
  }
  // a hairline chisel groove around each glyph
  for (const p of positions) {
    g.strokeStyle = "rgba(18,14,10,.5)";
    g.lineWidth = 1;
    g.strokeText(p.ch, p.x, p.y);
  }
  // the emissive mask is exactly the same letterforms
  for (const p of positions) {
    mg.fillStyle = "#FFFFFF";
    mg.fillText(p.ch, p.x, p.y);
  }

  // 7 · edge darkening so each slab has its own weight
  const vg = g.createRadialGradient(W * 0.5, H * 0.42, W * 0.2, W * 0.5, H * 0.5, H * 0.72);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,.55)");
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  const side = g.createLinearGradient(0, 0, W, 0);
  side.addColorStop(0, "rgba(0,0,0,.42)");
  side.addColorStop(0.16, "rgba(0,0,0,0)");
  side.addColorStop(0.84, "rgba(0,0,0,0)");
  side.addColorStop(1, "rgba(0,0,0,.42)");
  g.fillStyle = side;
  g.fillRect(0, 0, W, H);

  return { canvas: cv, mask };
}

// A soft tiling caustic sheet, scrolled across the floor and the water ceiling.
function makeCausticCanvas() {
  const S = 256;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#000000";
  g.fillRect(0, 0, S, S);
  const blobs = 46;
  for (let i = 0; i < blobs; i++) {
    const x = seeded(i * 3.1) * S;
    const y = seeded(i * 7.7) * S;
    const r = 14 + seeded(i * 11.3) * 30;
    const a = 0.05 + seeded(i * 5.5) * 0.13;
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
      const rg = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      rg.addColorStop(0, `rgba(255,238,204,${a})`);
      rg.addColorStop(0.55, `rgba(200,168,120,${a * 0.5})`);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rg;
      g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  // caustic veins
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(255,240,200,${0.03 + seeded(i * 2.7) * 0.06})`;
    g.lineWidth = 1 + seeded(i * 4.4) * 2.4;
    g.beginPath();
    let x = seeded(i * 6.6) * S;
    let y = 0;
    g.moveTo(x, y);
    for (let s = 0; s < 12; s++) {
      x += (seeded(i * 9.9 + s * 1.3) - 0.5) * 42;
      y += S / 12;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.globalCompositeOperation = "source-over";
  return cv;
}

function makeSiltSprite() {
  const S = 32;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const g = cv.getContext("2d");
  const rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  rg.addColorStop(0, "rgba(255,236,206,1)");
  rg.addColorStop(0.4, "rgba(214,176,132,.55)");
  rg.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = rg;
  g.fillRect(0, 0, S, S);
  return cv;
}

/* ------------------------------------------------------------------- the world */

export function mount({ world, track, song, controls, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "thc-world";

  const veil = document.createElement("canvas");
  veil.className = "thc-veil";
  const glWrap = document.createElement("div");
  glWrap.className = "thc-gl";
  const glCanvas = document.createElement("canvas");
  glWrap.appendChild(glCanvas);
  const air = document.createElement("div");
  air.className = "thc-air";

  const colophon = document.createElement("div");
  colophon.className = "thc-colophon";
  colophon.innerHTML = `
    <div class="rule"></div>
    <div class="thc-album"></div>
    <div class="thc-artist"></div>
    <div class="thc-title"></div>
    <div class="thc-meta"><b>${String(song.rank).padStart(2, "0")}</b> · ${track.bpm || 120} BPM · ${Math.floor(
      (track.duration || 200) / 60
    )}:${String(Math.round((track.duration || 200) % 60)).padStart(2, "0")} · ${song.scrobbles}×</div>
  `;
  colophon.querySelector(".thc-album").textContent = song.album || "tahaccet ga qëcha com ibajn";
  colophon.querySelector(".thc-artist").textContent = song.artist || "trhä";
  colophon.querySelector(".thc-title").textContent = song.title || "";
  colophon.querySelector(".thc-album").title = song.album || "";
  const hint = document.createElement("div");
  hint.className = "thc-hint";
  hint.innerHTML = `drag <i>·</i> drift &nbsp; wheel <i>·</i> approach<br>click a stele <i>·</i> move through the nave`;

  root.append(veil, glWrap, air, colophon, hint);
  world.appendChild(root);

  const transport = mountTransport({
    root,
    controls,
    track,
    song,
    variant: "corner",
    theme: {
      ink: BONE,
      dim: "rgba(232,210,172,.5)",
      accent: AMBER,
      accent2: MAUVE,
      bg: "rgba(11,9,6,.8)",
      border: "rgba(192,138,70,.32)",
    },
  });
  scope.add(() => transport.dispose());

  let width = Math.max(1, w);
  let height = Math.max(1, h);
  let ratio = dpr || 1;
  const vctx = veil.getContext("2d");

  /* ---- the words: every non-punctuation token of the title, in order ---------- */
  const tokens = String(song.title || "")
    .split(/\s+/)
    .map((x) => x.replace(/^[-,.;:]+|[-,.;:]+$/g, ""))
    .filter((x) => x && x.length > 0);
  const albumTokens = String(song.album || "tahaccet")
    .split(/\s+/)
    .filter(Boolean);
  const allWords = tokens.length >= 6 ? tokens : tokens.concat(albumTokens);
  // The hero carries the opening of the title; the colonnade carries the rest.
  const heroText = (() => {
    let s = allWords[0] || "tahaccet";
    if (s.length < 6 && allWords[1]) s = `${s} ${allWords[1]}`;
    return s.slice(0, 13);
  })();
  const steleWords = allWords.slice(heroText.includes(" ") ? 2 : 1);
  while (steleWords.length < 12) steleWords.push(allWords[steleWords.length % Math.max(1, allWords.length)] || "ë");

  /* ------------------------------------------------------------------ three.js */
  let kit = null;
  let THREEK = null;
  let orbit = null;
  let picker = null;
  let steles = [];
  let pickList = [];
  let silt = null;
  let siltVel = null;
  let causticFloorTex = null;
  let causticRoofTex = null;
  let waveRing = null;
  let wave = { z: 99, live: false };
  let lastWaveAt = -9;
  let kickPulse = 0;
  let threeReady = false;
  let hovered = null;
  let pointerDown = { x: 0, y: 0 };

  const pointer = makePointer(root, {
    onDown: (st) => {
      pointerDown = { x: st.x, y: st.y };
    },
    onUp: (st, e, moved) => {
      if (moved < 8) punch();
    },
  });
  scope.add(() => pointer.dispose());

  const tracker = makeBeatTracker(4);
  let T = 0;

  function punch() {
    if (!threeReady || !picker || !pickList.length) return;
    const hit = picker.pick(pickList);
    if (!hit) return;
    const st = steles.find((s) => s.mesh === hit.object);
    if (!st) return;
    // a stele is a word: jumping to it lands at that word's place in the piece
    const dur = controls.duration?.() || track.duration || 200;
    controls.seek?.(clamp(st.frac * dur, 0, dur - 1));
    st.flash = 1;
  }

  async function initGl() {
    kit = await makeThreeKit({
      container: root,
      canvas: glCanvas,
      alpha: true,
      antialias: true,
      fov: 40,
      near: 0.2,
      far: 160,
      w: width,
      h: height,
      exposure: 1.12,
      cameraPosition: [0, 2.4, 5],
    });
    THREEK = kit.THREE;
    kit.renderer.setClearAlpha(0);
    kit.scene.background = null;
    kit.scene.fog = new THREEK.FogExp2(0x140e08, 0.0145);

    // cold bone-and-amber studio env: the only specular the stone ever sees
    kit.addStudioEnv(["#F3DCAE", "#9C7040", "#2A2436", "#C9A87A"], {
      base: "#0A0806",
      dist: 13,
      size: 9,
      height: 3.4,
      y: 2.2,
      topColor: "#EAD3A4",
    });

    const key = new THREEK.DirectionalLight(0xf3dcae, 2.1);
    key.position.set(-7, 26, 6);
    kit.scene.add(key);
    const rim = new THREEK.DirectionalLight(0x8a6ea8, 0.5);
    rim.position.set(8, 6, -18);
    kit.scene.add(rim);
    const deep = new THREEK.PointLight(0xc08246, 12, 46, 2);
    deep.position.set(0, 3.4, -30);
    kit.scene.add(deep);
    const nearGlow = new THREEK.PointLight(0xd8a566, 5.5, 26, 2);
    nearGlow.position.set(0, 4.6, 4);
    kit.scene.add(nearGlow);
    kit.scene.add(new THREEK.AmbientLight(0x2b2118, 1.1));

    const causticCv = makeCausticCanvas();
    causticFloorTex = new THREEK.CanvasTexture(causticCv);
    causticFloorTex.wrapS = causticFloorTex.wrapT = THREEK.RepeatWrapping;
    causticFloorTex.repeat.set(5, 9);
    causticRoofTex = new THREEK.CanvasTexture(causticCv);
    causticRoofTex.wrapS = causticRoofTex.wrapT = THREEK.RepeatWrapping;
    causticRoofTex.repeat.set(3, 3);

    /* ---- the flooded flagstones ---- */
    const floorMat = new THREEK.MeshStandardMaterial({
      color: 0x1d1712,
      roughness: 0.58,
      metalness: 0.12,
      envMapIntensity: 0.5,
    });
    const floor = new THREEK.Mesh(new THREEK.PlaneGeometry(120, 140), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -34);
    kit.scene.add(floor);

    const caustic = new THREEK.Mesh(
      new THREEK.PlaneGeometry(120, 140),
      new THREEK.MeshBasicMaterial({
        map: causticFloorTex,
        transparent: true,
        opacity: 0.6,
        blending: THREEK.AdditiveBlending,
        depthWrite: false,
      })
    );
    caustic.rotation.x = -Math.PI / 2;
    caustic.position.set(0, 0.06, -34);
    kit.scene.add(caustic);

    /* ---- the water ceiling, seen from underneath ---- */
    const roof = new THREEK.Mesh(
      new THREEK.PlaneGeometry(120, 140),
      new THREEK.MeshBasicMaterial({
        map: causticRoofTex,
        transparent: true,
        opacity: 0.2,
        blending: THREEK.AdditiveBlending,
        depthWrite: false,
        side: THREEK.DoubleSide,
      })
    );
    roof.rotation.x = Math.PI / 2;
    roof.position.set(0, 17, -34);
    kit.scene.add(roof);

    /* ---- cold shafts dropping through the murk ---- */
    const shaftMat = new THREEK.MeshBasicMaterial({
      color: 0xf0d9a8,
      transparent: true,
      opacity: 0.05,
      blending: THREEK.AdditiveBlending,
      depthWrite: false,
      side: THREEK.DoubleSide,
    });
    const shaftSpecs = [
      [-8.4, -6, 0.14],
      [-3.2, -13, -0.1],
      [3.4, -17, 0.08],
      [8.8, -24, -0.13],
      [-6.2, -27, 0.05],
      [1.2, -34, -0.06],
    ];
    for (const [sx, sz, tilt] of shaftSpecs) {
      const shaft = new THREEK.Mesh(new THREEK.CylinderGeometry(0.9, 3.4, 30, 14, 1, true), shaftMat.clone());
      shaft.position.set(sx, 8, sz);
      shaft.rotation.z = tilt;
      shaft.rotation.x = tilt * 0.4;
      kit.scene.add(shaft);
    }

    /* ---- shared stone ---- */
    const stoneTex = (() => {
      const S = 256;
      const cv2 = document.createElement("canvas");
      cv2.width = S;
      cv2.height = S;
      const g = cv2.getContext("2d");
      g.fillStyle = "#3A3027";
      g.fillRect(0, 0, S, S);
      for (let i = 0; i < 420; i++) {
        const x = seeded(i * 2.1) * S;
        const y = seeded(i * 5.3) * S;
        const r = 1 + seeded(i * 7.9) * 12;
        g.fillStyle = seeded(i * 3.3) > 0.5 ? "rgba(120,102,78,.10)" : "rgba(12,10,8,.16)";
        g.beginPath();
        g.arc(x, y, r, 0, 6.2832);
        g.fill();
      }
      for (let s = 0; s < 6; s++) {
        g.fillStyle = s % 2 ? "rgba(12,10,8,.18)" : "rgba(120,102,78,.07)";
        g.fillRect(0, (s / 6) * S, S, 1 + seeded(s * 4.4) * 2);
      }
      const t = new THREEK.CanvasTexture(cv2);
      t.wrapS = t.wrapT = THREEK.RepeatWrapping;
      t.repeat.set(1, 2);
      return t;
    })();

    const sideMat = new THREEK.MeshStandardMaterial({
      map: stoneTex,
      color: 0x9c8a74,
      roughness: 0.96,
      metalness: 0.04,
      envMapIntensity: 0.45,
    });

    const makeStele = (spec) => {
      const face = makeSlabFace(spec.word, spec.seed, spec.hero);
      const mapTex = new THREEK.CanvasTexture(face.canvas);
      mapTex.anisotropy = 4;
      const maskTex = new THREEK.CanvasTexture(face.mask);
      const faceMat = new THREEK.MeshStandardMaterial({
        map: mapTex,
        bumpMap: mapTex,
        bumpScale: 0.055,
        roughness: 0.93,
        metalness: 0.05,
        envMapIntensity: 0.5,
        emissive: new THREEK.Color(0xffb060),
        emissiveMap: maskTex,
        emissiveIntensity: 0.035,
      });
      const w2 = spec.w;
      const h2 = spec.h;
      const d2 = spec.d;
      const body = new THREEK.Mesh(new THREEK.BoxGeometry(w2, h2, d2), [
        sideMat,
        sideMat,
        sideMat,
        sideMat,
        faceMat,
        sideMat,
      ]);
      body.position.set(0, h2 / 2 + 0.2, 0);
      const group = new THREEK.Group();
      group.add(body);
      // plinth + capital: enough architecture to read as a stele, not a crate
      const plinth = new THREEK.Mesh(new THREEK.BoxGeometry(w2 * 1.2, 0.42, d2 * 1.5), sideMat);
      plinth.position.set(0, 0.21, 0);
      group.add(plinth);
      const cap = new THREEK.Mesh(new THREEK.BoxGeometry(w2 * 1.12, 0.3, d2 * 1.34), sideMat);
      cap.position.set(0, h2 + 0.36, 0);
      group.add(cap);
      const capTop = new THREEK.Mesh(new THREEK.BoxGeometry(w2 * 0.86, 0.16, d2 * 1.0), sideMat);
      capTop.position.set(0, h2 + 0.58, 0);
      group.add(capTop);
      group.position.set(spec.x, 0, spec.z);
      group.rotation.y = spec.rot;
      group.rotation.z = spec.tilt || 0;
      kit.scene.add(group);
      return {
        mesh: body,
        group,
        faceMat,
        baseY: 0,
        z: spec.z,
        frac: spec.frac,
        flash: 0,
        word: spec.word,
        baseRotZ: spec.tilt || 0,
      };
    };

    /* ---- hero at the end of the nave ---- */
    steles.push(
      makeStele({
        word: heroText,
        seed: 3.7,
        hero: true,
        w: 5.0,
        h: 10.4,
        d: 0.9,
        x: 0.4,
        z: -36,
        rot: 0.02,
        frac: 0.02,
      })
    );

    /* ---- two files of columns down the nave ---- */
    const zs = [-4.2, -9.5, -15.2, -21.4, -28.2, -35.4];
    let wi = 0;
    zs.forEach((z, i) => {
      const tall = 6.4 - i * 0.34;
      for (const side of [-1, 1]) {
        const word = steleWords[wi % steleWords.length] || "ë";
        wi++;
        steles.push(
          makeStele({
            word,
            seed: i * 7.3 + (side > 0 ? 2.9 : 0),
            hero: false,
            w: 1.9 - i * 0.06,
            h: tall,
            d: 0.62,
            x: side * (3.5 + i * 0.42) + (seeded(i * 3.1 + side) - 0.5) * 0.4,
            z,
            rot: side > 0 ? -0.34 - i * 0.02 : 0.34 + i * 0.02,
            tilt: (seeded(i * 5.7 + side * 3) - 0.5) * 0.03,
            frac: clamp((i + 1) / 8, 0.08, 0.95),
          })
        );
      }
    });

    /* ---- silt ---- */
    const N = 320;
    const pos = new Float32Array(N * 3);
    siltVel = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (seeded(i * 3.1) - 0.5) * 34;
      pos[i * 3 + 1] = 0.15 + seeded(i * 7.7) * 12;
      pos[i * 3 + 2] = 4 - seeded(i * 11.3) * 50;
      siltVel[i] = 0;
    }
    const geo = new THREEK.BufferGeometry();
    geo.setAttribute("position", new THREEK.BufferAttribute(pos, 3));
    const sprite = new THREEK.CanvasTexture(makeSiltSprite());
    silt = new THREEK.Points(
      geo,
      new THREEK.PointsMaterial({
        map: sprite,
        size: 0.19,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: THREEK.AdditiveBlending,
        sizeAttenuation: true,
      })
    );
    kit.scene.add(silt);

    /* ---- the pressure wave ring ---- */
    waveRing = new THREEK.Mesh(
      new THREEK.TorusGeometry(1, 0.035, 6, 64),
      new THREEK.MeshBasicMaterial({
        color: 0xf2d8a6,
        transparent: true,
        opacity: 0,
        blending: THREEK.AdditiveBlending,
        depthWrite: false,
      })
    );
    waveRing.rotation.x = Math.PI / 2;
    waveRing.position.set(0.4, 1.4, 0);
    kit.scene.add(waveRing);

    orbit = makeOrbitCam(kit.camera, pointer, {
      target: { x: 0.2, y: 3.6, z: -15 },
      radius: 20,
      phi: 1.62,
      theta: 0.03,
      phiMin: 1.5,
      phiMax: 1.78,
      radiusMin: 8,
      radiusMax: 32,
      damping: 3.4,
      speed: 0.0042,
      autoSpin: 0.0045,
    });
    picker = makePicker(THREEK, kit.camera, pointer);
    pickList = steles.map((s) => s.mesh);

    threeReady = true;
  }

  initGl().catch((err) => {
    console.warn("drowned cathedral gl init:", err);
  });
  scope.add(() => {
    if (kit) kit.dispose();
  });

  /* -------------------------------------------------------- painted water veil */
  const veilGrads = { sky: null, floor: null };
  function paintVeil(t, snd) {
    const ctx = vctx;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    // the deep: a vertical umber-to-black wash under the GL layer
    if (!veilGrads.sky || veilGrads.w !== width || veilGrads.h !== height) {
      const g1 = ctx.createLinearGradient(0, 0, 0, height);
      g1.addColorStop(0, "#2A1D12");
      g1.addColorStop(0.34, "#171009");
      g1.addColorStop(0.72, "#0A0704");
      g1.addColorStop(1, "#050403");
      const g2 = ctx.createRadialGradient(width * 0.5, -height * 0.1, 20, width * 0.5, height * 0.1, height * 1.1);
      g2.addColorStop(0, "rgba(240,206,150,0.16)");
      g2.addColorStop(0.5, "rgba(150,104,58,0.05)");
      g2.addColorStop(1, "rgba(0,0,0,0)");
      veilGrads.sky = g1;
      veilGrads.floor = g2;
      veilGrads.w = width;
      veilGrads.h = height;
    }
    ctx.fillStyle = veilGrads.sky;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = veilGrads.floor;
    ctx.fillRect(0, 0, width, height);

    // a few big, soft, hand-drawn silt clouds so the murk is never a flat gradient
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      const cx = width * (0.14 + 0.19 * i) + Math.sin(t * 0.08 + i) * 30;
      const cy = height * (0.34 + 0.12 * (i % 3)) + Math.cos(t * 0.06 + i * 2) * 22;
      const r = Math.max(width, height) * (0.12 + 0.05 * (i % 3));
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, `rgba(196,150,96,${0.026 + snd.mid * 0.02})`);
      rg.addColorStop(1, "rgba(196,150,96,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = "source-over";

    // grain so the stone never looks like plastic
    const dot = 2;
    ctx.globalAlpha = 0.05;
    for (let i = 0; i < 900; i++) {
      const x = (seeded(i * 1.7 + Math.floor(t * 3)) * width) | 0;
      const y = (seeded(i * 3.9 + Math.floor(t * 3)) * height) | 0;
      ctx.fillStyle = i % 2 ? "#000" : "#E8D2AC";
      ctx.fillRect(x, y, dot, dot);
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ driver */
  let lastSeg = -1;
  return {
    onClockStatus(_label, _isYt) {},
    resize(nw, nh, ndpr) {
      width = Math.max(1, nw);
      height = Math.max(1, nh);
      ratio = ndpr || ratio || 1;
      veil.width = Math.floor(width * ratio);
      veil.height = Math.floor(height * ratio);
      veilGrads.sky = null;
      if (kit) kit.resize(width, height, ratio);
    },
    draw(dtRaw, t, sndRaw, dur) {
      const dt = clamp(dtRaw || 0.016, 0.004, 0.05);
      T += dt;
      const snd = sndRaw || { rms: 0, low: 0, mid: 0, high: 0, kick: 0, rawKick: 0, beatPhase: 0, beatPulse: 0, beatIndex: 0, bpm: 120 };
      const trk = tracker.step(dt, t, snd);
      pointer.update(dt);
      kickPulse = Math.max(kickPulse * Math.exp(-dt * 5.4), Math.max(snd.kick, trk.kickHit ? 1 : 0));

      paintVeil(t, snd);

      if (threeReady && kit) {
        try {
          orbit.update(dt);

          // the kick: a pressure wave travelling down the nave, lifting the silt
          if ((trk.kickHit || snd.rawKick > 0.5) && T - lastWaveAt > 0.6) {
            lastWaveAt = T;
            wave = { z: 7, live: true };
          }
          if (wave.live) {
            wave.z -= dt * 30;
            if (wave.z < -46) wave.live = false;
            const r = clamp((6 - wave.z) * 0.34, 1, 13);
            waveRing.position.z = wave.z;
            waveRing.scale.set(r, r, 1);
            waveRing.material.opacity = 0.2 * clamp(1 - (6 - wave.z) / 54, 0, 1) * (0.5 + kickPulse * 0.5);
          } else {
            waveRing.material.opacity = 0;
          }

          // hover: the carving lights from within
          const hit = picker.pick(pickList);
          const target = hit ? steles.find((s) => s.mesh === hit.object) : null;
          if (target !== hovered) hovered = target || null;

          for (const st of steles) {
            const near = Math.abs(st.z - wave.z);
            const wavePulse = wave.live ? clamp(1 - near / 4.5, 0, 1) : 0;
            const glow = st === hovered ? 1 : 0;
            st.flash = Math.max(st.flash * Math.exp(-dt * 2.4), wavePulse * 0.55);
            const want = 0.035 + glow * 1.05 + st.flash * 0.5 + snd.low * 0.06 + kickPulse * 0.05;
            st.faceMat.emissiveIntensity += (want - st.faceMat.emissiveIntensity) * clamp(dt * 7, 0, 1);
            st.faceMat.emissive.setHex(glow > 0.5 ? 0xffc47a : 0xb8763a);
            // a slow, heavy sway as the wavefront passes
            st.group.rotation.z = st.baseRotZ + Math.sin(T * 0.28 + st.z * 0.2) * 0.004 + wavePulse * 0.006;
          }

          // silt drifts, and the wavefront lifts it off the stones
          if (silt) {
            const arr = silt.geometry.attributes.position.array;
            for (let i = 0; i < arr.length; i += 3) {
              const idx = i / 3;
              const zi = arr[i + 2];
              const inBand = wave.live && Math.abs(zi - wave.z) < 5.5;
              if (inBand) siltVel[idx] = Math.min(1.6, siltVel[idx] + dt * 3.2);
              siltVel[idx] *= Math.exp(-dt * 0.9);
              arr[i + 1] += (0.055 + snd.rms * 0.09 + siltVel[idx] * 1.5) * dt;
              arr[i] += Math.sin(T * 0.22 + idx * 0.7) * dt * 0.16;
              if (arr[i + 1] > 13.5) arr[i + 1] = 0.1;
            }
            silt.geometry.attributes.position.needsUpdate = true;
            silt.material.opacity = 0.5 + snd.high * 0.24;
          }

          // caustics crawl: two scrolling sheets at different speeds
          if (causticFloorTex) {
            causticFloorTex.offset.set(T * 0.012, T * 0.02);
            causticRoofTex.offset.set(-T * 0.018, T * 0.009);
          }

          // the camera breathes with the low end, never shakes sideways
          const camBaseline = 3.1;
          kit.camera.position.y += (camBaseline + snd.low * 0.16 - kit.camera.position.y) * 0.02;
          kit.render();
        } catch (err) {
          console.warn("drowned cathedral frame:", err);
        }
      }

      const seg = Math.floor(t / 26);
      if (seg !== lastSeg) lastSeg = seg;
      transport.update(t, dur);
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
