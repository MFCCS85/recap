// Album World: Zach Bryan — "With Heaven On Top" · #50 Cannonball, #72 Appetite
//
// Concept: THE ROAD.
// The sleeve is not a wide desert sky — it is humid woodland: black-green trees,
// leaf-litter browns, a creek full of reflected light, dappled amber sun through
// the canopy, and that crimson blackletter title. So the highway runs *through
// the woods at dusk*: same greens, same amber, same crimson, wide sky above the
// treeline. A real three.js road stretches to the horizon; the lyric lines are
// laid on the asphalt as worn paint markings, arriving far down the road,
// growing, and sliding under the viewer before the next line appears.
//
// Palette (read off the cover): #1B241E woodland ink · #2C3A26 moss ·
// #C99A62 dappled amber · #A8282E title crimson · #EBE4D2 bone road paint.
//
// Interaction: drag = steer (the road bends, the horizon leans, damped return to
// centre) · hover the horizon = lightning flickers on the beat · wheel = ride
// higher / roll a little faster.

import * as THREE from "../lib/three.module.min.js";
import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, drawGrain, grainTile } from "./album_kit.js";
import { wireTransport } from "./world_kit.js";

const STYLE_ID = "style-view-zach-bryan";

const BONE = "#EBE4D2";
const AMBER = "#D9A967";
const CRIMSON = "#A8282E";
const MOSS = "#3E4B33";
const WOOD = "#1B241E";
const HAZE = "#8A7A6A";

// geometry constants shared by the shader-side scene and the lyric painter
const ROAD_W = 44; // total plane width: verge + asphalt + verge
const ASPHALT_W = 21; // asphalt band inside that plane
const ROAD_LEN = 900;
const ROAD_Z0 = 20; // near edge (just behind the camera)
const LEAD = 12.5; // where a line sits when its cue starts
const CUE_SPEED = 3.2; // road units per second for the lyric markings
const ROW_DEPTH = 3.2; // road depth of one painted row
const VS = 5.4; // vertical stretch that cancels the grazing-angle squash

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .zb-world { position:absolute; inset:0; overflow:hidden; background:#11150f;
      color:${BONE}; font-family:"JetBrains Mono", ui-monospace, monospace;
      user-select:none; cursor:grab; }
    .zb-world.is-drag { cursor:grabbing; }
    .zb-gl, .zb-fx { position:absolute; inset:0; width:100%; height:100%; display:block; }
    .zb-gl { z-index:1; }
    .zb-fx { z-index:2; pointer-events:none; }

    /* masthead sits in the sky, far above the road paint */
    .zb-mast { position:absolute; z-index:6; left:30px; top:22px; pointer-events:none; }
    .zb-album { font-family:"UnifrakturMaguntia", "Bodoni Moda", serif;
      font-size:clamp(26px, 3.1vw, 40px); line-height:.92; color:${CRIMSON};
      text-shadow:0 0 22px rgba(168,40,46,.5), 0 1px 0 rgba(0,0,0,.55); }
    .zb-artist { display:block; margin-top:3px; font-size:9.5px; letter-spacing:.34em;
      text-transform:uppercase; color:rgba(235,228,210,.62); }
    .zb-trackrow { display:flex; align-items:baseline; gap:9px; margin-top:13px; }
    .zb-rank { font-family:"Anton", "Oswald", sans-serif; font-size:15px; letter-spacing:.06em;
      color:${AMBER}; border:1px solid rgba(217,169,103,.5); padding:1px 6px 0; border-radius:2px; }
    .zb-title { font-family:"Anton", "Oswald", sans-serif; font-size:clamp(20px,2.3vw,30px);
      line-height:.94; letter-spacing:.012em; text-transform:uppercase; color:${BONE};
      text-shadow:0 2px 14px rgba(0,0,0,.6); }
    .zb-meta { margin-top:6px; font-size:9.5px; letter-spacing:.2em; text-transform:uppercase;
      color:rgba(235,228,210,.42); }
    .zb-hint { position:absolute; z-index:6; right:28px; top:26px; text-align:right;
      font-size:9.5px; letter-spacing:.2em; text-transform:uppercase;
      color:rgba(235,228,210,.36); line-height:1.7; pointer-events:none; }
    .zb-hint b { color:${AMBER}; font-weight:400; }

    /* dashboard strip */
    .zb-dock { position:absolute; z-index:9; left:0; right:0; bottom:0; padding:0 0 8px;
      background:linear-gradient(180deg, rgba(9,12,10,0) 0%, rgba(9,12,10,.62) 42%, rgba(9,12,10,.9) 100%);
      pointer-events:none; }
    .zb-rail { position:relative; height:3px; margin:0 26px 7px; background:rgba(235,228,210,.14);
      cursor:pointer; pointer-events:auto; }
    .zb-rail [data-role="fill"] { position:absolute; left:0; top:0; height:100%; width:0%;
      background:linear-gradient(90deg, rgba(217,169,103,.65), ${AMBER}); }
    .zb-rail [data-role="knob"] { position:absolute; top:50%; left:0%; width:9px; height:9px;
      transform:translate(-50%,-50%) rotate(45deg); background:${BONE};
      box-shadow:0 0 10px rgba(255,226,175,.9); }
    .zb-dockrow { display:flex; align-items:center; gap:12px; padding:0 26px;
      font-size:10px; letter-spacing:.16em; text-transform:uppercase; pointer-events:auto; }
    .zb-dockrow button { appearance:none; border:none; background:transparent; cursor:pointer;
      font:inherit; letter-spacing:inherit; text-transform:inherit; color:rgba(235,228,210,.7);
      padding:2px 4px; }
    .zb-dockrow button:hover { color:${BONE}; }
    .zb-dockrow [data-act="play"] { border:1px solid rgba(235,228,210,.34); padding:2px 10px; color:${BONE}; }
    .zb-dockrow [data-act="play"]:hover { border-color:${AMBER}; color:${AMBER}; }
    .zb-time { color:rgba(235,228,210,.6); font-variant-numeric:tabular-nums; letter-spacing:.1em; }
    .zb-spacer { flex:1; }
    .zb-odometer { font-variant-numeric:tabular-nums; color:rgba(235,228,210,.32); letter-spacing:.2em; }
    .zb-dockrow [data-role="vol"] { -webkit-appearance:none; appearance:none; width:58px; height:3px;
      border-radius:99px; background:rgba(235,228,210,.22); cursor:pointer; }
    .zb-dockrow [data-role="vol"]::-webkit-slider-thumb { -webkit-appearance:none; appearance:none;
      width:9px; height:9px; border-radius:50%; background:${AMBER}; cursor:pointer; }
    @media (max-width: 820px) {
      .zb-hint { display:none; }
      .zb-mast { left:18px; top:16px; }
      .zb-dockrow { gap:8px; padding:0 14px; font-size:9px; }
    }
  `
  );
}

/* ------------------------------------------------------------------ textures */

// Atmosphere above the treeline: dusk in the woods. Horizon sits at the exact
// vertical centre of the texture so it lands on world y=0.
function makeSkyTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext("2d");
  const hz = 512;

  const sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, "#1D222D");
  sky.addColorStop(0.3, "#343844");
  sky.addColorStop(0.52, "#4E4B53");
  sky.addColorStop(0.68, "#6D6060");
  sky.addColorStop(0.82, "#8E7360");
  sky.addColorStop(0.93, "#B58A61");
  sky.addColorStop(1, "#CE9E6C");
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, hz);

  // the last of the sun, low and wide
  const sun = g.createRadialGradient(690, hz - 12, 4, 690, hz - 12, 430);
  sun.addColorStop(0, "rgba(255,222,170,0.92)");
  sun.addColorStop(0.16, "rgba(240,186,124,0.5)");
  sun.addColorStop(0.44, "rgba(196,142,98,0.2)");
  sun.addColorStop(1, "rgba(120,86,66,0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, 1024, hz + 30);

  // long soft cloud bars
  for (let i = 0; i < 16; i++) {
    const y = 90 + seeded(i * 3.1) * (hz - 150);
    const w = 150 + seeded(i * 7.7) * 520;
    const x = seeded(i * 11.3) * 1024;
    const a = 0.05 + seeded(i * 5.5) * 0.11;
    g.save();
    g.globalCompositeOperation = "lighter";
    const cg = g.createLinearGradient(x, 0, x + w, 0);
    cg.addColorStop(0, "rgba(0,0,0,0)");
    cg.addColorStop(0.5, `rgba(${i % 3 === 0 ? "226,190,150" : "150,152,166"},${a})`);
    cg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = cg;
    g.fillRect(x, y - 6, w, 12 + seeded(i * 2.2) * 16);
    g.restore();
  }

  // first stars, only in the top third
  for (let i = 0; i < 90; i++) {
    const y = seeded(i * 9.1) * hz * 0.42;
    const x = seeded(i * 4.7) * 1024;
    const r = 0.4 + seeded(i * 6.3) * 1.1;
    g.globalAlpha = 0.18 + seeded(i * 8.8) * 0.5 * (1 - y / (hz * 0.42));
    g.fillStyle = "#E8E2EC";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // below the horizon: dark ground haze (mostly hidden by the road)
  const under = g.createLinearGradient(0, hz, 0, 1024);
  under.addColorStop(0, "#3A342C");
  under.addColorStop(1, "#141A14");
  g.fillStyle = under;
  g.fillRect(0, hz, 1024, 1024 - hz);

  return c;
}

// Silhouette bands: conifer treeline with a soft, hazy bottom edge.
function makeTreelineTexture(seed, kind) {
  const w = 1024;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.clearRect(0, 0, w, h);

  const base = h * 0.82;
  g.fillStyle = "#000";
  g.beginPath();
  g.moveTo(0, h);
  g.lineTo(0, base);

  if (kind === "mesa") {
    // a far ridge with flat-topped mesas, for the wide-country horizon
    let x = 0;
    let i = 0;
    while (x < w) {
      const pw = 90 + seeded(seed + i * 4.3) * 240;
      const ph = 26 + seeded(seed + i * 8.1) * 66;
      g.lineTo(x, base - ph * 0.2);
      g.lineTo(x + pw * 0.16, base - ph);
      g.lineTo(x + pw * 0.84, base - ph * 0.96);
      g.lineTo(x + pw, base - ph * 0.28);
      x += pw;
      i++;
    }
  } else {
    // conifer clusters
    let x = 0;
    let i = 0;
    while (x < w) {
      const cw = 12 + seeded(seed + i * 3.7) * 30;
      const ch = (kind === "near" ? 74 : 54) + seeded(seed + i * 7.9) * (kind === "near" ? 110 : 76);
      const lean = (seeded(seed + i * 5.1) - 0.5) * 10;
      g.lineTo(x, base - ch * 0.12);
      g.lineTo(x + cw * 0.24, base - ch * 0.55);
      g.lineTo(x + cw * 0.1, base - ch * 0.62);
      g.lineTo(x + cw * 0.46 + lean, base - ch);
      g.lineTo(x + cw * 0.8, base - ch * 0.58);
      g.lineTo(x + cw * 0.68, base - ch * 0.5);
      g.lineTo(x + cw, base - ch * 0.08);
      x += cw * 0.86;
      i++;
    }
  }
  g.lineTo(w, h);
  g.closePath();
  g.fill();

  // keep only the silhouette as pure white for tinting by material colour
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";

  // eat a soft edge into the trunk line so the band doesn't read as a decal
  g.globalCompositeOperation = "destination-out";
  const fade = g.createLinearGradient(0, base - 6, 0, h);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(1, "rgba(0,0,0,0.85)");
  g.fillStyle = fade;
  g.fillRect(0, base - 6, w, h - base + 6);
  g.globalCompositeOperation = "source-over";

  return c;
}

// Asphalt tile: one repeat spans the full plane width × 14 road units.
function makeRoadTexture() {
  const w = 1024;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  const edge = (ROAD_W / 2 - ASPHALT_W / 2) / ROAD_W; // 0.261

  // verge / leaf litter
  g.fillStyle = "#2B2C22";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const x = seeded(i * 2.1) * w;
    const y = seeded(i * 5.3) * h;
    const onAsphalt = x > edge * w && x < (1 - edge) * w;
    const v = seeded(i * 9.7);
    g.globalAlpha = onAsphalt ? 0.08 : 0.2;
    g.fillStyle = v > 0.7 ? "#5B5334" : v > 0.4 ? "#3E4129" : "#20241A";
    g.fillRect(x, y, 1 + seeded(i * 3.3) * 4, 1 + seeded(i * 7.1) * 3);
  }
  g.globalAlpha = 1;

  // asphalt
  const ax = edge * w;
  const aw = (1 - edge * 2) * w;
  const asphalt = g.createLinearGradient(ax, 0, ax + aw, 0);
  asphalt.addColorStop(0, "#2A2D30");
  asphalt.addColorStop(0.5, "#33373B");
  asphalt.addColorStop(1, "#2A2D30");
  g.fillStyle = asphalt;
  g.fillRect(ax, 0, aw, h);

  // aggregate speckle
  for (let i = 0; i < 5200; i++) {
    const x = ax + seeded(i * 3.9) * aw;
    const y = seeded(i * 8.3) * h;
    const v = seeded(i * 4.4);
    g.globalAlpha = 0.05 + v * 0.14;
    g.fillStyle = v > 0.62 ? "#767B7E" : v > 0.3 ? "#1B1E20" : "#4B5053";
    g.fillRect(x, y, 1 + seeded(i * 6.6) * 2, 1 + seeded(i * 2.7) * 2);
  }
  g.globalAlpha = 1;

  // tyre polish bands
  for (const u of [0.33, 0.41, 0.59, 0.67]) {
    const tg = g.createLinearGradient(ax + aw * (u - 0.05), 0, ax + aw * (u + 0.05), 0);
    tg.addColorStop(0, "rgba(120,126,130,0)");
    tg.addColorStop(0.5, "rgba(120,126,130,0.07)");
    tg.addColorStop(1, "rgba(120,126,130,0)");
    g.fillStyle = tg;
    g.fillRect(ax + aw * (u - 0.05), 0, aw * 0.1, h);
  }

  // tar seams and cracks
  g.strokeStyle = "rgba(16,18,19,0.85)";
  for (let i = 0; i < 7; i++) {
    g.lineWidth = 1 + seeded(i * 5.5) * 2.6;
    g.beginPath();
    let x = ax + seeded(i * 2.9) * aw;
    g.moveTo(x, seeded(i * 7.7) * h);
    for (let k = 1; k < 9; k++) {
      x += (seeded(i * 3.1 + k) - 0.5) * 46;
      g.lineTo(x, seeded(i * 7.7) * h + k * (h / 9));
    }
    g.stroke();
  }
  // patch repair
  g.fillStyle = "rgba(20,22,24,0.5)";
  g.fillRect(ax + aw * 0.12, h * 0.58, aw * 0.22, h * 0.16);

  // lane markings: solid edge lines, dashed centre
  g.fillStyle = "#D9D2BF";
  g.globalAlpha = 0.86;
  g.fillRect(ax + 5, 0, 6, h);
  g.fillRect(ax + aw - 11, 0, 6, h);
  // dashes: 2 per tile → 7 units painted / 7 units gap
  g.globalAlpha = 0.78;
  g.fillRect(ax + aw / 2 - 3.2, 0, 6.4, h * 0.44);
  // paint wear on the lines
  g.globalCompositeOperation = "destination-out";
  const wear = g.createPattern(grainTile(128, 26), "repeat");
  if (wear) {
    g.fillStyle = wear;
    g.globalAlpha = 0.9;
    g.fillRect(0, 0, w, h);
  }
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;

  return c;
}

// additive light pool used by the headlights on the asphalt
function makeBeamTexture() {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  grad.addColorStop(0, "rgba(255,231,186,0.85)");
  grad.addColorStop(0.34, "rgba(255,214,158,0.34)");
  grad.addColorStop(0.72, "rgba(226,178,120,0.08)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  return c;
}

function canvasTex(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 8;
  if (srgb && "colorSpace" in t) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* -------------------------------------------------------------------- lyrics */

// Greedy balanced wrap into `rows` rows, keeping the glue of the sentence.
function wrapRows(text, rows) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  if (rows <= 1 || words.length <= 1) return [words.join(" ")];
  const target = Math.ceil(words.join(" ").length / rows) + 3;
  const out = [];
  let line = "";
  for (const word of words) {
    if (line && (line + " " + word).length > target && out.length < rows - 1) {
      out.push(line);
      line = word;
    } else {
      line = line ? line + " " + word : word;
    }
  }
  if (line) out.push(line);
  return out;
}

function rowsFor(text) {
  const n = String(text || "").length;
  if (n <= 26) return 1;
  if (n <= 58) return 2;
  return 3;
}

// Paint one lyric cue as worn road paint. The canvas is 1024 × rows*256 and is
// mapped onto a plane 15 wide × rows*3.2 deep, so canvas space is roughly
// isotropic; the huge vertical scale is what the grazing camera angle eats back.
function paintCue(canvas, text) {
  const rows = Number(canvas.dataset.rowCount) || 1;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const lines = wrapRows(text, rows);
  const rowH = H / lines.length;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = BONE;

  lines.forEach((line, i) => {
    if (!line) return;
    // choose a font that fits the unstretched width and the stretched height
    let fontPx = Math.min(rowH * 0.86 / (VS * 0.74), 999);
    ctx.font = `700 ${Math.round(fontPx)}px Anton, "Oswald", sans-serif`;
    const widest = ctx.measureText(line).width;
    const maxW = W * 0.9;
    if (widest > maxW) {
      fontPx *= maxW / widest;
      ctx.font = `700 ${Math.round(fontPx)}px Anton, "Oswald", sans-serif`;
    }
    const cy = rowH * i + rowH / 2;
    // stretch vertically about the row's centre line: the camera's grazing angle
    // compresses road depth by roughly VS, so the paint survives the projection.
    ctx.save();
    ctx.setTransform(1, 0, 0, VS, 0, cy - cy * VS);
    ctx.fillText(line, W / 2, cy);
    ctx.restore();
  });

  // worn paint: speckled erosion + chips + a few cracks through the letters
  ctx.globalCompositeOperation = "destination-out";
  const pat = ctx.createPattern(grainTile(180, 30), "repeat");
  if (pat) {
    ctx.fillStyle = pat;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 44; i++) {
    const x = seeded(i * 3.3) * W;
    const y = seeded(i * 7.7) * H;
    const r = 1.5 + seeded(i * 5.1) * 12;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 2.4, r, seeded(i * 2.2) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // cracks
  ctx.strokeStyle = "#000";
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    ctx.lineWidth = 1.4 + seeded(i * 8.1) * 3.2;
    ctx.beginPath();
    let x = seeded(i * 4.9) * W;
    let y = seeded(i * 6.2) * H;
    ctx.moveTo(x, y);
    for (let k = 0; k < 6; k++) {
      x += (seeded(i * 2.7 + k) - 0.5) * 90;
      y += (seeded(i * 9.3 + k) - 0.5) * 70;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
}

/* --------------------------------------------------------------------- world */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "zb-world";
  const glCanvas = document.createElement("canvas");
  glCanvas.className = "zb-gl";
  const fxCanvas = document.createElement("canvas");
  fxCanvas.className = "zb-fx";

  const mast = document.createElement("div");
  mast.className = "zb-mast";
  mast.innerHTML = `
    <div class="zb-album">With Heaven On Top</div>
    <div class="zb-artist">zach bryan · 2026 recap</div>
    <div class="zb-trackrow">
      <span class="zb-rank">${String(song.rank).padStart(2, "0")}</span>
      <span class="zb-title"></span>
    </div>
    <div class="zb-meta">${song.scrobbles}× scrobbled · ${track.bpm || 100} bpm · ${Math.floor((track.duration || 200) / 60)}:${String(Math.round((track.duration || 200) % 60)).padStart(2, "0")}</div>
  `;
  mast.querySelector(".zb-title").textContent = song.title;

  const hint = document.createElement("div");
  hint.className = "zb-hint";
  hint.innerHTML = `drag to <b>steer</b><br>wheel to <b>ride higher</b><br>hover the horizon`;

  const dock = document.createElement("div");
  dock.className = "zb-dock";
  dock.innerHTML = `
    <div class="zb-rail" data-role="rail">
      <div data-role="fill"></div><div data-role="knob"></div>
    </div>
    <div class="zb-dockrow">
      <button type="button" data-act="close">← wall</button>
      <button type="button" data-act="prev">◀◀</button>
      <button type="button" data-act="play">pause</button>
      <button type="button" data-act="next">▶▶</button>
      <span class="zb-time" data-role="time">0:00 / 0:00</span>
      <span class="zb-spacer"></span>
      <span class="zb-odometer" data-role="odo">000.0 mi</span>
      <button type="button" data-act="clock">audio: yt</button>
      <input type="range" data-role="vol" min="0" max="100" value="${controls.getVolume?.() ?? 80}">
    </div>
  `;

  root.append(glCanvas, fxCanvas, mast, hint, dock);
  world.appendChild(root);

  const transport = wireTransport(dock, controls, { pause: "pause", play: "play", yt: "audio: yt", visual: "audio: visual" });
  scope.add(() => dock.remove());

  /* ---------------------------------------------------------- lyric cue list */
  const cues = (() => {
    const src = track.lyricsMode === "synced" ? track.lyrics || [] : [];
    const out = [];
    for (const c of src) {
      const text = (c.text || "").trim();
      if (!text) continue;
      const prev = out[out.length - 1];
      if (prev && Math.abs(prev.t - c.t) < 0.3) continue;
      out.push({ t: c.t, text });
    }
    return out;
  })();
  const plainLines = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];
  const plainSpan = (track.duration || 180) / Math.max(1, plainLines.length);

  function cueAt(t) {
    if (cues.length) {
      let idx = -1;
      for (let i = 0; i < cues.length; i++) {
        if (cues[i].t <= t + 0.1) idx = i;
        else break;
      }
      return idx;
    }
    if (plainLines.length) return Math.min(plainLines.length - 1, Math.floor(t / plainSpan));
    return -1;
  }
  function cueTime(i) {
    if (cues.length) return i >= 0 && i < cues.length ? cues[i].t : 1e9;
    return i * plainSpan;
  }
  function cueText(i) {
    if (cues.length) return i >= 0 && i < cues.length ? cues[i].text : "";
    return plainLines[i] || "";
  }

  /* ---------------------------------------------------------------- pointer */
  let perfNow = 0;
  let steer = 0;
  let steerTarget = 0;
  let camHeightGoal = 2.15;
  let camHeight = 2.15;
  let speedMulGoal = 1;
  let speedMul = 1;
  let hoverHorizon = false;
  let hoverDwell = 0;

  const pointer = makePointer(root, {
    onDown: () => root.classList.add("is-drag"),
    onUp: () => root.classList.remove("is-drag"),
    onLeave: () => root.classList.remove("is-drag"),
  });
  scope.add(() => pointer.dispose());

  /* ------------------------------------------------------------- three setup */
  let THREE0 = THREE;
  let renderer = null;
  let scene = null;
  let camera = null;
  let road = null;
  let roadGeo = null;
  let roadPos = null;
  let roadBase = null;
  let poleShaft = null;
  let poleArm = null;
  let wireLines = null;
  let wirePos = null;
  let wireGeo = null;
  let beamMesh = null;
  let spotL = null;
  let spotR = null;
  let flashLight = null;
  let skyMesh = null;
  let glowSprite = null;
  let envRT = null;
  let propsDist = 0;
  const POLE_GAP = 62;
  const POLE_COUNT = 7;
  const poleDummy = new THREE.Object3D();

  function buildDuskEnv(renderer2) {
    const pmrem = new THREE.PMREMGenerator(renderer2);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x2a2c30);
    const add = (col, x, y, z, pw, ph) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(pw, ph),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(col), side: THREE.DoubleSide })
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    };
    add(0xE7C79A, 0, 3.4, 7, 10, 2.2); // dusk glow band
    add(0xB7A4B6, -6, 4.2, 3, 6, 3); // lavender sky
    add(0x2A342A, 4, -2, 5, 8, 3); // woodland dark
    add(0x6C7A62, -3, 0.4, -7, 8, 2.4); // moss bounce
    const rt = pmrem.fromScene(envScene, 0.03);
    pmrem.dispose();
    envScene.traverse((o) => {
      o.geometry?.dispose?.();
      o.material?.dispose?.();
    });
    return rt;
  }

  let glOK = false;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, dpr || 1));
    renderer.setSize(w, h, false);
    renderer.setClearColor(0x262a33, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(new THREE.Color("#A9886A"), 55, 400);
    camera = new THREE.PerspectiveCamera(52, w / Math.max(1, h), 0.1, 2000);
    camera.position.set(0, camHeight, 0);
    camera.lookAt(0, camHeight - 3.0, -60);

    envRT = buildDuskEnv(renderer);
    scene.environment = envRT.texture;

    scene.add(new THREE.HemisphereLight(new THREE.Color("#8E93A6"), new THREE.Color("#2A2A22"), 0.55));
    const dusk = new THREE.DirectionalLight(new THREE.Color("#F0C08A"), 0.9);
    dusk.position.set(-40, 26, -260);
    scene.add(dusk);
    flashLight = new THREE.DirectionalLight(new THREE.Color("#CFC6E8"), 0);
    flashLight.position.set(20, 60, -220);
    scene.add(flashLight);

    // sky backdrop (no fog: it *is* the sky)
    const skyTex = canvasTex(makeSkyTexture(), 1, 1);
    skyMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1700, 1250),
      new THREE.MeshBasicMaterial({ map: skyTex, fog: false, depthWrite: false, depthTest: false, toneMapped: false })
    );
    skyMesh.position.set(0, 0, -620);
    skyMesh.renderOrder = -10;
    scene.add(skyMesh);

    // silhouette bands at three depths; each tree base sits just above the horizon
    const bands = [
      { z: -470, ph: 150, col: "#55504A", op: 0.55, kind: "mesa", seed: 3 },
      { z: -300, ph: 130, col: "#2B3129", op: 0.9, kind: "far", seed: 17 },
      { z: -168, ph: 120, col: "#161D17", op: 0.97, kind: "near", seed: 41 },
    ];
    for (const b of bands) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1200, b.ph),
        new THREE.MeshBasicMaterial({
          map: canvasTex(makeTreelineTexture(b.seed, b.kind), 1, 1),
          color: new THREE.Color(b.col),
          transparent: true,
          opacity: b.op,
          depthWrite: false,
          fog: true,
        })
      );
      mesh.position.set(0, 2 + 0.32 * b.ph, b.z);
      scene.add(mesh);
    }

    // the road: one plane, bent per-frame for the steering curve
    roadGeo = new THREE.PlaneGeometry(ROAD_W, ROAD_LEN, 2, 40);
    roadGeo.rotateX(-Math.PI / 2);
    roadGeo.translate(0, 0, -(ROAD_LEN / 2 - ROAD_Z0));
    roadGeo.computeVertexNormals();
    roadPos = roadGeo.attributes.position;
    roadBase = Float32Array.from(roadPos.array);
    const roadMat = new THREE.MeshStandardMaterial({
      map: canvasTex(makeRoadTexture(), 1, ROAD_LEN / 14),
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.35,
    });
    road = new THREE.Mesh(roadGeo, roadMat);
    road.position.y = 0;
    scene.add(road);

    // headlight beams: two soft spotlights riding with the camera
    const mkSpot = (x) => {
      const sp = new THREE.SpotLight(new THREE.Color("#FFE0B0"), 26, 120, 0.44, 0.72, 1.3);
      sp.position.set(x, camHeight - 0.55, 3);
      sp.target.position.set(x * 4.5, 0, -46);
      scene.add(sp, sp.target);
      return sp;
    };
    spotL = mkSpot(-0.75);
    spotR = mkSpot(0.75);

    // the pools of light themselves (cheap, always reads)
    beamMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: canvasTex(makeBeamTexture(), 1, 1),
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    beamMesh.rotation.x = -Math.PI / 2;
    beamMesh.scale.set(26, 46, 1);
    beamMesh.position.set(0, 0.04, -26);
    scene.add(beamMesh);

    // telephone poles: shaft + crossarm instanced, marching past in true depth
    const shaftGeo = new THREE.CylinderGeometry(0.17, 0.26, 10.5, 6);
    const armGeo = new THREE.BoxGeometry(3.6, 0.16, 0.2);
    const poleMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#2A2620"), roughness: 0.94, metalness: 0 });
    poleShaft = new THREE.InstancedMesh(shaftGeo, poleMat, POLE_COUNT * 2);
    poleArm = new THREE.InstancedMesh(armGeo, poleMat, POLE_COUNT * 2);
    poleShaft.frustumCulled = false;
    poleArm.frustumCulled = false;
    scene.add(poleShaft, poleArm);

    // wires strung between poles
    const maxSegs = 2 * POLE_COUNT * 3;
    wirePos = new Float32Array(maxSegs * 2 * 3);
    wireGeo = new THREE.BufferGeometry();
    wireGeo.setAttribute("position", new THREE.BufferAttribute(wirePos, 3));
    wireLines = new THREE.LineSegments(
      wireGeo,
      new THREE.LineBasicMaterial({ color: new THREE.Color("#0C100C"), transparent: true, opacity: 0.62, fog: true })
    );
    wireLines.frustumCulled = false;
    scene.add(wireLines);

    glOK = true;
  } catch (err) {
    console.warn("zach-bryan: webgl unavailable, falling back to painted road", err);
    glOK = false;
  }
  scope.add(() => {
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer = null;
    }
  });

  /* --------------------------------------------------------- lyric paint pool */
  const slotPool = [];
  function makeSlot() {
    const work = document.createElement("canvas");
    work.width = 1024;
    work.height = 256;
    const tex = canvasTex(work, 1, 1);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      roughness: 0.64,
      metalness: 0,
      emissive: new THREE.Color(BONE),
      emissiveMap: tex,
      emissiveIntensity: 0.05,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    scene?.add(mesh);
    return { work, tex, mat, mesh, cue: null, rowCount: 0, dirty: false };
  }
  if (glOK) for (let i = 0; i < 6; i++) slotPool.push(makeSlot());

  function paintSlot(slot, text, rowCount) {
    if (slot.rowCount !== rowCount) {
      slot.rowCount = rowCount;
      slot.work.height = 256 * rowCount;
    }
    slot.work.dataset.rowCount = String(rowCount);
    paintCue(slot.work, text);
    const nt = new THREE.CanvasTexture(slot.work);
    nt.wrapS = nt.wrapT = THREE.ClampToEdgeWrapping;
    nt.anisotropy = 8;
    if ("colorSpace" in nt) nt.colorSpace = THREE.SRGBColorSpace;
    const old = slot.tex;
    slot.mat.map = nt;
    slot.mat.emissiveMap = nt;
    slot.mat.needsUpdate = true;
    slot.tex = nt;
    old?.dispose?.();
  }

  // repaint all paint once the display faces have actually loaded
  const repaintAll = () => {
    for (const s of slotPool) s.dirty = true;
  };
  document.fonts?.ready?.then(repaintAll).catch(() => {});
  document.fonts?.addEventListener?.("loadingdone", repaintAll);

  /* ------------------------------------------------------------ 2D fx layers */
  const fx = fxCanvas.getContext("2d");
  let width = w;
  let height = h;
  let ratio = dpr || 1;

  let flash = 0;
  let boltSeed = 1;
  let bolts = [];
  const dust = Array.from({ length: 54 }, (_, i) => ({
    x: seeded(i * 3.7),
    y: seeded(i * 8.1),
    s: 0.4 + seeded(i * 5.3) * 1.5,
    v: 0.1 + seeded(i * 2.9) * 0.5,
    p: seeded(i * 6.1) * 6.28,
  }));

  function triggerLightning(strength = 1) {
    flash = Math.min(1.6, flash + strength);
    boltSeed = Math.random() * 1000;
    bolts.push({ x: 0.15 + Math.random() * 0.72, seed: boltSeed, life: 1, age: 0 });
    if (bolts.length > 3) bolts.splice(0, bolts.length - 3);
  }

  const tracker = makeBeatTracker(4);

  // world-space helpers ------------------------------------------------------
  const bend = (dist, s = steer) => s * 6.5 * Math.pow(Math.max(0, dist) / 100, 2);

  function updateRoadBend() {
    if (!road) return;
    const arr = roadPos.array;
    for (let i = 0; i < arr.length; i += 3) {
      const z = roadBase[i + 2];
      const dist = -z;
      arr[i] = roadBase[i] + bend(dist);
    }
    roadPos.needsUpdate = true;
    // normals stay ~up for a gentle bend; skipping the recompute keeps it cheap
  }

  function updatePoles() {
    if (!poleShaft) return;
    let n = 0;
    const span = POLE_COUNT * POLE_GAP;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < POLE_COUNT; i++) {
        const z = ROAD_Z0 - ((propsDist + i * POLE_GAP) % span);
        const x = side * 15.5 + bend(-z);
        poleDummy.position.set(x, 5.25, z);
        poleDummy.rotation.set(0, 0, 0);
        poleDummy.scale.set(1, 1, 1);
        poleDummy.updateMatrix();
        poleShaft.setMatrixAt(n, poleDummy.matrix);
        poleDummy.position.set(x, 9.4, z);
        poleDummy.rotation.set(0, 0.07, 0);
        poleDummy.updateMatrix();
        poleArm.setMatrixAt(n, poleDummy.matrix);
        n++;
      }
    }
    poleShaft.instanceMatrix.needsUpdate = true;
    poleArm.instanceMatrix.needsUpdate = true;
  }

  function updateWires() {
    if (!wireLines) return;
    let p = 0;
    const span = POLE_COUNT * POLE_GAP;
    const put = (x, y, z) => {
      wirePos[p++] = x;
      wirePos[p++] = y;
      wirePos[p++] = z;
    };
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < POLE_COUNT; i++) {
        const j = (i + 1) % POLE_COUNT;
        const zA = ROAD_Z0 - ((propsDist + i * POLE_GAP) % span);
        let zB = ROAD_Z0 - ((propsDist + j * POLE_GAP) % span);
        if (zB > zA) zB -= span;
        if (zA < -280 || zB < -280) continue;
        for (let k = 0; k < 3; k++) {
          const yTop = 10.0 - k * 0.44;
          const xA = side * 15.5 + bend(-zA) - Math.sign(side) * 0.25;
          const xB = side * 15.5 + bend(-zB) - Math.sign(side) * 0.25;
          const zMid = (zA + zB) / 2;
          const xMid = (xA + xB) / 2;
          put(xA, yTop, zA);
          put(xMid, yTop - 1.25, zMid);
          put(xMid, yTop - 1.25, zMid);
          put(xB, yTop, zB);
        }
      }
    }
    for (let i = p; i < wirePos.length; i++) wirePos[i] = 0;
    wireGeo.attributes.position.needsUpdate = true;
    wireGeo.setDrawRange(0, Math.max(0, p / 3));
  }

  /* ------------------------------------------------------------------- draw */
  let lastGl = 0;
  function drawGl(dt, t, snd, trk) {
    if (!glOK) return;
    const aimX = steer * 2.6;
    const roll = steer * 0.052;
    const yaw = -steer * 0.085;
    camera.position.x += (aimX - camera.position.x) * clamp(dt * 4, 0, 1);
    camera.position.y = camHeight + Math.sin(t * 0.55) * 0.035;
    camera.position.z = 0;
    camera.rotation.set(0, 0, 0);
    camera.rotateY(yaw);
    camera.rotateX(-0.05);
    camera.rotateZ(roll);
    camera.updateMatrixWorld();

    // headlights ride with the camera
    const pulse = 0.82 + snd.low * 0.5 + snd.kick * 0.35;
    if (spotL) {
      spotL.position.set(camera.position.x - 0.85, camHeight - 0.6, 2.4);
      spotL.target.position.set(camera.position.x - 2.4 + steer * 4, 0, -44);
      spotL.intensity = 24 * pulse;
      spotR.position.set(camera.position.x + 0.85, camHeight - 0.6, 2.4);
      spotR.target.position.set(camera.position.x + 2.4 + steer * 4, 0, -44);
      spotR.intensity = 24 * pulse;
    }
    if (beamMesh) {
      beamMesh.position.x += (camera.position.x - beamMesh.position.x) * clamp(dt * 4, 0, 1);
      beamMesh.position.z = -24;
      beamMesh.material.opacity = clamp(0.3 + snd.low * 0.3 + flash * 0.1, 0.2, 0.8);
    }
    if (flashLight) flashLight.intensity = flash * 3.4;
    if (skyMesh) skyMesh.rotation.z = steer * 0.05;

    renderer.render(scene, camera);
  }

  function drawFx(dt, t, snd) {
    fitCanvas(fxCanvas, width, height, ratio);
    fx.clearRect(0, 0, width, height);

    const horizonY = height * (0.5 - 0.05 * 0.5 / 0.4877) - steer * 6;

    // headlight haze at the bottom of the frame
    const haze = fx.createLinearGradient(0, height * 0.55, 0, height);
    haze.addColorStop(0, "rgba(255,214,158,0)");
    haze.addColorStop(0.7, `rgba(255,206,148,${0.05 + snd.low * 0.05})`);
    haze.addColorStop(1, `rgba(255,214,164,${0.14 + snd.low * 0.08})`);
    fx.save();
    fx.globalCompositeOperation = "lighter";
    fx.fillStyle = haze;
    fx.fillRect(0, height * 0.55, width, height * 0.45);
    fx.restore();

    // dust in the beams
    fx.save();
    for (const d of dust) {
      const yy = ((d.y + t * d.v * 0.02) % 1 + 1) % 1;
      const py = height * (0.42 + yy * 0.58);
      const px = (d.x * width + Math.sin(t * 0.6 + d.p) * 16 + (pointer.state.nx || 0) * 12) % width;
      const a = 0.1 + 0.24 * Math.abs(Math.sin(d.p + t * 0.9));
      fx.globalAlpha = a * (0.5 + snd.high * 0.9);
      fx.fillStyle = "#FFE6BE";
      fx.beginPath();
      fx.arc(px < 0 ? px + width : px, py, d.s, 0, Math.PI * 2);
      fx.fill();
    }
    fx.restore();

    // hover hint: a thin warm shimmer along the horizon
    if (hoverHorizon) {
      fx.save();
      fx.globalCompositeOperation = "lighter";
      const g = fx.createLinearGradient(0, horizonY - 26, 0, horizonY + 10);
      g.addColorStop(0, "rgba(217,169,103,0)");
      g.addColorStop(0.6, `rgba(240,196,138,${0.1 + 0.05 * Math.sin(t * 6)})`);
      g.addColorStop(1, "rgba(217,169,103,0)");
      fx.fillStyle = g;
      fx.fillRect(0, horizonY - 26, width, 36);
      fx.restore();
    }

    // lightning
    if (bolts.length) {
      fx.save();
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.age += dt;
        const life = clamp(1 - b.age / 0.55, 0, 1);
        if (life <= 0) {
          bolts.splice(i, 1);
          continue;
        }
        const bx = b.x * width;
        // screen flash on the upper sky only
        const skyFlash = fx.createLinearGradient(0, 0, 0, horizonY + 20);
        skyFlash.addColorStop(0, `rgba(214,206,236,${0.3 * life})`);
        skyFlash.addColorStop(1, "rgba(214,206,236,0)");
        fx.globalCompositeOperation = "lighter";
        fx.fillStyle = skyFlash;
        fx.fillRect(0, 0, width, horizonY + 20);
        // the bolt itself
        fx.globalCompositeOperation = "source-over";
        fx.strokeStyle = `rgba(236,230,250,${0.9 * life})`;
        fx.lineWidth = 1.6 + life * 1.5;
        fx.lineCap = "round";
        fx.beginPath();
        let x = bx;
        let y = horizonY * 0.06;
        fx.moveTo(x, y);
        for (let k = 1; k <= 9; k++) {
          const u = k / 9;
          x = bx + (seeded(b.seed + k * 3.1) - 0.5) * 120 * (1 - u * 0.4);
          y = horizonY * (0.06 + u * 0.94);
          fx.lineTo(x, y);
        }
        fx.stroke();
        // a branch
        fx.lineWidth = 1.1 * life;
        fx.beginPath();
        fx.moveTo(bx + (seeded(b.seed + 11) - 0.5) * 40, horizonY * 0.4);
        fx.lineTo(bx + (seeded(b.seed + 13) - 0.5) * 150, horizonY * 0.62);
        fx.lineTo(bx + (seeded(b.seed + 17) - 0.5) * 120, horizonY * 0.92);
        fx.stroke();
      }
      fx.restore();
    }

    // vignette + grain so the 3D never reads as a clean render
    const vg = fx.createRadialGradient(width * 0.5, height * 0.46, Math.min(width, height) * 0.3, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
    vg.addColorStop(0, "rgba(8,10,8,0)");
    vg.addColorStop(1, "rgba(8,10,8,0.55)");
    fx.fillStyle = vg;
    fx.fillRect(0, 0, width, height);
    drawGrain(fx, width, height, t, 0.05, 160);
  }

  // fallback when WebGL is unavailable: a painted road so the stage never freezes
  function drawFallback(t) {
    fitCanvas(fxCanvas, width, height, ratio);
    const g = fx;
    const sky = g.createLinearGradient(0, 0, 0, height * 0.5);
    sky.addColorStop(0, "#1D222D");
    sky.addColorStop(0.7, "#6D6060");
    sky.addColorStop(1, "#CE9E6C");
    g.fillStyle = sky;
    g.fillRect(0, 0, width, height * 0.5);
    g.fillStyle = "#2C2E22";
    g.fillRect(0, height * 0.5, width, height * 0.5);
    const roadGrad = g.createLinearGradient(0, height * 0.52, 0, height);
    roadGrad.addColorStop(0, "#3A3E42");
    roadGrad.addColorStop(1, "#1E2124");
    g.fillStyle = roadGrad;
    g.beginPath();
    g.moveTo(width * 0.46, height * 0.5);
    g.lineTo(width * 0.54, height * 0.5);
    g.lineTo(width * 1.05, height);
    g.lineTo(-width * 0.05, height);
    g.closePath();
    g.fill();
    const idx = cueAt(t);
    const text = cueText(idx);
    if (text) {
      g.fillStyle = BONE;
      g.textAlign = "center";
      g.textBaseline = "middle";
      const size = clamp(width / Math.max(16, text.length) * 1.5, 18, 44);
      g.font = `700 ${size}px Anton, "Oswald", sans-serif`;
      g.fillText(text, width / 2, height * 0.78, width * 0.86);
    }
    drawGrain(g, width, height, t, 0.06, 160);
  }

  /* -------------------------------------------------------------- frame loop */
  let lastCue = -2;
  let odoText = "";
  let wallT = 0;

  return {
    onClockStatus(label, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr || ratio;
      if (renderer) {
        renderer.setPixelRatio(Math.min(2, ratio));
        renderer.setSize(width, height, false);
      }
      if (camera) {
        camera.aspect = width / Math.max(1, height);
        camera.updateProjectionMatrix();
      }
    },
    draw(dt, t, snd, dur) {
      perfNow = t;
      wallT += dt;
      const trk = tracker.step(dt, t, snd);
      pointer.update(dt);
      const st = pointer.state;

      /* ---- steering ---- */
      if (st.down) {
        steerTarget = clamp(steerTarget + clamp(st.vx, -40, 40) * 0.012, -1, 1);
      } else {
        steerTarget *= Math.exp(-dt * 1.7);
      }
      steer += (steerTarget - steer) * clamp(dt * 4.2, 0, 1);

      /* ---- wheel: ride higher, roll a little faster ---- */
      if (Math.abs(st.wheel) > 1) {
        camHeightGoal = clamp(camHeightGoal + st.wheel * 0.0016, 1.62, 3.3);
        speedMulGoal = clamp(speedMulGoal + st.wheel * 0.00035, 0.72, 1.55);
        st.wheel = 0;
      }
      camHeight += (camHeightGoal - camHeight) * clamp(dt * 2.4, 0, 1);
      speedMul += (speedMulGoal - speedMul) * clamp(dt * 1.6, 0, 1);

      /* ---- horizon hover → lightning on the beat ---- */
      const horizonY = height * (0.5 - 0.05 * 0.5 / 0.4877) - steer * 6;
      hoverHorizon = st.inside && Math.abs(st.y - horizonY) < 92;
      if (hoverHorizon) {
        hoverDwell += dt;
        if (hoverDwell > 0.22 && (trk.kickHit || trk.onDownbeat || Math.random() < dt * 0.16)) triggerLightning(0.9);
      } else {
        hoverDwell = 0;
      }
      flash *= Math.exp(-dt * 5.2);

      /* ---- road scroll (props run on their own accumulator) ---- */
      propsDist += dt * (CUE_SPEED * 0.92 + snd.low * 1.1) * speedMul;
      updateRoadBend();
      updatePoles();
      updateWires();
      if (road?.material?.map) road.material.map.offset.y = (propsDist / 14) % 1;

      /* ---- lyric markings ---- */
      const activeIdx = cueAt(t);
      if (glOK) {
        for (let i = 0; i < slotPool.length; i++) slotPool[i].used = false;
        // only the cue window that can be on screen
        const nearIdx = [];
        const listLen = cues.length || plainLines.length;
        for (let i = Math.max(0, activeIdx); i < Math.min(listLen, activeIdx + 6); i++) nearIdx.push(i);
        for (const i of nearIdx) {
          const ct = cueTime(i);
          const text = cueText(i);
          if (!text) continue;
          const dist = LEAD + (ct - t) * CUE_SPEED;
          if (dist > 150) continue;
          const slot = slotPool.find((s) => !s.used);
          if (!slot) continue;
          slot.used = true;
          const rows = rowsFor(text);
          if (slot.cue !== i || slot.rowCount !== rows || slot.dirty) {
            paintSlot(slot, text, rows);
            slot.cue = i;
            slot.dirty = false;
          }
          const isActive = i === activeIdx;
          const isPast = i < activeIdx;
          const alpha = dist < 1.5 ? 0 : isActive ? 1 : isPast ? 0.5 : 0.74;
          slot.mat.opacity = clamp(alpha * clamp((150 - dist) / 60, 0, 1), 0, 1);
          slot.mat.emissiveIntensity = isActive ? 0.07 + snd.kick * 0.2 + snd.low * 0.06 : 0.02;
          slot.mesh.scale.set(15, 1, ROW_DEPTH * rows);
          slot.mesh.position.set(bend(dist), 0.03, -dist);
          slot.mesh.visible = slot.mat.opacity > 0.02;
        }
        for (const s of slotPool) {
          if (!s.used) {
            s.mesh.visible = false;
            s.mat.opacity = 0;
            s.cue = null;
          }
        }
      }

      /* ---- render ---- */
      if (glOK) drawGl(dt, t, snd, trk);
      if (glOK) drawFx(dt, t, snd);
      else drawFallback(t);

      /* ---- dock ---- */
      transport.update(track, t, dur);
      const odo = `${(propsDist * 0.05 + (track.duration ? 0 : 0)).toFixed(1)} mi`;
      if (odo !== odoText) {
        odoText = odo;
        const el = dock.querySelector('[data-role="odo"]');
        if (el) el.textContent = odo.padStart(6, "0");
      }
      if (activeIdx !== lastCue) {
        lastCue = activeIdx;
        const el = dock.querySelector('[data-role="odo"]');
        if (el) el.title = cueText(activeIdx);
      }
    },
    dispose() {
      scope.dispose();
      if (envRT) envRT.dispose?.();
      root.remove();
    },
  };
}
