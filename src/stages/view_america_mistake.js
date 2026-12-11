// Flagship Album World: america is a mistake — "With a Swing I Smash the Reflection" (2017)
// Ranks #4 My Soviet Passport, #5 Skippy, #10 Rooftop Chin, #15 Don't Apolojize,
//       #25 The Everlasting Gospel, #29 Two Tampon'd Girl, #61 Postman Cheval's Palace
//
// Round 2 Polished Asymmetric 3D Spatial Layout (breaks "cover-left / lyrics-right"):
// - Full-bleed 16:9 optical shallow-DOF 35mm continuation derived directly from 004.jpg
//   (soft-focus periwinkle sky, backlit pines, sunlit lime-gold meadow + unified 35mm
//   film grain — ZERO flat vector hills or jagged cutouts!).
// - CENTER-RIGHT SUSPENDED 3D MIRROR-MEMORY & SHATTERED REFLECTION:
//   * 004.jpg suspended in Three.js WebGL space with silver-chrome beveled edges, delicate
//     spiderweb glass-fracture hairlines & prism glints radiating from the boy's vanishing
//     corridor (NO heavy red bullseye circle!).
//   * 32 beveled 3D Voronoi glass shards with safely clamped UVs [0.08..0.92] (ZERO border
//     smears!) and bounded radial orbits cleanly clear of the top-right colophon, lower-left
//     Mayakovsky stepped "lesenka" staircase, and bottom transport dock!
// - Constructivist Oswald + Special Elite + Instrument Serif asymmetric typography.

import * as THREE from "../lib/three.module.min.js";
import { clamp, makeBeatTracker, seeded } from "../rhythm.js";
import { wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-america-mistake-v2";

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .am-world {
      position: relative; width: 100%; height: 100%; overflow: hidden;
      background: #9DB1EF; color: #121B14;
      font-family: "Special Elite", "JetBrains Mono", ui-monospace, monospace;
      user-select: none;
    }
    .am-bg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; }
    /* Subtle vertical mask guarantees shards never collide with bottom transport dock */
    .am-three {
      position: absolute; inset: 0; width: 100%; height: 100%; z-index: 3; pointer-events: none;
      -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 84.5%, transparent 88.2%);
      mask-image: linear-gradient(180deg, #000 0%, #000 84.5%, transparent 88.2%);
    }
    .am-three canvas { width: 100% !important; height: 100% !important; display: block; }
    .am-fx-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 5; pointer-events: none; }

    /* Upper-right high-contrast Zen colophon + navigation */
    .am-top-right {
      position: absolute; top: 20px; right: 28px; z-index: 14;
      display: flex; align-items: center; gap: 10px; pointer-events: none;
    }
    .am-zen-note {
      font-family: "Instrument Serif", Georgia, serif; font-style: italic;
      font-size: 15.5px; letter-spacing: 0.02em; color: #131E15;
      background: rgba(235, 239, 250, 0.72);
      border: 1px solid rgba(19, 30, 21, 0.18);
      padding: 4px 12px; border-radius: 1px; backdrop-filter: blur(8px);
    }
    .am-pill {
      pointer-events: auto; appearance: none; cursor: pointer;
      background: rgba(16, 23, 18, 0.82); color: #F4F1EA;
      border: 1px solid rgba(221, 225, 243, 0.44);
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.14em; text-transform: uppercase; padding: 6px 13px;
      border-radius: 1px; backdrop-filter: blur(8px);
      transition: background .16s, border-color .16s, color .16s;
    }
    .am-pill:hover { background: #B8231D; border-color: #B8231D; color: #FAF6EE; }

    /* Upper-left Constructivist / 35mm Sky Masthead */
    .am-head {
      position: absolute; top: 22px; left: 34px; z-index: 12;
      max-width: 455px; pointer-events: auto;
    }
    .am-stamp-row {
      display: flex; align-items: center; gap: 11px; margin-bottom: 8px;
    }
    .am-rank-stamp {
      display: inline-flex; align-items: baseline; gap: 4px;
      background: #B8231D; color: #FAF6EE;
      font-family: "Oswald", sans-serif; font-weight: 700;
      font-size: 15px; letter-spacing: 0.09em; padding: 3px 10px 3px 9px;
      transform: skewX(-9deg);
      box-shadow: 3px 3px 0 rgba(16, 23, 18, 0.88);
    }
    .am-rank-stamp span { display: inline-block; transform: skewX(9deg); }
    .am-band-tag {
      font-family: "Special Elite", ui-monospace, monospace; font-size: 11.5px;
      letter-spacing: 0.14em; text-transform: uppercase; color: #162218;
      text-shadow: 0 1px 12px rgba(235, 240, 255, 0.88);
    }
    .am-title-link { text-decoration: none; color: inherit; display: block; }
    .am-title-link:hover .am-title { color: #B8231D; }
    .am-title {
      font-family: "Oswald", sans-serif; font-weight: 700;
      font-size: clamp(34px, 3.9vw, 52px); line-height: 0.94;
      letter-spacing: -0.01em; text-transform: uppercase; color: #101912;
      text-shadow: 0 2px 18px rgba(226, 232, 250, 0.72);
      transition: color .18s ease;
    }
    .am-rule {
      margin: 10px 0 7px; height: 2px; width: 176px;
      background: linear-gradient(90deg, #B8231D 0%, #B8231D 48%, rgba(16, 25, 18, 0.55) 48%, rgba(16, 25, 18, 0) 100%);
    }
    .am-sub {
      font-family: "Instrument Serif", Georgia, serif; font-style: italic;
      font-size: 17.5px; color: #162419; letter-spacing: 0.015em;
      text-shadow: 0 1px 12px rgba(235, 240, 255, 0.82);
    }
    .am-ref-chip {
      display: inline-block; margin-top: 7px;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 9.5px;
      letter-spacing: 0.14em; text-transform: uppercase;
      color: rgba(18, 27, 20, 0.82);
      border-bottom: 1px dashed rgba(184, 35, 29, 0.62); padding-bottom: 2px;
    }

    /* Lower-left Mayakovsky Stepped "Lesenka" Narrative Staircase (cleanly clear of shards!) */
    .am-lesenka {
      position: absolute; left: 34px; bottom: 104px; z-index: 12;
      width: 440px; pointer-events: none;
      padding: 13px 16px 12px 16px;
      background: linear-gradient(90deg, rgba(236, 240, 250, 0.78) 0%, rgba(230, 235, 246, 0.56) 72%, rgba(230, 235, 246, 0) 100%);
      backdrop-filter: blur(4px);
    }
    .am-lesenka-rail {
      position: absolute; left: 2px; top: 8px; bottom: 8px; width: 2.5px;
      background: linear-gradient(180deg, #B8231D 0%, rgba(16, 25, 18, 0.52) 78%, transparent);
    }
    .am-act-tag {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 9.5px;
      letter-spacing: 0.18em; text-transform: uppercase; color: #B8231D;
      margin-bottom: 8px; font-weight: 700;
    }
    .am-steps { display: flex; flex-direction: column; gap: 5px; }
    .am-step {
      font-family: "Special Elite", ui-monospace, monospace;
      font-size: clamp(15.5px, 1.48vw, 19.5px); line-height: 1.22;
      color: #101912; letter-spacing: 0.01em;
      text-shadow: 0 1px 10px rgba(244, 246, 252, 0.92);
    }
    .am-step.s1 { padding-left: 0px; }
    .am-step.s2 { padding-left: 30px; }
    .am-step.s3 { padding-left: 60px; }
    .am-step.shout {
      font-family: "Oswald", sans-serif; font-weight: 700;
      font-size: clamp(21px, 2.15vw, 29px); letter-spacing: 0.04em;
      text-transform: uppercase; color: #A61C16;
      text-shadow: 0 2px 14px rgba(248, 244, 236, 0.95);
    }
    .am-step.poem {
      font-family: "Instrument Serif", Georgia, serif; font-style: italic;
      font-size: clamp(19px, 1.8vw, 24px); color: #162218;
    }

    /* Slim floating sky-glass micro-dock across bottom */
    .am-dock {
      position: absolute; left: 34px; right: 34px; bottom: 14px; z-index: 14;
      display: flex; flex-direction: column; gap: 5px;
      padding: 8px 14px 8px;
      background: rgba(232, 236, 246, 0.72);
      border: 1px solid rgba(16, 25, 18, 0.24);
      border-top: 2px solid rgba(184, 35, 29, 0.78);
      backdrop-filter: blur(10px);
    }
    .am-graph-wrap { width: 100%; height: 22px; cursor: pointer; }
    .am-graph { width: 100%; height: 22px; display: block; }
    .am-rail { position: relative; width: 100%; height: 2px; background: rgba(16, 25, 18, 0.22); cursor: pointer; }
    .am-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: linear-gradient(90deg, #162218, #B8231D); }
    .am-knob {
      position: absolute; top: 50%; left: 0%; width: 9px; height: 9px;
      background: #B8231D; border: 1.5px solid #FAF6EE;
      transform: translate(-50%, -50%) rotate(45deg); pointer-events: none;
    }
    .am-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .am-grp { display: flex; align-items: center; gap: 10px; }
    .am-btn {
      appearance: none; border: none; background: transparent; color: #131D15; cursor: pointer;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 700;
      letter-spacing: 0.08em; text-transform: uppercase; padding: 2px 5px;
    }
    .am-btn:hover { color: #B8231D; }
    .am-btn.primary {
      background: #121B14; color: #FAF6EE; padding: 3px 11px; border-radius: 1px;
    }
    .am-btn.primary:hover { background: #B8231D; color: #FAF6EE; }
    .am-time {
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px;
      color: #243327; font-variant-numeric: tabular-nums; font-weight: 600;
    }
    .am-vol {
      -webkit-appearance: none; appearance: none; width: 68px; height: 3px; border-radius: 99px;
      background: rgba(16, 25, 18, 0.28); outline: none; cursor: pointer;
    }
    .am-vol::-webkit-slider-thumb {
      -webkit-appearance: none; appearance: none; width: 10px; height: 10px;
      border-radius: 50%; background: #B8231D;
    }
  `;
  document.head.appendChild(st);
}

const TRACK_NARRATIVES = {
  4: {
    ref: "REF // MAYAKOVSKY (1929) · SNOWY MOSCOW · LESENKA",
    snow: true,
    acts: [
      { t: 0, tag: "I · AIRPORT WAITING ROOM", style: "poem", lines: ["stuck in an airport", "reading Mayakovsky —", "snowy Moscow still in reach"] },
      { t: 10, tag: "II · PAPER TIGERS", style: "step", lines: ["and when I’m gone,", "remember when we laughed", "at paper tigers"] },
      { t: 55, tag: "III · CRIMSON BOOKLET", style: "shout", lines: ["read it, envy me —", "you’re my", "SOVIET PASSPORT"] },
      { t: 112, tag: "IV · TAIGEN SŌFU (1638)", style: "poem", lines: ["I raise the mirror of my life:", "with a swing I smash the reflection —", "the world as usual, all in its place"] },
      { t: 158, tag: "V · TRANCE OF THE WORKERS", style: "poem", lines: ["when you look at me I’m filled with hopes", "that never were — like the liberation", "of the workers of the world"] },
      { t: 185, tag: "VI · DESPERATE LONGING", style: "shout", lines: ["I WANT YOU", "TO BE BACK", "AROUND"] },
    ],
  },
  5: {
    ref: "REF // FRACTURED GLASS · INABILITY TO CONNECT",
    snow: false,
    acts: [
      { t: 0, tag: "I · BEHIND THE PANE", style: "poem", lines: ["hands pressed flat", "against the summer glass —", "no signal crossing through"] },
      { t: 38, tag: "II · STATIC BETWEEN US", style: "step", lines: ["every word fractures", "before it reaches the clearing", "where you stand"] },
      { t: 108, tag: "III · SMASH THE REFLECTION", style: "shout", lines: ["WITH A SWING", "I SMASH THE", "REFLECTION"] },
      { t: 155, tag: "IV · ALL IN ITS PLACE", style: "poem", lines: ["the meadow still sunlit,", "the shadows still long —", "the world as usual"] },
    ],
  },
  10: {
    ref: "REF // WINTER ROOFTOP · UNAVOIDABLE TRAGEDY",
    snow: true,
    acts: [
      { t: 0, tag: "I · COLD ROOFTOP LEDGE", style: "poem", lines: ["quiet december dusk", "above the powerline woods —", "waiting for the drop"] },
      { t: 42, tag: "II · CHORUS", style: "shout", lines: ["ALL I WANT FOR CHRISTMAS", "IS AN UNAVOIDABLE", "LIFE TRAGEDY"] },
      { t: 105, tag: "III · SHATTERED MIRROR", style: "step", lines: ["the reflection splits", "across the pine-shadow grass", "in slow motion"] },
      { t: 150, tag: "IV · FINALE", style: "shout", lines: ["ALL I WANT FOR CHRISTMAS", "IS AN UNAVOIDABLE", "LIFE TRAGEDY"] },
    ],
  },
  15: {
    ref: "REF // NC DIY MATH-ROCK · WITH A SWING (2017)",
    snow: false,
    acts: [
      { t: 0, tag: "I · NO APOLOGIES", style: "shout", lines: ["DON’T", "APOLOJIZE", "FOR THE CRACK"] },
      { t: 55, tag: "II · ZEN MIRROR VERSE", style: "poem", lines: ["with a swing", "I smash the reflection —", "all in its place"] },
    ],
  },
  25: {
    ref: "REF // WILLIAM BLAKE · THE EVERLASTING GOSPEL",
    snow: false,
    acts: [
      { t: 0, tag: "I · BLAKE’S NOTEBOOK (1818)", style: "poem", lines: ["the vision of Christ that thou dost see", "is my vision’s greatest enemy —", "with a swing I smash the reflection"] },
      { t: 58, tag: "II · CONTRARIES", style: "shout", lines: ["WITHOUT CONTRARIES", "IS NO", "PROGRESSION"] },
    ],
  },
  29: {
    ref: "REF // WITH A SWING I SMASH THE REFLECTION (2017)",
    snow: false,
    acts: [
      { t: 0, tag: "I · SUMMER CLEARING", style: "step", lines: ["sun-bleached meadow grass,", "two tire ruts disappearing", "into blue ridge haze"] },
      { t: 75, tag: "II · TAIGEN SŌFU", style: "poem", lines: ["with a swing", "I smash the reflection —", "the world as usual"] },
    ],
  },
  61: {
    ref: "REF // FERDINAND CHEVAL · PALAIS IDÉAL (1879–1912)",
    snow: false,
    acts: [
      { t: 0, tag: "I · THIRTY-THREE YEARS OF STONES", style: "poem", lines: ["every afternoon along the mail route,", "gathering strange pebbles", "for an impossible palace"] },
      { t: 105, tag: "II · HAUTERIVES MONUMENT", style: "step", lines: ["built alone by hand", "out of river limestone", "and stubborn devotion"] },
      { t: 210, tag: "III · THE WORK STANDS", style: "shout", lines: ["POSTMAN CHEVAL’S", "PALACE STILL", "REMAINS"] },
    ],
  },
};

function getNarrative(rank) {
  return TRACK_NARRATIVES[rank] || TRACK_NARRATIVES[4];
}

// Sunlit late-afternoon sky + woodland PMREM for crisp mirror glass & silver bevel reflections
function buildSkyEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x9fb2ee);
  const panel = (col, x, y, z, pw, ph) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, ph),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  panel(0xfff7df, 6.2, 5.2, 4.0, 6.8, 4.6);  // Late-afternoon sun upper-right
  panel(0xcad4f8, -5.0, 4.5, 4.2, 8.2, 5.2); // Periwinkle sky zenith
  panel(0xbcc25d, 0.0, -5.5, 2.0, 12.0, 7.0);// Sunlit lime-gold meadow bounce
  panel(0x131d14, 5.5, -0.5, -4.0, 6.0, 8.0);// Looming right pine canopy
  panel(0xe4e8f7, 0.0, 1.5, -6.5, 10.0, 4.5);// Horizon haze
  const tex = pmrem.fromScene(sc, 0.03).texture;
  pmrem.dispose();
  return tex;
}

function makeSoftDiscTex(hex = "#ffffff") {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0, hex);
  grad.addColorStop(0.45, hex + "cc");
  grad.addColorStop(1, hex + "00");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// Build a radial shattered-mirror shard with safely inset UVs [0.08..0.92] so ZERO stretched border smears appear!
function buildMirrorShard(poly2D, halfW, halfH, coverTex, envMap, isOuter) {
  const shape = new THREE.Shape();
  poly2D.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.013,
    bevelSize: 0.011,
    bevelSegments: 2,
  });

  // Remap front/back UVs safely inside [0.08..0.92] using scaled radial sampling -> ZERO ClampToEdge pixel stripes!
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const uvScale = isOuter ? 0.68 : 0.84;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i) * uvScale;
    const py = pos.getY(i) * uvScale;
    const u = clamp(0.5 + (px / (halfW * 2)) * 0.84, 0.08, 0.92);
    const v = clamp(0.5 + (py / (halfH * 2)) * 0.84, 0.08, 0.92);
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;

  let cx = 0, cy = 0;
  for (const [x, y] of poly2D) { cx += x; cy += y; }
  cx /= poly2D.length;
  cy /= poly2D.length;
  geo.translate(-cx, -cy, -0.018);

  const faceMat = new THREE.MeshPhysicalMaterial({
    map: coverTex,
    metalness: isOuter ? 0.42 : 0.22,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.96,
    envMap,
    envMapIntensity: isOuter ? 1.85 : 1.35,
  });
  const bevelMat = new THREE.MeshStandardMaterial({
    color: 0xeef2fb,
    metalness: 0.95,
    roughness: 0.08,
    envMap,
    envMapIntensity: 2.25,
  });

  const mesh = new THREE.Mesh(geo, [faceMat, bevelMat]);
  mesh.castShadow = true;
  return { mesh, cx, cy };
}

// Fractured irregular octagonal-shard pane shape (eliminates sterile unbroken 90° corners!)
function buildChippedMirrorPane(halfW, halfH, coverTex, envMap) {
  const c = 0.22; // chamfered chipped mirror corners
  const s = new THREE.Shape();
  s.moveTo(-halfW + c, -halfH);
  s.lineTo(halfW - c * 0.85, -halfH + 0.03);
  s.lineTo(halfW, -halfH + c * 1.15);
  s.lineTo(halfW - 0.02, halfH - c * 0.95);
  s.lineTo(halfW - c * 1.1, halfH);
  s.lineTo(-halfW + c * 0.9, halfH - 0.02);
  s.lineTo(-halfW, halfH - c * 1.1);
  s.lineTo(-halfW + 0.02, -halfH + c * 0.9);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = clamp((pos.getX(i) + halfW) / (halfW * 2), 0.01, 0.99);
    const v = clamp((pos.getY(i) + halfH) / (halfH * 2), 0.01, 0.99);
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  geo.translate(0, 0, -0.0225);

  const frontMat = new THREE.MeshPhysicalMaterial({
    map: coverTex,
    metalness: 0.08,
    roughness: 0.16,
    clearcoat: 0.9,
    clearcoatRoughness: 0.07,
    envMap,
    envMapIntensity: 1.0,
  });
  const chromeEdge = new THREE.MeshStandardMaterial({
    color: 0xe6ecf8, metalness: 0.94, roughness: 0.10, envMap, envMapIntensity: 2.1,
  });
  const mesh = new THREE.Mesh(geo, [frontMat, chromeEdge]);
  mesh.castShadow = true;
  return mesh;
}

// Generate clean radial shatter rings cleanly bounded away from left lesenka & bottom dock
function createShatterLayout(halfW, halfH, rand) {
  const shards = [];
  const vpX = -halfW * 0.09;
  const vpY = -halfH * 0.21;

  const sectors = 16;
  const angles = [];
  for (let i = 0; i < sectors; i++) {
    angles.push((i / sectors) * Math.PI * 2 + (rand() - 0.5) * 0.14);
  }

  const addRing = (rInnerBase, rOuterBase, ringIdx) => {
    for (let i = 0; i < sectors; i++) {
      const a0 = angles[i];
      const a1 = angles[(i + 1) % sectors];
      const midA = (a0 + a1) * 0.5;
      // Keep outer-ring lower-left quadrant sparse so shards NEVER invade the lesenka text!
      if (ringIdx === 1 && midA > Math.PI * 0.88 && midA < Math.PI * 1.38) continue;
      // Keep outer-ring far-bottom slim so shards stay well above the bottom dock!
      if (ringIdx === 1 && midA > Math.PI * 1.32 && midA < Math.PI * 1.68) continue;

      const pad = ringIdx === 0 ? 0.022 : 0.052;
      const r0a = rInnerBase * (0.94 + rand() * 0.12);
      const r0b = rInnerBase * (0.94 + rand() * 0.12);
      const r1a = rOuterBase * (0.88 + rand() * 0.20);
      const r1b = rOuterBase * (0.88 + rand() * 0.20);

      const pt = (r, a) => [
        clamp(vpX + Math.cos(a) * r, -halfW * 1.24, halfW * 1.28),
        clamp(vpY + Math.sin(a) * r, -halfH * 1.12, halfH * 1.20),
      ];
      const p0 = pt(r0a, a0 + pad);
      const p1 = pt(r1a, a0 + pad * 0.6);
      const p2 = pt(r1b, a1 - pad * 0.6);
      const p3 = pt(r0b, a1 - pad);
      const area = Math.abs((p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]));
      if (area < 0.038) continue;
      shards.push({ poly: [p0, p1, p2, p3], ring: ringIdx, angle: midA });
    }
  };

  addRing(halfW * 0.90, halfW * 1.18, 0);
  addRing(halfW * 1.14, halfW * 1.44, 1);
  return { shards, vpX, vpY };
}

export async function mount({ world, track, controls, coverImg, w, h, dpr: initDpr }) {
  injectStyles();
  const root = world;
  const narrative = getNarrative(track.rank);
  const ytHref = track.youtubeId ? `https://www.youtube.com/watch?v=${track.youtubeId}` : "#";
  const rankStr = String(track.rank).padStart(2, "0");

  root.innerHTML = `
    <div class="am-world">
      <canvas class="am-bg-canvas"></canvas>
      <div class="am-three"></div>
      <canvas class="am-fx-canvas"></canvas>

      <div class="am-top-right">
        <span class="am-zen-note">“with a swing I smash the reflection”</span>
        <button type="button" class="am-pill" data-act="close">← wall</button>
      </div>

      <header class="am-head">
        <div class="am-stamp-row">
          <span class="am-rank-stamp"><span>№ ${rankStr}</span></span>
          <span class="am-band-tag">${track.artist} · 2017</span>
        </div>
        <a class="am-title-link" href="${ytHref}" target="_blank" rel="noopener">
          <div class="am-title">${track.title}</div>
        </a>
        <div class="am-rule"></div>
        <div class="am-sub">${track.album}</div>
        <div class="am-ref-chip">${narrative.ref}</div>
      </header>

      <section class="am-lesenka" aria-live="polite">
        <div class="am-lesenka-rail"></div>
        <div class="am-act-tag"></div>
        <div class="am-steps">
          <div class="am-step s1"></div>
          <div class="am-step s2"></div>
          <div class="am-step s3"></div>
        </div>
      </section>

      <footer class="am-dock">
        <div class="am-graph-wrap" data-role="seek-area"><canvas class="am-graph" data-role="graph"></canvas></div>
        <div class="am-rail" data-role="rail"><div class="am-fill" data-role="fill"></div><div class="am-knob" data-role="knob"></div></div>
        <div class="am-row">
          <div class="am-grp">
            <button type="button" class="am-btn" data-act="prev">← prev</button>
            <button type="button" class="am-btn primary" data-act="play">pause</button>
            <button type="button" class="am-btn" data-act="next">next →</button>
            <span class="am-time" data-role="time">0:00 / 0:00</span>
          </div>
          <div class="am-grp">
            <button type="button" class="am-btn" data-act="clock">audio: yt</button>
            <input class="am-vol" data-role="vol" type="range" min="0" max="100" value="80" aria-label="Volume">
          </div>
        </div>
      </footer>
    </div>
  `;

  const scope = root.querySelector(".am-world");
  const bgCanvas = scope.querySelector(".am-bg-canvas");
  const bgCtx = bgCanvas.getContext("2d");
  const fxCanvas = scope.querySelector(".am-fx-canvas");
  const fxCtx = fxCanvas.getContext("2d");
  const threeHost = scope.querySelector(".am-three");
  const actTagEl = scope.querySelector(".am-act-tag");
  const stepEls = [
    scope.querySelector(".am-step.s1"),
    scope.querySelector(".am-step.s2"),
    scope.querySelector(".am-step.s3"),
  ];

  const transport = wireTransport(scope, controls, {
    pause: "pause", play: "play", yt: "audio: yt", visual: "audio: clock",
  });
  const beatTracker = makeBeatTracker(4);
  let rngN = track.rank * 9973 + 2017;
  const rand = () => seeded(++rngN);

  // Pre-rendered optical shallow-DOF 35mm continuation of 004.jpg + organic film grain!
  const bgCache = document.createElement("canvas");
  let bgCacheReady = false;

  const grainCanvas = document.createElement("canvas");
  grainCanvas.width = 180; grainCanvas.height = 180;
  const gg = grainCanvas.getContext("2d");
  const gImg = gg.createImageData(180, 180);
  for (let i = 0; i < gImg.data.length; i += 4) {
    const v = 122 + Math.floor((rand() - 0.5) * 86);
    gImg.data[i] = v;
    gImg.data[i + 1] = v;
    gImg.data[i + 2] = v + 7;
    gImg.data[i + 3] = 24;
  }
  gg.putImageData(gImg, 0, 0);

  function rebuildOpticalBg(bw, bh) {
    bgCache.width = bw;
    bgCache.height = bh;
    const g = bgCache.getContext("2d");
    const horizonY = bh * 0.59;

    // Base soft sky-to-meadow atmospheric wash matching 004.jpg
    const sky = g.createLinearGradient(0, 0, bw * 0.25, horizonY + bh * 0.08);
    sky.addColorStop(0, "#8DA4EC");
    sky.addColorStop(0.45, "#B0BEF3");
    sky.addColorStop(0.84, "#D7DCF3");
    sky.addColorStop(1, "#C4C878");
    g.fillStyle = sky;
    g.fillRect(0, 0, bw, bh);

    // Optical shallow-DOF continuation of the REAL 004.jpg photograph across the full 16:9 frame!
    if (coverImg && coverImg.complete && coverImg.naturalWidth > 0) {
      g.save();
      g.filter = "blur(28px) saturate(0.95)";
      // Draw cover stretched organically & slightly overscanned so its actual periwinkle sky,
      // distant ridge, sunlit lime grass, and shadowed right canopy form ONE genuine 35mm film world!
      const overscan = 1.12;
      const dw = bw * overscan;
      const dh = bh * overscan;
      g.globalAlpha = 0.86;
      g.drawImage(coverImg, (bw - dw) * 0.44, (bh - dh) * 0.52, dw, dh);
      g.restore();
    }

    // Soft bright periwinkle sky veil in upper-left so Constructivist headline breathes cleanly
    const ulVeil = g.createRadialGradient(bw * 0.16, bh * 0.18, 20, bw * 0.16, bh * 0.22, bw * 0.46);
    ulVeil.addColorStop(0, "rgba(164, 182, 242, 0.72)");
    ulVeil.addColorStop(0.55, "rgba(196, 204, 242, 0.34)");
    ulVeil.addColorStop(1, "rgba(196, 204, 242, 0)");
    g.fillStyle = ulVeil;
    g.fillRect(0, 0, bw, bh);

    // Warm golden late-afternoon sun leak from upper-right
    const sunLeak = g.createRadialGradient(bw * 0.86, bh * 0.12, 10, bw * 0.86, bh * 0.12, bw * 0.38);
    sunLeak.addColorStop(0, "rgba(255, 244, 214, 0.36)");
    sunLeak.addColorStop(0.55, "rgba(232, 224, 240, 0.12)");
    sunLeak.addColorStop(1, "rgba(232, 224, 240, 0)");
    g.fillStyle = sunLeak;
    g.fillRect(0, 0, bw, bh);

    // Subtle Constructivist diagonal architectural axis (ties typography to vanishing corridor)
    g.save();
    g.strokeStyle = "rgba(184, 35, 29, 0.18)";
    g.lineWidth = Math.max(1, bw / 1280);
    g.beginPath();
    g.moveTo(bw * 0.028, bh * 0.295);
    g.lineTo(bw * 0.615, bh * 0.545);
    g.stroke();
    g.restore();

    // Unified 35mm disposable-camera grain across entire 16:9 frame
    const pat = g.createPattern(grainCanvas, "repeat");
    if (pat) {
      g.globalAlpha = 0.82;
      g.fillStyle = pat;
      g.fillRect(0, 0, bw, bh);
    }

    bgCacheReady = true;
  }

  const snowMotes = Array.from({ length: narrative.snow ? 64 : 26 }, () => ({
    x: rand(), y: rand(),
    r: narrative.snow ? 1.1 + rand() * 2.2 : 0.9 + rand() * 1.5,
    vx: (rand() - 0.5) * 0.024,
    vy: narrative.snow ? 0.024 + rand() * 0.05 : 0.008 + rand() * 0.016,
    phase: rand() * Math.PI * 2,
    alpha: 0.25 + rand() * 0.55,
  }));

  // ── Three.js 3D Suspended Mirror-Memory & Shattered Reflection ──────────
  let renderer, scene, camera, envMap, coverTex;
  const shardEntries = [];
  let mirrorGroup, coreMirrorMesh, crackGroup, prismGlints = [], dustPoints;
  let threeReady = false;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    threeHost.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 80);
    camera.position.set(0, 0.18, 7.9);
    envMap = buildSkyEnv(renderer);

    const sunKey = new THREE.DirectionalLight(0xfff2d6, 2.3);
    sunKey.position.set(5.5, 4.8, 5.2);
    sunKey.castShadow = true;
    sunKey.shadow.mapSize.set(1024, 1024);
    sunKey.shadow.bias = -0.0005;
    scene.add(sunKey);

    scene.add(new THREE.HemisphereLight(0xc2cefa, 0x727e3a, 1.08));

    const crimsonRim = new THREE.PointLight(0xd9382e, 0.0, 12);
    crimsonRim.position.set(-2.5, -1.0, 3.2);
    scene.add(crimsonRim);
    scene.userData.crimsonRim = crimsonRim;

    const fallbackTexCanvas = document.createElement("canvas");
    fallbackTexCanvas.width = 512; fallbackTexCanvas.height = 512;
    const fg = fallbackTexCanvas.getContext("2d");
    const fgr = fg.createLinearGradient(0, 0, 0, 512);
    fgr.addColorStop(0, "#8DA4EC"); fgr.addColorStop(0.58, "#DDE1F3");
    fgr.addColorStop(0.62, "#BCC25D"); fgr.addColorStop(1, "#9E8857");
    fg.fillStyle = fgr; fg.fillRect(0, 0, 512, 512);

    coverTex = new THREE.Texture(coverImg && coverImg.complete && coverImg.naturalWidth > 0 ? coverImg : fallbackTexCanvas);
    coverTex.colorSpace = THREE.SRGBColorSpace;
    coverTex.anisotropy = 8;
    coverTex.needsUpdate = true;

    if (coverImg && !(coverImg.complete && coverImg.naturalWidth > 0)) {
      coverImg.addEventListener("load", () => {
        coverTex.image = coverImg;
        coverTex.needsUpdate = true;
        bgCacheReady = false;
      }, { once: true });
    }

    // Center-right suspended mirror assembly — elevated slightly so bottom shards NEVER clip the dock!
    mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(1.36, 0.36, 0);
    scene.add(mirrorGroup);

    const PANE_W = 2.68;
    const PANE_H = 2.68;
    const halfW = PANE_W * 0.5;
    const halfH = PANE_H * 0.5;
    const vpX = -halfW * 0.09;
    const vpY = -halfH * 0.21;

    // Chipped octagonal-corner mirror slab carrying 004.jpg cleanly
    coreMirrorMesh = buildChippedMirrorPane(halfW, halfH, coverTex, envMap);
    mirrorGroup.add(coreMirrorMesh);

    // Delicate silver-white glass spiderweb fracture lines + fine concentric stress arcs (NO red bullseye!)
    crackGroup = new THREE.Group();
    crackGroup.position.z = 0.036;
    const crackMat = new THREE.LineBasicMaterial({
      color: 0xf7faff, transparent: true, opacity: 0.58,
    });
    const fineCrackMat = new THREE.LineBasicMaterial({
      color: 0xdce6fa, transparent: true, opacity: 0.34,
    });

    const rayAngles = [];
    for (let i = 0; i < 13; i++) {
      const ang = (i / 13) * Math.PI * 2 + 0.15 + (rand() - 0.5) * 0.16;
      rayAngles.push(ang);
      const startR = 0.58 + (i % 3) * 0.14; // keep boy cleanly framed in intact center eye!
      const midR = 0.96 + (i % 2) * 0.14;
      const endR = 1.46;
      const pts = [
        new THREE.Vector3(clamp(vpX + Math.cos(ang) * startR, -halfW + 0.06, halfW - 0.06), clamp(vpY + Math.sin(ang) * startR, -halfH + 0.06, halfH - 0.06), 0),
        new THREE.Vector3(clamp(vpX + Math.cos(ang + 0.045) * midR, -halfW + 0.04, halfW - 0.04), clamp(vpY + Math.sin(ang + 0.045) * midR, -halfH + 0.04, halfH - 0.04), 0),
        new THREE.Vector3(clamp(vpX + Math.cos(ang - 0.025) * endR, -halfW, halfW), clamp(vpY + Math.sin(ang - 0.025) * endR, -halfH, halfH), 0),
      ];
      crackGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), crackMat));
    }

    // Subtle spiderweb cross-fractures connecting adjacent radial crack rays
    for (let i = 0; i < rayAngles.length; i++) {
      if (i % 2 === 1) continue;
      const a0 = rayAngles[i];
      const a1 = rayAngles[(i + 1) % rayAngles.length];
      const rWeb = 0.86 + (i % 3) * 0.15;
      const pA = new THREE.Vector3(clamp(vpX + Math.cos(a0) * rWeb, -halfW, halfW), clamp(vpY + Math.sin(a0) * rWeb, -halfH, halfH), 0);
      const pB = new THREE.Vector3(clamp(vpX + Math.cos(a1) * (rWeb + 0.08), -halfW, halfW), clamp(vpY + Math.sin(a1) * (rWeb + 0.08), -halfH, halfH), 0);
      crackGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([pA, pB]), fineCrackMat));
    }
    mirrorGroup.add(crackGroup);

    // Tiny prismatic glass-glint facets shimmering along the fracture seams on beats
    const glintGeo = new THREE.OctahedronGeometry(0.042, 0);
    for (let i = 0; i < 8; i++) {
      const a = rayAngles[(i * 2) % rayAngles.length];
      const r = 0.92 + (i % 3) * 0.22;
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffffff : 0xffeec8,
        transparent: true,
        opacity: 0.55,
      });
      const gl = new THREE.Mesh(glintGeo, mat);
      gl.position.set(clamp(vpX + Math.cos(a) * r, -halfW, halfW), clamp(vpY + Math.sin(a) * r, -halfH, halfH), 0.055);
      gl.scale.set(0.7, 1.4, 0.3);
      mirrorGroup.add(gl);
      prismGlints.push({ mesh: gl, phase: rand() * Math.PI * 2 });
    }

    // Build radial 3D mirror shards cleanly bounded around the suspended pane
    const { shards } = createShatterLayout(halfW, halfH, rand);
    for (const s of shards) {
      const { mesh, cx, cy } = buildMirrorShard(s.poly, halfW, halfH, coverTex, envMap, s.ring === 1);
      const dist = Math.hypot(cx - vpX, cy - vpY) || 1;
      const dirX = (cx - vpX) / dist;
      const dirY = (cy - vpY) / dist;
      const dirZ = (rand() - 0.36) * 1.45;
      mesh.position.set(cx, cy, 0.02 + s.ring * 0.055);
      mirrorGroup.add(mesh);
      shardEntries.push({
        mesh,
        baseX: cx, baseY: cy, baseZ: 0.02 + s.ring * 0.055,
        dirX, dirY, dirZ,
        ring: s.ring,
        spinX: (rand() - 0.5) * 1.35,
        spinY: (rand() - 0.5) * 1.5,
        spinZ: (rand() - 0.5) * 0.85,
        phase: rand() * Math.PI * 2,
        speed: 0.65 + rand() * 0.7,
      });
    }

    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 9),
      new THREE.ShadowMaterial({ opacity: 0.20 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(1.25, -1.68, 0);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const dustCount = 82;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (rand() - 0.32) * 9.2;
      dustPos[i * 3 + 1] = (rand() - 0.45) * 4.8;
      dustPos[i * 3 + 2] = -2.2 + rand() * 5.0;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        map: makeSoftDiscTex("#fff8e4"),
        size: 0.13,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(dustPoints);

    threeReady = true;
  } catch (e) {
    console.warn("america is a mistake 3D init skipped:", e);
  }

  let W = w || window.innerWidth, H = h || window.innerHeight, dpr = initDpr || Math.min(window.devicePixelRatio || 1, 2);
  let lastActIdx = -1;
  let smoothExplode = 0.18;
  let kickImpulse = 0;

  function drawForegroundFx(t, dt, rms, kick) {
    fxCtx.save();
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.clearRect(0, 0, W, H);

    const isClimax = track.rank === 4 && t >= 158;
    const speedMul = isClimax ? 1.85 : 1.0 + rms * 0.75;

    for (const m of snowMotes) {
      m.x = (m.x + (m.vx + Math.sin(t * 0.7 + m.phase) * 0.008) * dt * speedMul + 1) % 1;
      m.y = (m.y + m.vy * dt * speedMul) % 1;
      const px = m.x * W;
      const py = m.y * H;
      fxCtx.fillStyle = narrative.snow
        ? `rgba(250, 252, 255, ${clamp(m.alpha * (0.65 + rms * 0.45), 0.15, 0.88)})`
        : `rgba(255, 246, 212, ${clamp(m.alpha * 0.52, 0.1, 0.52)})`;
      fxCtx.beginPath();
      fxCtx.arc(px, py, m.r * (1 + kick * 0.25), 0, Math.PI * 2);
      fxCtx.fill();
    }

    fxCtx.restore();
  }

  function resize(nw, nh, ndpr) {
    W = nw || root.clientWidth || window.innerWidth;
    H = nh || root.clientHeight || window.innerHeight;
    dpr = ndpr || Math.min(window.devicePixelRatio || 1, 2);
    bgCanvas.width = Math.round(W * dpr);
    bgCanvas.height = Math.round(H * dpr);
    fxCanvas.width = Math.round(W * dpr);
    fxCanvas.height = Math.round(H * dpr);
    bgCacheReady = false;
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
    const kick = Math.max(s.kick || 0, s.beatPulse || 0, bt.kickHit ? 0.95 : 0, bt.onBeat ? 0.65 : 0);
    kickImpulse = Math.max(kick, kickImpulse * Math.exp(-dt * 6.5));

    let actIdx = 0;
    for (let i = narrative.acts.length - 1; i >= 0; i--) {
      if (t >= narrative.acts[i].t) { actIdx = i; break; }
    }
    if (actIdx !== lastActIdx) {
      lastActIdx = actIdx;
      const act = narrative.acts[actIdx];
      actTagEl.textContent = act.tag;
      for (let i = 0; i < 3; i++) {
        stepEls[i].textContent = act.lines[i] || "";
        stepEls[i].className = `am-step s${i + 1}` + (act.style === "shout" ? " shout" : act.style === "poem" ? " poem" : "");
      }
    }

    if (!bgCacheReady) {
      rebuildOpticalBg(bgCanvas.width, bgCanvas.height);
    }
    bgCtx.setTransform(1, 0, 0, 1, 0, 0);
    bgCtx.drawImage(bgCache, 0, 0);
    // Subtle sun-leak breath on kicks
    if (kickImpulse > 0.15) {
      bgCtx.save();
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gl = bgCtx.createRadialGradient(W * 0.86, H * 0.12, 10, W * 0.86, H * 0.12, W * 0.34);
      gl.addColorStop(0, `rgba(255, 246, 218, ${kickImpulse * 0.18})`);
      gl.addColorStop(1, "rgba(255, 246, 218, 0)");
      bgCtx.fillStyle = gl;
      bgCtx.fillRect(0, 0, W, H);
      bgCtx.restore();
    }

    drawForegroundFx(t, dt, rms, kickImpulse);

    if (threeReady) {
      const isTrance = track.rank === 4 && t >= 158 && t < 185;
      const isFinale = track.rank === 4 && t >= 185 && t < 214;
      // Bounded explosion energy so shards NEVER collide with top-right colophon, left lesenka, or bottom dock!
      const targetExplode = isFinale
        ? 0.62 + rms * 0.32 + kickImpulse * 0.28
        : isTrance
          ? 0.44 + Math.sin(t * 1.2) * 0.06 + rms * 0.14
          : clamp(0.10 + rms * 0.48 + kickImpulse * 0.26, 0.08, 0.88);
      smoothExplode += (targetExplode - smoothExplode) * clamp(dt * 5.2, 0.04, 0.35);

      mirrorGroup.rotation.y = -0.16 + Math.sin(t * 0.38) * 0.058;
      mirrorGroup.rotation.x = 0.035 + Math.cos(t * 0.27) * 0.028;
      mirrorGroup.position.y = 0.36 + Math.sin(t * 0.55) * 0.042;

      if (scene.userData.crimsonRim) {
        scene.userData.crimsonRim.intensity = (isFinale ? 2.2 : 0.35) + kickImpulse * 1.5;
      }

      for (const g of prismGlints) {
        g.mesh.rotation.z = t * 1.1 + g.phase;
        g.mesh.material.opacity = clamp(0.28 + kickImpulse * 0.55 + Math.sin(t * 2.5 + g.phase) * 0.18, 0.12, 0.92);
      }

      for (const sh of shardEntries) {
        const ringMul = sh.ring === 0 ? 0.52 : 0.88;
        const burst = smoothExplode * ringMul;
        const floatWobble = Math.sin(t * sh.speed + sh.phase) * 0.045;

        // Asymmetric containment: gently damp leftward & downward drift so shards respect typography & dock
        const xScale = sh.dirX < 0 ? 0.64 : 0.82;
        const yScale = sh.dirY < 0 ? 0.52 : 0.68;

        sh.mesh.position.set(
          sh.baseX + sh.dirX * burst * xScale + Math.cos(t * 0.5 + sh.phase) * 0.032,
          sh.baseY + sh.dirY * burst * yScale + floatWobble,
          sh.baseZ + sh.dirZ * burst * 1.12 + kickImpulse * (sh.ring === 1 ? 0.18 : 0.08)
        );
        sh.mesh.rotation.set(
          sh.spinX * burst * 0.68 + Math.sin(t * 0.45 + sh.phase) * 0.11,
          sh.spinY * burst * 0.72 + Math.cos(t * 0.38 + sh.phase) * 0.12,
          sh.spinZ * burst * 0.42
        );
      }

      camera.position.x = Math.sin(t * 0.22) * 0.15;
      camera.position.y = 0.18 + Math.cos(t * 0.19) * 0.07;
      camera.lookAt(0.36, 0.16, 0);

      if (dustPoints) dustPoints.rotation.y = t * 0.028;

      renderer.render(scene, camera);
    }

    transport.update(track, t, dur, {
      fillUnplayed: "rgba(16, 25, 18, 0.11)",
      strokeUnplayed: "rgba(16, 25, 18, 0.36)",
      fillPlayed: "rgba(184, 35, 29, 0.34)",
      strokePlayed: "#B8231D",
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
      if (coverTex) coverTex.dispose();
    },
  };
}
