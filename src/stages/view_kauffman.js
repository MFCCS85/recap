// Album World: David Kauffman — "Songs from Suicide Bridge"
// #27 Kiss Another Day Goodbye · #30 Neighborhood Blues · #52 Life And Times On
// The Beach · #62 Life Without Love · #85 Angel Of Mercy
//
// Concept — THE BRIDGE.
// The sleeve is a square of black paper with one small silver-gelatin photograph
// of two men standing on a viaduct. So the world is a *draftsman's plate on
// black*: the steel viaduct drawn in one-point perspective — rivet strings,
// gusset plates, X-braced panels, cast-iron lamp standards, balusters — with the
// sleeve's own photograph surfacing behind it as a pale silver haze. Nothing is
// WebGL; depth comes from five separately-compressed parallax planes
// (far haze · river · viaduct · utility pole · foreground ground), from
// occlusion, and from baked depth-of-focus that the wheel can pull.
//
// Palette (straight off the sleeve): black paper, silver-gelatin greys, and one
// oxblood ink on a cream letterpress card. That is all.
//
// Interaction: drag = walk the camera along the bridge (damped spring,
// resistance at the ends, drifts home on pointerleave) · hover a lamp standard =
// its glass lifts and an engraved Pasadena place-name surfaces on the iron ·
// wheel = pull focus through the planes.
//
// The words: a narrow-set songbook column on a cream card pinned over the dark
// right side — old-style numerals in the margin, hairline stanza rules, a drop
// cap on the line being sung. Click any line to seek.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, drawGrain } from "./album_kit.js";
import { bindSeek } from "./world_kit.js";
import { fmtTime } from "../engine.js";

const STYLE_ID = "style-view-kauffman";

/* palette — black sleeve, silver print, one ink */
const VOID = "#040404";
const SIL = "#DCD8CB";
const PAPER = "#E7DEC9";
const INK = "#241F18";
const OX = "#7C2A1F";

/* ------------------------------------------------------------ geometry ----- */
/* One-point perspective, design space 1280 × 720. The vanishing point sits on
   the horizon; every member of the viaduct is a line to it.                    */
const VX = 838;
const VY = 322;
const D0 = 18; // near-cut distance in "scale units": s(z) = D0 / (D0 + z)
const PPM = 72; // px per metre at the near cut
const XS = -70; // near-cut x of the truss face
const H = { lamp: 7.4, parapet: 3.2, deckTop: 2.1, chord: 1.6, trussBot: -3.6, water: -7.1 };

const sOf = (z) => D0 / (D0 + z);
const bx = (z) => VX + (XS - VX) * sOf(z);
const by = (h, s) => VY - h * PPM * s;
// exact projection of a world height h at an arbitrary screen x (solves s from x)
const eyeY = (h, x) => by(h, (x - VX) / (XS - VX));

const BAYS = [0, 6, 12, 20, 31, 46, 66, 93, 130, 180, 250, 350, 500, 700, 980];
const LAMPS = [
  { z: 6, n: "colorado street" },
  { z: 12, n: "arroyo seco" },
  { z: 20, n: "la loma road" },
  { z: 31, n: "orange grove ave" },
  { z: 46, n: "fair oaks avenue" },
  { z: 66, n: "linda vista park" },
  { z: 93, n: "grand avenue" },
  { z: 130, n: "howard street" },
  { z: 180, n: "del mar boulevard" },
  { z: 250, n: "el molino avenue" },
  { z: 350, n: "the arroyo" },
];
const PIERS = [46, 130, 350];
const LAMP_H = 4.2 * PPM; // full height of a lamp standard at the near cut

/* the sleeve's photograph, used as atmosphere (assigned at mount) */
let PHOTO = null;

/* --------------------------------------------------------------- styles ---- */
function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .lk-world { position:absolute; inset:0; overflow:hidden; background:${VOID};
      color:${SIL}; font-family:"IM Fell English", Georgia, serif;
      user-select:none; cursor:grab; }
    .lk-world.dragging { cursor:grabbing; }
    .lk-cv { position:absolute; inset:0; width:100%; height:100%; display:block; }

    /* ---------------------------------------------------------- masthead */
    .lk-mast { position:absolute; z-index:8; left:34px; bottom:88px; pointer-events:none; }
    .lk-mast .who { font-family:"JetBrains Mono", monospace; font-size:9px; letter-spacing:.42em;
      text-transform:uppercase; color:rgba(220,216,203,.5); }
    .lk-mast .what { font-family:"IM Fell English", Georgia, serif; font-size:25px; line-height:1.05;
      color:${SIL}; margin-top:5px; }
    .lk-mast .what i { font-style:italic; color:rgba(220,216,203,.6); }
    .lk-mast .rule { height:1px; width:198px; margin-top:9px;
      background:linear-gradient(90deg, rgba(220,216,203,.4), rgba(220,216,203,0)); }

    /* ------------------------------------------------------- songbook card */
    .lk-card { position:absolute; z-index:9; right:26px; top:38px; bottom:82px; width:338px;
      background:${PAPER}; color:${INK}; padding:19px 22px 12px; box-sizing:border-box;
      display:flex; flex-direction:column;
      transform:rotate(-.7deg); transform-origin:50% 0%;
      clip-path:polygon(0.4% 0%, 99.6% 0.4%, 100% 99.3%, 0% 100%); }
    .lk-card::before { content:""; position:absolute; inset:0; pointer-events:none; opacity:.42;
      background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='140' height='140' filter='url(%23n)' opacity='0.22'/></svg>"); }
    .lk-card::after { content:""; position:absolute; inset:6px; pointer-events:none;
      border:1px solid rgba(36,31,24,.17); }
    .lk-pin { position:absolute; top:-5px; left:50%; width:9px; height:9px; margin-left:-4px;
      border-radius:50%; background:radial-gradient(circle at 34% 30%, #bdb7a8, #57514a 62%, #2b2722);
      box-shadow:0 0 0 1px rgba(0,0,0,.45); z-index:3; }
    .lk-imp, .lk-lp { font-family:"JetBrains Mono", monospace; font-size:8px;
      letter-spacing:.24em; text-transform:uppercase; color:${OX}; }
    .lk-head { display:flex; justify-content:space-between; align-items:baseline; }
    .lk-lp { color:rgba(36,31,24,.42); letter-spacing:.18em; }
    .lk-album { font-family:"IM Fell English", Georgia, serif; font-style:italic;
      font-size:16px; line-height:1.1; color:#3b342a; margin-top:3px; }
    .lk-hr { height:1px; background:rgba(36,31,24,.32); margin:9px 0 0; }
    .lk-hr.dbl { height:4px; border-top:1px solid rgba(36,31,24,.32);
      border-bottom:1px solid rgba(36,31,24,.32); background:none; }
    .lk-title { display:flex; gap:11px; align-items:flex-start; margin:9px 0 0; }
    .lk-no { font-family:"IM Fell English", Georgia, serif; font-size:33px; line-height:.82;
      color:${OX}; font-variant-numeric:oldstyle-nums; padding-top:2px; }
    .lk-ttl { font-family:"IM Fell English", Georgia, serif; font-size:19px; line-height:1.09;
      color:${INK}; flex:1; }
    .lk-meta { display:flex; justify-content:space-between; margin-top:6px;
      font-family:"JetBrains Mono", monospace; font-size:7.5px; letter-spacing:.16em;
      text-transform:uppercase; color:rgba(36,31,24,.44); }
    .lk-sheet { position:relative; flex:1; overflow:auto; margin:10px 0 0; padding-right:4px;
      scrollbar-width:none; }
    .lk-sheet::-webkit-scrollbar { display:none; }
    .lk-line { position:relative; display:flex; gap:9px; padding:2px 0; cursor:pointer; }
    .lk-line .n { flex:0 0 15px; text-align:right; font-family:"JetBrains Mono", monospace;
      font-size:7.5px; line-height:19px; color:rgba(36,31,24,.3);
      font-variant-numeric:oldstyle-nums; }
    .lk-line .t { font-family:"IM Fell English", Georgia, serif; font-size:14.6px;
      line-height:1.34; color:rgba(36,31,24,.42); }
    .lk-line:hover .t { color:rgba(36,31,24,.72); }
    .lk-line.is-past .t { color:rgba(36,31,24,.6); }
    .lk-line.is-now .t { color:${INK}; }
    .lk-line.is-now .n { color:${OX}; }
    .lk-line.is-now::after { content:""; position:absolute; left:24px; right:0; bottom:-1px;
      height:1px; background:radial-gradient(90% 100% at 30% 50%, rgba(124,42,31,.48), rgba(124,42,31,0)); }
    .lk-line.blank { height:11px; cursor:default; }
    .lk-line.blank .n { line-height:11px; }
    .lk-line.blank .t { display:none; }
    .lk-line.blank::before { content:""; position:absolute; left:26px; top:5px; width:15px; height:1px;
      background:rgba(36,31,24,.2); }
    .lk-line.blank.is-now::after { display:none; }
    .lk-line .t .dc { float:left; font-family:"IM Fell English", Georgia, serif; font-size:2.9em;
      line-height:.76; color:${OX}; padding:2px 4px 0 0; }
    .lk-foot { display:flex; justify-content:space-between; align-items:baseline;
      margin-top:8px; padding-top:6px; border-top:1px solid rgba(36,31,24,.28);
      font-family:"JetBrains Mono", monospace; font-size:7.5px; letter-spacing:.16em;
      text-transform:uppercase; color:rgba(36,31,24,.46); }
    .lk-foot a { color:${OX}; text-decoration:none; border-bottom:1px solid rgba(124,42,31,.45); }

    /* ------------------------------------------------------------- dock */
    .lk-dock { position:absolute; z-index:12; left:32px; bottom:24px; display:flex;
      align-items:center; gap:13px; font-family:"JetBrains Mono", monospace;
      font-size:9px; letter-spacing:.16em; text-transform:uppercase;
      color:rgba(220,216,203,.6); }
    .lk-dock button { appearance:none; background:transparent; border:none; cursor:pointer;
      color:inherit; font:inherit; letter-spacing:inherit; padding:2px 0; }
    .lk-dock button:hover { color:${SIL}; }
    .lk-dock .pl { border:1px solid rgba(220,216,203,.32); padding:3px 9px; color:${SIL}; }
    .lk-dock .pl:hover { background:rgba(220,216,203,.1); }
    .lk-seek { position:relative; width:176px; height:11px; cursor:pointer; }
    .lk-seek i { position:absolute; left:0; right:0; top:5px; height:1px;
      background:rgba(220,216,203,.22); display:block; }
    .lk-seek b { position:absolute; left:0; top:4px; height:3px; width:0%;
      background:rgba(220,216,203,.7); display:block; }
    .lk-seek s { position:absolute; top:2px; width:1px; height:7px;
      background:rgba(232,228,215,.9); display:block; }
    .lk-time { font-variant-numeric:tabular-nums; }
    .lk-hint { position:absolute; z-index:11; left:50%; bottom:26px; transform:translateX(-50%);
      font-family:"JetBrains Mono", monospace; font-size:8px; letter-spacing:.26em;
      text-transform:uppercase; color:rgba(220,216,203,.3); pointer-events:none;
      transition:opacity .8s ease; }
    @media (max-width: 1080px) {
      .lk-card { width:296px; right:14px; }
      .lk-hint { display:none; }
      .lk-mast .what { font-size:20px; }
    }
  `
  );
}

/* ------------------------------------------------------------- painters ---- */
/* Each painter receives the visible design-space x bounds and fills them, so a
   plane canvas can be padded for parallax without ever showing an edge.        */

function paintSky(ctx, x0, x1) {
  ctx.fillStyle = VOID;
  ctx.fillRect(x0, 0, x1 - x0, 720);

  // the silver haze: one wide low glow sitting on the horizon
  const g = ctx.createRadialGradient(VX - 90, VY + 24, 8, VX - 130, VY + 30, 800);
  g.addColorStop(0, "rgba(216,212,199,0.5)");
  g.addColorStop(0.3, "rgba(152,149,139,0.28)");
  g.addColorStop(0.64, "rgba(96,94,88,0.11)");
  g.addColorStop(1, "rgba(60,59,55,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x0, 0, x1 - x0, 720);

  // strata: soft horizontal bands of print, heaviest near the horizon
  for (let i = 0; i < 17; i++) {
    const u = i / 16;
    const y = VY - 200 + u * 220;
    const a = 0.045 + seeded(i * 3.7) * 0.05;
    const grd = ctx.createLinearGradient(0, y - 17, 0, y + 17);
    grd.addColorStop(0, "rgba(210,206,195,0)");
    grd.addColorStop(0.5, `rgba(214,210,199,${a})`);
    grd.addColorStop(1, "rgba(210,206,195,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(x0, y - 17, x1 - x0, 34);
  }

  // distant city: a low comb of rooftops, half dissolved
  ctx.save();
  ctx.globalAlpha = 0.26;
  ctx.fillStyle = "#26251f";
  let x = x0 - 40;
  let i = 0;
  const baseY = VY + 8;
  while (x < x1 + 40) {
    const bw = 14 + seeded(i * 5.1) * 46;
    const bh = 4 + seeded(i * 9.3) * 26;
    ctx.fillRect(x, baseY - bh, bw, bh + 26);
    if (seeded(i * 2.7) > 0.86) ctx.fillRect(x + bw * 0.4, baseY - bh - 16, 2.2, 16);
    x += bw + 3 + seeded(i * 1.3) * 9;
    i++;
  }
  ctx.restore();

  // a second viaduct, much further off, its lamps reduced to pinpricks
  ctx.save();
  const dy = VY - 126;
  ctx.strokeStyle = SIL;
  for (const [off, a] of [
    [0, 0.2],
    [27, 0.14],
  ]) {
    ctx.globalAlpha = a;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x0, dy + off);
    ctx.lineTo(x1 - 40, dy + off - 10);
    ctx.stroke();
  }
  for (let k = 0; k < 30; k++) {
    const u = k / 29;
    const xx = x0 + u * (x1 - 40 - x0);
    const yy = dy - 10 * u;
    ctx.globalAlpha = 0.13;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.lineTo(xx, yy + 27);
    ctx.stroke();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = SIL;
    ctx.beginPath();
    ctx.arc(xx, yy - 4, 1.05, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();

  // the sleeve's own photograph, surfaced faintly: real grain, real sky
  if (PHOTO) {
    try {
      const nw = PHOTO.naturalWidth || PHOTO.width;
      const nh = PHOTO.naturalHeight || PHOTO.height;
      // the inset photograph inside the black sleeve, in normalised coordinates
      const sx = nw * 0.283;
      const sy = nh * 0.358;
      const sw = nw * 0.42;
      const sh = nh * 0.285;
      const dw = 1560;
      const dh = dw * (sh / sw);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.1;
      ctx.drawImage(PHOTO, sx, sy, sw, sh, -160, VY - dh * 0.58, dw, dh);
      ctx.restore();
    } catch {}
  }
}

function paintRiver(ctx, x0, x1) {
  const g = ctx.createLinearGradient(0, VY - 6, 0, 720);
  g.addColorStop(0, "rgba(154,151,141,0.55)");
  g.addColorStop(0.14, "rgba(106,104,97,0.5)");
  g.addColorStop(0.46, "rgba(52,51,47,0.44)");
  g.addColorStop(1, "rgba(12,12,11,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(x0, VY - 6, x1 - x0, 720 - VY + 6);

  // far bank: a broken line of willows, one shed, a rail
  ctx.save();
  ctx.fillStyle = "#151410";
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(x0, VY + 16);
  for (let xx = x0; xx < x1; xx += 9) {
    const n = seeded(xx * 0.31) * 11 + Math.sin(xx * 0.021) * 3;
    ctx.lineTo(xx, VY + 12 - n);
  }
  ctx.lineTo(x1, VY + 22);
  ctx.lineTo(x1, VY + 32);
  ctx.lineTo(x0, VY + 36);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = SIL;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x0, VY + 13);
  ctx.lineTo(x1, VY + 17);
  ctx.stroke();
  ctx.restore();

  // still water: combed horizontals, denser toward the horizon
  ctx.save();
  for (let i = 0; i < 310; i++) {
    const v = Math.pow(seeded(i * 2.1), 1.7);
    const y = VY + 14 + v * (700 - VY);
    const len = 18 + seeded(i * 7.3) * (40 + v * 250);
    const xx = x0 + seeded(i * 3.9) * (x1 - x0);
    ctx.globalAlpha = 0.04 + (1 - v) * 0.13 + seeded(i * 5.7) * 0.06;
    ctx.fillStyle = i % 11 === 0 ? "#e6e2d5" : "#8c8a80";
    ctx.fillRect(xx, y, len, 0.9 + v * 1.1);
  }
  ctx.restore();

  // the viaduct's reflection: one long broken smear of pale
  ctx.save();
  const rg = ctx.createLinearGradient(0, VY + 10, 0, VY + 200);
  rg.addColorStop(0, "rgba(198,194,182,0.16)");
  rg.addColorStop(1, "rgba(198,194,182,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(x0, VY + 10, x1 - x0, 200);
  ctx.restore();
}

/* the viaduct: two faces of one box, drawn in perspective ------------------- */
function trussFace(ctx, ox, oy, alpha, lw) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = SIL;
  ctx.lineCap = "butt";
  ctx.fillStyle = SIL;
  for (let i = 0; i < BAYS.length - 1; i++) {
    const z1 = BAYS[i];
    const z2 = BAYS[i + 1];
    const s1 = sOf(z1);
    const s2 = sOf(z2);
    if (s1 < 0.014) break;
    const x1 = bx(z1) + ox * s1;
    const x2 = bx(z2) + ox * s2;
    const t1 = by(H.chord, s1) + oy * s1;
    const t2 = by(H.chord, s2) + oy * s2;
    const b1 = by(H.trussBot, s1) + oy * s1;
    const b2 = by(H.trussBot, s2) + oy * s2;
    const w = Math.max(0.32, lw * s1);

    ctx.lineWidth = w * 1.45;
    ctx.beginPath();
    ctx.moveTo(x1, t1);
    ctx.lineTo(x2, t2);
    ctx.moveTo(x1, b1);
    ctx.lineTo(x2, b2);
    ctx.stroke();

    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, t1);
    ctx.lineTo(x1, b1);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.78;
    ctx.beginPath();
    ctx.moveTo(x1, t1);
    ctx.lineTo(x2, b2);
    ctx.moveTo(x1, b1);
    ctx.lineTo(x2, t2);
    ctx.stroke();
    ctx.globalAlpha = alpha;

    if (s1 > 0.05) {
      const gs = 2.4 * s1 + 0.6;
      ctx.globalAlpha = alpha * 0.45;
      ctx.beginPath();
      ctx.arc(x1, t1, gs, 0, 6.283);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x1, b1, gs * 0.9, 0, 6.283);
      ctx.fill();
      // rivet string under the bottom chord
      const n = Math.max(2, Math.round(30 * s1));
      for (let r = 1; r < n; r++) {
        const u = r / n;
        ctx.beginPath();
        ctx.arc(x1 + (x2 - x1) * u, b1 + (b2 - b1) * u - 1.6 * s1, Math.max(0.32, 0.8 * s1), 0, 6.283);
        ctx.fill();
      }
      ctx.globalAlpha = alpha;
    }
  }
  ctx.restore();
}

function pier(ctx, z, alpha) {
  const s = sOf(z);
  const x = bx(z);
  const topY = by(H.trussBot, s);
  const botY = Math.min(764, by(H.water, s));
  const w = Math.max(3, 2.3 * PPM * s);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#0a0a08";
  ctx.beginPath();
  ctx.moveTo(x - w / 2, topY);
  ctx.lineTo(x + w / 2, topY);
  ctx.lineTo(x + w * 0.62, botY);
  ctx.lineTo(x - w * 0.62, botY);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w * 0.95, topY + 1);
  ctx.lineTo(x + w * 0.95, topY + 1);
  ctx.lineTo(x + w * 0.66, topY + 11 * s + 2);
  ctx.lineTo(x - w * 0.66, topY + 11 * s + 2);
  ctx.closePath();
  ctx.fill();
  // silver edge, lit from the left
  ctx.globalAlpha = alpha * 0.4;
  ctx.strokeStyle = SIL;
  ctx.lineWidth = Math.max(0.4, 1 * s);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, topY + 2);
  ctx.lineTo(x - w * 0.62, botY);
  ctx.moveTo(x - w * 0.95, topY + 1);
  ctx.lineTo(x + w * 0.95, topY + 1);
  ctx.stroke();
  // waterline shadow
  ctx.globalAlpha = alpha * 0.65;
  ctx.fillStyle = "rgba(0,0,0,0.75)";
  ctx.fillRect(x - w * 0.95, botY - 4, w * 1.9, 5);
  ctx.restore();
}

function lampPost(ctx, z, alpha) {
  const s = sOf(z);
  const h = LAMP_H * s;
  if (h < 5) return;
  const x = bx(z);
  const baseY = by(H.parapet, s);
  const topY = baseY - h;
  const k = h * 0.001; // shape units: 302 px at the near cut → k ≈ 0.302
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#090807";
  // plinth
  ctx.fillRect(x - 26 * k, baseY - 15 * k, 52 * k, 15 * k);
  ctx.beginPath();
  ctx.moveTo(x - 26 * k, baseY - 15 * k);
  ctx.lineTo(x + 26 * k, baseY - 15 * k);
  ctx.lineTo(x + 16 * k, baseY - 34 * k);
  ctx.lineTo(x - 16 * k, baseY - 34 * k);
  ctx.closePath();
  ctx.fill();
  // tapered shaft
  ctx.beginPath();
  ctx.moveTo(x - 13 * k, baseY - 32 * k);
  ctx.lineTo(x + 13 * k, baseY - 32 * k);
  ctx.lineTo(x + 7 * k, topY + h * 0.16);
  ctx.lineTo(x - 7 * k, topY + h * 0.16);
  ctx.closePath();
  ctx.fill();
  // collar
  ctx.fillRect(x - 22 * k, topY + h * 0.15, 44 * k, 10 * k);
  // calyx + globe + finial
  ctx.beginPath();
  ctx.moveTo(x - 15 * k, topY + h * 0.15);
  ctx.lineTo(x + 15 * k, topY + h * 0.15);
  ctx.lineTo(x + 10 * k, topY + h * 0.075);
  ctx.lineTo(x - 10 * k, topY + h * 0.075);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, topY + h * 0.045, 12 * k * 2.6, 0, 6.283);
  ctx.fill();
  ctx.fillRect(x - 1.6 * k * 2.6, topY - 2 * k * 2.6, 3.2 * k * 2.6, 10 * k * 2.6);
  // the glass: a pale core, never bright (the live pass adds the bloom)
  const gr = 12 * k * 2.6;
  if (gr > 3) {
    ctx.globalAlpha = alpha * 0.42;
    ctx.fillStyle = "#d3cec0";
    ctx.beginPath();
    ctx.arc(x, topY + h * 0.045, gr * 0.6, 0, 6.283);
    ctx.fill();
  }
  // rim light down the left edge
  ctx.globalAlpha = alpha * 0.38;
  ctx.strokeStyle = SIL;
  ctx.lineWidth = Math.max(0.35, 3.2 * k);
  ctx.beginPath();
  ctx.moveTo(x - 13 * k, baseY - 32 * k);
  ctx.lineTo(x - 7 * k, topY + h * 0.16);
  ctx.stroke();
  ctx.restore();
}

function balusters(ctx, alpha) {
  ctx.save();
  ctx.strokeStyle = SIL;
  ctx.lineCap = "butt";
  let z = 0;
  for (let i = 0; i < 420; i++) {
    const s = sOf(z);
    if (s < 0.022) break;
    const x = bx(z);
    ctx.globalAlpha = alpha * (0.13 + s * 0.22);
    ctx.lineWidth = Math.max(0.3, 1.5 * s);
    ctx.beginPath();
    ctx.moveTo(x, by(H.parapet - 0.36, s));
    ctx.lineTo(x, by(H.parapet - 1.0, s));
    ctx.stroke();
    z += 0.9 + z * 0.011;
  }
  ctx.restore();
}

function figures(ctx) {
  // two people leaning at the rail, as in the sleeve
  for (const f of [
    { z: 15, lean: 1 },
    { z: 24, lean: -1 },
  ]) {
    const s = sOf(f.z);
    const x = bx(f.z) + 7 * s;
    const deckY = by(H.deckTop, s);
    const hPx = 1.78 * PPM * s;
    const headR = hPx * 0.062;
    const shoulderY = deckY - hPx + headR * 2.2;
    ctx.save();
    ctx.fillStyle = "#080807";
    ctx.globalAlpha = 0.94;
    ctx.beginPath();
    ctx.moveTo(x - hPx * 0.085, shoulderY + 2);
    ctx.lineTo(x + hPx * 0.085, shoulderY + 2);
    ctx.lineTo(x + hPx * 0.105, deckY + 2);
    ctx.lineTo(x - hPx * 0.105, deckY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + f.lean * hPx * 0.012, shoulderY - headR * 0.85, headR, 0, 6.283);
    ctx.fill();
    ctx.strokeStyle = "#080807";
    ctx.lineWidth = Math.max(1, hPx * 0.05);
    ctx.beginPath();
    ctx.moveTo(x + f.lean * hPx * 0.07, shoulderY + hPx * 0.06);
    ctx.lineTo(x + f.lean * hPx * 0.14, by(H.parapet, s) + hPx * 0.02);
    ctx.stroke();
    ctx.globalAlpha = 0.26;
    ctx.strokeStyle = SIL;
    ctx.lineWidth = Math.max(0.3, 0.7 * s * 1.4);
    ctx.beginPath();
    ctx.arc(x, shoulderY - headR * 0.85, headR, Math.PI * 0.8, Math.PI * 1.32);
    ctx.stroke();
    ctx.restore();
  }
}

function wedge(ctx, hTop, hBot, xa, xb) {
  ctx.beginPath();
  ctx.moveTo(xa, eyeY(hTop, xa));
  ctx.lineTo(xb, eyeY(hTop, xb));
  ctx.lineTo(xb, eyeY(hBot, xb));
  ctx.lineTo(xa, eyeY(hBot, xa));
  ctx.closePath();
}

function paintBridge(ctx, x0, x1) {
  const xa = x0;
  const xb = VX;

  // a soft black shelf behind the structure so the silver has depth to sit on
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(xa, eyeY(H.parapet + 0.2, xa));
  ctx.lineTo(xb, VY);
  ctx.lineTo(xb, VY + 2);
  ctx.lineTo(xa, eyeY(H.parapet - 4.6, xa));
  ctx.closePath();
  const sg = ctx.createLinearGradient(0, eyeY(H.parapet, 0), 0, 720);
  sg.addColorStop(0, "rgba(4,4,4,0.66)");
  sg.addColorStop(0.7, "rgba(4,4,4,0.3)");
  sg.addColorStop(1, "rgba(4,4,4,0)");
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.restore();

  // piers first: they sit behind the near truss face
  for (const z of PIERS) pier(ctx, z, 0.85);

  // the far face of the box: dimmer, higher, offset inward
  trussFace(ctx, 30, -13, 0.18, 2.0);
  // the near face
  trussFace(ctx, 0, 0, 0.9, 2.1);

  // deck slab: a dark wedge, lit along its top edge
  ctx.save();
  wedge(ctx, H.deckTop, H.chord, xa, xb);
  ctx.fillStyle = "#0d0c0a";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(xa, eyeY(H.deckTop, xa));
  ctx.lineTo(xb, VY);
  ctx.strokeStyle = "rgba(228,224,211,0.7)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // the chord under the fascia is already the truss's top chord; a rivet string
  ctx.globalAlpha = 0.34;
  ctx.fillStyle = SIL;
  for (let z = 0; z < 760; z += 2.2 + z * 0.02) {
    const s = sOf(z);
    if (s < 0.03) break;
    ctx.beginPath();
    ctx.arc(bx(z), by(H.chord, s) - 4.5 * s, Math.max(0.3, 1 * s), 0, 6.283);
    ctx.fill();
  }
  ctx.restore();

  // parapet: dark band, lit handrail, mid-rail
  ctx.save();
  wedge(ctx, H.parapet, H.parapet - 1.05, xa, xb);
  ctx.fillStyle = "#0a0908";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(xa, eyeY(H.parapet, xa));
  ctx.lineTo(xb, VY);
  ctx.strokeStyle = "rgba(234,230,217,0.92)";
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(xa, eyeY(H.parapet - 0.36, xa));
  ctx.lineTo(xb, VY);
  ctx.strokeStyle = "rgba(200,196,184,0.5)";
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();

  balusters(ctx, 0.9);

  // newel posts along the rail
  ctx.save();
  for (let z = 0; z < 700; z += 13 + z * 0.03) {
    const s = sOf(z);
    if (s < 0.04) break;
    const x = bx(z);
    const w = Math.max(1, 3.2 * s);
    const t = by(H.parapet + 0.1, s);
    const b = by(H.parapet - 1.0, s);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = "#0a0908";
    ctx.fillRect(x - w, t, w * 2, b - t);
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = SIL;
    ctx.fillRect(x - w, t, Math.max(0.4, 0.7 * s), b - t);
  }
  ctx.restore();

  figures(ctx);

  // lamp standards, far to near
  for (let i = LAMPS.length - 1; i >= 0; i--) lampPost(ctx, LAMPS[i].z, 1);
}

function paintPole(ctx, x0, x1) {
  const px = 46;
  ctx.save();
  ctx.fillStyle = "#080807";
  ctx.beginPath();
  ctx.moveTo(px - 10, -70);
  ctx.lineTo(px + 10, -70);
  ctx.lineTo(px + 6.5, 486);
  ctx.lineTo(px - 6.5, 486);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(px - 54, 22, 108, 6);
  ctx.fillRect(px - 40, 66, 80, 5);
  ctx.fillStyle = "#1b1a16";
  for (const dx of [-46, -19, 19, 46]) ctx.fillRect(px + dx - 2.5, 9, 5, 13);
  for (const dx of [-33, 0, 33]) ctx.fillRect(px + dx - 2.2, 55, 4.4, 11);
  ctx.strokeStyle = "rgba(214,210,198,0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px - 10, -70);
  ctx.lineTo(px - 6.5, 486);
  ctx.stroke();
  // two sagging wires running out to the right
  ctx.strokeStyle = "rgba(126,124,116,0.45)";
  for (const [y0, sag, xEnd] of [
    [26, 52, 900],
    [70, 62, 980],
  ]) {
    ctx.beginPath();
    for (let x = px - 48; x <= xEnd; x += 9) {
      const u = (x - (px - 48)) / (xEnd - (px - 48));
      const y = y0 - u * 268 + Math.sin(u * Math.PI) * sag;
      if (x === px - 48) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineWidth = 1.05;
    ctx.stroke();
  }
  ctx.restore();
}

function paintGround(ctx, x0, x1) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 600, 0, 720);
  g.addColorStop(0, "rgba(6,6,5,0)");
  g.addColorStop(0.4, "rgba(6,6,5,0.92)");
  g.addColorStop(1, "rgba(3,3,3,1)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x0, 700);
  for (let x = x0; x < x1; x += 14) ctx.lineTo(x, 636 + Math.sin(x * 0.012) * 10 + seeded(x * 0.07) * 9);
  ctx.lineTo(x1, 720);
  ctx.lineTo(x0, 720);
  ctx.closePath();
  ctx.fill();

  // a length of railing, very near, very out of focus
  ctx.strokeStyle = "rgba(9,9,8,0.95)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x0, 646);
  for (let x = x0; x < x1; x += 18) ctx.lineTo(x, 640 + Math.sin(x * 0.01 + 1) * 8);
  ctx.stroke();
  ctx.lineWidth = 5;
  for (let x = x0; x < x1; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 642);
    ctx.lineTo(x + 3, 724);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(196,192,180,0.15)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x0, 640);
  for (let x = x0; x < x1; x += 18) ctx.lineTo(x, 634 + Math.sin(x * 0.01 + 1) * 8);
  ctx.stroke();
  ctx.restore();
}

/* ---------------------------------------------------------------- mount ---- */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();
  PHOTO = null;
  if (coverImg) {
    try {
      PHOTO = coverImg;
    } catch {
      PHOTO = null;
    }
  }

  const root = document.createElement("div");
  root.className = "lk-world";
  const cv = document.createElement("canvas");
  cv.className = "lk-cv";

  /* ---- masthead */
  const mast = document.createElement("div");
  mast.className = "lk-mast";
  mast.innerHTML = `
    <div class="who">david kauffman</div>
    <div class="what">Songs from <i>Suicide Bridge</i></div>
    <div class="rule"></div>`;

  /* ---- the songbook card */
  const card = document.createElement("div");
  card.className = "lk-card";
  const mins = Math.floor((track.duration || 200) / 60);
  const secs = String(Math.round((track.duration || 200) % 60)).padStart(2, "0");
  card.innerHTML = `
    <div class="lk-pin"></div>
    <div class="lk-head"><span class="lk-imp">david kauffman</span><span class="lk-lp">los angeles</span></div>
    <div class="lk-album">Songs from Suicide Bridge</div>
    <div class="lk-hr dbl"></div>
    <div class="lk-title"><div class="lk-no"></div><div class="lk-ttl"></div></div>
    <div class="lk-meta"></div>
    <div class="lk-hr"></div>
    <div class="lk-sheet"></div>
    <div class="lk-foot"><span>private press · 1974</span><a href="${controls.ytUrl(track, song)}" target="_blank" rel="noopener">hear it ↗</a></div>`;
  const sheet = card.querySelector(".lk-sheet");
  card.querySelector(".lk-no").textContent = String(song.rank).padStart(2, "0");
  card.querySelector(".lk-ttl").textContent = song.title;
  card.querySelector(".lk-meta").innerHTML =
    `<span>${mins}:${secs}</span><span>${song.scrobbles}× played</span><span>rank ${String(song.rank).padStart(2, "0")}</span>`;

  /* ---- dock */
  const dock = document.createElement("div");
  dock.className = "lk-dock";
  dock.innerHTML = `
    <button type="button" data-act="close">← wall</button>
    <button type="button" data-act="prev">◀◀</button>
    <button type="button" class="pl" data-act="play">pause</button>
    <button type="button" data-act="next">▶▶</button>
    <div class="lk-seek" data-role="seek"><i></i><b></b><s></s></div>
    <span class="lk-time">0:00 / 0:00</span>
    <button type="button" data-act="clock">audio: yt</button>`;
  const hint = document.createElement("div");
  hint.className = "lk-hint";
  hint.textContent = "drag to walk the bridge · hover a lamp · wheel to pull focus";

  root.append(cv, mast, card, dock, hint);
  world.appendChild(root);

  const playBtn = dock.querySelector('[data-act="play"]');
  const clockBtn = dock.querySelector('[data-act="clock"]');
  const timeEl = dock.querySelector(".lk-time");
  const seekEl = dock.querySelector('[data-role="seek"]');
  const seekFill = seekEl.querySelector("b");
  const seekKnob = seekEl.querySelector("s");
  dock.querySelector('[data-act="close"]').addEventListener("click", () => controls.close());
  dock.querySelector('[data-act="prev"]').addEventListener("click", () => controls.prev());
  dock.querySelector('[data-act="next"]').addEventListener("click", () => controls.next());
  playBtn.addEventListener("click", () => {
    playBtn.textContent = controls.togglePlay() ? "pause" : "play";
  });
  clockBtn.addEventListener("click", () => {
    clockBtn.textContent = controls.toggleClockSource() ? "audio: yt" : "audio: visual";
  });
  scope.add(bindSeek(seekEl, controls));

  /* ------------------------------------------------------------- cue list */
  const cues = (() => {
    const src = track.lyricsMode === "synced" ? track.lyrics || [] : [];
    const out = [];
    for (const c of src) {
      const text = (c.text || "").trim();
      if (!text) {
        if (out.length && out[out.length - 1].text !== "") out.push({ t: c.t, text: "" });
        continue;
      }
      const prev = out[out.length - 1];
      if (prev && prev.text && Math.abs(prev.t - c.t) < 0.32 && prev.text === text) continue;
      out.push({ t: c.t, text });
    }
    if (out.length && out[0].t > 6) out.unshift({ t: 0.4, text: "" });
    return out;
  })();
  const plainLines = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];
  const timed = cues.length ? cues : plainLines.map((text) => ({ t: null, text }));

  const lineEls = [];
  const textEls = [];
  {
    let num = 0;
    for (const c of timed) {
      const d = document.createElement("div");
      d.className = "lk-line" + (c.text ? "" : " blank");
      const n = document.createElement("span");
      n.className = "n";
      if (c.text) n.textContent = String(++num);
      const t = document.createElement("span");
      t.className = "t";
      t.textContent = c.text;
      d.append(n, t);
      if (c.t !== null) d.addEventListener("click", () => controls.seek(Math.max(0, c.t)));
      else {
        const i = lineEls.length;
        d.addEventListener("click", () => controls.seek((i / Math.max(1, plainLines.length)) * (track.duration || 200)));
      }
      sheet.appendChild(d);
      lineEls.push(d);
      textEls.push(t);
    }
    if (!timed.length) {
      const d = document.createElement("div");
      d.className = "lk-line blank";
      sheet.appendChild(d);
      lineEls.push(d);
      textEls.push(document.createElement("span"));
    }
  }

  let activeIdx = -2;
  function recenter() {
    const act = lineEls[activeIdx];
    if (!act) return;
    sheet.scrollTop = Math.max(0, act.offsetTop - sheet.clientHeight * 0.32);
  }
  function setActive(idx) {
    if (idx === activeIdx) return;
    const prev = activeIdx;
    activeIdx = idx;
    if (prev >= 0 && prev < textEls.length && timed[prev]) textEls[prev].textContent = timed[prev].text;
    for (let i = 0; i < lineEls.length; i++) {
      lineEls[i].classList.toggle("is-now", i === idx);
      lineEls[i].classList.toggle("is-past", i < idx);
    }
    const cur = textEls[idx];
    if (cur && timed[idx] && timed[idx].text.length > 3) {
      const text = timed[idx].text;
      cur.textContent = "";
      const dc = document.createElement("i");
      dc.className = "dc";
      dc.textContent = text[0];
      cur.append(dc, document.createTextNode(text.slice(1)));
    }
    const act = lineEls[idx];
    if (act) sheet.scrollTop = Math.max(0, act.offsetTop - sheet.clientHeight * 0.32);
  }

  /* --------------------------------------------------------------- planes */
  const PLANES = [
    { key: "sky", depth: 0.06, pad: 24, blur: 3.2, paint: paintSky, fixed: true },
    { key: "river", depth: 0.2, pad: 44, blur: 2.2, paint: paintRiver },
    { key: "bridge", depth: 0.58, pad: 100, blur: 1.1, paint: paintBridge, hi: true },
    { key: "pole", depth: 1.05, pad: 156, blur: 2.4, paint: paintPole },
    { key: "ground", depth: 1.7, pad: 236, blur: 8, paint: paintGround },
  ];
  const planes = [];
  let width = w || 1280;
  let height = h || 720;
  let ratio = dpr || 1;
  let kx = 1;
  let ky = 1;

  function buildPlanes() {
    planes.length = 0;
    for (const p of PLANES) {
      const wD = 1280 + p.pad * 2;
      const dprS = Math.min(p.hi ? 2 : 1.4, Math.max(1, ratio));
      const sharp = document.createElement("canvas");
      sharp.width = Math.max(2, Math.round(wD * kx * dprS));
      sharp.height = Math.max(2, Math.round(720 * ky * dprS));
      const sx = sharp.getContext("2d");
      sx.setTransform(dprS * kx, 0, 0, dprS * ky, p.pad * kx * dprS, 0);
      try {
        p.paint(sx, -p.pad - 2, 1280 + p.pad + 2);
      } catch (err) {
        console.error("kauffman plane", p.key, err);
      }
      const soft = document.createElement("canvas");
      soft.width = Math.max(2, Math.round(sharp.width * 0.5));
      soft.height = Math.max(2, Math.round(sharp.height * 0.5));
      const fx = soft.getContext("2d");
      fx.filter = `blur(${Math.max(0.4, p.blur * ky * 0.5)}px)`;
      fx.drawImage(sharp, 0, 0, soft.width, soft.height);
      planes.push({ ...p, sharp, soft, wD });
    }
  }

  /* -------------------------------------------------------------- pointer */
  let dragOK = false;
  let camGoal = 0;
  let camX = 0;
  let camV = 0;
  let focus = 0.58;
  let focusGoal = 0.58;
  let hoverLamp = -1;
  let tNow = 0;

  const pointer = makePointer(root, {
    onDown: (st, e) => {
      dragOK = !(e.target && e.target.closest && e.target.closest(".lk-card, .lk-dock"));
      root.classList.add("dragging");
    },
    onMove: (st) => {
      if (st.down && dragOK) camGoal = clamp(camGoal + (st.vx / kx) * 0.92, -74, 74);
    },
    onUp: () => {
      root.classList.remove("dragging");
      dragOK = false;
    },
    onLeave: () => {
      dragOK = false;
      camGoal = 0;
      hoverLamp = -1;
      root.classList.remove("dragging");
    },
    onWheel: (st, e) => {
      if (e.target && e.target.closest && e.target.closest(".lk-card")) {
        st.wheel = 0;
        return;
      }
      focusGoal = clamp(focusGoal + (e.deltaY || 0) * 0.0011, -0.1, 1.25);
    },
  });
  scope.add(() => pointer.dispose());

  /* ----------------------------------------------------------------- draw */
  const tracker = makeBeatTracker(4);
  let vignette = null;
  let durCache = track.duration || 200;

  function layout() {
    kx = width / 1280;
    ky = height / 720;
    buildPlanes();
    vignette = null;
  }

  function durSafe() {
    const d = controls.duration?.();
    if (Number.isFinite(d) && d > 1) durCache = d;
    return durCache;
  }

  function activeCueIndex(t) {
    if (!cues.length) {
      if (!plainLines.length) return -1;
      return Math.min(plainLines.length - 1, Math.floor((t / Math.max(1, track.duration || 200)) * plainLines.length));
    }
    let idx = -1;
    for (let i = 0; i < cues.length; i++) {
      if (cues[i].t <= t + 0.12) idx = i;
      else break;
    }
    return idx;
  }

  function lampGlobe(i) {
    const L = LAMPS[i];
    const s = sOf(L.z);
    const h = LAMP_H * s;
    return { x: bx(L.z), y: by(H.parapet, s) - h * 0.955, r: Math.max(9, h * 0.075 + 8), s, h };
  }

  function drawFrame(dt, t, snd) {
    tNow = t;
    pointer.update(dt);

    // a walk, not a snap: damped spring
    camV += (camGoal - camX) * 46 * dt;
    camV *= Math.exp(-10.5 * dt);
    camX += camV * dt;
    focus += (focusGoal - focus) * clamp(dt * 6, 0, 1);

    const ctx = fitCanvas(cv, width, height, ratio);
    ctx.setTransform(ratio * kx, 0, 0, ratio * ky, 0, 0);
    ctx.clearRect(0, 0, 1280, 720);

    const pxD = pointer.state.x / kx;
    const pyD = pointer.state.y / ky;
    const lean = clamp(pyD / 720 - 0.5, -0.5, 0.5);

    for (const p of planes) {
      const dx = -p.pad + camX * p.depth;
      const dy = lean * 7 * p.depth;
      const sharpness = p.fixed ? 1 : clamp(1 - Math.abs(focus - p.depth) * 2.35, 0, 1);
      if (sharpness < 0.995) {
        ctx.globalAlpha = 1 - sharpness;
        ctx.drawImage(p.soft, dx, dy, p.wD, 720);
      }
      if (sharpness > 0.005) {
        ctx.globalAlpha = sharpness;
        ctx.drawImage(p.sharp, dx, dy, p.wD, 720);
      }
    }
    ctx.globalAlpha = 1;

    // the horizon breathes with the room
    const breath = 0.12 + snd.rms * 0.13;
    const hg = ctx.createRadialGradient(VX - 40 + camX * 0.2, VY + 8, 20, VX - 40 + camX * 0.2, VY + 10, 540);
    hg.addColorStop(0, `rgba(228,224,211,${breath})`);
    hg.addColorStop(0.5, `rgba(180,176,165,${breath * 0.26})`);
    hg.addColorStop(1, "rgba(150,146,136,0)");
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, 1280, 720);

    // water: a few live glints, pushed by the top of the spectrum
    ctx.save();
    for (let i = 0; i < 44; i++) {
      const y = VY + 18 + Math.pow(seeded(i * 7.7), 1.5) * (700 - VY);
      const len = 20 + seeded(i * 5.3) * 90 * (1 - (y - VY) / 700);
      const x = ((seeded(i * 9.9) * 1600 + t * (6 + snd.high * 26) + camX * 0.2) % 1500) - 120;
      ctx.globalAlpha = (0.05 + snd.high * 0.2) * (0.4 + seeded(i * 2.2));
      ctx.fillStyle = "#e9e5d7";
      ctx.fillRect(x, y, len * (0.5 + snd.high), 1.1);
    }
    ctx.restore();

    // lamps: the glass lifts under the cursor
    const bridgeDX = camX * 0.58;
    let hoveredNow = -1;
    for (let i = 0; i < LAMPS.length; i++) {
      const g = lampGlobe(i);
      if (g.s < 0.03) continue;
      const x = g.x + bridgeDX;
      const y = g.y;
      if (pointer.state.inside && Math.hypot(pxD - x, pyD - y) < g.r + 10) hoveredNow = i;
      const lift = i === hoverLamp ? 1 : 0;
      const rail = 0.08 + 0.42 * Math.pow(Math.max(0, Math.sin(tNow * 0.21 + seeded(i * 4.1) * 6.28)), 8);
      const radius = Math.max(11, 46 * g.s + 12) + lift * (22 + 34 * g.s);
      const alpha = (0.1 + snd.rms * 0.16 + rail * 0.32) * (0.42 + Math.min(1, g.s * 1.6));
      const gg = ctx.createRadialGradient(x, y, 0.5, x, y, radius);
      gg.addColorStop(0, `rgba(248,243,229,${alpha + lift * 0.26})`);
      gg.addColorStop(0.34, `rgba(224,218,200,${alpha * 0.4})`);
      gg.addColorStop(1, "rgba(210,204,188,0)");
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 6.283);
      ctx.fill();
      if (g.s > 0.1) {
        ctx.globalAlpha = 0.42 + lift * 0.45;
        ctx.fillStyle = "#f6f1e4";
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.9, 3.4 * g.s + 1.4), 0, 6.283);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    hoverLamp = hoveredNow;

    // engraved place-name on the iron
    if (hoverLamp >= 0) {
      const g = lampGlobe(hoverLamp);
      const x = Math.round(g.x + bridgeDX);
      const y = Math.round(by(H.parapet, g.s) + 16 + 30 * g.s);
      ctx.save();
      ctx.font = '7.4px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(236,232,219,0.66)";
      ctx.globalAlpha = clamp((g.s - 0.03) * 7, 0, 1);
      let tx = x + 14;
      for (const ch of LAMPS[hoverLamp].n.toUpperCase()) {
        ctx.fillText(ch, tx, y);
        tx += ctx.measureText(ch).width + 2;
      }
      ctx.globalAlpha *= 0.45;
      ctx.fillRect(x + 14, y + 4, tx - x - 14, 0.7);
      ctx.restore();
    }

    if (!vignette) {
      const g = ctx.createRadialGradient(640, 372, 190, 600, 360, 900);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.62, "rgba(0,0,0,0.22)");
      g.addColorStop(1, "rgba(0,0,0,0.82)");
      vignette = g;
    }
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, 1280, 720);
    drawGrain(ctx, 1280, 720, t, 0.05 + snd.rms * 0.02, 150);

    // chrome
    setActive(activeCueIndex(t));
    const dur = durSafe();
    const pct = dur > 0 ? clamp(t / dur, 0, 1) : 0;
    seekFill.style.width = `${(pct * 100).toFixed(2)}%`;
    seekKnob.style.left = `${(pct * 100).toFixed(2)}%`;
    timeEl.textContent = `${fmtTime(t)} / ${fmtTime(dur)}`;
    const playing = controls.isPlaying?.() !== false;
    if (playBtn.textContent !== (playing ? "pause" : "play")) playBtn.textContent = playing ? "pause" : "play";
  }

  /* --------------------------------------------------------------- startup */
  layout();
  setActive(activeCueIndex(0));
  scope.add(() => {
    root.remove();
  });

  return {
    onClockStatus(label, isYt) {
      clockBtn.textContent = isYt ? "audio: yt" : "audio: visual";
    },
    resize(nw, nh, ndpr) {
      width = Math.max(1, nw);
      height = Math.max(1, nh);
      ratio = ndpr || ratio;
      layout();
      recenter();
    },
    draw(dt, t, snd, dur) {
      try {
        drawFrame(dt, t, snd || { rms: 0, low: 0, mid: 0, high: 0, kick: 0, rawKick: 0, beatPhase: 0, beatPulse: 0, beatIndex: 0, bpm: track.bpm || 86 });
      } catch (err) {
        console.error("kauffman frame", err);
      }
      void dur;
      void tracker;
    },
    dispose() {
      scope.dispose();
      planes.length = 0;
    },
  };
}
