// Flagship Album World: trhä — "7um'ad6ejja o5tovaj" (#22 qé6ënide, 10:08, 86 BPM)
//
// Round 2 Polished Asymmetric Darkroom Reliquary Layout:
// - Full-bleed 16:9 scorched darkroom forest void (#090504 -> #1B0F0A) with soft receding
//   pine-trunk silhouettes, coarse silver-halide film grain, asymmetric bottom-left
//   phosphorescent emerald moss-spore mist, and dramatic movement-reactive lighting:
//     * Movement III (star-lily storm): blazing crimson safelight + swirling sparks
//     * Movement IV (hushed clearing): dimmed ember -> serene pale-lavender & emerald moonlight
//     * Movement V (cathedral of endlhëtonëg): soaring cathedral light shafts + molten gold-crimson halo!
// - CENTER-LEFT FLOATING DARKROOM SHRINE: 022.jpg softly feathered on ALL 4 darkroom edges
//   (including softened upper-left!) while keeping its bottom-left scarlet-bordered emerald
//   sigil plate razor-sharp.
// - SCULPTED 3D FORGED-IRON KEY OF ENDLHËTONËG ("trhä" = key) with real warm ember + pale
//   moonlight specular volume, counter-rotating thorny crimson halos, genuinely sculpted
//   3D CUPPED TRUMPET GHOST-LILIES (not flat 2D daisies!), and GNARLED ORGANIC 3D CRIMSON
//   BRIAR-SAPLINGS (TubeGeometry along crooked splines — ZERO stick-trees, ZERO text overlap!).

import * as THREE from "../lib/three.module.min.js";
import { clamp, makeBeatTracker, seeded } from "../rhythm.js";
import { wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-trha-v2";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .tr-world {
      position: relative; width: 100%; height: 100%; overflow: hidden;
      background: #090504; color: #F2ECF5;
      font-family: "IM Fell English", Georgia, serif;
      user-select: none;
    }
    .tr-bg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; }
    .tr-cover-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 2; pointer-events: none; }
    .tr-three { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 4; pointer-events: none; }
    .tr-three canvas { width: 100% !important; height: 100% !important; display: block; }

    /* Upper-right minimal darkroom nav */
    .tr-top-right {
      position: absolute; top: 22px; right: 30px; z-index: 14;
      display: flex; align-items: center; gap: 12px; pointer-events: none;
    }
    .tr-realm-chip {
      font-family: "Cinzel Decorative", Georgia, serif; font-size: 9.5px;
      letter-spacing: 0.24em; color: rgba(232, 214, 236, 0.58);
      text-transform: uppercase;
    }
    .tr-pill {
      pointer-events: auto; appearance: none; cursor: pointer;
      background: rgba(14, 7, 6, 0.76); color: #F2ECF5;
      border: 1px solid rgba(238, 30, 22, 0.52);
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.14em; text-transform: uppercase; padding: 6px 13px;
      border-radius: 1px; backdrop-filter: blur(6px);
      transition: background .16s, border-color .16s, color .16s;
    }
    .tr-pill:hover { background: #C81A14; border-color: #FF6B22; color: #FFF8F4; }

    /* Upper-left grimoire title tucked cleanly in the nocturnal void */
    .tr-head {
      position: absolute; top: 24px; left: 36px; z-index: 12;
      max-width: 315px; pointer-events: auto;
    }
    .tr-sigil-row {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 3px 10px; border: 1px solid rgba(238, 30, 22, 0.54);
      background: rgba(8, 18, 9, 0.68);
      box-shadow: 0 0 18px rgba(36, 138, 34, 0.24);
      margin-bottom: 10px;
    }
    .tr-star { color: #EE1E16; font-size: 10px; text-shadow: 0 0 8px rgba(255, 92, 28, 0.9); }
    .tr-num {
      font-family: "Cinzel Decorative", Georgia, serif; font-size: 10.5px;
      letter-spacing: 0.24em; color: #F5EDF8; font-weight: 700;
    }
    .tr-title-link { text-decoration: none; color: inherit; display: block; }
    .tr-title-link:hover .tr-title { text-shadow: 0 0 28px rgba(249, 246, 250, 0.85), 0 0 14px rgba(238, 30, 22, 0.55); }
    .tr-title {
      font-family: "IM Fell English", Georgia, serif; font-style: italic;
      font-size: clamp(34px, 3.6vw, 48px); line-height: 0.98;
      color: #F9F5FB; letter-spacing: 0.015em;
      text-shadow: 0 0 24px rgba(214, 194, 212, 0.45), 0 3px 14px rgba(9, 5, 4, 0.95);
      transition: text-shadow .2s ease;
    }
    .tr-rule {
      margin: 9px 0 8px; height: 1px; width: 160px;
      background: linear-gradient(90deg, #EE1E16 0%, #FF761E 36%, rgba(214, 194, 212, 0.42) 72%, transparent 100%);
    }
    .tr-sub {
      font-family: "IM Fell English", Georgia, serif; font-size: 15px;
      color: rgba(226, 210, 228, 0.84); letter-spacing: 0.03em;
    }
    .tr-meta {
      margin-top: 5px; font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 9.5px; letter-spacing: 0.16em; text-transform: uppercase;
      color: rgba(178, 152, 134, 0.72);
    }

    /* Far-left vertical Luclürh grimoire spine (100% clear of 3D lilies!) */
    .tr-spine {
      position: absolute; left: 16px; top: 53%; transform: translateY(-50%); z-index: 12;
      writing-mode: vertical-rl; text-orientation: mixed;
      font-family: "Cinzel Decorative", Georgia, serif; font-size: 9.5px;
      letter-spacing: 0.34em; color: rgba(186, 162, 144, 0.68);
      text-shadow: 0 2px 12px rgba(6, 3, 2, 0.95);
      pointer-events: none;
    }
    .tr-spine b { color: rgba(94, 214, 76, 0.85); font-weight: 400; }

    /* Lower-right 7-movement & conlang atmosphere cartouche (100% clear of saplings & Key!) */
    .tr-movement {
      position: absolute; right: 34px; bottom: 96px; z-index: 12;
      max-width: 345px; text-align: right; pointer-events: none;
      padding: 11px 15px 11px 28px;
      border-right: 2px solid rgba(238, 30, 22, 0.78);
      background: linear-gradient(270deg, rgba(10, 5, 4, 0.86) 0%, rgba(10, 5, 4, 0.56) 70%, transparent 100%);
    }
    .tr-mov-kicker {
      font-family: "Cinzel Decorative", Georgia, serif; font-size: 10px;
      letter-spacing: 0.24em; color: #FF7326; text-transform: uppercase;
      text-shadow: 0 0 12px rgba(238, 30, 22, 0.65);
    }
    .tr-mov-name {
      margin-top: 4px; font-family: "IM Fell English", Georgia, serif; font-style: italic;
      font-size: clamp(20px, 2.0vw, 27px); line-height: 1.12; color: #FAF6FC;
      text-shadow: 0 0 18px rgba(214, 194, 212, 0.45), 0 2px 10px rgba(8, 4, 3, 0.98);
    }
    .tr-conlang {
      margin-top: 6px; font-family: "Cormorant Garamond", Georgia, serif; font-style: italic;
      font-size: 14.5px; letter-spacing: 0.14em; color: rgba(226, 208, 230, 0.82);
    }

    /* Slim charred-umber darkroom transport dock */
    .tr-dock {
      position: absolute; left: 34px; right: 34px; bottom: 14px; z-index: 14;
      display: flex; flex-direction: column; gap: 5px;
      padding: 7px 14px 8px;
      background: rgba(12, 7, 5, 0.78);
      border: 1px solid rgba(114, 62, 42, 0.36);
      border-top: 1px solid rgba(238, 30, 22, 0.46);
      backdrop-filter: blur(8px);
    }
    .tr-graph-wrap { width: 100%; height: 22px; cursor: pointer; }
    .tr-graph { width: 100%; height: 22px; display: block; }
    .tr-rail { position: relative; width: 100%; height: 2px; background: rgba(214, 194, 212, 0.18); cursor: pointer; }
    .tr-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: linear-gradient(90deg, #248A22 0%, #EE1E16 62%, #FF921F 100%); }
    .tr-knob {
      position: absolute; top: 50%; left: 0%; width: 10px; height: 10px;
      background: #FF6E24; border: 1px solid #FAF6FC;
      box-shadow: 0 0 12px #EE1E16;
      transform: translate(-50%, -50%) rotate(45deg); pointer-events: none;
    }
    .tr-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .tr-grp { display: flex; align-items: center; gap: 10px; }
    .tr-btn {
      appearance: none; border: none; background: transparent; color: rgba(242, 236, 245, 0.82); cursor: pointer;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 600;
      letter-spacing: 0.08em; text-transform: uppercase; padding: 2px 5px;
    }
    .tr-btn:hover { color: #FF7624; }
    .tr-btn.primary {
      border: 1px solid rgba(238, 30, 22, 0.58); color: #FAF6FC; padding: 2px 10px; border-radius: 1px;
    }
    .tr-btn.primary:hover { background: #C81A14; }
    .tr-time {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px;
      color: rgba(214, 194, 212, 0.74); font-variant-numeric: tabular-nums;
    }
    .tr-vol {
      -webkit-appearance: none; appearance: none; width: 68px; height: 3px; border-radius: 99px;
      background: rgba(238, 30, 22, 0.28); outline: none; cursor: pointer;
    }
    .tr-vol::-webkit-slider-thumb {
      -webkit-appearance: none; appearance: none; width: 10px; height: 10px;
      border-radius: 50%; background: #FF6E24;
    }
  `;
  document.head.appendChild(st);
}

// 7 movements with distinct atmospheric color/lighting moods!
const MOVEMENTS = [
  { t: 0, roman: "MOVEMENT I", name: "threshold of moss & darkroom", glyphs: "qé6ënide · trhä · endlhëtonëg", mood: "moss" },
  { t: 10, roman: "MOVEMENT II", name: "ember sapling tremolo", glyphs: "7um’ad6ejja · o5tovaj · luclürh", mood: "ember" },
  { t: 110, roman: "MOVEMENT III", name: "star-lily storm", glyphs: "ca sí5t eha ana s4ahe · qé6ënide", mood: "storm" },
  { t: 220, roman: "MOVEMENT IV", name: "the hushed clearing", glyphs: "trhä — key to true perfect magic", mood: "clearing" },
  { t: 248, roman: "MOVEMENT V", name: "cathedral of endlhëtonëg", glyphs: "7un cavvajqotbahnín da ketuc", mood: "cathedral" },
  { t: 435, roman: "MOVEMENT VI", name: "pale fae shimmer", glyphs: "pah’lejra · tu4ën ya êja3ën da", mood: "clearing" },
  { t: 515, roman: "MOVEMENT VII", name: "dissolution into ash & spores", glyphs: "qé6ënide · 7um’ad6ejja o5tovaj", mood: "storm" },
];

// High-contrast forged-iron darkroom studio PMREM so wrought iron gleams in 3D volume!
function buildDarkroomEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x160d0b);
  const panel = (col, x, y, z, pw, ph) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, ph),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  panel(0xff7236, 5.2, 4.0, 4.6, 6.8, 4.8);  // Warm molten ember specular key
  panel(0xfaf2ff, -4.6, 4.8, 4.8, 6.2, 4.6); // Bright pale-lavender moonlight edge highlight
  panel(0x42c43e, -5.4, -3.4, 3.2, 5.8, 4.2);// Phosphorescent emerald moss under-bounce
  panel(0xffb478, 0.5, 6.0, 2.2, 5.0, 3.2);  // Overhead cathedral rim strip
  panel(0x7d1410, 0.0, -5.0, -3.5, 8.0, 4.0);// Deep crimson bounce
  const tex = pmrem.fromScene(sc, 0.03).texture;
  pmrem.dispose();
  return tex;
}

function makeGlowSpriteTex(innerHex, outerHex) {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  gr.addColorStop(0, innerHex);
  gr.addColorStop(0.4, outerHex);
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function buildFourPointStar(size, mat) {
  const s = new THREE.Shape();
  const rOut = size;
  const rIn = size * 0.22;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = (i / 8) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: size * 0.16, bevelEnabled: true, bevelThickness: size * 0.05, bevelSize: size * 0.03, bevelSegments: 1,
  });
  geo.center();
  return new THREE.Mesh(geo, mat);
}

// Sculpted 3D Forged Blackened-Iron Key of Endlhëtonëg ("trhä" = key)
function buildTrhaKey(envMap) {
  const group = new THREE.Group();

  // Hand-forged gunmetal/blackened iron that catches real moonlight & ember speculars!
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x4b3f42,
    metalness: 0.88,
    roughness: 0.28,
    envMap,
    envMapIntensity: 2.25,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff4c1e,
    emissive: 0xee2414,
    emissiveIntensity: 1.45,
    metalness: 0.45,
    roughness: 0.24,
    envMap,
    envMapIntensity: 1.5,
  });
  const ghostSilverMat = new THREE.MeshStandardMaterial({
    color: 0xefe6f6,
    metalness: 0.90,
    roughness: 0.16,
    envMap,
    envMapIntensity: 2.1,
  });

  // 1. Ornate gothic pointed trefoil bow
  const bowGroup = new THREE.Group();
  bowGroup.position.y = 0.86;
  group.add(bowGroup);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.052, 16, 52), ironMat);
  outerRing.scale.set(0.86, 1.18, 1);
  bowGroup.add(outerRing);

  // Inner beveled silver-lavender filigree trim ring for sculptural depth
  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.016, 10, 48), ghostSilverMat);
  trimRing.scale.set(0.86, 1.18, 1);
  trimRing.position.z = 0.025;
  bowGroup.add(trimRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.022, 10, 4), emberMat);
  innerRing.rotation.z = Math.PI / 4;
  innerRing.scale.set(0.84, 1.16, 1);
  bowGroup.add(innerRing);

  for (const [ox, oy, rz, sc] of [[0, 0.64, 0, 1.05], [-0.37, 0.35, 0.58, 0.74], [0.37, 0.35, -0.58, 0.74]]) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.056 * sc, 0.28 * sc, 6), ironMat);
    spike.position.set(ox, oy, 0);
    spike.rotation.z = rz;
    bowGroup.add(spike);
  }

  const heartStar = buildFourPointStar(0.22, emberMat);
  bowGroup.add(heartStar);

  // 2. Fluted faceted shaft & turned gothic collar rings
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 1.72, 8), ironMat);
  shaft.position.y = -0.34;
  group.add(shaft);

  for (const [cy, rad, mat] of [[0.34, 0.115, ghostSilverMat], [0.24, 0.09, emberMat], [-0.28, 0.082, ghostSilverMat], [-1.18, 0.072, ghostSilverMat]]) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.024, 12, 24), mat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = cy;
    group.add(collar);
  }
  const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), emberMat);
  tipGem.position.y = -1.28;
  tipGem.scale.set(0.88, 1.55, 0.88);
  group.add(tipGem);

  // 3. Asymmetric gothic ward-bits with beveled highlights
  const bit1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.072, 0.052), ironMat);
  bit1.position.set(0.21, -0.78, 0);
  group.add(bit1);
  const bit2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.062, 0.048), ironMat);
  bit2.position.set(0.16, -0.96, 0);
  group.add(bit2);
  const bitBridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.052), emberMat);
  bitBridge.position.set(0.34, -0.87, 0);
  group.add(bitBridge);
  const bitNotch = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.048, 0.044), ghostSilverMat);
  bitNotch.position.set(-0.11, -0.87, 0);
  group.add(bitNotch);

  // 4. Two interlocking 3D Scarlet Thorny Gothic Halo Arcs
  const halo1 = new THREE.Group();
  const halo2 = new THREE.Group();
  const buildThornyArc = (radius, arcLen, thornCount, mat) => {
    const g = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.019, 10, 52, arcLen), mat);
    g.add(arc);
    for (let i = 0; i < thornCount; i++) {
      const a = (i / Math.max(1, thornCount - 1)) * arcLen;
      const th = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.15 + (i % 2) * 0.06, 5), mat);
      const out = i % 2 === 0 ? 1 : -1;
      th.position.set(Math.cos(a) * (radius + out * 0.062), Math.sin(a) * (radius + out * 0.062), 0);
      th.rotation.z = a - Math.PI / 2 + (out < 0 ? Math.PI : 0) + 0.24 * out;
      g.add(th);
    }
    return g;
  };
  halo1.add(buildThornyArc(1.16, Math.PI * 1.48, 16, emberMat));
  halo1.rotation.set(0.38, -0.35, 0.2);
  halo2.add(buildThornyArc(1.38, Math.PI * 1.24, 14, ironMat));
  halo2.rotation.set(-0.42, 0.48, 2.4);
  group.add(halo1, halo2);

  // 5. Orbiting 4-point scarlet & pale-silver star-glints
  const stars = [];
  for (let i = 0; i < 8; i++) {
    const st = buildFourPointStar(0.08 + (i % 3) * 0.032, i % 3 === 0 ? ghostSilverMat : emberMat);
    const a = (i / 8) * Math.PI * 2;
    const rad = 1.22 + (i % 2) * 0.36;
    st.userData = { a, rad, yOff: (i - 3.5) * 0.24, spd: (i % 2 === 0 ? 1 : -1) * (0.28 + i * 0.035) };
    group.add(st);
    stars.push(st);
  }

  return { group, heartStar, halo1, halo2, stars, emberMat, ironMat };
}

// Sculpt a genuine 3D CUPPED TRUMPET STAR-LILY (curved 3D ribbed petals + chalice depth + stamen filaments!)
function buildSculptedTrumpetLily(scale, envMap) {
  const lily = new THREE.Group();

  // Build one arched, furrowed 3D lily petal mesh with central midrib crease & curled-back pointed tip!
  const segU = 8, segV = 14;
  const positions = [];
  const colors = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = base inside chalice, 1 = pointed flared tip
    const widthProfile = Math.sin(Math.pow(v, 0.72) * Math.PI) * 0.165;
    // Trumpet arch: rises forward in +Z from chalice throat, then curls gracefully outward in Y and back in Z!
    const archY = Math.pow(v, 1.35) * 0.56;
    const archZ = Math.sin(v * Math.PI * 0.88) * 0.24 - Math.pow(v, 2.6) * 0.18;

    for (let iu = 0; iu <= segU; iu++) {
      const u = (iu / segU) * 2 - 1; // -1..+1 across petal width
      const x = u * widthProfile;
      // Cupped V-furrow along central midrib + rolled edges for authentic 3D sculptural shading!
      const cupZ = (1 - u * u) * 0.045 * Math.sin(v * Math.PI) - Math.abs(u) * 0.025;
      positions.push(x, archY, archZ + cupZ);

      // Vertex gradient: deep shaded mauve-lavender throat (#6E5476) -> luminous pearlescent ghost-white tips (#FAF6FC)!
      const cBase = new THREE.Color(0x6c5274);
      const cMid = new THREE.Color(0xd5c0db);
      const cTip = new THREE.Color(0xfcf9fe);
      const c = v < 0.45
        ? cBase.clone().lerp(cMid, v / 0.45)
        : cMid.clone().lerp(cTip, (v - 0.45) / 0.55);
      colors.push(c.r, c.g, c.b);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  petalGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  petalGeo.setIndex(indices);
  petalGeo.computeVertexNormals();

  const petalMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    emissive: 0x9e82a8,
    emissiveIntensity: 0.24,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.45,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    envMap,
    envMapIntensity: 0.9,
  });

  // 3 inner + 3 outer staggered trumpet petals angled in true 3D chalice form
  for (let i = 0; i < 6; i++) {
    const holder = new THREE.Group();
    const isOuter = i % 2 === 1;
    holder.rotation.z = (i / 6) * Math.PI * 2;
    const pMesh = new THREE.Mesh(petalGeo, petalMat);
    pMesh.rotation.x = isOuter ? -0.58 : -0.36;
    pMesh.position.z = isOuter ? -0.025 : 0.015;
    holder.add(pMesh);
    lily.add(holder);
  }

  // Slender curved 3D stamens arching out of the trumpet chalice with warm ember-gold anthers!
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xe6d6eb, roughness: 0.5 });
  const antherMat = new THREE.MeshStandardMaterial({
    color: 0xff8d4c, emissive: 0xd93a18, emissiveIntensity: 0.9, roughness: 0.4,
  });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0.02),
      new THREE.Vector3(Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.16),
      new THREE.Vector3(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.28),
    ]);
    lily.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.0065, 5, false), stemMat));
    const anther = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), antherMat);
    anther.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.28);
    anther.scale.set(1.5, 0.7, 0.7);
    anther.rotation.z = a;
    lily.add(anther);
  }

  // Delicate arched dark-umber stem behind chalice
  const stalkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -0.02),
    new THREE.Vector3(0.04, -0.18, -0.22),
    new THREE.Vector3(-0.02, -0.45, -0.32),
  ]);
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x3a2018, roughness: 0.75 });
  lily.add(new THREE.Mesh(new THREE.TubeGeometry(stalkCurve, 8, 0.016, 6, false), stalkMat));

  lily.scale.setScalar(scale);
  return { lily, petalMat };
}

// Sculpt gnarled, organic 3D crimson darkroom briar-saplings using curved tapered TubeGeometry splines!
function buildGnarledBriarSapling(height, seedFn) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x9c1610,
    emissive: 0xb81a12,
    emissiveIntensity: 0.65,
    roughness: 0.58,
    metalness: 0.18,
  });

  // Helper to build a tapered crooked TubeGeometry along a 3D spline
  const makeTaperedBranch = (pts, rStart, rEnd, tubularSegs = 16) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, tubularSegs, rStart, 6, false);
    const pos = geo.attributes.position;
    const rings = tubularSegs + 1;
    const radSegs = 7;
    for (let i = 0; i < rings; i++) {
      const frac = i / tubularSegs;
      const center = curve.getPointAt(frac);
      const scaleR = (rStart + (rEnd - rStart) * frac) / Math.max(0.001, rStart);
      for (let j = 0; j < radSegs; j++) {
        const idx = i * radSegs + j;
        if (idx >= pos.count) continue;
        pos.setXYZ(
          idx,
          center.x + (pos.getX(idx) - center.x) * scaleR,
          center.y + (pos.getY(idx) - center.y) * scaleR,
          center.z + (pos.getZ(idx) - center.z) * scaleR
        );
      }
    }
    geo.computeVertexNormals();
    return { mesh: new THREE.Mesh(geo, mat), curve };
  };

  // Crooked organic main trunk
  const trunkPts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((seedFn() - 0.5) * 0.24, height * 0.28, (seedFn() - 0.5) * 0.14),
    new THREE.Vector3((seedFn() - 0.5) * 0.34, height * 0.58, (seedFn() - 0.5) * 0.18),
    new THREE.Vector3((seedFn() - 0.5) * 0.28, height * 0.84, (seedFn() - 0.5) * 0.14),
    new THREE.Vector3((seedFn() - 0.5) * 0.20, height, (seedFn() - 0.5) * 0.12),
  ];
  const { mesh: trunkMesh, curve: trunkCurve } = makeTaperedBranch(trunkPts, 0.036, 0.007, 18);
  g.add(trunkMesh);

  // Asymmetric gnarled secondary boughs & forked darkroom twigs
  const boughs = 6;
  for (let i = 0; i < boughs; i++) {
    const frac = 0.26 + (i / boughs) * 0.66;
    const p0 = trunkCurve.getPointAt(frac);
    const side = (i % 2 === 0 ? 1 : -1) * (0.75 + seedFn() * 0.55);
    const reach = (0.32 + (1 - frac) * 0.44) * (0.7 + seedFn() * 0.5);
    const p1 = new THREE.Vector3(p0.x + side * reach * 0.48, p0.y + reach * (0.28 + seedFn() * 0.24), p0.z + (seedFn() - 0.5) * 0.18);
    const p2 = new THREE.Vector3(p0.x + side * reach, p0.y + reach * (0.42 + seedFn() * 0.35), p0.z + (seedFn() - 0.5) * 0.24);
    const { mesh: bMesh, curve: bCurve } = makeTaperedBranch([p0, p1, p2], 0.017 * (1.15 - frac * 0.5), 0.0035, 10);
    g.add(bMesh);

    // Forked fine sub-twig for organic silhouette
    if (i % 2 === 0) {
      const f0 = bCurve.getPointAt(0.55);
      const f1 = new THREE.Vector3(f0.x + side * 0.14, f0.y + 0.16 + seedFn() * 0.12, f0.z + (seedFn() - 0.5) * 0.1);
      const f2 = new THREE.Vector3(f1.x + side * 0.08, f1.y + 0.14, f1.z + (seedFn() - 0.5) * 0.08);
      g.add(makeTaperedBranch([f0, f1, f2], 0.008, 0.002, 6).mesh);
    }
  }

  return { g, mat };
}

export async function mount({ world, track, controls, coverImg, w, h, dpr: initDpr }) {
  injectStyles();
  const root = world;
  const ytHref = track.youtubeId ? `https://www.youtube.com/watch?v=${track.youtubeId}` : "#";

  root.innerHTML = `
    <div class="tr-world">
      <canvas class="tr-bg-canvas"></canvas>
      <canvas class="tr-cover-canvas"></canvas>
      <div class="tr-three"></div>

      <div class="tr-top-right">
        <span class="tr-realm-chip">ENDLHËTONËG · KEY</span>
        <button type="button" class="tr-pill" data-act="close">← wall</button>
      </div>

      <header class="tr-head">
        <div class="tr-sigil-row">
          <span class="tr-star">✦</span>
          <span class="tr-num">XXII · ${String(track.rank).padStart(2, "0")}</span>
          <span class="tr-star">✦</span>
        </div>
        <a class="tr-title-link" href="${ytHref}" target="_blank" rel="noopener">
          <div class="tr-title">${track.title}</div>
        </a>
        <div class="tr-rule"></div>
        <div class="tr-sub">${track.artist} — ${track.album}</div>
        <div class="tr-meta">2026 · 86 BPM · CONLANG OPUS</div>
      </header>

      <div class="tr-spine">LUCLÜRH · ENDLHËTONËG · <b>TRHÄ = KEY</b></div>

      <aside class="tr-movement">
        <div class="tr-mov-kicker"></div>
        <div class="tr-mov-name"></div>
        <div class="tr-conlang"></div>
      </aside>

      <footer class="tr-dock">
        <div class="tr-graph-wrap" data-role="seek-area"><canvas class="tr-graph" data-role="graph"></canvas></div>
        <div class="tr-rail" data-role="rail"><div class="tr-fill" data-role="fill"></div><div class="tr-knob" data-role="knob"></div></div>
        <div class="tr-row">
          <div class="tr-grp">
            <button type="button" class="tr-btn" data-act="prev">← prev</button>
            <button type="button" class="tr-btn primary" data-act="play">pause</button>
            <button type="button" class="tr-btn" data-act="next">next →</button>
            <span class="tr-time" data-role="time">0:00 / 0:00</span>
          </div>
          <div class="tr-grp">
            <button type="button" class="tr-btn" data-act="clock">audio: yt</button>
            <input class="tr-vol" data-role="vol" type="range" min="0" max="100" value="80" aria-label="Volume">
          </div>
        </div>
      </footer>
    </div>
  `;

  const scope = root.querySelector(".tr-world");
  const bgCanvas = scope.querySelector(".tr-bg-canvas");
  const bgCtx = bgCanvas.getContext("2d");
  const covCanvas = scope.querySelector(".tr-cover-canvas");
  const covCtx = covCanvas.getContext("2d");
  const threeHost = scope.querySelector(".tr-three");
  const movKickerEl = scope.querySelector(".tr-mov-kicker");
  const movNameEl = scope.querySelector(".tr-mov-name");
  const conlangEl = scope.querySelector(".tr-conlang");

  const transport = wireTransport(scope, controls, {
    pause: "pause", play: "play", yt: "audio: yt", visual: "audio: clock",
  });
  const beatTracker = makeBeatTracker(4);
  let rngN = track.rank * 7919 + 2026;
  const rand = () => seeded(++rngN);

  const maskCanvas = document.createElement("canvas");
  const maskCtx = maskCanvas.getContext("2d");

  const grainCanvas = document.createElement("canvas");
  grainCanvas.width = 140; grainCanvas.height = 140;
  const gg = grainCanvas.getContext("2d");
  const gImg = gg.createImageData(140, 140);
  for (let i = 0; i < gImg.data.length; i += 4) {
    const v = 100 + Math.floor((rand() - 0.5) * 145);
    gImg.data[i] = v;
    gImg.data[i + 1] = v - 6;
    gImg.data[i + 2] = v - 10;
    gImg.data[i + 3] = 28;
  }
  gg.putImageData(gImg, 0, 0);

  const bgTrunks = Array.from({ length: 18 }, (_, i) => ({
    x: (i / 17) * 1.04 - 0.02 + (rand() - 0.5) * 0.04,
    w: 14 + rand() * 44,
    tilt: (rand() - 0.5) * 28,
    alpha: 0.16 + rand() * 0.34,
  }));

  // ── Three.js Full-Viewport Nocturnal Reliquary Space ────────────────────
  let renderer, scene, camera, envMap;
  let keyRig = null;
  const lilies = [];
  const saplings = [];
  let sporePoints, emberPoints;
  let threeReady = false;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    threeHost.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 80);
    camera.position.set(0, 0.05, 8.2);
    envMap = buildDarkroomEnv(renderer);

    // Rich sculptural lighting on forged iron Key + 3D cupped trumpet lilies!
    const crimsonLight = new THREE.PointLight(0xff521c, 7.2, 16);
    crimsonLight.position.set(3.6, 1.8, 3.4);
    scene.add(crimsonLight);
    scene.userData.crimsonLight = crimsonLight;

    const moonLight = new THREE.DirectionalLight(0xf6ecff, 2.35);
    moonLight.position.set(-4.2, 5.2, 4.5);
    scene.add(moonLight);
    scene.userData.moonLight = moonLight;

    const keyRimLight = new THREE.PointLight(0xdcc6ec, 4.8, 12);
    keyRimLight.position.set(1.3, 2.4, 3.0);
    scene.add(keyRimLight);
    scene.userData.keyRimLight = keyRimLight;

    const mossGlow = new THREE.PointLight(0x36c234, 2.6, 12);
    mossGlow.position.set(-3.6, -2.2, 2.6);
    scene.add(mossGlow);
    scene.userData.mossGlow = mossGlow;

    // 1. Right Sanctuary 3D Hero: Sculpted Forged-Iron Key of Endlhëtonëg
    keyRig = buildTrhaKey(envMap);
    keyRig.group.position.set(2.52, 0.62, 0.38);
    keyRig.group.scale.setScalar(0.92);
    scene.add(keyRig.group);

    // 2. 5 Sculpted 3D Cupped Trumpet Ghost-Lilies — tilted organically in 3D & 100% clear of spine text + Key!
    const lilyCoords = [
      // Left nocturnal wing (strictly clear of left vertical spine x > -2.95 & upper-left title!)
      { x: -2.72, y: -0.25, z: 0.65, sc: 0.86, rx: 0.52, ry: 0.78, rz: -0.22 },
      { x: -2.48, y: -1.52, z: -0.25, sc: 0.68, rx: 0.38, ry: 0.64, rz: 0.18 },
      // Upper bridge framing the center-left shrine
      { x: -1.68, y: 1.98, z: -0.65, sc: 0.62, rx: 0.64, ry: 0.42, rz: -0.14 },
      // Right sanctuary framing the Key (clear of Key wards & clear of lower-right movement text!)
      { x: 1.24, y: 1.72, z: -0.45, sc: 0.72, rx: 0.56, ry: -0.68, rz: 0.24 },
      { x: 3.92, y: 1.28, z: 0.35, sc: 0.82, rx: 0.48, ry: -0.82, rz: -0.28 },
    ];
    for (const lc of lilyCoords) {
      const { lily, petalMat } = buildSculptedTrumpetLily(lc.sc, envMap);
      lily.position.set(lc.x, lc.y, lc.z);
      lily.rotation.set(lc.rx, lc.ry, lc.rz);
      scene.add(lily);
      lilies.push({ lily, petalMat, base: lc, phase: rand() * Math.PI * 2 });
    }

    // 3. Gnarled Organic 3D Crimson Briar-Saplings (100% CLEAR of lower-right movement text!)
    const saplingSpecs = [
      { x: -3.22, y: -2.68, z: -0.55, h: 2.55, rz: -0.04 },
      { x: -2.28, y: -2.75, z: -1.35, h: 2.25, rz: 0.06 },
      { x: 1.48, y: -2.72, z: -1.10, h: 2.38, rz: -0.07 },
    ];
    for (const sp of saplingSpecs) {
      const { g, mat } = buildGnarledBriarSapling(sp.h, rand);
      g.position.set(sp.x, sp.y, sp.z);
      g.rotation.z = sp.rz;
      scene.add(g);
      saplings.push({ g, mat, baseRz: sp.rz, phase: rand() * Math.PI * 2 });
    }

    // 4. Rising phosphorescent emerald moss-spores (bottom-left wing ONLY!)
    const sporeN = 68;
    const sporePos = new Float32Array(sporeN * 3);
    for (let i = 0; i < sporeN; i++) {
      sporePos[i * 3] = -4.6 + rand() * 3.7;
      sporePos[i * 3 + 1] = -2.6 + rand() * 3.8;
      sporePos[i * 3 + 2] = -1.5 + rand() * 3.2;
    }
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute("position", new THREE.BufferAttribute(sporePos, 3));
    sporePoints = new THREE.Points(
      sporeGeo,
      new THREE.PointsMaterial({
        map: makeGlowSpriteTex("#84ff72", "#248A22"),
        size: 0.16,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(sporePoints);

    // 5. Drifting crimson embers & lavender star-motes across center/right
    const emberN = 82;
    const emberPos = new Float32Array(emberN * 3);
    for (let i = 0; i < emberN; i++) {
      emberPos[i * 3] = -1.2 + rand() * 6.4;
      emberPos[i * 3 + 1] = -2.4 + rand() * 4.8;
      emberPos[i * 3 + 2] = -1.6 + rand() * 3.6;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
    emberPoints = new THREE.Points(
      emberGeo,
      new THREE.PointsMaterial({
        map: makeGlowSpriteTex("#ffd4b4", "#EE1E16"),
        size: 0.14,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(emberPoints);

    threeReady = true;
  } catch (e) {
    console.warn("trhä 3D init skipped:", e);
  }

  let W = w || window.innerWidth, H = h || window.innerHeight, dpr = initDpr || Math.min(window.devicePixelRatio || 1, 2);
  let lastMovIdx = -1;
  let kickPulse = 0;

  function drawDarkroomBg(t, rms, high, kick, mood) {
    bgCtx.save();
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isClearing = mood === "clearing";
    const isCathedral = mood === "cathedral";

    // 1. Scorched soot-espresso nocturnal void (shifts cooler indigo-moss in Movement IV clearing!)
    const base = bgCtx.createRadialGradient(W * 0.44, H * 0.46, 30, W * 0.48, H * 0.5, W * 0.68);
    if (isClearing) {
      base.addColorStop(0, "#191522");
      base.addColorStop(0.45, "#0D0B12");
      base.addColorStop(1, "#060507");
    } else if (isCathedral) {
      base.addColorStop(0, "#2E150B");
      base.addColorStop(0.45, "#190B06");
      base.addColorStop(1, "#080403");
    } else {
      base.addColorStop(0, "#24140C");
      base.addColorStop(0.45, "#150B07");
      base.addColorStop(1, "#080403");
    }
    bgCtx.fillStyle = base;
    bgCtx.fillRect(0, 0, W, H);

    // 2. Cathedral vertical molten-amber & lavender light shafts during Movement V peak!
    if (isCathedral) {
      bgCtx.save();
      for (const [rx, rw, col] of [
        [0.43, 0.16, `rgba(255, 118, 36, ${0.14 + kick * 0.12})`],
        [0.74, 0.18, `rgba(238, 38, 22, ${0.18 + kick * 0.14})`],
        [0.60, 0.11, `rgba(232, 210, 240, ${0.10 + high * 0.10})`],
      ]) {
        const shaft = bgCtx.createLinearGradient(0, 0, 0, H);
        shaft.addColorStop(0, col);
        shaft.addColorStop(0.65, col.replace(/[\d.]+\)$/, "0.04)"));
        shaft.addColorStop(1, "rgba(0,0,0,0)");
        bgCtx.fillStyle = shaft;
        bgCtx.fillRect(W * (rx - rw * 0.5), 0, W * rw, H);
      }
      bgCtx.restore();
    }

    // 3. Ghostly burnt-umber vertical pine trunk silhouettes receding into fog
    for (const tr of bgTrunks) {
      const tx = tr.x * W + Math.sin(t * 0.18 + tr.x * 12) * 3;
      bgCtx.fillStyle = `rgba(5, 3, 2, ${tr.alpha})`;
      bgCtx.beginPath();
      bgCtx.moveTo(tx - tr.w * 0.5, 0);
      bgCtx.lineTo(tx + tr.w * 0.5, 0);
      bgCtx.lineTo(tx + tr.w * 0.62 + tr.tilt, H);
      bgCtx.lineTo(tx - tr.w * 0.62 + tr.tilt, H);
      bgCtx.closePath();
      bgCtx.fill();
    }

    // 4. Asymmetric Bottom-Left Phosphorescent Emerald Moss-Spore Cloud (stronger & luminous in Movement IV clearing!)
    const mossMul = isClearing ? 1.55 : isCathedral ? 0.82 : 1.0;
    const moss = bgCtx.createRadialGradient(W * 0.21, H * 0.77, 12, W * 0.23, H * 0.74, W * (isClearing ? 0.42 : 0.34));
    moss.addColorStop(0, `rgba(48, 168, 42, ${clamp((0.34 + rms * 0.16) * mossMul, 0.18, 0.62)})`);
    moss.addColorStop(0.45, `rgba(16, 78, 22, ${clamp((0.22 + rms * 0.10) * mossMul, 0.12, 0.42)})`);
    moss.addColorStop(1, "rgba(10, 34, 12, 0)");
    bgCtx.fillStyle = moss;
    bgCtx.fillRect(0, 0, W, H);

    // 5. Upper-Right Darkroom Safelight Glow behind 3D Key (pale-lavender moon in Movement IV vs blazing crimson-gold in V!)
    const safe = bgCtx.createRadialGradient(W * 0.76, H * 0.36, 15, W * 0.76, H * 0.36, W * 0.35);
    if (isClearing) {
      safe.addColorStop(0, `rgba(218, 198, 236, ${0.26 + high * 0.18})`);
      safe.addColorStop(0.50, "rgba(96, 78, 126, 0.12)");
      safe.addColorStop(1, "rgba(96, 78, 126, 0)");
    } else if (isCathedral) {
      safe.addColorStop(0, `rgba(255, 114, 28, ${0.38 + kick * 0.26})`);
      safe.addColorStop(0.46, `rgba(218, 24, 16, ${0.22 + rms * 0.14})`);
      safe.addColorStop(1, "rgba(125, 17, 14, 0)");
    } else {
      safe.addColorStop(0, `rgba(238, 30, 22, ${0.24 + kick * 0.22})`);
      safe.addColorStop(0.48, `rgba(125, 17, 14, ${0.14 + rms * 0.10})`);
      safe.addColorStop(1, "rgba(125, 17, 14, 0)");
    }
    bgCtx.fillStyle = safe;
    bgCtx.fillRect(0, 0, W, H);

    // 6. Pale-lavender moonlight aura behind central apparition
    const auraStrength = isClearing ? 0.34 : Math.max(0, (high - 0.32) * 0.28);
    if (auraStrength > 0.02) {
      const aura = bgCtx.createRadialGradient(W * 0.435, H * 0.44, 10, W * 0.435, H * 0.44, W * 0.27);
      aura.addColorStop(0, `rgba(234, 218, 242, ${auraStrength})`);
      aura.addColorStop(1, "rgba(234, 218, 242, 0)");
      bgCtx.fillStyle = aura;
      bgCtx.fillRect(0, 0, W, H);
    }

    // 7. Coarse darkroom silver-halide film grain
    const pat = bgCtx.createPattern(grainCanvas, "repeat");
    if (pat) {
      bgCtx.globalAlpha = 0.84;
      bgCtx.fillStyle = pat;
      bgCtx.fillRect(0, 0, W, H);
    }

    bgCtx.restore();
  }

  // Draw 022.jpg floating slightly left-of-center with ALL 4 outer darkroom edges softly dissolved
  // (including softened upper-left!) while keeping ONLY the bottom-left sigil plate razor-sharp!
  function drawDarkroomShrine(t, rms, high, kick, mood) {
    covCtx.save();
    covCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    covCtx.clearRect(0, 0, W, H);

    if (!coverImg || !coverImg.complete || coverImg.naturalWidth === 0) {
      covCtx.restore();
      return;
    }

    const S = Math.round(Math.min(H * 0.72, W * 0.41));
    const cx = Math.round(W * 0.435);
    const cy = Math.round(H * 0.465 + Math.sin(t * 0.45) * 3.0);
    const x0 = Math.round(cx - S * 0.5);
    const y0 = Math.round(cy - S * 0.5);

    if (maskCanvas.width !== S || maskCanvas.height !== S) {
      maskCanvas.width = S;
      maskCanvas.height = S;
    }

    maskCtx.globalCompositeOperation = "source-over";
    maskCtx.clearRect(0, 0, S, S);
    const trim = 4;
    const srcW = coverImg.naturalWidth - trim * 2;
    const srcH = coverImg.naturalHeight - trim * 2;
    maskCtx.drawImage(coverImg, trim, trim, srcW, srcH, 0, 0, S, S);

    // 1. Radial feather mask melting all outer darkroom corners smoothly
    maskCtx.globalCompositeOperation = "destination-in";
    const radMask = maskCtx.createRadialGradient(S * 0.50, S * 0.50, S * 0.25, S * 0.50, S * 0.50, S * 0.54);
    radMask.addColorStop(0, "rgba(0,0,0,1)");
    radMask.addColorStop(0.62, "rgba(0,0,0,0.95)");
    radMask.addColorStop(0.86, "rgba(0,0,0,0.34)");
    radMask.addColorStop(1, "rgba(0,0,0,0)");
    maskCtx.fillStyle = radMask;
    maskCtx.fillRect(0, 0, S, S);

    // 2. Soften upper-left vertical edge ONLY using destination-out (never clips rest of cover!)
    maskCtx.globalCompositeOperation = "destination-out";
    const leftEdgeMask = maskCtx.createLinearGradient(0, 0, S * 0.14, 0);
    leftEdgeMask.addColorStop(0, "rgba(0,0,0,1)");
    leftEdgeMask.addColorStop(0.52, "rgba(0,0,0,0.32)");
    leftEdgeMask.addColorStop(1, "rgba(0,0,0,0)");
    maskCtx.fillStyle = leftEdgeMask;
    maskCtx.fillRect(0, 0, S * 0.14, S * 0.58);

    // 3. Stamp back ONLY the bottom-left rectangular emerald-scarlet sigil plate at crisp 100% opacity!
    maskCtx.globalCompositeOperation = "source-over";
    const sigW = Math.round(S * 0.305);
    const sigH = Math.round(S * 0.415);
    const sigY = S - sigH;
    maskCtx.drawImage(
      coverImg,
      trim, trim + Math.round(srcH * (sigY / S)),
      Math.round(srcW * (sigW / S)), Math.round(srcH * (sigH / S)),
      0, sigY, sigW, sigH
    );

    const isClearing = mood === "clearing";
    covCtx.save();
    covCtx.shadowColor = isClearing
      ? `rgba(214, 194, 224, ${0.26 + high * 0.22})`
      : `rgba(238, 30, 22, ${0.22 + kick * 0.26})`;
    covCtx.shadowBlur = 34;
    covCtx.drawImage(maskCanvas, x0, y0);
    covCtx.restore();

    // Subtle scarlet/emerald corner tick on bottom-left sigil hinge
    covCtx.save();
    covCtx.strokeStyle = isClearing
      ? `rgba(77, 196, 59, ${0.48 + high * 0.35})`
      : `rgba(255, 92, 28, ${0.44 + kick * 0.45})`;
    covCtx.lineWidth = 1.2;
    const sx = x0;
    const sy = y0 + S;
    covCtx.beginPath();
    covCtx.moveTo(sx - 8, sy); covCtx.lineTo(sx + 18, sy);
    covCtx.moveTo(sx, sy + 8); covCtx.lineTo(sx, sy - 18);
    covCtx.stroke();

    if (high > 0.48 || isClearing) {
      covCtx.globalCompositeOperation = "screen";
      const g = covCtx.createRadialGradient(x0 + S * 0.50, y0 + S * 0.44, 6, x0 + S * 0.50, y0 + S * 0.44, S * 0.28);
      g.addColorStop(0, `rgba(248, 238, 255, ${isClearing ? 0.26 : (high - 0.48) * 0.42})`);
      g.addColorStop(1, "rgba(248, 238, 255, 0)");
      covCtx.fillStyle = g;
      covCtx.fillRect(x0, y0, S, S);
    }
    covCtx.restore();

    covCtx.restore();
  }

  function resize(nw, nh, ndpr) {
    W = nw || root.clientWidth || window.innerWidth;
    H = nh || root.clientHeight || window.innerHeight;
    dpr = ndpr || Math.min(window.devicePixelRatio || 1, 2);
    bgCanvas.width = Math.round(W * dpr);
    bgCanvas.height = Math.round(H * dpr);
    covCanvas.width = Math.round(W * dpr);
    covCanvas.height = Math.round(H * dpr);
    if (threeReady) {
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    }
  }

  function draw(dtRaw, t, s, dur) {
    const dt = clamp(dtRaw || 0.016, 0.008, 0.05);

    const bt = beatTracker.step(dt, t, s);
    const rms = s.rms || 0;
    const high = s.high || 0;
    const kick = Math.max(s.kick || 0, s.beatPulse || 0, bt.kickHit ? 0.95 : 0, bt.onBeat ? 0.65 : 0);
    kickPulse = Math.max(kick, kickPulse * Math.exp(-dt * 5.8));

    let movIdx = 0;
    for (let i = MOVEMENTS.length - 1; i >= 0; i--) {
      if (t >= MOVEMENTS[i].t) { movIdx = i; break; }
    }
    const curMov = MOVEMENTS[movIdx];
    if (movIdx !== lastMovIdx) {
      lastMovIdx = movIdx;
      movKickerEl.textContent = `✦ ${curMov.roman}`;
      movNameEl.textContent = curMov.name;
      conlangEl.textContent = curMov.glyphs;
    }

    const mood = curMov.mood;
    const isClearing = mood === "clearing";
    const isCathedral = mood === "cathedral";

    drawDarkroomBg(t, rms, high, kickPulse, mood);
    drawDarkroomShrine(t, rms, high, kickPulse, mood);

    if (threeReady && keyRig) {
      const rotSpeed = isClearing ? 0.45 : isCathedral ? 1.25 : 1.0;

      keyRig.group.position.y = 0.62 + Math.sin(t * 0.72) * 0.10;
      keyRig.group.rotation.y = -0.26 + Math.sin(t * 0.42 * rotSpeed) * 0.34;
      keyRig.group.rotation.z = -0.08 + Math.cos(t * 0.36) * 0.05;

      // Dynamic movement color & intensity shifts on the forged-iron Key & thorny halos!
      if (isClearing) {
        keyRig.emberMat.color.setHex(0xdcc8ea);
        keyRig.emberMat.emissive.setHex(0x8e6ba8);
        keyRig.emberMat.emissiveIntensity = 0.65 + high * 0.55;
      } else if (isCathedral) {
        keyRig.emberMat.color.setHex(0xff8e2c);
        keyRig.emberMat.emissive.setHex(0xff3c12);
        keyRig.emberMat.emissiveIntensity = 1.95 + kickPulse * 1.9 + rms * 0.7;
      } else {
        keyRig.emberMat.color.setHex(0xff4c1e);
        keyRig.emberMat.emissive.setHex(0xee2414);
        keyRig.emberMat.emissiveIntensity = 1.25 + kickPulse * 1.6 + rms * 0.6;
      }

      keyRig.heartStar.rotation.z = t * 1.1 * rotSpeed;
      keyRig.heartStar.scale.setScalar(1 + kickPulse * 0.30 + high * 0.14);

      keyRig.halo1.rotation.z = 0.2 + t * 0.26 * rotSpeed;
      keyRig.halo1.rotation.x = 0.38 + Math.sin(t * 0.4) * 0.15;
      keyRig.halo2.rotation.z = 2.4 - t * 0.20 * rotSpeed;
      keyRig.halo2.rotation.y = 0.48 + Math.cos(t * 0.35) * 0.16;

      for (const st of keyRig.stars) {
        const a = st.userData.a + t * st.userData.spd * rotSpeed;
        st.position.set(
          Math.cos(a) * st.userData.rad,
          st.userData.yOff + Math.sin(t * 0.9 + a) * 0.13,
          Math.sin(a) * st.userData.rad * 0.62
        );
        st.rotation.z = t * 1.5;
        st.scale.setScalar(0.82 + high * 0.42 + kickPulse * 0.22);
      }

      if (scene.userData.crimsonLight) {
        scene.userData.crimsonLight.color.setHex(isClearing ? 0xb89ad6 : isCathedral ? 0xff7a24 : 0xff461a);
        scene.userData.crimsonLight.intensity = isClearing
          ? 2.2 + high * 1.5
          : (isCathedral ? 8.8 : 5.6) + kickPulse * 4.2 + rms * 1.6;
      }
      if (scene.userData.keyRimLight) {
        scene.userData.keyRimLight.intensity = isClearing ? 6.8 : isCathedral ? 6.2 : 4.6;
      }
      if (scene.userData.mossGlow) {
        scene.userData.mossGlow.intensity = isClearing ? 4.4 : 2.5;
      }

      // 3D Cupped Trumpet Ghost-Lilies sway organically in 3D space (NEVER flat face-on!)
      for (const l of lilies) {
        l.lily.position.y = l.base.y + Math.sin(t * 0.58 + l.phase) * 0.10;
        l.lily.rotation.x = l.base.rx + Math.sin(t * 0.35 + l.phase) * 0.08;
        l.lily.rotation.y = l.base.ry + Math.cos(t * 0.32 + l.phase) * 0.12;
        l.lily.rotation.z = l.base.rz + Math.sin(t * 0.28 + l.phase) * 0.09;
        const sc = l.base.sc * (1 + high * 0.12 + Math.sin(t * 0.75 + l.phase) * 0.035);
        l.lily.scale.setScalar(sc);
        l.petalMat.emissiveIntensity = (isClearing ? 0.44 : 0.22) + high * 0.36;
      }

      // Gnarled Crimson Briar-Saplings shiver finely with tremolo distortion (dimmed softly in clearing)
      for (const sp of saplings) {
        const shiver = isClearing ? 0 : Math.sin(t * 14 + sp.phase) * (0.005 + rms * 0.011);
        sp.g.rotation.z = sp.baseRz + Math.sin(t * 0.5 + sp.phase) * 0.028 + shiver;
        sp.mat.emissiveIntensity = isClearing ? 0.18 : (isCathedral ? 0.95 : 0.55) + kickPulse * 0.85;
      }

      const driftPoints = (pts, speed, minY, maxY, opacity) => {
        if (!pts) return;
        pts.material.opacity = opacity;
        const arr = pts.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i + 1] += dt * speed * (0.6 + rms * 0.75);
          arr[i] += Math.sin(t * 0.7 + i) * dt * 0.07;
          if (arr[i + 1] > maxY) arr[i + 1] = minY;
        }
        pts.geometry.attributes.position.needsUpdate = true;
      };
      driftPoints(sporePoints, isClearing ? 0.34 : 0.26, -2.6, 1.8, isClearing ? 0.92 : 0.68);
      driftPoints(emberPoints, isCathedral ? 0.58 : 0.38, -2.4, 2.6, isClearing ? 0.24 : isCathedral ? 0.88 : 0.65);

      camera.position.x = Math.sin(t * 0.18) * 0.13;
      camera.lookAt(0.15, 0.06, 0);
      renderer.render(scene, camera);
    }

    transport.update(track, t, dur, {
      fillUnplayed: "rgba(36, 138, 34, 0.16)",
      strokeUnplayed: "rgba(214, 194, 212, 0.34)",
      fillPlayed: isClearing ? "rgba(182, 148, 212, 0.42)" : "rgba(238, 30, 22, 0.40)",
      strokePlayed: isClearing ? "#D6C2E8" : "#FF5C1C",
      lineWidth: 1.6,
    });
  }

  resize(W, H, dpr);
  transport.setClockLabel(controls.isUsingYouTube?.() ?? false);

  return {
    resize,
    draw,
    dispose() {
      if (renderer) {
        renderer.dispose();
        renderer.domElement?.remove();
      }
      if (envMap) envMap.dispose();
    },
  };
}
