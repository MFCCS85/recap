// Flagship Album World: Lamp — "For Lovers" (恋人へ) (#4 HIROGARU-NAMIDA = "Spreading Tears")
// - Seamless 35mm CinemaScope winter coastal continuation of 004.jpg:
//   * Optical 35mm sky & non-mirrored 1:1 staggered pebble shore derived directly from 004.jpg
//   * REAL-TIME INTERACTIVE SLUSHY WAVE FLUID SIMULATION (160x104 coupled 2D shallow-water
//     heightfield + surface velocity + semi-Lagrangian seafoam advection + wet shore swash)
//   * True 3D perspective screen-projected ocean mesh + custom GLSL 35mm winter surf shader
//     (warm-taupe Japanese winter sea palette, shredded lacy seafoam, overcast matte diffusion,
//      horizontal wind-chop micro-normals, wet pebble swash shadow, unified 35mm film grain)
//   * Tactile mouse interaction: hover glides part foam into dark troughs with lacy flanking wakes,
//     drag churns curling slushy eddies, click plunges splash craters & arcs 3D spray droplets!

import * as THREE from "../lib/three.module.min.js";
import { clamp, makeBeatTracker, seeded } from "../rhythm.js";
import { cleanCues, wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-lamp-v3";

function injectStyles() {
  for (const old of ["style-view-lamp-v1", "style-view-lamp-v2"]) {
    const el = document.getElementById(old);
    if (el) el.remove();
  }
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
    .lp-world { position: relative; width: 100%; height: 100%; overflow: hidden; background: #858b98;
      color: #EDE9E2; font-family: "Plus Jakarta Sans", system-ui, sans-serif; user-select: none; }
    .lp-bg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; pointer-events: none; }
    .lp-cover-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 2; pointer-events: none; }
    /* Full-height perspective WebGL fluid ocean — seamlessly feathered onto 004.jpg's open surf */
    .lp-three { position: absolute; z-index: 3; overflow: hidden; pointer-events: none; }
    .lp-three canvas { width: 100% !important; height: 100% !important; display: block; }
    .lp-world.over-sea { cursor: grab; }
    .lp-world.dragging-sea { cursor: grabbing; }

    .lp-top { position: absolute; top: 16px; right: 24px; z-index: 14; display: flex; gap: 10px; align-items: center; }
    .lp-status { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px; letter-spacing: 0.1em;
      color: rgba(237, 233, 226, 0.84); text-transform: uppercase; text-shadow: 0 1px 6px rgba(39, 34, 36, 0.45); }
    .lp-pill { appearance: none; cursor: pointer; background: rgba(39, 34, 36, 0.44); color: #EDE9E2;
      border: 1px solid rgba(237, 233, 226, 0.55); font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; padding: 5px 12px; border-radius: 2px;
      backdrop-filter: blur(4px); }
    .lp-pill:hover { background: #EDE9E2; color: #272224; }

    .lp-head { position: absolute; z-index: 10; }
    .lp-jp {
      font-family: "Cormorant Garamond", "Hiragino Mincho ProN", Georgia, serif; font-size: 13px;
      letter-spacing: 0.24em; color: rgba(242, 238, 231, 0.9);
      text-shadow: 0 1px 10px rgba(39, 34, 36, 0.42);
    }
    .lp-title-link { color: inherit; text-decoration: none; display: block; margin-top: 2px; }
    .lp-title {
      font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-weight: 600;
      font-size: clamp(24px, 2.75vw, 37px); line-height: 1.02; color: #F7F3EC;
      text-shadow: 0 2px 14px rgba(39, 34, 36, 0.44);
    }
    .lp-sub {
      margin-top: 3px; font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 10px;
      letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240, 236, 229, 0.82);
      text-shadow: 0 1px 8px rgba(39, 34, 36, 0.42);
    }

    /* Calm Mincho lyrics floating strictly inside the overcast sky above the horizon */
    .lp-lyrics {
      position: absolute; z-index: 10; display: flex; flex-direction: column; gap: 4px;
      text-shadow: 0 1px 10px rgba(39, 34, 36, 0.56);
    }
    .lp-ln {
      font-family: "Cormorant Garamond", "Hiragino Mincho ProN", Georgia, serif; font-weight: 600;
      font-size: clamp(14.5px, 1.32vw, 18px); line-height: 1.24; color: rgba(242, 238, 231, 0.72);
      cursor: pointer; transition: color .2s ease;
    }
    .lp-ln:hover { color: #FFFFFF; }
    .lp-ln.past { color: rgba(242, 238, 231, 0.50); }
    .lp-ln.active {
      color: #FFFFFF; font-size: clamp(19px, 1.85vw, 25px); font-weight: 700; line-height: 1.18;
      text-shadow: 0 2px 16px rgba(39, 34, 36, 0.75);
    }

    /* Whisper-quiet tactile cue near the surf edge — fades out once interacted */
    .lp-hint {
      position: absolute; z-index: 9; pointer-events: none;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 9.5px;
      letter-spacing: 0.14em; text-transform: lowercase;
      color: rgba(245, 241, 234, 0.66); text-shadow: 0 1px 8px rgba(32, 30, 32, 0.76);
      transition: opacity 1.1s ease;
    }
    .lp-hint.faded { opacity: 0; }

    .lp-dock { position: absolute; z-index: 14; display: flex; flex-direction: column; gap: 5px; }
    .lp-graph-wrap { width: 100%; height: 22px; cursor: pointer; }
    .lp-graph { width: 100%; height: 22px; display: block; }
    .lp-rail { position: relative; width: 100%; height: 2px; background: rgba(39, 34, 36, 0.36); cursor: pointer; }
    .lp-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: #EDE9E2; }
    .lp-knob { position: absolute; top: 50%; left: 0%; width: 9px; height: 9px; border-radius: 50%;
      background: #EDE9E2; border: 2px solid #A8874F; transform: translate(-50%, -50%); pointer-events: none; }
    .lp-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .lp-grp { display: flex; align-items: center; gap: 10px; }
    .lp-btn { appearance: none; border: none; background: transparent; color: #F5F1EA; cursor: pointer;
      font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; font-weight: 600;
      letter-spacing: 0.06em; text-transform: lowercase; padding: 2px 5px;
      text-shadow: 0 1px 6px rgba(39, 34, 36, 0.72); }
    .lp-btn:hover { color: #D8D1C6; }
    .lp-btn.primary { border: 1px solid rgba(237, 233, 226, 0.72); padding: 2px 10px; border-radius: 2px;
      background: rgba(39, 34, 36, 0.32); }
    .lp-time { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; color: #F5F1EA;
      text-shadow: 0 1px 6px rgba(39, 34, 36, 0.72); font-variant-numeric: tabular-nums; }
    .lp-vol { -webkit-appearance: none; appearance: none; width: 66px; height: 3px; border-radius: 99px;
      background: rgba(237, 233, 226, 0.42); outline: none; cursor: pointer; }
    .lp-vol::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 10px; border-radius: 50%; background: #EDE9E2; }
  `;
  document.head.appendChild(st);
}

// Helper: create a wide cosine-feathered 1:1 aspect pebble swatch from 004.jpg (zero seams!)
function makeFeatheredPebblePatch(coverImg, sx, sy, sw, sh, dw, dh) {
  const pc = document.createElement("canvas");
  pc.width = dw;
  pc.height = dh;
  const pg = pc.getContext("2d");
  pg.drawImage(coverImg, sx, sy, sw, sh, 0, 0, dw, dh);
  pg.globalCompositeOperation = "destination-in";
  const gr = pg.createLinearGradient(0, 0, dw, 0);
  gr.addColorStop(0.0, "rgba(0,0,0,0)");
  gr.addColorStop(0.36, "rgba(0,0,0,0.85)");
  gr.addColorStop(0.50, "#000");
  gr.addColorStop(0.64, "rgba(0,0,0,0.85)");
  gr.addColorStop(1.0, "rgba(0,0,0,0)");
  pg.fillStyle = gr;
  pg.fillRect(0, 0, dw, dh);
  return pc;
}

// ============================================================================
// Optical 35mm Photo Continuation: extends 004.jpg's actual overcast winter sky,
// hazy mid-sea tones, and 1:1-aspect staggered pebble shore with matching 35mm grain.
// ============================================================================
function buildCoastalBackdrop(wpx, hpx, Spx, coverImg) {
  const c = document.createElement("canvas");
  c.width = wpx;
  c.height = hpx;
  const g = c.getContext("2d");

  const horizonY = Math.round(hpx * 0.315);
  const shoreY = Math.round(hpx * 0.76);

  // Base fallback gradient
  const sky = g.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, "#757c8d");
  sky.addColorStop(0.55, "#878d9d");
  sky.addColorStop(1, "#9ca1ab");
  g.fillStyle = sky;
  g.fillRect(0, 0, wpx, horizonY + 4);

  const sea = g.createLinearGradient(0, horizonY, 0, hpx);
  sea.addColorStop(0.0, "#7b7e7f");
  sea.addColorStop(0.32, "#97958f");
  sea.addColorStop(0.62, "#9f9a90");
  sea.addColorStop(0.80, "#837b70");
  sea.addColorStop(1.0, "#5a534c");
  g.fillStyle = sea;
  g.fillRect(0, horizonY, wpx, hpx - horizonY);

  if (coverImg && coverImg.naturalWidth > 64) {
    const iw = coverImg.naturalWidth;
    const ih = coverImg.naturalHeight;

    // 1. Optical Sky Continuation from right clean strip of 004.jpg (avoids 恋人へ kanji)
    g.save();
    g.beginPath();
    g.rect(0, 0, wpx, horizonY + 2);
    g.clip();
    g.filter = "blur(18px)";
    g.drawImage(coverImg, iw * 0.87, 0, iw * 0.12, ih * 0.315, -24, -12, wpx + 48, horizonY + 24);
    g.filter = "none";

    // Soft organic cloud variation so right sky feels photographic, never flat
    for (let k = 0; k < 5; k++) {
      const cx = wpx * (0.48 + seeded(k * 7 + 1) * 0.56);
      const cy = horizonY * (0.24 + seeded(k * 7 + 2) * 0.52);
      const rx = wpx * (0.14 + seeded(k * 7 + 3) * 0.16);
      const ry = horizonY * (0.14 + seeded(k * 7 + 4) * 0.16);
      const cg = g.createRadialGradient(cx, cy, 4, cx, cy, rx);
      const tint = k % 2 === 0 ? "rgba(214, 207, 196, 0.13)" : "rgba(96, 102, 118, 0.12)";
      cg.addColorStop(0, tint);
      cg.addColorStop(1, "rgba(0,0,0,0)");
      g.save();
      g.translate(cx, cy);
      g.scale(1, ry / rx);
      g.fillStyle = cg;
      g.beginPath();
      g.arc(0, 0, rx, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Subtle overcast contrast veil on right for effortless Mincho lyric legibility
    const veil = g.createLinearGradient(wpx * 0.46, 0, wpx, horizonY);
    veil.addColorStop(0, "rgba(44, 48, 58, 0.10)");
    veil.addColorStop(1, "rgba(40, 44, 54, 0.20)");
    g.fillStyle = veil;
    g.fillRect(0, 0, wpx, horizonY + 2);
    g.restore();

    // 2. Optical Surf Mid-tone Underlayer (matches 004.jpg warm-taupe surf under feathered WebGL ocean)
    g.save();
    g.beginPath();
    g.rect(0, horizonY, wpx, shoreY - horizonY + 36);
    g.clip();
    g.filter = "blur(16px)";
    g.drawImage(
      coverImg,
      iw * 0.54, ih * 0.315, iw * 0.44, ih * 0.46,
      -20, horizonY - 12, wpx + 40, shoreY - horizonY + 56
    );
    g.filter = "none";
    g.restore();

    // 3. Seamless 1:1 Aspect Staggered Overlapping Pebble Shore (ZERO mirror butterfly seam, ZERO vertical stretch!)
    g.save();
    g.beginPath();
    g.rect(0, shoreY - 12, wpx, hpx - shoreY + 12);
    g.clip();
    // Exact 1:1 scale relative to cover size Spx so pebbles have identical tiny round dimensions as 004.jpg!
    const srcYFrac = 0.76;
    const srcHFrac = 0.24;
    const dstH = Math.round(Spx * srcHFrac);
    const dstY = hpx - dstH;

    // 3 distinct uniform-luminance slices from central-right beach (x = 0.54..0.88, avoids right photo vignette!)
    const sliceDefs = [
      { x: 0.54, w: 0.30 },
      { x: 0.59, w: 0.29 },
      { x: 0.56, w: 0.31 },
    ];
    const patches = sliceDefs.map((s) =>
      makeFeatheredPebblePatch(
        coverImg,
        iw * s.x,
        ih * srcYFrac,
        iw * s.w,
        ih * srcHFrac,
        Math.round(Spx * s.w),
        dstH
      )
    );

    // Smooth blurred tonal pebble underbase so overlapping feathered patches crossfade with ZERO tonal step
    g.save();
    g.filter = "blur(10px)";
    g.drawImage(coverImg, iw * 0.56, ih * srcYFrac, iw * 0.32, ih * srcHFrac, Math.round(Spx * 0.50), dstY, wpx - Math.round(Spx * 0.45), dstH);
    g.restore();

    // Tightly overlapped wide-feathered 1:1 patches (level horizon line, zero creases, zero symmetry!)
    let cursor = Math.round(Spx * 0.48);
    let idx = 0;
    while (cursor < wpx + 120) {
      const p = patches[idx % patches.length];
      g.drawImage(p, cursor, dstY);
      cursor += Math.round(p.width * 0.40);
      idx++;
    }

    // Soft natural wet-pebble darkening right under the shoreline swash + calm dark veil for dock legibility
    const dockScrim = g.createLinearGradient(0, hpx * 0.80, 0, hpx);
    dockScrim.addColorStop(0.0, "rgba(56, 51, 44, 0.0)");
    dockScrim.addColorStop(0.45, "rgba(44, 40, 35, 0.24)");
    dockScrim.addColorStop(1.0, "rgba(28, 25, 23, 0.56)");
    g.fillStyle = dockScrim;
    g.fillRect(0, hpx * 0.80, wpx, hpx * 0.20);
    g.restore();
  }

  // Coarse + fine unified 35mm analog film grain across the right sky & shore
  // (matches 004.jpg's authentic 35mm ISO 400 grain so the sky fuses seamlessly past 恋人へ!)
  const skyStartX = Math.round(Spx * 0.72);
  const coarseSkyCount = Math.round(((wpx - skyStartX) * horizonY) / 72);
  for (let i = 0; i < coarseSkyCount; i++) {
    const x = skyStartX + seeded(i * 5 + 31) * (wpx - skyStartX);
    const y = seeded(i * 5 + 32) * horizonY;
    const sz = 1.4 + seeded(i * 5 + 33) * 1.4;
    const a = 0.045 + seeded(i * 5 + 34) * 0.065;
    g.fillStyle = i % 2 === 0 ? `rgba(232, 227, 219, ${a.toFixed(3)})` : `rgba(46, 48, 56, ${a.toFixed(3)})`;
    g.fillRect(x, y, sz, sz);
  }
  const grain = Math.round((wpx * hpx) / 260);
  for (let i = 0; i < grain; i++) {
    const x = seeded(i * 3 + 91) * wpx;
    const y = seeded(i * 3 + 92) * hpx;
    g.fillStyle = i % 2 === 0 ? "rgba(235, 231, 224, 0.062)" : "rgba(38, 35, 34, 0.062)";
    g.fillRect(x, y, 1.5, 1.5);
  }
  return c;
}

// Single-pass zone mask for 004.jpg: keeps couple & 恋人へ razor-sharp while feathering
// the open right surf softly into our interactive 3D fluid ocean!
function buildCoverLayer(img, S, ratio) {
  const px = Math.round(S * ratio);
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, px, px);

  const mask = document.createElement("canvas");
  mask.width = mask.height = px;
  const mg = mask.getContext("2d");

  const horY = Math.round(px * 0.315);
  const shY = Math.round(px * 0.78);

  // Sky band: keep 恋人へ kanji (up to 0.85) crisp, then softly feather into grain-matched sky
  const skyGr = mg.createLinearGradient(0, 0, px, 0);
  skyGr.addColorStop(0, "#000");
  skyGr.addColorStop(0.84, "#000");
  skyGr.addColorStop(1.0, "rgba(0,0,0,0)");
  mg.fillStyle = skyGr;
  mg.fillRect(0, 0, px, horY);

  // Ocean band: couple ends at ~0.48; feather open surf gently from 0.54 -> 0.88
  const seaGr = mg.createLinearGradient(0, 0, px, 0);
  seaGr.addColorStop(0, "#000");
  seaGr.addColorStop(0.54, "#000");
  seaGr.addColorStop(0.88, "rgba(0,0,0,0)");
  mg.fillStyle = seaGr;
  mg.fillRect(0, horY, px, shY - horY);

  // Pebble shore band: feather across 0.62 -> 0.94 into 1:1 staggered pebbles
  const shGr = mg.createLinearGradient(0, 0, px, 0);
  shGr.addColorStop(0, "#000");
  shGr.addColorStop(0.62, "#000");
  shGr.addColorStop(0.95, "rgba(0,0,0,0)");
  mg.fillStyle = shGr;
  mg.fillRect(0, shY, px, px - shY);

  const softMask = document.createElement("canvas");
  softMask.width = softMask.height = px;
  const sg = softMask.getContext("2d");
  sg.filter = `blur(${Math.max(4, Math.round(px * 0.012))}px)`;
  sg.drawImage(mask, 0, 0);

  g.globalCompositeOperation = "destination-in";
  g.drawImage(softMask, 0, 0);
  g.globalCompositeOperation = "source-over";
  return c;
}

// ============================================================================
// Coupled 2D Slushy Wave + Velocity + Seafoam Advection Fluid Solver
// ============================================================================
class SlushFluid {
  constructor(nx = 160, nz = 104) {
    this.nx = nx;
    this.nz = nz;
    const n = nx * nz;
    this.h = new Float32Array(n);
    this.hPrev = new Float32Array(n);
    this.hNext = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.vz = new Float32Array(n);
    this.foam = new Float32Array(n);
    this.foamNext = new Float32Array(n);
    this.turb = new Float32Array(n);
    this.swash = new Float32Array(n);
    this.rgba = new Uint8Array(n * 4);
    this.time = 0;

    // Precompute depth-dependent shoaling speed & damping along v (horizon -> shore)
    this.c2 = new Float32Array(nz);
    this.damp = new Float32Array(nz);
    for (let j = 0; j < nz; j++) {
      const v = j / (nz - 1);
      this.c2[j] = 0.195 - v * 0.092;
      this.damp[j] = 0.984 - Math.max(0, v - 0.68) * 0.055;
    }

    // Seed patchy organic shore-break foam streaks matching 004.jpg's coastal surf rhythm
    for (let j = 0; j < nz; j++) {
      const v = j / (nz - 1);
      for (let i = 0; i < nx; i++) {
        const u = i / (nx - 1);
        const idx = j * nx + i;
        const patch = 0.55 + 0.45 * Math.sin(u * 7.8 + v * 4.0) * Math.cos(u * 13.5 - v * 6.0);
        const band =
          Math.exp(-Math.pow((v - 0.26 - Math.sin(u * 5.8) * 0.032) / 0.062, 2)) * 0.50 +
          Math.exp(-Math.pow((v - 0.48 - Math.cos(u * 4.4 + 0.7) * 0.038) / 0.078, 2)) * 0.58 +
          Math.exp(-Math.pow((v - 0.70 - Math.sin(u * 6.5 - 0.4) * 0.028) / 0.062, 2)) * 0.68;
        const jitter = 0.64 + seeded(idx * 7 + 13) * 0.54;
        this.foam[idx] = clamp(band * patch * jitter, 0, 0.92);
        if (v > 0.72) this.swash[idx] = clamp((1 - (v - 0.72) / 0.24) * 0.55, 0, 1);
      }
    }
  }

  // Click / stone plunge / musical teardrop: carves a dark wet central crater surrounded
  // by a lacy frothy splash ring (never a solid white mound!)
  splash(u, v, radius = 0.038, strength = -0.64, foamAmt = 0.55) {
    const { nx, nz, h, foam, turb, vx, vz } = this;
    const cx = u * (nx - 1);
    const cz = v * (nz - 1);
    const rx = Math.max(2, radius * nx);
    const rz = Math.max(2, radius * nz * 1.12);
    const x0 = Math.max(1, Math.floor(cx - rx * 1.9));
    const x1 = Math.min(nx - 2, Math.ceil(cx + rx * 1.9));
    const z0 = Math.max(1, Math.floor(cz - rz * 1.9));
    const z1 = Math.min(nz - 2, Math.ceil(cz + rz * 1.9));

    for (let j = z0; j <= z1; j++) {
      const dz = (j - cz) / rz;
      for (let i = x0; i <= x1; i++) {
        const dx = (i - cx) / rx;
        const r2 = dx * dx + dz * dz;
        if (r2 > 3.5) continue;
        const r = Math.sqrt(r2);
        const idx = j * nx + i;
        const crater = Math.exp(-r2 * 2.3);
        const shoulder = Math.exp(-Math.pow(r - 1.08, 2) * 4.2);
        // Controlled wave displacement so crests stay crisp & sculptural
        h[idx] = clamp(h[idx] + strength * (crater - 0.42 * shoulder), -0.88, 0.88);
        const invR = r > 0.08 ? 1 / r : 0;
        const push = Math.exp(-r2 * 1.15) * Math.abs(strength) * 1.45;
        vx[idx] = clamp(vx[idx] + dx * invR * push, -2.8, 2.8);
        vz[idx] = clamp(vz[idx] + dz * invR * push, -2.8, 2.8);
        // PART existing foam at the exact center crater to expose dark slate water,
        // while piling lacy frothy foam around the expanding splash ring shoulder!
        foam[idx] = clamp(foam[idx] * (1.0 - 0.52 * crater) + foamAmt * shoulder * 0.92, 0, 1.05);
        turb[idx] = Math.min(1.0, turb[idx] + Math.abs(strength) * (0.45 * crater + 0.65 * shoulder));
      }
    }
  }

  // Carve a directional slushy mouse wake: parts the water into a dark olive-slate furrow
  // right behind the cursor while piling twin curling lacy slush wakes along both flanks!
  stir(u, v, du, dv, heavy = false) {
    const { nx, nz, h, foam, turb, vx, vz } = this;
    const speed = Math.hypot(du, dv);
    if (speed < 0.00015) return;
    const dirX = du / speed;
    const dirZ = dv / speed;
    const power = clamp(speed * (heavy ? 36 : 19), 0.12, heavy ? 0.88 : 0.48);

    const cx = u * (nx - 1);
    const cz = v * (nz - 1);
    const rx = (heavy ? 0.044 : 0.030) * nx;
    const rz = (heavy ? 0.050 : 0.035) * nz;
    const x0 = Math.max(1, Math.floor(cx - rx * 2.0));
    const x1 = Math.min(nx - 2, Math.ceil(cx + rx * 2.0));
    const z0 = Math.max(1, Math.floor(cz - rz * 2.0));
    const z1 = Math.min(nz - 2, Math.ceil(cz + rz * 2.0));

    for (let j = z0; j <= z1; j++) {
      const dz = (j - cz) / rz;
      for (let i = x0; i <= x1; i++) {
        const dx = (i - cx) / rx;
        const r2 = dx * dx + dz * dz;
        if (r2 > 3.6) continue;
        const fall = Math.exp(-r2 * 1.55);
        const idx = j * nx + i;

        const along = dx * dirX + dz * dirZ;
        const signedAcross = -dx * dirZ + dz * dirX;
        const across = Math.abs(signedAcross);

        // Bow-wave ridge ahead, dark carved furrow right under cursor, twin curling flank crests!
        const bowWave = Math.max(0, along) * Math.exp(-r2 * 1.5) * (heavy ? 0.52 : 0.28);
        const trough = -Math.exp(-r2 * 2.6) * (heavy ? 0.48 : 0.22);
        const flankCrest = Math.exp(-Math.pow(across - 1.02, 2) * 3.8) * Math.exp(-along * along * 1.35) * (heavy ? 0.36 : 0.16);

        h[idx] = clamp(h[idx] + (bowWave + trough + flankCrest) * power, -0.88, 0.88);

        // Inject real vortex curl momentum (pushes water forward + swirls flanking eddies!)
        const swirlSign = signedAcross >= 0 ? 1 : -1;
        const curlX = -dirZ * swirlSign * 0.62;
        const curlZ = dirX * swirlSign * 0.62;
        vx[idx] = clamp(vx[idx] + (dirX * 1.15 + curlX) * power * fall * (heavy ? 1.55 : 0.92), -2.8, 2.8);
        vz[idx] = clamp(vz[idx] + (dirZ * 1.15 + curlZ) * power * fall * (heavy ? 1.55 : 0.92), -2.8, 2.8);

        // KEY REALISM TRICK: clear foam right in the dark central furrow while piling shredded
        // creamy slush along the bow wave & twin flanking curl ridges!
        const centerClear = Math.exp(-r2 * 3.0) * (heavy ? 0.36 : 0.18) * power;
        const flankFoam = (flankCrest * 1.35 + Math.max(0, along) * fall * 0.55) * (heavy ? 0.44 : 0.22) * power;
        foam[idx] = clamp(foam[idx] * (1.0 - centerClear) + flankFoam, 0, 1.05);
        turb[idx] = Math.min(1.0, turb[idx] + (fall * 0.35 + flankCrest * 0.8) * power);
      }
    }
  }

  // Advance physics one fixed substep (dt ~ 1/60s)
  step(dt, energy = 0.35) {
    this.time += dt;
    const t = this.time;
    const { nx, nz, h, hPrev, hNext, vx, vz, foam, foamNext, turb, swash, c2, damp } = this;

    // 1. Irregular multi-frequency winter swells entering from far horizon
    const swellGain = 0.15 + energy * 0.15;
    for (let j = 1; j <= 4; j++) {
      const fade = 1.0 - (j - 1) * 0.24;
      for (let i = 1; i < nx - 1; i++) {
        const u = i / (nx - 1);
        const w1 = Math.sin(t * 2.05 - u * 2.8 - j * 0.35) * 0.56;
        const w2 = Math.sin(t * 3.35 + u * 6.4 - j * 0.45) * 0.28;
        const w3 = Math.cos(t * 1.35 - u * 11.2) * 0.18;
        const idx = j * nx + i;
        h[idx] = h[idx] * (1 - 0.20 * fade) + (w1 + w2 + w3) * swellGain * fade;
      }
    }

    // 2. Patchy organic shore-break rollers (broken along u, never uniform smooth ribbons!)
    const breakPhaseA = (t * 0.17) % 1.0;
    const breakPhaseB = (t * 0.17 + 0.53) % 1.0;
    for (let j = 6; j < nz - 6; j++) {
      const v = j / (nz - 1);
      const envA = Math.exp(-Math.pow((v - (0.14 + breakPhaseA * 0.68)) / 0.040, 2));
      const envB = Math.exp(-Math.pow((v - (0.14 + breakPhaseB * 0.68)) / 0.045, 2));
      const roller = envA + envB * 0.82;
      if (roller < 0.05) continue;
      for (let i = 1; i < nx - 1; i++) {
        const u = i / (nx - 1);
        // Strong patchy modulation along u breaks rollers into authentic staggered surf tongues
        const patch = 0.45 + 0.55 * Math.sin(u * 8.5 + v * 5.0 - t * 0.45) * Math.cos(u * 15.5 + t * 0.28);
        const organic = clamp(patch, 0.08, 1.0);
        const idx = j * nx + i;
        const push = roller * organic * (0.011 + energy * 0.011);
        h[idx] = clamp(h[idx] + push, -0.88, 0.88);
        vz[idx] = clamp(vz[idx] + roller * organic * 0.024, -2.8, 2.8);
        if (v > 0.16 && v < 0.82 && h[idx] > 0.05) {
          foam[idx] = Math.min(1.04, foam[idx] + roller * organic * (0.015 + v * 0.018));
        }
      }
    }

    // 3. 2D Shallow-Water Wave PDE with slushy viscosity
    for (let j = 1; j < nz - 1; j++) {
      const row = j * nx;
      const c2j = c2[j];
      const dj = damp[j];
      for (let i = 1; i < nx - 1; i++) {
        const idx = row + i;
        const hc = h[idx];
        const lap = h[idx - 1] + h[idx + 1] + h[idx - nx] + h[idx + nx] - 4.0 * hc;
        let next = (2.0 * hc - hPrev[idx] + c2j * lap) * dj;
        next += 0.014 * lap;
        hNext[idx] = clamp(next, -0.92, 0.92);

        const gx = (h[idx + 1] - h[idx - 1]) * 0.5;
        const gz = (h[idx + nx] - h[idx - nx]) * 0.5;
        vx[idx] = clamp(vx[idx] * 0.942 - gx * 0.24, -2.8, 2.8);
        vz[idx] = clamp(vz[idx] * 0.942 - gz * 0.24 + 0.008, -2.8, 2.8);

        // Steep breaking crests shed frothy slush along their curling rims
        const crestBreak = -lap * 0.45 + hc * 0.22;
        if (crestBreak > 0.18) {
          const gen = (crestBreak - 0.18) * (0.036 + (j / nz) * 0.044);
          foam[idx] = Math.min(1.05, foam[idx] + gen);
          turb[idx] = Math.min(1.0, turb[idx] + gen * 0.85);
        }
      }
    }

    // Soft open/absorbing edges
    for (let j = 0; j < nz; j++) {
      const row = j * nx;
      hNext[row] = hNext[row + 1] * 0.80;
      hNext[row + nx - 1] = hNext[row + nx - 2] * 0.80;
    }
    for (let i = 0; i < nx; i++) {
      hNext[i] = hNext[nx + i] * 0.76;
      hNext[(nz - 1) * nx + i] = hNext[(nz - 2) * nx + i] * 0.55;
    }

    this.hPrev.set(h);
    this.h.set(hNext);

    // 4. Semi-Lagrangian Foam Advection + Wet Shore Swash Memory
    const advScale = dt * 15.0;
    for (let j = 1; j < nz - 1; j++) {
      const v = j / (nz - 1);
      const row = j * nx;
      const foamDecay = v > 0.65 ? 0.990 : 0.981;
      for (let i = 1; i < nx - 1; i++) {
        const idx = row + i;
        const sx = clamp(i - vx[idx] * advScale, 1, nx - 2.001);
        const sz = clamp(j - vz[idx] * advScale, 1, nz - 2.001);
        const x0 = sx | 0;
        const z0 = sz | 0;
        const fx = sx - x0;
        const fz = sz - z0;
        const b00 = z0 * nx + x0;
        const adv =
          (foam[b00] * (1 - fx) + foam[b00 + 1] * fx) * (1 - fz) +
          (foam[b00 + nx] * (1 - fx) + foam[b00 + nx + 1] * fx) * fz;

        const avg = (foam[idx - 1] + foam[idx + 1] + foam[idx - nx] + foam[idx + nx]) * 0.25;
        foamNext[idx] = clamp((adv * 0.88 + avg * 0.12) * foamDecay, 0, 1.05);
        turb[idx] *= 0.958;

        if (v > 0.66) {
          const surge = clamp(this.h[idx] * 1.1 + foamNext[idx] * 0.58 + (1 - (v - 0.66) / 0.30) * 0.42, 0, 1);
          swash[idx] = Math.max(swash[idx] * 0.989, surge);
        } else {
          swash[idx] = 1.0;
        }
      }
    }
    this.foam.set(foamNext);
  }

  packToRGBA() {
    const { nx, nz, h, foam, turb, swash, rgba } = this;
    const n = nx * nz;
    for (let i = 0; i < n; i++) {
      const o = i * 4;
      rgba[o] = clamp(Math.round((h[i] * 0.52 + 0.5) * 255), 0, 255);
      rgba[o + 1] = clamp(Math.round(clamp(foam[i], 0, 1) * 255), 0, 255);
      rgba[o + 2] = clamp(Math.round(clamp(turb[i], 0, 1) * 255), 0, 255);
      rgba[o + 3] = clamp(Math.round(clamp(swash[i], 0, 1) * 255), 0, 255);
    }
    return rgba;
  }
}

// ============================================================================
// Custom GLSL 35mm-Film Japanese Winter Slushy Ocean Shader (v3 — Matte Overcast
// Warm-Taupe Photography, Shredded Lacy Foam, Wind-Chop Micro-Normals, Zero Gloss)
// ============================================================================
const OCEAN_VERT = /* glsl */ `
  uniform sampler2D uFluid;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vHeight;

  void main() {
    vUv = uv;
    vec4 fl = texture2D(uFluid, uv);
    float rawH = (fl.r - 0.5) * 2.0;
    // Soft tanh-like saturation keeps 3D crests sculptural & smooth — NEVER jagged polygon walls!
    float h = rawH / (1.0 + abs(rawH) * 0.65);
    float foam = fl.g;

    float amp = mix(0.025, 0.24, smoothstep(0.0, 0.68, uv.y)) * (1.0 - smoothstep(0.72, 0.88, uv.y));
    float disp = h * amp + foam * 0.022 * smoothstep(0.15, 0.72, uv.y) * (1.0 - smoothstep(0.76, 0.90, uv.y));

    vec3 pos = position;
    pos.y += disp;
    vHeight = h;

    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAG = /* glsl */ `
  uniform sampler2D uFluid;
  uniform vec2 uTexel;
  uniform float uTime;
  uniform float uEnergy;
  uniform vec2 uMouseUv;
  uniform float uMouseActive;
  uniform vec2 uRes;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vHeight;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      s += a * noise(p);
      p = rot * p * 2.09 + vec2(17.3, 9.1);
      a *= 0.5;
    }
    return s;
  }

  // Shredded feathery lacy seafoam (breaks into organic coastal filaments & patchy streaks!)
  float foamLace(vec2 p) {
    float n1 = fbm(p);
    float n2 = fbm(p * 2.4 + vec2(n1 * 1.5, -n1 * 1.2));
    float web = 1.0 - abs(n2 * 2.0 - 1.0);
    float fine = noise(p * 5.8 + vec2(n2 * 1.2));
    return smoothstep(0.14, 0.86, web * 0.52 + n1 * 0.36 + fine * 0.24);
  }

  // Desaturated overcast Japanese winter sky matching 004.jpg (warm-neutral stone, zero cyan!)
  vec3 sampleWinterSky(vec3 dir) {
    float elev = clamp(dir.y, 0.0, 1.0);
    vec3 horizon = vec3(0.68, 0.675, 0.655);
    vec3 creamCloud = vec3(0.81, 0.79, 0.745);
    vec3 slateSky = vec3(0.53, 0.545, 0.585);
    vec3 col = mix(horizon, slateSky, smoothstep(0.0, 0.65, elev));
    float ribbon = exp(-pow((elev - 0.20) / 0.13, 2.0));
    col = mix(col, creamCloud, ribbon * 0.48);
    return col;
  }

  void main() {
    vec2 uv = vUv;
    vec4 fl = texture2D(uFluid, uv);
    float rawH = (fl.r - 0.5) * 2.0;
    float h = rawH / (1.0 + abs(rawH) * 0.65);
    float foam = fl.g;
    float turb = fl.b;
    float swash = fl.a;

    // 1. Heightfield normal + horizontally elongated coastal wind-chop micro-normals
    vec2 dx = vec2(uTexel.x * 1.4, 0.0);
    vec2 dz = vec2(0.0, uTexel.y * 1.4);
    float hL = (texture2D(uFluid, uv - dx).r - 0.5) * 2.0;
    float hR = (texture2D(uFluid, uv + dx).r - 0.5) * 2.0;
    float hU = (texture2D(uFluid, uv - dz).r - 0.5) * 2.0;
    float hD = (texture2D(uFluid, uv + dz).r - 0.5) * 2.0;

    float dhdu = (hR - hL);
    float dhdv = (hD - hU);

    // Horizontally stretched wind chop (matches the grainy horizontal surf texture in 004.jpg!)
    float perspScale = mix(2.8, 1.0, uv.y);
    vec2 chopUv = vec2(uv.x * 9.5 * perspScale, uv.y * 46.0 - uTime * 0.52);
    float c1 = fbm(chopUv + vec2(dhdu * 0.9, dhdv * 0.9));
    float c2 = fbm(chopUv * 2.3 - vec2(uTime * 0.18, uTime * 0.85));
    float microAmp = (0.28 + turb * 0.34) * (1.0 - smoothstep(0.76, 0.92, uv.y));

    float slopeStr = mix(1.0, 2.4, smoothstep(0.0, 0.70, uv.y));
    vec3 N = normalize(vec3(
      -dhdu * slopeStr + (c1 - 0.5) * microAmp,
      1.0,
      -dhdv * slopeStr * 1.2 + (c2 - 0.5) * microAmp * 1.35
    ));

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(vec3(0.28, 0.82, -0.48));
    vec3 R = reflect(-V, N);

    // 2. Authentic 004.jpg Warm-Neutral Taupe-Olive Winter Sea Palette (ZERO cyan-silver!)
    vec3 horizonDark = vec3(0.365, 0.365, 0.355);   // #5D5D5A misty distant winter sea
    vec3 deepTrough  = vec3(0.415, 0.405, 0.370);   // #6A675E cold olive-taupe trough
    vec3 midSurf     = vec3(0.555, 0.545, 0.520);   // #8E8B85 desaturated stone-grey surf
    vec3 shallowTint = vec3(0.595, 0.575, 0.530);   // #989387 shallow pebble-tinted water

    vec3 waterCol = mix(horizonDark, midSurf, smoothstep(0.0, 0.30, uv.y));
    waterCol = mix(waterCol, deepTrough, smoothstep(-0.18, 0.34, -h) * 0.68);
    waterCol = mix(waterCol, shallowTint, smoothstep(0.58, 0.84, uv.y));

    // Carved mouse trough & churned turbulence deepen into rich wet olive-taupe so white foam pops!
    waterCol *= (1.0 - turb * 0.22 * smoothstep(-0.15, 0.45, -h + 0.12));

    // 3. Matte Overcast Sky Diffusion (drastically cut glossy mercury specular!)
    float ndv = max(dot(N, V), 0.0);
    float fresnel = 0.06 + 0.46 * pow(1.0 - ndv, 3.2);
    vec3 skyRefl = sampleWinterSky(R);
    vec3 surfCol = mix(waterCol, skyRefl, fresnel * 0.54);

    // Subtle diffused overcast highlight — never shiny silicone!
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 22.0) * (0.08 + 0.06 * uEnergy);
    float diffuseLift = clamp(dot(N, L) * 0.22 + 0.86, 0.72, 1.06);
    surfCol = surfCol * diffuseLift + vec3(0.84, 0.82, 0.78) * spec;

    // 4. Organic Undulating Shoreline Boundary (strictly above y ~ 585px / waveform dock!)
    float shoreWobble =
      0.032 * sin(uv.x * 11.0 + uTime * 0.30) +
      0.018 * cos(uv.x * 23.0 - uTime * 0.22) +
      0.016 * (c1 - 0.5);
    float shoreLine = 0.795 + shoreWobble + h * 0.038 + foam * 0.028;
    float inWater = 1.0 - smoothstep(shoreLine - 0.045, shoreLine + 0.025, uv.y);

    // Lacy irregular leading surf tongue where waves wash onto the winter shingle
    float lipDist = abs(uv.y - (shoreLine - 0.012));
    float lipPatch = 0.55 + 0.45 * noise(vec2(uv.x * 18.0 + uTime * 0.08, 2.3));
    float shoreLip = exp(-pow(lipDist / 0.022, 2.0)) * lipPatch * (0.58 + 0.36 * foam);

    // 5. Shredded Feathery 35mm Winter Seafoam (horizontally streaked, never solid white blobs!)
    vec2 foamUv = vec2(uv.x * 11.0 * mix(2.1, 1.0, uv.y), uv.y * 30.0 - uTime * 0.18);
    float lace = foamLace(foamUv + vec2(dhdu * 0.5, dhdv * 0.4));
    float streakMask = fbm(vec2(uv.x * 5.2, uv.y * 22.0 - uTime * 0.16));
    float fineSpeck = noise(foamUv * 4.6 + vec2(uTime * 0.22, -uTime * 0.4));

    // Patchy broken distant & mid-sea whitecaps (carries 004.jpg's frothy horizontal surf across the bay!)
    float distPhase = sin(uv.y * 52.0 - uTime * 1.45 + streakMask * 3.8 + sin(uv.x * 6.5) * 1.1);
    float distWhitecaps =
      smoothstep(0.50, 0.92, distPhase) *
      smoothstep(0.30, 0.72, streakMask) *
      (1.0 - smoothstep(0.08, 0.44, uv.y)) *
      smoothstep(0.02, 0.08, uv.y) * 0.58;

    float midBand = sin(uv.y * 23.0 - uTime * 0.92 + streakMask * 3.2 + cos(uv.x * 4.8) * 0.9);
    float midSurfBands =
      smoothstep(0.46, 0.94, midBand) *
      smoothstep(0.36, 0.74, fbm(vec2(uv.x * 4.2 + uTime * 0.04, uv.y * 10.0))) *
      smoothstep(0.14, 0.30, uv.y) *
      (1.0 - smoothstep(0.62, 0.80, uv.y)) * 0.46;

    // Combine advected slushy foam + shore lip + patchy distant/mid surf + curling wake froth
    float foamRaw = foam * 1.14 + shoreLip * 0.84 + distWhitecaps + midSurfBands + turb * 0.36 * smoothstep(0.30, 0.82, fineSpeck);
    // Modulate by lacy web + horizontal streaks so foam shreds organically around dark troughs!
    float shredded = foamRaw * (0.38 + 0.78 * lace) * (0.74 + 0.40 * streakMask);
    float foamMask = clamp(smoothstep(0.14, 0.74, shredded), 0.0, 0.95);
    float thickSlush = smoothstep(0.44, 0.90, shredded);

    // Authentic 004.jpg Powdery Milk-Grey / Warm Cream Foam (+14% crisp wake-lip highlight!)
    float foamLight = clamp(dot(N, L) * 0.38 + 0.74, 0.50, 1.06);
    vec3 foamShadow = vec3(0.57, 0.56, 0.535);      // #918F88 shaded slush trough edge
    vec3 foamMid    = vec3(0.77, 0.76, 0.735);      // #C4C2BB authentic 004.jpg powdery foam
    vec3 foamCream  = vec3(0.875, 0.865, 0.838);    // #DFDDD6 sunlit wake-lip crest highlight
    vec3 foamCol = mix(foamShadow, foamMid, foamLight);
    foamCol = mix(foamCol, foamCream, clamp(thickSlush * (0.60 + 0.40 * fineSpeck) + turb * 0.22 * foamMask, 0.0, 1.0));

    // Subtle dark wet trough rim along thick breaking slush edges
    float undercut = smoothstep(0.24, 0.68, foam) * smoothstep(0.04, 0.40, -dhdv);
    surfCol *= (1.0 - undercut * 0.16);
    surfCol = mix(surfCol, foamCol, foamMask);

    // Subtle tactile cursor presence sheen (very restrained overcast glint)
    if (uMouseActive > 0.01) {
      float mDist = length((uv - uMouseUv) * vec2(1.45, 1.0));
      float mGlow = exp(-mDist * mDist * 130.0) * uMouseActive;
      surfCol += vec3(0.85, 0.83, 0.79) * mGlow * 0.09;
    }

    // 6. Translucent Wet Pebble Shadow Line below shoreLine (pebble texture shows right through!)
    float belowShore = smoothstep(shoreLine - 0.015, shoreLine + 0.04, uv.y);
    float wetBand = belowShore * (1.0 - smoothstep(shoreLine + 0.03, min(0.94, shoreLine + 0.12), uv.y));
    float pebbleGrain = 0.65 + 0.55 * noise(uv * vec2(190.0, 95.0));
    float wetFilm = wetBand * smoothstep(0.12, 0.68, swash) * pebbleGrain;
    vec3 wetPebble = mix(vec3(0.32, 0.30, 0.27), skyRefl * 0.78, 0.16 + fresnel * 0.22);
    float wetStreak = wetFilm * smoothstep(0.45, 0.86, lace * foamRaw * 1.35);
    wetPebble = mix(wetPebble, foamMid, wetStreak * 0.52);

    vec3 finalCol = mix(surfCol, wetPebble, belowShore);

    // 7. Distant atmospheric coastal haze near horizon (matches 004.jpg misty horizon)
    float mist = (1.0 - smoothstep(0.0, 0.15, uv.y)) * 0.36;
    finalCol = mix(finalCol, vec3(0.60, 0.605, 0.615), mist);

    // 8. Authentic Coarse + Fine 35mm Film Grain matching 004.jpg silver-halide texture!
    float gCoarse = hash21(floor(gl_FragCoord.xy * 0.52) + fract(uTime * 0.05) * 17.0) - 0.5;
    float gFine = hash21(floor(gl_FragCoord.xy * 1.0) + fract(uTime * 0.09) * 31.0) - 0.5;
    finalCol += gCoarse * 0.052 + gFine * 0.036;

    // 9. Seamless Alpha Feathering
    float leftFeather = smoothstep(0.01, 0.26 + 0.035 * sin(uv.y * 12.0 + uTime * 0.35), uv.x);
    float topFeather = smoothstep(0.0, 0.020, uv.y);
    float botFade = 1.0 - smoothstep(0.88, 0.985, uv.y);
    float surfaceAlpha = max(inWater * 0.96, wetFilm * 0.34);

    float alpha = surfaceAlpha * leftFeather * topFeather * botFade;
    gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 1.0));
  }
`;

// Crisp sunlit 3D sea-spray droplets with subtle dark contrast rim so they read over mid-sea surf!
const SPRAY_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (280.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SPRAY_FRAG = /* glsl */ `
  varying float vAlpha;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = length(d);
    if (r > 0.5) discard;
    float core = smoothstep(0.38, 0.10, r);
    float rim = smoothstep(0.50, 0.28, r);
    // Warm cream core with subtle slate underside rim so droplets pop cleanly against pale surf
    vec3 col = mix(vec3(0.48, 0.47, 0.45), vec3(0.93, 0.92, 0.89), core);
    gl_FragColor = vec4(col, rim * vAlpha);
  }
`;

export function mount({ world, track, song, coverImg, controls, w, h, dpr }) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "lp-world";
  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "lp-bg-canvas";
  const coverCanvas = document.createElement("canvas");
  coverCanvas.className = "lp-cover-canvas";
  const threeWrap = document.createElement("div");
  threeWrap.className = "lp-three";

  const top = document.createElement("div");
  top.className = "lp-top";
  top.innerHTML = `<span class="lp-status" data-role="status">visual clock</span>
    <button type="button" class="lp-pill" data-act="close">← wall (esc)</button>`;

  const head = document.createElement("div");
  head.className = "lp-head";
  const ytHref = controls.ytUrl(track, song);
  head.innerHTML = `
    <div class="lp-jp">${String(song.rank).padStart(2, "0")} · 恋人へ · FOR LOVERS</div>
    <a class="lp-title-link" href="${ytHref}" target="_blank" rel="noopener" title="Open on YouTube">
      <div class="lp-title"></div>
    </a>
    <div class="lp-sub">LAMP · ${track.bpm || 120} BPM · SHIBUYA-KEI</div>`;
  head.querySelector(".lp-title").textContent = song.title;

  const cues = cleanCues(track.lyrics);
  const sung = cues.filter((c) => c.text);

  const lyr = document.createElement("div");
  lyr.className = "lp-lyrics";

  const hint = document.createElement("div");
  hint.className = "lp-hint";
  hint.textContent = "〰 glide, drag, or click the surf";

  const dock = document.createElement("div");
  dock.className = "lp-dock";
  dock.innerHTML = `
    <div class="lp-graph-wrap" data-role="seek-area"><canvas class="lp-graph" data-role="graph"></canvas></div>
    <div class="lp-rail" data-role="rail"><div class="lp-fill" data-role="fill"></div><div class="lp-knob" data-role="knob"></div></div>
    <div class="lp-row">
      <div class="lp-grp">
        <button type="button" class="lp-btn" data-act="prev">← prev</button>
        <button type="button" class="lp-btn primary" data-act="play">pause</button>
        <button type="button" class="lp-btn" data-act="next">next →</button>
        <span class="lp-time" data-role="time">0:00 / 0:00</span>
      </div>
      <div class="lp-grp">
        <button type="button" class="lp-btn" data-act="clock">audio: yt</button>
        <input type="range" class="lp-vol" data-role="vol" min="0" max="100" value="${controls.getVolume()}">
      </div>
    </div>`;

  root.append(bgCanvas, coverCanvas, threeWrap, head, lyr, hint, top, dock);
  world.appendChild(root);

  const bgCtx = bgCanvas.getContext("2d");
  const covCtx = coverCanvas.getContext("2d");
  const statusEl = top.querySelector('[data-role="status"]');
  const transport = wireTransport(root, controls, { yt: "audio: yt", visual: "audio: visual" });
  const tracker = makeBeatTracker(6);

  // ==========================================================================
  // Fluid Simulation + 3D Perspective Screen-Projected Ocean + Spray System
  // ==========================================================================
  const fluid = new SlushFluid(160, 104);
  const HORIZON_FRAC = 0.314;
  // Tighter shoreline ceiling keeps wet swash cleanly above y ~ 585px (well clear of dock!)
  const SHORE_FRAC = 0.875;

  let renderer = null;
  let scene = null;
  let camera = null;
  let fluidTex = null;
  let oceanGeo = null;
  let oceanMat = null;
  let oceanMesh = null;
  const raycaster = new THREE.Raycaster();
  const seaPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // 3D Sea-Spray & Splash Droplet Particle Pool
  const MAX_SPRAY = 200;
  const sprayPos = new Float32Array(MAX_SPRAY * 3);
  const sprayVel = new Float32Array(MAX_SPRAY * 3);
  const sprayLife = new Float32Array(MAX_SPRAY);
  const sprayMax = new Float32Array(MAX_SPRAY);
  const spraySize = new Float32Array(MAX_SPRAY);
  const sprayAlpha = new Float32Array(MAX_SPRAY);
  let sprayCursor = 0;
  let sprayGeo = null;
  let rngN = 407;
  const rand = () => seeded(++rngN);

  let seaLeft = 0;
  let seaW = w;
  let width = w;
  let height = h;
  let ratio = dpr;
  let bgLayer = null;
  let coverLayer = null;

  const _tmpRay = new THREE.Ray();
  const _tmpHit = new THREE.Vector3();
  function uvToWorldOnSea(u, v, out = new THREE.Vector3()) {
    if (!camera) return out.set(0, 0, 0);
    const nx = u * 2 - 1;
    const yFrac = HORIZON_FRAC + v * (SHORE_FRAC - HORIZON_FRAC);
    const ny = 1 - yFrac * 2;
    raycaster.setFromCamera({ x: nx, y: ny }, camera);
    _tmpRay.copy(raycaster.ray);
    if (_tmpRay.intersectPlane(seaPlane, _tmpHit)) {
      return out.copy(_tmpHit);
    }
    return out.set(0, 0, -20);
  }

  function worldToUvOnSea(wp) {
    if (!camera) return null;
    const p = wp.clone().project(camera);
    const u = (p.x + 1) * 0.5;
    const yFrac = (1 - p.y) * 0.5;
    const v = (yFrac - HORIZON_FRAC) / (SHORE_FRAC - HORIZON_FRAC);
    return { u, v };
  }

  function spawnSpray(u, v, count = 16, power = 1.0, dirU = 0, dirV = 0) {
    if (!camera) return;
    const origin = uvToWorldOnSea(u, v, new THREE.Vector3());
    const depthScale = 0.65 + v * 0.65;
    for (let k = 0; k < count; k++) {
      const idx = sprayCursor % MAX_SPRAY;
      sprayCursor++;
      const ang = rand() * Math.PI * 2;
      const spd = (0.75 + rand() * 2.1) * power * depthScale;
      sprayPos[idx * 3] = origin.x + (rand() - 0.5) * 0.42;
      sprayPos[idx * 3 + 1] = 0.16 + rand() * 0.24;
      sprayPos[idx * 3 + 2] = origin.z + (rand() - 0.5) * 0.42;

      sprayVel[idx * 3] = Math.cos(ang) * spd + dirU * 14 * power;
      sprayVel[idx * 3 + 1] = (2.2 + rand() * 2.8) * power * depthScale;
      sprayVel[idx * 3 + 2] = Math.sin(ang) * spd + dirV * 14 * power;

      sprayLife[idx] = 0.001;
      sprayMax[idx] = 0.55 + rand() * 0.60;
      spraySize[idx] = (0.18 + rand() * 0.28) * (0.8 + 0.45 * power);
      sprayAlpha[idx] = 0.88;
    }
  }

  function fitOceanMeshToFrustum() {
    if (!oceanGeo || !camera) return;
    camera.updateMatrixWorld(true);
    const pos = oceanGeo.attributes.position;
    const uvs = oceanGeo.attributes.uv;
    const p = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const u = uvs.getX(i);
      const v = uvs.getY(i);
      const uPad = -0.03 + u * 1.06;
      uvToWorldOnSea(uPad, v, p);
      pos.setXYZ(i, p.x, 0, p.z);
    }
    pos.needsUpdate = true;
    oceanGeo.computeBoundingSphere();
  }

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setClearColor(0x000000, 0);
    threeWrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(36, 1.35, 0.2, 120);
    camera.position.set(0, 3.85, 8.2);
    camera.lookAt(0, 0.0, -7.2);

    fluidTex = new THREE.DataTexture(
      fluid.packToRGBA(),
      fluid.nx,
      fluid.nz,
      THREE.RGBAFormat,
      THREE.UnsignedByteType
    );
    fluidTex.minFilter = THREE.LinearFilter;
    fluidTex.magFilter = THREE.LinearFilter;
    fluidTex.wrapS = THREE.ClampToEdgeWrapping;
    fluidTex.wrapT = THREE.ClampToEdgeWrapping;
    fluidTex.needsUpdate = true;

    oceanGeo = new THREE.PlaneGeometry(1, 1, 156, 98);
    oceanMat = new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERT,
      fragmentShader: OCEAN_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uFluid: { value: fluidTex },
        uTexel: { value: new THREE.Vector2(1 / fluid.nx, 1 / fluid.nz) },
        uTime: { value: 0 },
        uEnergy: { value: 0.35 },
        uMouseUv: { value: new THREE.Vector2(-2, -2) },
        uMouseActive: { value: 0 },
        uRes: { value: new THREE.Vector2(w, h) },
      },
    });
    oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.frustumCulled = false;
    scene.add(oceanMesh);

    sprayGeo = new THREE.BufferGeometry();
    sprayGeo.setAttribute("position", new THREE.BufferAttribute(sprayPos, 3));
    sprayGeo.setAttribute("aSize", new THREE.BufferAttribute(spraySize, 1));
    sprayGeo.setAttribute("aAlpha", new THREE.BufferAttribute(sprayAlpha, 1));
    const sprayMat = new THREE.ShaderMaterial({
      vertexShader: SPRAY_VERT,
      fragmentShader: SPRAY_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
    sprayPoints.frustumCulled = false;
    scene.add(sprayPoints);
  } catch (err) {
    console.warn("Three.js Lamp fluid ocean skipped:", err);
    renderer = null;
  }

  // ==========================================================================
  // Tactile Mouse / Pointer Interaction
  // ==========================================================================
  let pointerDown = false;
  let hasInteracted = false;
  let lastMouseU = -2;
  let lastMouseV = -2;
  let mouseTargetActive = 0;
  let mouseActive = 0;

  function isUiTarget(el) {
    return Boolean(el && el.closest(".lp-dock, .lp-top, .lp-lyrics, .lp-head, button, a, input"));
  }

  function clientToFluidUv(clientX, clientY) {
    const rect = root.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const u = (lx - seaLeft) / Math.max(1, seaW);
    const yFrac = ly / Math.max(1, height);
    const v = (yFrac - HORIZON_FRAC) / (SHORE_FRAC - HORIZON_FRAC);
    if (u < 0.04 || u > 1.0 || v < 0.01 || v > 0.96) return null;
    return { u: clamp(u, 0.02, 0.98), v: clamp(v, 0.02, 0.95) };
  }

  function markInteracted() {
    if (!hasInteracted) {
      hasInteracted = true;
      hint.classList.add("faded");
    }
  }

  function onPointerMove(e) {
    if (isUiTarget(e.target) && !pointerDown) {
      mouseTargetActive = 0;
      root.classList.remove("over-sea");
      return;
    }
    const pt = clientToFluidUv(e.clientX, e.clientY);
    if (!pt) {
      mouseTargetActive = 0;
      lastMouseU = -2;
      lastMouseV = -2;
      root.classList.remove("over-sea");
      return;
    }
    root.classList.add("over-sea");
    mouseTargetActive = pointerDown ? 1.0 : 0.72;
    if (oceanMat) oceanMat.uniforms.uMouseUv.value.set(pt.u, pt.v);

    if (lastMouseU > -1) {
      const du = pt.u - lastMouseU;
      const dv = pt.v - lastMouseV;
      const dist = Math.hypot(du, dv);
      const steps = clamp(Math.ceil(dist / 0.014), 1, 10);
      for (let s = 1; s <= steps; s++) {
        const f = s / steps;
        fluid.stir(lastMouseU + du * f, lastMouseV + dv * f, du / steps, dv / steps, pointerDown);
      }
      if (dist > 0.008) markInteracted();
      if (pointerDown && dist > 0.010) {
        spawnSpray(pt.u, pt.v, Math.min(9, Math.ceil(dist * 130)), 0.85 + dist * 6.0, du, dv);
      } else if (!pointerDown && dist > 0.026) {
        spawnSpray(pt.u, pt.v, 3, 0.55, du, dv);
      }
    }
    lastMouseU = pt.u;
    lastMouseV = pt.v;
  }

  function onPointerDown(e) {
    if (e.button !== 0 || isUiTarget(e.target)) return;
    const pt = clientToFluidUv(e.clientX, e.clientY);
    if (!pt) return;
    pointerDown = true;
    root.classList.add("dragging-sea");
    markInteracted();
    lastMouseU = pt.u;
    lastMouseV = pt.v;
    mouseTargetActive = 1.0;
    if (oceanMat) oceanMat.uniforms.uMouseUv.value.set(pt.u, pt.v);
    fluid.splash(pt.u, pt.v, 0.042, -0.72, 0.68);
    spawnSpray(pt.u, pt.v, 26, 1.22, 0, -0.02);
  }

  function onPointerUp() {
    pointerDown = false;
    root.classList.remove("dragging-sea");
  }

  function onPointerLeave() {
    pointerDown = false;
    mouseTargetActive = 0;
    lastMouseU = -2;
    lastMouseV = -2;
    root.classList.remove("over-sea", "dragging-sea");
  }

  root.addEventListener("pointermove", onPointerMove);
  root.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  root.addEventListener("pointerleave", onPointerLeave);

  function layout() {
    bgCanvas.width = Math.floor(width * ratio);
    bgCanvas.height = Math.floor(height * ratio);
    coverCanvas.width = Math.floor(width * ratio);
    coverCanvas.height = Math.floor(height * ratio);

    const S = Math.min(height, width * 0.5625);
    const RL = Math.round(S + 14);
    const margin = Math.round(Math.max(24, width * 0.026));
    const pw = Math.max(280, width - RL - margin);

    seaLeft = Math.round(S * 0.52);
    seaW = Math.max(360, width - seaLeft);
    threeWrap.style.left = `${seaLeft}px`;
    threeWrap.style.top = `0px`;
    threeWrap.style.width = `${seaW}px`;
    threeWrap.style.height = `${height}px`;

    if (renderer && camera) {
      renderer.setSize(seaW, height, false);
      camera.aspect = seaW / Math.max(1, height);
      camera.updateProjectionMatrix();
      fitOceanMeshToFrustum();
      if (oceanMat) oceanMat.uniforms.uRes.value.set(seaW * ratio, height * ratio);
    }

    head.style.left = `${RL}px`;
    head.style.top = `${Math.round(height * 0.04)}px`;
    head.style.width = `${pw}px`;

    lyr.style.left = `${RL}px`;
    lyr.style.top = `${Math.round(height * 0.165)}px`;
    lyr.style.width = `${pw}px`;

    hint.style.right = `${margin}px`;
    hint.style.top = `${Math.round(height * 0.835)}px`;

    dock.style.left = `${RL}px`;
    dock.style.width = `${pw}px`;
    dock.style.top = `${Math.round(height * 0.875)}px`;

    bgLayer = buildCoastalBackdrop(
      Math.round(width * ratio),
      Math.round(height * ratio),
      Math.round(S * ratio),
      coverImg
    );
    coverLayer = coverImg ? buildCoverLayer(coverImg, S, ratio) : null;

    bgCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    bgCtx.drawImage(bgLayer, 0, 0, width, height);

    covCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    covCtx.clearRect(0, 0, width, height);
    if (coverLayer) covCtx.drawImage(coverLayer, 0, height - S, S, S);
    else if (coverImg) covCtx.drawImage(coverImg, 0, height - S, S, S);
  }
  layout();

  // Pre-warm natural winter surf & subtle musical teardrop ripples
  for (let i = 0; i < 110; i++) {
    fluid.step(1 / 60, 0.36);
    if (i === 52) fluid.splash(0.56, 0.48, 0.032, -0.40, 0.38);
    if (i === 86) fluid.splash(0.75, 0.40, 0.028, -0.34, 0.34);
  }

  // QA hook (?splash=1): simulates a graceful curved mouse drag + plunge splash + mid-air spray droplets
  const params = new URLSearchParams(window.location.search);
  if (params.get("splash") === "1") {
    hint.classList.add("faded");
    const pts = 20;
    let pu = 0.36;
    let pv = 0.48;
    for (let k = 1; k <= pts; k++) {
      const f = k / pts;
      const nu = 0.36 + f * 0.40;
      const nv = 0.48 + Math.sin(f * Math.PI * 1.15) * 0.13;
      fluid.stir(nu, nv, nu - pu, nv - pv, true);
      if (k % 3 === 0) spawnSpray(nu, nv, 5, 0.95, nu - pu, nv - pv);
      fluid.step(1 / 60, 0.42);
      pu = nu;
      pv = nv;
    }
    fluid.splash(0.74, 0.50, 0.044, -0.76, 0.72);
    spawnSpray(0.74, 0.50, 34, 1.28, 0.01, -0.02);
    // Advance spray droplets ~0.16s into their graceful airborne arc!
    for (let k = 0; k < 10; k++) {
      fluid.step(1 / 60, 0.42);
      for (let i = 0; i < MAX_SPRAY; i++) {
        if (sprayLife[i] <= 0) continue;
        sprayLife[i] += 1 / 60;
        const o = i * 3;
        sprayVel[o + 1] -= 6.8 / 60;
        sprayPos[o] += sprayVel[o] / 60;
        sprayPos[o + 1] += sprayVel[o + 1] / 60;
        sprayPos[o + 2] += sprayVel[o + 2] / 60;
        sprayAlpha[i] = Math.sin(clamp(sprayLife[i] / sprayMax[i], 0, 1) * Math.PI) * 0.88;
      }
    }
  }

  let lastIdx = -3;
  function renderLyrics(idx) {
    lyr.innerHTML = "";
    const start = clamp(idx < 0 ? 0 : idx - 1, 0, Math.max(0, sung.length - 3));
    for (let i = start; i < Math.min(sung.length, start + 3); i++) {
      const div = document.createElement("div");
      div.className = "lp-ln" + (i === idx ? " active" : i < idx ? " past" : "");
      div.textContent = sung[i].text;
      div.addEventListener("click", () => controls.seek(sung[i].t));
      lyr.appendChild(div);
    }
  }
  renderLyrics(0);

  let simAccum = 0;
  let simTime = 0;
  let smoothEnergy = 0.35;
  let beatCounter = 0;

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
      const safeDt = clamp(dt, 0.001, 0.05);
      simTime += safeDt;
      smoothEnergy += (snd.rms - smoothEnergy) * clamp(safeDt * 4.5, 0, 1);
      mouseActive += (mouseTargetActive - mouseActive) * clamp(safeDt * 8.0, 0, 1);

      const trk = tracker.step(safeDt, t, snd);
      if (trk.onBeat) {
        beatCounter++;
        if (beatCounter % 2 === 0) {
          const tu = 0.28 + seeded(snd.beatIndex * 13 + 3) * 0.62;
          const tv = 0.24 + seeded(snd.beatIndex * 13 + 7) * 0.46;
          const strength = -(0.30 + snd.rms * 0.34);
          fluid.splash(tu, tv, 0.028 + snd.rms * 0.012, strength, 0.38 + snd.rms * 0.24);
          if (snd.rms > 0.42) spawnSpray(tu, tv, 6, 0.62);
        }
      }

      simAccum = Math.min(0.06, simAccum + safeDt);
      const FIXED_DT = 1 / 60;
      while (simAccum >= FIXED_DT) {
        fluid.step(FIXED_DT, smoothEnergy);
        simAccum -= FIXED_DT;
      }

      if (sprayGeo) {
        for (let i = 0; i < MAX_SPRAY; i++) {
          if (sprayLife[i] <= 0) {
            sprayAlpha[i] = 0;
            continue;
          }
          sprayLife[i] += safeDt;
          const uLife = sprayLife[i] / sprayMax[i];
          if (uLife >= 1) {
            sprayLife[i] = 0;
            sprayAlpha[i] = 0;
            continue;
          }
          const o = i * 3;
          sprayVel[o + 1] -= 6.8 * safeDt;
          sprayPos[o] += sprayVel[o] * safeDt;
          sprayPos[o + 1] += sprayVel[o + 1] * safeDt;
          sprayPos[o + 2] += sprayVel[o + 2] * safeDt;

          if (sprayPos[o + 1] <= 0.0) {
            const hit = worldToUvOnSea(new THREE.Vector3(sprayPos[o], 0, sprayPos[o + 2]));
            if (hit && hit.u > 0.05 && hit.u < 0.95 && hit.v > 0.05 && hit.v < 0.90) {
              fluid.splash(hit.u, hit.v, 0.015, -0.14, 0.14);
            }
            sprayLife[i] = 0;
            sprayAlpha[i] = 0;
            continue;
          }
          sprayAlpha[i] = Math.sin(uLife * Math.PI) * 0.88;
        }
        sprayGeo.attributes.position.needsUpdate = true;
        sprayGeo.attributes.aSize.needsUpdate = true;
        sprayGeo.attributes.aAlpha.needsUpdate = true;
      }

      if (renderer && scene && camera && fluidTex && oceanMat) {
        fluid.packToRGBA();
        fluidTex.needsUpdate = true;
        oceanMat.uniforms.uTime.value = simTime;
        oceanMat.uniforms.uEnergy.value = smoothEnergy;
        oceanMat.uniforms.uMouseActive.value = mouseActive;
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
        fillUnplayed: "rgba(237, 233, 226, 0.16)",
        strokeUnplayed: "rgba(237, 233, 226, 0.44)",
        fillPlayed: "rgba(168, 135, 79, 0.56)",
        strokePlayed: "#EDE9E2",
        lineWidth: 1.5,
      });
    },
    dispose() {
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("pointerleave", onPointerLeave);
      if (fluidTex) fluidTex.dispose();
      if (oceanGeo) oceanGeo.dispose();
      if (oceanMat) oceanMat.dispose();
      if (sprayGeo) sprayGeo.dispose();
      if (renderer) {
        renderer.dispose();
        renderer = null;
      }
    },
  };
}
