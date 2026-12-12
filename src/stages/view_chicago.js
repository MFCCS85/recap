// Album World — Chicago (Music from the Miramax Motion Picture)
// ranks: #48 "Nowadays (Roxie)" (Renée Zellweger) · #84 "We Both Reached for the Gun"
//        (Christine Baranski)
//
// Concept: THE MARQUEE. A vaudeville stage seen from the house: a heavy oxblood
// velvet curtain, a brass proscenium, a row of footlights, and over the stage a
// bulb-lit marquee that carries the lyric line in glowing cream type. Behind the
// performers the sleeve's concentric neon arcs burn red→ember→gold. A cream
// playbill pinned over the curtain lists the whole programme (click a line to seek).
//
// Palette taken from the sleeves (048/084): pure black stage, oxblood velvet,
// brass, cream sign-face, crimson→gold neon. No flat red rectangles: the curtain
// is drawn as gathered folds with real sheen, hem shadow and fabric sway.
//
// Interaction: drag horizontally to pull the curtain open/shut (it settles with
// weight); hovering anywhere sets the marquee bulbs chasing and the footlights
// running; click snaps the sign and drops a spotlight on the current line.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import { injectStyle, makeScope, makePointer, fitCanvas, drawGrain } from "./album_kit.js";

const STYLE_ID = "style-view-chicago";

const VOID = "#050203";
const BACK = "#150406";
const OXBLOOD = "#3A060B";
const VELVET = "#5E0A10";
const VAMP = "#8E1418";
const VELVET_HI = "#B72E22";
const SHEEN = "#DE5C3C";
const CRIMSON = "#C4161F";
const EMBER = "#E8502A";
const FLAME = "#F07A32";
const GOLD = "#E8A33C";
const BRASS = "#B08640";
const BRASS_HI = "#EFD08E";
const BRASS_DK = "#4A3018";
const CREAM = "#F6E7C2";
const WARM = "#FFEFD2";
const INK = "#2A070A";

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .chi-world { position:absolute; inset:0; overflow:hidden; background:${VOID};
      font-family:"Bodoni Moda", Georgia, serif; color:${CREAM};
      user-select:none; -webkit-user-select:none; cursor:grab; }
    .chi-world.dragging { cursor:grabbing; }
    .chi-cv { position:absolute; inset:0; width:100%; height:100%; display:block; }
    .chi-scene { z-index:1; }
    .chi-over { z-index:2; pointer-events:none; }

    /* ---------- the marquee sign: bulbs are canvas, the words are live type ---------- */
    .chi-mq { position:absolute; z-index:3; display:flex; flex-direction:column;
      align-items:center; justify-content:center; text-align:center; pointer-events:none;
      padding:0 3.2% 2px; box-sizing:border-box; }
    .chi-mq-head { font-family:"Bebas Neue", "Oswald", sans-serif; font-size:12px;
      letter-spacing:.34em; color:rgba(239,208,142,.72); text-transform:uppercase;
      display:flex; align-items:center; gap:10px; white-space:nowrap;
      margin-bottom:2px; transition:color .3s ease; }
    .chi-mq-head i { font-style:normal; color:rgba(232,163,60,.5); }
    .chi-mq-head b { color:${GOLD}; font-weight:400; }
    .chi-mq-line { font-family:"Bebas Neue", "Oswald", sans-serif; font-weight:400;
      letter-spacing:.035em; line-height:.94; text-transform:none; color:#FFF3D6;
      text-shadow:0 0 3px rgba(255,246,225,.95), 0 0 12px rgba(255,196,110,.85),
        0 0 26px rgba(240,122,50,.62), 0 0 52px rgba(200,40,26,.4);
      white-space:nowrap; transition:opacity .18s ease; }
    .chi-mq-line.dim { opacity:.38; text-shadow:0 0 8px rgba(255,180,90,.35); }
    .chi-mq.flash .chi-mq-line { color:#FFFDF2;
      text-shadow:0 0 4px #fff, 0 0 18px rgba(255,214,140,.95), 0 0 40px rgba(240,120,40,.8),
        0 0 80px rgba(200,42,24,.5); }
    .chi-mq.flash .chi-mq-head { color:${WARM}; }

    /* ---------- playbill pinned over the curtain ---------- */
    .chi-bill { position:absolute; z-index:4; box-sizing:border-box; padding:13px 15px 11px;
      background:
        radial-gradient(120% 80% at 22% 0%, #FBF0D6 0%, #F2E1BC 46%, #E4CFA4 100%),
        #F2E1BC;
      box-shadow:0 22px 38px -18px rgba(0,0,0,.9), 0 3px 0 rgba(0,0,0,.4),
        inset 0 0 0 1px rgba(90,60,22,.28), inset 0 0 46px rgba(122,86,36,.16);
      color:${INK}; transform-origin:50% 0%; }
    .chi-bill::before { content:""; position:absolute; inset:5px; pointer-events:none;
      border:1px solid rgba(58,6,11,.36); }
    .chi-bill::after { content:""; position:absolute; inset:0; pointer-events:none;
      background-image:radial-gradient(rgba(74,48,24,.16) 1px, transparent 1.4px);
      background-size:4px 4px; opacity:.5; mix-blend-mode:multiply; }
    .chi-bill .pin { position:absolute; width:9px; height:9px; border-radius:50%;
      background:radial-gradient(circle at 34% 30%, #FFF0C0, ${BRASS} 52%, #2E1C08 100%);
      box-shadow:0 1px 2px rgba(0,0,0,.6); }
    .chi-bill .pin.a { left:14px; top:9px; }
    .chi-bill .pin.b { right:14px; top:9px; }
    .chi-bill .hd { font-family:"Bebas Neue", sans-serif; font-size:9px; letter-spacing:.42em;
      color:#7A2018; text-align:center; }
    .chi-bill .ttl { font-family:"Bodoni Moda", serif; font-weight:900; font-size:30px;
      line-height:.9; letter-spacing:.01em; text-align:center; margin:3px 0 1px;
      color:#2A070A; }
    .chi-bill .sub { font-family:"Bodoni Moda", serif; font-size:6.5px; letter-spacing:.2em;
      text-transform:uppercase; text-align:center; color:#8A4A22; line-height:1.4; }
    .chi-bill .rule { height:2px; margin:7px 0 6px;
      background:linear-gradient(90deg, transparent, rgba(42,7,10,.55) 12%, rgba(42,7,10,.55) 88%, transparent); }
    .chi-bill .now { font-family:"Bebas Neue", sans-serif; font-size:8px; letter-spacing:.3em;
      color:#9A3A1C; }
    .chi-bill .song { font-family:"Bodoni Moda", serif; font-style:italic; font-weight:700;
      font-size:15px; line-height:1.06; margin:1px 0 2px; color:#2A070A; }
    .chi-bill .by { font-family:"Bodoni Moda", serif; font-size:9.5px; letter-spacing:.06em;
      color:#5E2A14; }
    .chi-bill .meta { font-family:"JetBrains Mono", monospace; font-size:7.5px; line-height:1.7;
      letter-spacing:.06em; color:#6E3A1E; margin-top:4px; text-transform:uppercase;
      border-top:1px dotted rgba(42,7,10,.34); padding-top:4px; }
    .chi-bill .lst { position:relative; margin-top:6px; overflow:auto; scrollbar-width:none;
      border-top:1px solid rgba(42,7,10,.32); padding-top:4px; }
    .chi-bill .lst::-webkit-scrollbar { display:none; }
    .chi-bill .ln { font-family:"Bodoni Moda", serif; font-size:9.5px; line-height:1.32;
      color:rgba(42,7,10,.48); padding:1px 0 1px 11px; position:relative; cursor:pointer;
      transition:color .15s ease; }
    .chi-bill .ln::before { content:""; position:absolute; left:2px; top:7px; width:4px; height:4px;
      border-radius:50%; background:rgba(42,7,10,.22); }
    .chi-bill .ln:hover { color:#2A070A; }
    .chi-bill .ln.now { color:#7A0E10; font-weight:700; }
    .chi-bill .ln.now::before { background:${CRIMSON}; box-shadow:0 0 5px rgba(196,22,31,.6); }
    .chi-bill .ln.past { color:rgba(42,7,10,.66); }
    .chi-bill .ln.spot { background:radial-gradient(60% 130% at 50% 50%, rgba(255,206,120,.75), rgba(255,206,120,0) 72%);
      border-radius:20px; }
    .chi-bill .foot { font-family:"Bodoni Moda", serif; font-size:6.5px; letter-spacing:.22em;
      text-transform:uppercase; text-align:center; color:#8A4A22; margin-top:6px;
      border-top:1px solid rgba(42,7,10,.28); padding-top:4px; }

    /* ---------- hint + dock ---------- */
    .chi-hint { position:absolute; z-index:9; right:18px; pointer-events:none;
      font-family:"JetBrains Mono", monospace; font-size:8.5px; letter-spacing:.16em;
      text-transform:uppercase; color:rgba(239,208,142,.42); text-align:right; line-height:1.6; }
    .chi-dock { position:absolute; z-index:20; left:0; right:0; bottom:0; display:flex;
      align-items:center; gap:13px; padding:0 18px; box-sizing:border-box;
      background:linear-gradient(180deg, rgba(26,4,8,.94), rgba(8,1,3,.98));
      border-top:1px solid rgba(176,134,64,.45);
      box-shadow:0 -14px 30px rgba(0,0,0,.55), inset 0 1px 0 rgba(239,208,142,.16);
      font-family:"Bebas Neue", sans-serif; letter-spacing:.18em; font-size:11px;
      color:rgba(246,231,194,.72); }
    .chi-dock button { appearance:none; border:none; background:transparent; cursor:pointer;
      font:inherit; letter-spacing:inherit; color:rgba(246,231,194,.8); padding:2px 4px;
      text-transform:lowercase; }
    .chi-dock button:hover { color:${WARM}; }
    .chi-dock button.pl { border:1px solid rgba(176,134,64,.6); padding:3px 11px 2px;
      color:${CREAM}; }
    .chi-dock .rail { position:relative; height:3px; background:rgba(246,231,194,.16);
      cursor:pointer; flex:1; }
    .chi-dock .rail .fill { position:absolute; inset:0 auto 0 0; width:0%;
      background:linear-gradient(90deg, ${CRIMSON}, ${FLAME} 60%, ${GOLD}); }
    .chi-dock .rail .knob { position:absolute; top:50%; left:0%; width:8px; height:8px;
      border-radius:50%; background:${WARM}; transform:translate(-50%,-50%);
      box-shadow:0 0 8px rgba(255,180,90,.9); }
    .chi-dock .tm { font-family:"JetBrains Mono", monospace; font-size:9.5px; letter-spacing:.06em;
      color:rgba(246,231,194,.55); font-variant-numeric:tabular-nums; }
    .chi-dock .vol { -webkit-appearance:none; appearance:none; width:62px; height:3px;
      background:rgba(246,231,194,.22); border-radius:99px; accent-color:${GOLD}; }
    .chi-dock .spark { position:absolute; left:0; right:0; bottom:100%; height:16px; opacity:.5;
      pointer-events:none; }
    @media (max-width: 900px) {
      .chi-bill .lst { display:none; }
      .chi-hint { display:none; }
    }
  `
  );
}

/* ------------------------------------------------------------------ helpers */

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

// Bulb sprites: a warm tungsten bead with a soft bloom. Cached so a chase of
// ~150 bulbs costs 150 drawImage calls, never 150 gradients.
function bulbSprite(size, core, mid, halo) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const r = size / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, core);
  grd.addColorStop(0.16, mid);
  grd.addColorStop(0.4, halo);
  grd.addColorStop(1, "rgba(255,150,60,0)");
  g.fillStyle = grd;
  g.beginPath();
  g.arc(r, r, r, 0, Math.PI * 2);
  g.fill();
  return c;
}

/* -------------------------------------------------------------- performers */

// A chorus girl / a press agent, cut in near-black against the neon. Local units:
// figure is 100 tall, origin at the feet, negative y is up.
function drawLady(ctx, x, footY, scale, o) {
  const s = scale;
  const sway = o.sway || 0;
  const bob = o.bob || 0;
  ctx.save();
  ctx.translate(x, footY - bob);
  ctx.scale(s * (o.flip || 1), s);
  ctx.rotate(sway * 0.012);

  const ink = o.ink || "#0B0406";
  const rim = o.rim || "rgba(240,122,50,.5)";
  const fringe = o.fringe || 0;

  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineCap = "round";

  // legs: two tapered strokes, one hip cocked, heels
  const legs = (dx, lean) => {
    ctx.save();
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(dx * 3.4, -26);
    ctx.quadraticCurveTo(dx * 6.2 + lean, -13, dx * 4.4, -1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dx * 4.4, -1.4);
    ctx.lineTo(dx * 5.4, 0.6);
    ctx.lineTo(dx * 2.2, 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  legs(-1, lean1(o));
  legs(1, lean2(o));

  // fringe skirt: a fan of fine vertical strands over the hips
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-7.6, -50);
  ctx.quadraticCurveTo(-10.5, -42, -12.4, -31.5);
  ctx.lineTo(12.4, -31.5);
  ctx.quadraticCurveTo(10.5, -42, 7.6, -50);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 0.55;
  for (let i = 0; i < 20; i++) {
    const u = i / 19;
    const sx = -11.4 + u * 22.8;
    const drift = Math.sin(o.phase * 2.1 + i * 0.5) * (0.7 + fringe * 1.6);
    ctx.beginPath();
    ctx.moveTo(sx * 0.72, -46);
    ctx.quadraticCurveTo(sx * 0.95 + drift, -39, sx + drift, -31.5 + Math.sin(i * 1.7) * 0.7);
    ctx.stroke();
  }
  ctx.restore();

  // bodice
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(-6.6, -74);
  ctx.quadraticCurveTo(-8.4, -63, -7.2, -52);
  ctx.lineTo(7.2, -52);
  ctx.quadraticCurveTo(8.4, -63, 6.6, -74);
  ctx.quadraticCurveTo(0, -78, -6.6, -74);
  ctx.closePath();
  ctx.fill();

  // arms: one akimbo on the hip, one hanging
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-6.2, -72.5);
  ctx.quadraticCurveTo(-11.4, -67, -10.2 + Math.sin(o.phase) * 0.8, -55);
  ctx.quadraticCurveTo(-8.6, -49.5, -7.4, -50.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6.2, -72.5);
  ctx.quadraticCurveTo(12.4, -66, 11.2, -57.5);
  ctx.quadraticCurveTo(10.4, -52, 8.2, -51.5);
  ctx.stroke();

  // head + bobbed hair
  ctx.beginPath();
  ctx.arc(0, -82.4, 5.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-5.6, -85);
  ctx.quadraticCurveTo(-7.6, -80, -5.4, -76.6);
  ctx.quadraticCurveTo(0, -79.6, 5.4, -76.6);
  ctx.quadraticCurveTo(7.6, -80, 5.6, -85);
  ctx.quadraticCurveTo(0, -90.4, -5.6, -85);
  ctx.closePath();
  ctx.fill();
  // neck
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -76.6);
  ctx.lineTo(0, -73.6);
  ctx.stroke();

  if (o.band) {
    // the beaded headband of the cover: one bright hair-line
    ctx.strokeStyle = rim;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-5.2, -84.6);
    ctx.quadraticCurveTo(0, -87.2, 5.2, -84.6);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // rim light down the lit side
  ctx.strokeStyle = rim;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-6.6, -74.2);
  ctx.quadraticCurveTo(-8.4, -63, -7.2, -52);
  ctx.quadraticCurveTo(-10.6, -42, -12.4, -31.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-1.6, -82.9, 4.7, Math.PI * 1.06, Math.PI * 1.62);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}
function lean1(o) {
  return Math.sin(o.phase * 0.9) * 0.9;
}
function lean2(o) {
  return Math.sin(o.phase * 0.9 + 2.1) * 0.9;
}

function drawMan(ctx, x, footY, scale, o) {
  const s = scale;
  const bob = o.bob || 0;
  ctx.save();
  ctx.translate(x, footY - bob);
  ctx.scale(s, s);
  ctx.rotate((o.sway || 0) * 0.008);

  const ink = o.ink || "#0B0406";
  const rim = o.rim || "rgba(232,80,42,.46)";
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineCap = "round";

  // trousers
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-2.6, -44);
  ctx.lineTo(-3.6, -1.4);
  ctx.moveTo(2.6, -44);
  ctx.lineTo(3.6, -1.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-5.4, -0.6);
  ctx.lineTo(-1.4, -1.6);
  ctx.lineTo(-1.2, 0.6);
  ctx.lineTo(-6.6, 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(5.4, -0.6);
  ctx.lineTo(1.4, -1.6);
  ctx.lineTo(1.2, 0.6);
  ctx.lineTo(6.6, 0.6);
  ctx.closePath();
  ctx.fill();

  // jacket: shoulders, waist, flared skirt of the coat
  ctx.beginPath();
  ctx.moveTo(-9.4, -76);
  ctx.quadraticCurveTo(-10.4, -58, -8.6, -44);
  ctx.lineTo(-7.4, -38);
  ctx.lineTo(7.4, -38);
  ctx.lineTo(8.6, -44);
  ctx.quadraticCurveTo(10.4, -58, 9.4, -76);
  ctx.quadraticCurveTo(0, -80, -9.4, -76);
  ctx.closePath();
  ctx.fill();

  // arms; one hand in the pocket
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, -74);
  ctx.quadraticCurveTo(-12.6, -64, -11.4, -54);
  ctx.quadraticCurveTo(-10.4, -48, -8.4, -47);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(9, -74);
  ctx.quadraticCurveTo(11.8, -63, 9.6, -52);
  ctx.quadraticCurveTo(8.6, -47, 7.4, -46);
  ctx.stroke();

  // shirt V + tie in the rim ink so the chest is not one black slab
  ctx.save();
  ctx.fillStyle = "rgba(232,80,42,.16)";
  ctx.beginPath();
  ctx.moveTo(-3.6, -77);
  ctx.lineTo(0, -66);
  ctx.lineTo(3.6, -77);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(240,122,50,.3)";
  ctx.beginPath();
  ctx.moveTo(-1, -75.4);
  ctx.lineTo(1, -75.4);
  ctx.lineTo(1.7, -61);
  ctx.lineTo(0, -58.6);
  ctx.lineTo(-1.7, -61);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // head + slicked hair
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(0, -85.4, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-5.4, -88.6);
  ctx.quadraticCurveTo(-3.4, -93.2, 2.4, -91.4);
  ctx.quadraticCurveTo(6.6, -90, 5.6, -86.4);
  ctx.quadraticCurveTo(2.4, -88.6, -5.4, -88.6);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -80.4);
  ctx.lineTo(0, -76.6);
  ctx.stroke();

  // rim
  ctx.strokeStyle = rim;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-9.4, -76.2);
  ctx.quadraticCurveTo(-10.4, -58, -8.6, -44);
  ctx.lineTo(-7.4, -38);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-1.4, -86, 5, Math.PI * 1.08, Math.PI * 1.6);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

/* ---------------------------------------------------------------- the world */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "chi-world";

  const scene = document.createElement("canvas");
  scene.className = "chi-cv chi-scene";
  const over = document.createElement("canvas");
  over.className = "chi-cv chi-over";

  const mq = document.createElement("div");
  mq.className = "chi-mq";
  const mqHead = document.createElement("div");
  mqHead.className = "chi-mq-head";
  const mqLine = document.createElement("div");
  mqLine.className = "chi-mq-line";
  mq.append(mqHead, mqLine);

  const bill = document.createElement("div");
  bill.className = "chi-bill";
  const ytHref = controls.ytUrl(track, song);
  bill.innerHTML = `
    <span class="pin a"></span><span class="pin b"></span>
    <div class="hd">playbill</div>
    <div class="ttl">Chicago</div>
    <div class="sub">music from the miramax motion picture</div>
    <div class="rule"></div>
    <div class="now">now appearing</div>
    <div class="song"></div>
    <div class="by"></div>
    <div class="meta"></div>
    <div class="lst"></div>
    <div class="foot">orchestra stalls · chicago, ill.</div>
  `;
  bill.querySelector(".song").textContent = song.title;
  bill.querySelector(".by").textContent = song.artist;
  bill.querySelector(".meta").innerHTML =
    `no. ${String(song.rank).padStart(2, "0")} &nbsp;·&nbsp; ${song.scrobbles}× played<br>` +
    `${track.bpm || 92} bpm &nbsp;·&nbsp; ${Math.floor((track.duration || 200) / 60)}:${String(
      Math.round((track.duration || 200) % 60)
    ).padStart(2, "0")} &nbsp;·&nbsp; <a href="${ytHref}" target="_blank" rel="noopener" style="color:#8A2A12">reel ↗</a>`;

  const hint = document.createElement("div");
  hint.className = "chi-hint";
  hint.textContent = "drag the curtain · click for a spot";

  const dock = document.createElement("div");
  dock.className = "chi-dock";
  dock.innerHTML = `
    <button type="button" data-act="close">← house</button>
    <button type="button" data-act="prev">◀</button>
    <button type="button" class="pl" data-act="play">pause</button>
    <button type="button" data-act="next">▶</button>
    <span class="tm" data-role="time">0:00 / 0:00</span>
    <div class="rail" data-role="rail"><div class="fill" data-role="fill"></div><div class="knob" data-role="knob"></div></div>
    <span data-role="legend" style="font-size:8.5px;letter-spacing:.22em;color:rgba(239,208,142,.4)">one · two · three</span>
    <button type="button" data-act="clock">audio: yt</button>
    <input class="vol" type="range" data-role="vol" min="0" max="100" value="${controls.getVolume?.() ?? 80}">
  `;

  root.append(scene, over, mq, bill, hint, dock);
  world.appendChild(root);

  const sctx = scene.getContext("2d");
  const octx = over.getContext("2d");
  let width = w;
  let height = h;
  let ratio = dpr;
  let L = null;

  const litBulb = bulbSprite(40, "rgba(255,255,248,1)", "rgba(255,226,160,.95)", "rgba(255,168,74,.55)");
  const dimBulb = bulbSprite(26, "rgba(255,196,120,.5)", "rgba(150,72,24,.4)", "rgba(120,40,12,.16)");
  const footBulb = bulbSprite(56, "rgba(255,252,236,1)", "rgba(255,214,140,.9)", "rgba(255,140,54,.5)");

  /* --------------------------------------------------------------- lyrics */
  const cues = (() => {
    const src = track.lyricsMode === "synced" ? track.lyrics || [] : [];
    const out = [];
    for (const c of src) {
      const text = (c.text || "").trim();
      if (!text) {
        if (out.length) out.push({ t: c.t, text: "" });
        continue;
      }
      if (out.length && Math.abs(out[out.length - 1].t - c.t) < 0.3) continue;
      out.push({ t: c.t, text });
    }
    if (!out.length) return [];
    if (out[0].t > 5) out.unshift({ t: 0.4, text: "" });
    return out;
  })();
  const plain = track.lyricsMode === "plain" ? (track.plainLyrics || []).filter(Boolean) : [];
  const dur = track.duration || controls.duration?.() || 200;

  const listEl = bill.querySelector(".lst");
  const lineEls = [];
  if (cues.length) {
    cues.forEach((c) => {
      const d = document.createElement("div");
      d.className = "ln";
      d.textContent = c.text || "♪";
      if (c.t !== undefined) d.addEventListener("click", () => controls.seek(c.t));
      listEl.appendChild(d);
      lineEls.push(d);
    });
  } else {
    plain.forEach((text, i) => {
      const d = document.createElement("div");
      d.className = "ln";
      d.textContent = text;
      d.addEventListener("click", () => controls.seek((i / plain.length) * dur));
      listEl.appendChild(d);
      lineEls.push(d);
    });
  }

  const indexAt = (t) => {
    if (cues.length) {
      let idx = -1;
      for (let i = 0; i < cues.length; i++) {
        if (cues[i].t <= t + 0.12) idx = i;
        else break;
      }
      return idx;
    }
    if (plain.length) return Math.min(plain.length - 1, Math.floor((t / Math.max(1, dur)) * plain.length));
    return -1;
  };
  const textAt = (idx) => (idx >= 0 ? (cues.length ? cues[idx].text : plain[idx]) || "" : "");

  /* --------------------------------------------------------------- layout */
  const probe = document.createElement("canvas").getContext("2d");

  function computeLayout() {
    const s = clamp(Math.min(width / 1280, height / 720), 0.58, 1.8);
    const archX0 = Math.round(width * 0.05);
    const archX1 = Math.round(width * 0.95);
    const mqW = Math.min(width * 0.75, 1020 * s);
    const mqH = Math.round(122 * s);
    const mqX = Math.round((width - mqW) / 2);
    const mqY = Math.round(14 * s);
    const valY = mqY + mqH + Math.round(4 * s);
    const opTop = valY + Math.round(30 * s);
    const pitY = Math.round(height - 56 * s);
    const footY = pitY - Math.round(9 * s);
    const floorY = footY - Math.round(52 * s);
    const billW = Math.round(240 * s);
    const billX = Math.round(22 * s);
    const billY = opTop + Math.round(16 * s);
    const billH = Math.max(
      170,
      Math.min(Math.round(394 * s), Math.round(floorY - billY + 44 * s))
    );
    return {
      s,
      archX0,
      archX1,
      mqW,
      mqH,
      mqX,
      mqY,
      valY,
      opTop,
      pitY,
      footY,
      floorY,
      billW,
      billX,
      billY,
      billH,
      hemY: floorY + Math.round(10 * s),
      cx: (archX0 + archX1) / 2,
      half: (archX1 - archX0) / 2,
    };
  }

  function applyLayout() {
    L = computeLayout();
    mq.style.left = `${L.mqX}px`;
    mq.style.top = `${L.mqY}px`;
    mq.style.width = `${L.mqW}px`;
    mq.style.height = `${L.mqH}px`;
    bill.style.left = `${L.billX}px`;
    bill.style.top = `${L.billY}px`;
    bill.style.width = `${L.billW}px`;
    bill.style.height = `${L.billH}px`;
    bill.style.transform = `rotate(${-1.15}deg)`;
    const listH = Math.max(0, L.billH - 176 * L.s);
    listEl.style.height = `${listH}px`;
    dock.style.height = `${Math.round(56 * L.s)}px`;
    dock.style.fontSize = `${Math.round(11 * L.s)}px`;
    hint.style.bottom = `${Math.round(64 * L.s)}px`;
    hint.style.fontSize = `${Math.max(7.5, 8.5 * L.s)}px`;
  }

  /* ------------------------------------------------------- curtain state */
  let open = 0.62; // 0 = shut, 1 = open — starts settled so frame one is complete
  let openGoal = 0.62;
  let openVel = 0;
  let dragSide = 0; // -1 left panel, +1 right panel, 0 not on the stage
  let lastX = 0;
  let spotAt = -99;
  let snapAt = -99;
  let hover = false;
  let stageHoverX = 0;

  const tracker = makeBeatTracker(4);

  const pointer = makePointer(root, {
    w,
    h,
    onDown: (st, e) => {
      const tgt = e.target;
      const inUI = tgt && tgt.closest && tgt.closest(".chi-bill, .chi-dock");
      dragSide = inUI ? 0 : st.x < width / 2 ? -1 : 1;
      lastX = st.x;
      if (dragSide) root.classList.add("dragging");
    },
    onMove: (st) => {
      stageHoverX = st.x;
      if (st.down && dragSide && L) {
        const dx = st.x - lastX;
        lastX = st.x;
        // grab the left panel and pull left, or the right panel and pull right:
        // either way the fabric parts. Pull the other way and it swings shut.
        const d = (dx * dragSide) / Math.max(80, L.half * 0.92);
        openGoal = clamp(openGoal + d, 0, 1);
        openVel = d * 26;
      }
    },
    onUp: (st, e, moved) => {
      root.classList.remove("dragging");
      if (dragSide && moved < 8) {
        snapAt = trackNow;
        spotAt = trackNow;
      }
      dragSide = 0;
    },
    onLeave: () => {
      hover = false;
      root.classList.remove("dragging");
      dragSide = 0;
    },
  });
  scope.add(() => pointer.dispose());
  // Any pointer inside the house makes the bulbs chase and the footlights run.
  const enter = () => {
    hover = true;
  };
  root.addEventListener("pointerenter", enter);
  root.addEventListener("pointermove", enter);
  scope.add(() => {
    root.removeEventListener("pointerenter", enter);
    root.removeEventListener("pointermove", enter);
  });

  /* ------------------------------------------------------------- transport */
  const playBtn = dock.querySelector('[data-act="play"]');
  const clockBtn = dock.querySelector('[data-act="clock"]');
  const timeEl = dock.querySelector('[data-role="time"]');
  const fillEl = dock.querySelector('[data-role="fill"]');
  const knobEl = dock.querySelector('[data-role="knob"]');
  const railEl = dock.querySelector('[data-role="rail"]');

  const bindSeek = (el) => {
    let down = false;
    const go = (cx) => {
      const r = el.getBoundingClientRect();
      controls.seek(clamp((cx - r.left) / Math.max(1, r.width), 0, 1) * (controls.duration?.() || dur));
    };
    el.addEventListener("pointerdown", (e) => {
      down = true;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      go(e.clientX);
    });
    el.addEventListener("pointermove", (e) => {
      if (down) go(e.clientX);
    });
    el.addEventListener("pointerup", () => {
      down = false;
    });
  };
  bindSeek(railEl);
  dock.querySelector('[data-act="close"]').addEventListener("click", () => controls.close());
  dock.querySelector('[data-act="prev"]').addEventListener("click", () => controls.prev());
  dock.querySelector('[data-act="next"]').addEventListener("click", () => controls.next());
  playBtn.addEventListener("click", () => {
    playBtn.textContent = controls.togglePlay() ? "pause" : "play";
  });
  clockBtn.addEventListener("click", () => {
    clockBtn.textContent = controls.toggleClockSource() ? "audio: yt" : "audio: visual";
  });
  dock.querySelector('[data-role="vol"]').addEventListener("input", (e) => controls.setVolume(Number(e.target.value)));

  /* --------------------------------------------------------------- drawing */
  let trackNow = 0;
  let lastIdx = -2;
  let lastText = null;

  function paintMarqueePlate(ctx, t, pulse, flash) {
    const { mqX: x, mqY: y, mqW: mw, mqH: mh } = L;
    // bloom behind the sign
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const gl = ctx.createRadialGradient(x + mw / 2, y + mh / 2, 10, x + mw / 2, y + mh / 2, mw * 0.62);
    gl.addColorStop(0, `rgba(255,148,58,${0.16 + pulse * 0.07})`);
    gl.addColorStop(0.5, `rgba(200,54,26,${0.07 + pulse * 0.03})`);
    gl.addColorStop(1, "rgba(120,12,10,0)");
    ctx.fillStyle = gl;
    ctx.fillRect(x - mw * 0.2, y - mh * 0.9, mw * 1.4, mh * 2.2);
    ctx.restore();

    const jig = flash > 0.02 ? Math.sin(flash * 40) * flash * 1.6 : 0;
    ctx.save();
    ctx.translate(0, jig);

    // brass frame
    const frame = ctx.createLinearGradient(0, y, 0, y + mh);
    frame.addColorStop(0, "#E4C084");
    frame.addColorStop(0.12, BRASS_HI);
    frame.addColorStop(0.34, BRASS);
    frame.addColorStop(0.62, "#7A5626");
    frame.addColorStop(0.86, BRASS);
    frame.addColorStop(1, "#F4DCA4");
    roundRectPath(ctx, x, y, mw, mh, 9);
    ctx.fillStyle = frame;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,238,196,.5)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // inner shadow then the sign face
    roundRectPath(ctx, x + 9, y + 9, mw - 18, mh - 18, 5);
    ctx.fillStyle = "#0E0407";
    ctx.fill();
    const face = ctx.createLinearGradient(0, y + 9, 0, y + mh - 9);
    face.addColorStop(0, "#1C070A");
    face.addColorStop(0.45, "#12050A");
    face.addColorStop(1, "#090204");
    roundRectPath(ctx, x + 12, y + 12, mw - 24, mh - 24, 4);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.strokeStyle = "rgba(232,163,60,.24)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // faint vertical seams of the sign face
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.strokeStyle = "#FFD79A";
    for (let sx = x + 30; sx < x + mw - 24; sx += 38) {
      ctx.beginPath();
      ctx.moveTo(sx, y + 13);
      ctx.lineTo(sx, y + mh - 13);
      ctx.stroke();
    }
    ctx.restore();

    // warm wash from below (the footlights bounce up into the face)
    const wash = ctx.createLinearGradient(0, y + mh, 0, y + mh * 0.4);
    wash.addColorStop(0, `rgba(232,80,42,${0.13 + pulse * 0.05})`);
    wash.addColorStop(1, "rgba(232,80,42,0)");
    roundRectPath(ctx, x + 12, y + 12, mw - 24, mh - 24, 4);
    ctx.fillStyle = wash;
    ctx.fill();

    // bulbs around the perimeter
    const step = 22 * L.s;
    const bx0 = x + 10;
    const bx1 = x + mw - 10;
    const by0 = y + 10;
    const by1 = y + mh - 10;
    const rate = hover ? 8.2 : 2.4;
    let bi = 0;
    const drawB = (px, py) => {
      const ph = bi * 0.63 - t * rate;
      const wave = Math.sin(ph) * 0.5 + 0.5;
      const lit = 0.22 + wave * 0.78 + flash * 0.7;
      const a = clamp(lit, 0, 1.6);
      bi++;
      const sz = (10 + a * 9) * L.s;
      ctx.globalAlpha = clamp(a * 0.9, 0.1, 1);
      ctx.drawImage(a > 0.55 ? litBulb : dimBulb, px - sz / 2, py - sz / 2, sz, sz);
    };
    for (let px = bx0; px <= bx1; px += step) drawB(px, by0);
    for (let py = by0 + step; py < by1; py += step) drawB(bx1, py);
    for (let px = bx1; px >= bx0; px -= step) drawB(px, by1);
    for (let py = by1 - step; py > by0; py -= step) drawB(bx0, py);

    // tiny ornamental bulbs under the header rule
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function paintBack(ctx, t, snd) {
    const { archX0, archX1, opTop, hemY, floorY, cx } = L;
    // room / house
    const room = ctx.createRadialGradient(width * 0.5, height * 0.42, height * 0.12, width * 0.5, height * 0.55, height * 1.05);
    room.addColorStop(0, "#160508");
    room.addColorStop(0.55, "#0B0204");
    room.addColorStop(1, "#040102");
    ctx.fillStyle = room;
    ctx.fillRect(0, 0, width, height);

    // the stage aperture: a deep maroon backdrop
    ctx.save();
    ctx.beginPath();
    ctx.rect(archX0, opTop, archX1 - archX0, hemY - opTop);
    ctx.clip();

    const wall = ctx.createLinearGradient(0, opTop, 0, floorY);
    wall.addColorStop(0, "#12040A");
    wall.addColorStop(0.5, "#2A0810");
    wall.addColorStop(1, "#0D0306");
    ctx.fillStyle = wall;
    ctx.fillRect(archX0, opTop, archX1 - archX0, hemY - opTop);

    // radiating backdrop fan (velvet drapes behind the neon)
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI - Math.PI;
      ctx.beginPath();
      ctx.moveTo(cx, floorY - 10);
      ctx.lineTo(cx + Math.cos(a) * width, floorY - 10 + Math.sin(a) * width);
      ctx.strokeStyle = i % 2 ? "rgba(120,18,22,.16)" : "rgba(0,0,0,.16)";
      ctx.lineWidth = 16;
      ctx.stroke();
    }
    ctx.restore();

    // neon arcs from the sleeve: concentric tubes, red → ember → gold
    const rings = [
      [0.16, CRIMSON, 7],
      [0.27, "#DE2A1E", 6],
      [0.38, EMBER, 5.4],
      [0.49, FLAME, 4.6],
      [0.6, "#F2A03E", 3.8],
      [0.7, GOLD, 3.2],
      [0.8, "#F3CE8C", 2.4],
    ];
    const baseR = Math.min(L.half * 0.72, (floorY - opTop) * 0.92);
    const pulse = snd.rms * 0.5 + snd.low * 0.35 + snd.kick * 0.3;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const halo = ctx.createRadialGradient(cx, floorY - 20, 10, cx, floorY - 20, baseR * 0.95);
    halo.addColorStop(0, `rgba(255,150,60,${0.12 + pulse * 0.08})`);
    halo.addColorStop(0.55, `rgba(210,40,24,${0.07 + pulse * 0.05})`);
    halo.addColorStop(1, "rgba(120,10,10,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(archX0, opTop, archX1 - archX0, hemY - opTop);

    for (let i = 0; i < rings.length; i++) {
      const [u, col, lw] = rings[i];
      const wob = 1 + Math.sin(t * 0.5 + i * 0.7) * 0.004 + pulse * 0.012;
      const r = baseR * u * 1.13 * wob;
      const a0 = Math.PI * 0.965;
      const a1 = Math.PI * 2.01;
      ctx.beginPath();
      ctx.ellipse(cx, floorY - 24, r * 1.16, r, 0, a0, a1);
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.12 + pulse * 0.1;
      ctx.lineWidth = lw * 6;
      ctx.stroke();
      ctx.globalAlpha = 0.55 + pulse * 0.35 + (i === 0 ? snd.kick * 0.4 : 0);
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = Math.max(1, lw * 0.32);
      ctx.strokeStyle = "#FFF0CE";
      ctx.globalAlpha = 0.16 + pulse * 0.2;
      ctx.stroke();
    }
    ctx.restore();

    // stage floor: boards, seams and the light spill from the footlights
    const floor = ctx.createLinearGradient(0, floorY - 24, 0, hemY + 6);
    floor.addColorStop(0, "#20080B");
    floor.addColorStop(0.35, "#34100C");
    floor.addColorStop(1, "#150405");
    ctx.fillStyle = floor;
    ctx.fillRect(archX0, floorY - 22, archX1 - archX0, hemY - floorY + 28);

    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = "#7A3A1A";
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const yy = floorY - 16 + i * 9;
      ctx.beginPath();
      ctx.ellipse(cx, yy + (i - 3) * 2, L.half * (0.3 + i * 0.11), 6 + i * 2.2, 0, 0, Math.PI);
      ctx.stroke();
    }
    ctx.restore();

    // curtain shadow thrown onto the stage
    ctx.save();
    const sh = ctx.createLinearGradient(archX0, 0, archX0 + L.half * 0.28, 0);
    sh.addColorStop(0, "rgba(0,0,0,.75)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh;
    ctx.fillRect(archX0, opTop, L.half * 0.28, hemY - opTop);
    ctx.save();
    ctx.translate(archX1, 0);
    ctx.scale(-1, 1);
    ctx.translate(-archX1, 0);
    const sh2 = ctx.createLinearGradient(archX1, 0, archX1 - L.half * 0.28, 0);
    sh2.addColorStop(0, "rgba(0,0,0,.75)");
    sh2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh2;
    ctx.fillRect(archX1 - L.half * 0.28, opTop, L.half * 0.28, hemY - opTop);
    ctx.restore();
    ctx.restore();

    // occlusion under the valance
    const oc = ctx.createLinearGradient(0, opTop, 0, opTop + 90 * L.s);
    oc.addColorStop(0, "rgba(0,0,0,.72)");
    oc.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = oc;
    ctx.fillRect(archX0, opTop, archX1 - archX0, 90 * L.s);
    ctx.restore();
  }

  function paintPerformers(ctx, t, snd) {
    const { floorY, cx, archX0, archX1 } = L;
    const { opTop, hemY } = L;
    ctx.save();
    ctx.beginPath();
    ctx.rect(archX0, opTop, archX1 - archX0, hemY - opTop);
    ctx.clip();

    const ph = t * 1.1 + (snd.beatPhase || 0) * 0.5;
    const beat = snd.beatPulse * 3.2 + snd.kick * 2.6;
    const baseH = Math.min(268 * L.s, (floorY - opTop) * 0.66);

    // contact shadows on the boards
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = "#050102";
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * 124 * L.s;
      ctx.beginPath();
      ctx.ellipse(x, floorY - 2, 46 * L.s, 8 * L.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // the man in the middle, further back
    drawMan(ctx, cx, floorY - 4, baseH / 96, {
      bob: beat * 0.5 + Math.sin(ph * 0.8) * 1.4,
      sway: Math.sin(ph * 0.7),
      phase: ph,
      ink: "#0A0305",
      rim: "rgba(240,122,50,.5)",
    });

    // the two flappers, front, in the fringe dresses of the sleeve
    drawLady(ctx, cx - 126 * L.s, floorY - 6, baseH / 100, {
      bob: beat * 0.8 + Math.sin(ph + 1.2) * 1.8,
      sway: Math.sin(ph * 0.9 + 0.6),
      phase: ph + 0.6,
      fringe: snd.rms,
      ink: "#0B0406",
      rim: "rgba(255,196,140,.62)",
      flip: 1,
    });
    drawLady(ctx, cx + 136 * L.s, floorY - 6, baseH / 100, {
      bob: beat * 0.7 + Math.sin(ph + 2.4) * 1.6,
      sway: Math.sin(ph * 0.9 + 2.2),
      phase: ph + 2.2,
      fringe: snd.rms,
      ink: "#0A0305",
      rim: "rgba(255,150,70,.55)",
      band: true,
      flip: -1,
    });
    ctx.restore();
  }

  function paintCurtainPanel(ctx, side, t, snd) {
    const { archX0, archX1, opTop, hemY, half } = L;
    const panelW = half * (1 - open) + 10 * L.s;
    const xEdge = side < 0 ? archX0 : archX1;
    const dir = side < 0 ? 1 : -1;
    const n = clamp(Math.round(panelW / (34 * L.s)), 4, 17);
    const sway = 1.8 + snd.rms * 4.2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(
      side < 0 ? archX0 : archX1 - panelW,
      opTop - 6,
      panelW,
      hemY - opTop + 14
    );
    ctx.clip();

    const topY = opTop - 8;
    const botY = hemY;

    for (let i = 0; i < n; i++) {
      const u = i / n;
      const u2 = (i + 1) / n;
      const x0 = xEdge + dir * panelW * u;
      const x1 = xEdge + dir * panelW * u2;
      const cxs = (x0 + x1) / 2;
      const wd = Math.abs(x1 - x0);
      const crest = Math.sin(t * 0.55 + i * 1.7) * sway;
      const shade = seeded(i * 3.3 + (side < 0 ? 0 : 7));

      // a gathered fold: narrower at the rod, fuller at the hem
      const topHalf = wd * 0.28;
      const botHalf = wd * 0.62;
      const bow = (side < 0 ? 1 : -1) * (2 + shade * 5);

      ctx.beginPath();
      ctx.moveTo(cxs - topHalf, topY);
      ctx.bezierCurveTo(cxs - topHalf - bow, topY + 40, cxs - botHalf - bow, botY - 60, cxs - botHalf + crest * 0.4, botY);
      ctx.lineTo(cxs + botHalf + crest * 0.4, botY - 1.5);
      ctx.bezierCurveTo(cxs + botHalf + bow, botY - 60, cxs + topHalf + bow * 0.4, topY + 40, cxs + topHalf, topY);
      ctx.closePath();

      const g = ctx.createLinearGradient(cxs - wd / 2, 0, cxs + wd / 2, 0);
      if (side < 0) {
        g.addColorStop(0, "#240305");
        g.addColorStop(0.16, "#40070A");
        g.addColorStop(0.36, "#6E1015");
        g.addColorStop(0.52, "#96181A");
        g.addColorStop(0.63, shade > 0.5 ? "#C03426" : "#AB2A20");
        g.addColorStop(0.7, "#D4553A");
        g.addColorStop(0.78, "#7C1116");
        g.addColorStop(0.92, "#3C060A");
        g.addColorStop(1, "#1E0205");
      } else {
        g.addColorStop(0, "#1E0205");
        g.addColorStop(0.08, "#3C060A");
        g.addColorStop(0.22, "#7C1116");
        g.addColorStop(0.3, "#D4553A");
        g.addColorStop(0.37, shade > 0.5 ? "#C03426" : "#A8281E");
        g.addColorStop(0.48, "#96181A");
        g.addColorStop(0.64, "#6E1015");
        g.addColorStop(0.84, "#40070A");
        g.addColorStop(1, "#240305");
      }
      ctx.fillStyle = g;
      ctx.fill();

      // velvet nap: fine strands running with the fold
      ctx.save();
      ctx.globalAlpha = 0.05;
      ctx.strokeStyle = "#FFC9A0";
      ctx.lineWidth = 0.6;
      const strands = 3;
      for (let k = 0; k < strands; k++) {
        const off = (seeded(i * 7 + k * 3.1) - 0.5) * wd * 0.5;
        ctx.beginPath();
        ctx.moveTo(cxs + off * 0.4, topY + 6);
        ctx.bezierCurveTo(cxs + off * 0.8, topY + 90, cxs + off, botY - 80, cxs + off * 1.1, botY - 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    // the leading edge: a folded-over band with a bright sheen
    const lead = xEdge + dir * panelW;
    const lg = ctx.createLinearGradient(lead - dir * 26 * L.s, 0, lead + dir * 2, 0);
    lg.addColorStop(0, "rgba(0,0,0,0)");
    lg.addColorStop(0.55, "rgba(0,0,0,.42)");
    lg.addColorStop(0.86, "rgba(30,2,5,.86)");
    lg.addColorStop(1, "rgba(8,0,2,.95)");
    ctx.fillStyle = lg;
    ctx.fillRect(Math.min(lead, lead - dir * 26 * L.s), topY, 26 * L.s + 2, botY - topY + 4);

    ctx.save();
    ctx.globalAlpha = 0.5 + snd.rms * 0.3;
    ctx.strokeStyle = side < 0 ? "rgba(255,150,110,.55)" : "rgba(255,170,130,.4)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lead - dir * 3, topY + 8);
    ctx.bezierCurveTo(lead - dir * 8, topY + 90, lead - dir * 6, botY - 70, lead - dir * 2, botY - 3);
    ctx.stroke();
    ctx.restore();

    // hem: a rolled hem with a lit top edge and a cast shadow below
    ctx.save();
    const hemG = ctx.createLinearGradient(0, botY - 16, 0, botY + 6);
    hemG.addColorStop(0, "rgba(0,0,0,0)");
    hemG.addColorStop(0.45, "rgba(24,2,4,.5)");
    hemG.addColorStop(1, "rgba(6,0,1,.9)");
    ctx.fillStyle = hemG;
    ctx.fillRect(side < 0 ? archX0 : archX1 - panelW, botY - 16, panelW, 22);
    ctx.strokeStyle = "rgba(255,150,110,.3)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(side < 0 ? archX0 : archX1 - panelW, botY - 5);
    ctx.lineTo(lead, botY - 5);
    ctx.stroke();
    ctx.restore();

    // a heavy vertical shadow where the panel meets the proscenium
    const edgeG = ctx.createLinearGradient(xEdge, 0, xEdge + dir * 40 * L.s, 0);
    edgeG.addColorStop(0, "rgba(0,0,0,.9)");
    edgeG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = edgeG;
    ctx.fillRect(Math.min(xEdge, xEdge + dir * 40 * L.s), topY, 40 * L.s, botY - topY);

    ctx.restore();
  }

  function paintValance(ctx, t, snd) {
    const { archX0, archX1, opTop, valY, s } = L;
    const vw = archX1 - archX0;
    const vh = Math.round(42 * s);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(archX0, valY);
    ctx.lineTo(archX1, valY);
    ctx.lineTo(archX1, opTop + vh * 0.6);
    const lobes = 7;
    for (let i = lobes; i >= 0; i--) {
      const xa = archX0 + (vw * i) / lobes;
      const xb = archX0 + (vw * (i - 1)) / lobes;
      ctx.quadraticCurveTo((xa + xb) / 2, opTop + vh * 1.5, xb, opTop + vh * 0.6);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, valY, 0, opTop + vh * 1.4);
    g.addColorStop(0, "#4A070C");
    g.addColorStop(0.24, "#8E1418");
    g.addColorStop(0.4, "#B72E22");
    g.addColorStop(0.58, "#6E0E13");
    g.addColorStop(0.8, "#2A0407");
    g.addColorStop(1, "#120104");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.5)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // gold fringe along the swag
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = BRASS_HI;
    ctx.lineWidth = 1;
    for (let i = 0; i <= lobes; i++) {
      const xa = archX0 + (vw * i) / lobes;
      const xb = archX0 + (vw * (i - 1)) / lobes;
      const mx = (xa + xb) / 2;
      const my = opTop + vh * 0.72;
      for (let k = 0; k < 7; k++) {
        const u = k / 6;
        const px = xa + (xb - xa) * (0.5 + (u - 0.5) * 0.86);
        const sag = Math.sin(u * Math.PI) * vh * 0.22;
        ctx.beginPath();
        ctx.moveTo(px, my + sag);
        ctx.lineTo(px + (u - 0.5) * 2, my + sag + 7 * s);
        ctx.stroke();
      }
      // tassel at the lobe point
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = BRASS;
      ctx.beginPath();
      ctx.arc(xa, opTop + vh * 0.66, 2.4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // brass rod
    const rod = ctx.createLinearGradient(0, valY - 6 * s, 0, valY + 2 * s);
    rod.addColorStop(0, BRASS_HI);
    rod.addColorStop(0.5, "#6A4A1E");
    rod.addColorStop(1, BRASS);
    ctx.fillStyle = rod;
    ctx.fillRect(archX0 - 6, valY - 6 * s, vw + 12, 5 * s);
    ctx.restore();
  }

  function paintFootlights(ctx, t, snd) {
    const { archX0, archX1, footY, floorY, s } = L;
    const n = Math.max(9, Math.round((archX1 - archX0) / (78 * s)));
    const span = archX1 - archX0 - 40 * s;
    const hotX = pointer.state.inside ? stageHoverX : -1e4;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const x = archX0 + 20 * s + (span * i) / (n - 1);
      const near = clamp(1 - Math.abs(x - hotX) / (140 * s), 0, 1);
      const wave = Math.sin(i * 0.9 - t * (hover ? 5.4 : 1.8)) * 0.5 + 0.5;
      const lit = clamp(0.24 + wave * 0.5 + near * 0.65 + snd.kick * 0.35 + snd.rms * 0.2, 0, 1.5);

      // brass hood
      const hw = 15 * s;
      const hh = 9 * s;
      const hg = ctx.createLinearGradient(0, footY - hh, 0, footY + 2);
      hg.addColorStop(0, lit > 0.8 ? "#FFE0A8" : "#8A6A2E");
      hg.addColorStop(0.5, lit > 0.8 ? "#C9973F" : "#5A4018");
      hg.addColorStop(1, "#241606");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(x - hw, footY);
      ctx.quadraticCurveTo(x - hw * 0.7, footY - hh * 1.4, x, footY - hh * 1.5);
      ctx.quadraticCurveTo(x + hw * 0.7, footY - hh * 1.4, x + hw, footY);
      ctx.closePath();
      ctx.fill();

      // light column rising from the lamp
      const cg = ctx.createLinearGradient(0, footY - 6, 0, footY - 150 * s);
      cg.addColorStop(0, `rgba(255,186,96,${0.3 * lit})`);
      cg.addColorStop(0.35, `rgba(240,120,50,${0.1 * lit})`);
      cg.addColorStop(1, "rgba(200,60,20,0)");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(x - 7 * s, footY - 4);
      ctx.lineTo(x + 7 * s, footY - 4);
      ctx.lineTo(x + 26 * s, footY - 150 * s);
      ctx.lineTo(x - 26 * s, footY - 150 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // the bulb itself
      const sz = (26 + lit * 26) * s;
      ctx.globalAlpha = clamp(0.22 + lit * 0.75, 0, 1);
      ctx.drawImage(footBulb, x - sz / 2, footY - 7 * s - sz / 2, sz, sz);
      ctx.globalAlpha = 1;

      // reflection on the boards
      const rg = ctx.createLinearGradient(0, footY + 2, 0, floorY + 26 * s);
      rg.addColorStop(0, `rgba(255,168,80,${0.22 * lit})`);
      rg.addColorStop(1, "rgba(255,120,40,0)");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = rg;
      ctx.fillRect(x - 10 * s, footY, 20 * s, floorY + 26 * s - footY);
      ctx.restore();
    }

    // the stage lip: a brass nosing
    const lip = ctx.createLinearGradient(0, footY + 4, 0, footY + 18 * s);
    lip.addColorStop(0, "#3A2410");
    lip.addColorStop(0.4, "#8A6A2E");
    lip.addColorStop(1, "#170B04");
    ctx.fillStyle = lip;
    ctx.fillRect(archX0, footY + 6 * s, archX1 - archX0, 12 * s);
    ctx.restore();
  }

  function paintSpot(ctx, t, snd) {
    const age = trackNow - spotAt;
    if (age < 0 || age > 6.5) return;
    const on = clamp(1 - Math.pow(age / 6.5, 2), 0, 1);
    const { cx, opTop, floorY, archX0, archX1 } = L;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.beginPath();
    ctx.moveTo(cx - 18 * L.s, opTop - 10);
    ctx.lineTo(cx + 18 * L.s, opTop - 10);
    ctx.lineTo(cx + 240 * L.s, floorY + 6);
    ctx.lineTo(cx - 240 * L.s, floorY + 6);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, opTop, 0, floorY);
    g.addColorStop(0, `rgba(255,238,196,${0.2 * on})`);
    g.addColorStop(0.55, `rgba(255,214,140,${0.11 * on})`);
    g.addColorStop(1, `rgba(255,190,110,${0.05 * on})`);
    ctx.fillStyle = g;
    ctx.fill();

    // the pool
    const pool = ctx.createRadialGradient(cx, floorY - 2, 4, cx, floorY - 2, 260 * L.s);
    pool.addColorStop(0, `rgba(255,236,190,${0.42 * on})`);
    pool.addColorStop(0.5, `rgba(255,190,110,${0.14 * on})`);
    pool.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(cx, floorY - 2, 260 * L.s, 42 * L.s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function paintDust(ctx, t, snd) {
    const { cx, opTop, floorY, archX0, archX1 } = L;
    const spotAge = trackNow - spotAt;
    const inSpot = spotAge >= 0 && spotAge < 6.5;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 46; i++) {
      const u = seeded(i * 5.1);
      const v = seeded(i * 9.7 + 2);
      const x =
        archX0 + 40 + u * (archX1 - archX0 - 80) + Math.sin(t * 0.32 + i) * 16 + pointer.state.nx * 5;
      const y = opTop + 30 + ((v * (floorY - opTop) + t * (7 + v * 13)) % (floorY - opTop));
      const nearCenter = clamp(1 - Math.abs(x - cx) / (230 * L.s), 0, 1);
      const a = (0.05 + seeded(i * 3.3) * 0.16) * (0.4 + snd.rms * 0.5 + nearCenter * 0.6) * (inSpot ? 1.7 : 1);
      ctx.fillStyle = `rgba(255,226,180,${clamp(a, 0, 0.55)})`;
      const r = 0.7 + seeded(i * 7.7) * 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintOverlay(t, snd) {
    const ctx = fitCanvas(over, width, height, ratio);
    ctx.clearRect(0, 0, width, height);
    paintSpot(ctx, t, snd);
    paintDust(ctx, t, snd);

    // house vignette
    const vg = ctx.createRadialGradient(width * 0.5, height * 0.46, Math.min(width, height) * 0.3, width * 0.5, height * 0.52, Math.max(width, height) * 0.78);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,.62)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
    drawGrain(ctx, width, height, t, 0.055, 148);
  }

  function paint(t, snd) {
    const ctx = fitCanvas(scene, width, height, ratio);
    ctx.clearRect(0, 0, width, height);
    paintBack(ctx, t, snd);
    paintPerformers(ctx, t, snd);
    paintCurtainPanel(ctx, -1, t, snd);
    paintCurtainPanel(ctx, 1, t, snd);
    paintValance(ctx, t, snd);
    paintFootlights(ctx, t, snd);
    paintMarqueePlate(ctx, t, snd.rms * 0.6 + snd.kick * 0.4, clamp(1 - (trackNow - snapAt) / 0.55, 0, 1));
  }

  /* ------------------------------------------------------------- marquee */
  function fitLine(text) {
    const inner = Math.max(200, L.mqW - 110 * L.s);
    probe.font = '600 100px "Bebas Neue", "Oswald", sans-serif';
    const w100 = probe.measureText(text).width;
    const target = (inner / Math.max(1, w100)) * 100 * (1 / 1.035); // account for letter-spacing
    return clamp(target, Math.round(22 * L.s), Math.round(74 * L.s));
  }

  function setLine(text) {
    if (text === lastText) return;
    lastText = text;
    mqLine.textContent = text || "♪";
    const size = fitLine(text || "♪");
    mqLine.style.fontSize = `${size}px`;
    mq.classList.toggle("dim", !text);
    // measure the real element (the webfont may not have been ready for the
    // probe) and pull the type back inside the sign face if it overruns
    const maxW = Math.max(120, mqLine.clientWidth - 8);
    const realW = mqLine.scrollWidth;
    if (realW > maxW) mqLine.style.fontSize = `${Math.max(15, Math.floor(size * (maxW / realW)) - 1)}px`;
  }

  applyLayout();

  return {
    onClockStatus(label, isYt) {
      if (clockBtn) clockBtn.textContent = isYt ? "audio: yt" : "audio: visual";
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr || ratio;
      applyLayout();
      fitCanvas(over, width, height, ratio);
      lastText = null;
      if (lastIdx >= 0) setLine(textAt(lastIdx));
    },
    draw(dt, t, sndRaw, duration) {
      trackNow = t;
      pointer.update(dt);
      const snd = {
        rms: clamp(sndRaw?.rms || 0, 0, 1),
        low: clamp(sndRaw?.low || 0, 0, 1),
        mid: clamp(sndRaw?.mid || 0, 0, 1),
        high: clamp(sndRaw?.high || 0, 0, 1),
        kick: clamp(sndRaw?.kick || 0, 0, 1),
        beatPhase: sndRaw?.beatPhase || 0,
        beatPulse: clamp(sndRaw?.beatPulse || 0, 0, 1),
        beatIndex: sndRaw?.beatIndex || 0,
      };
      const trk = tracker.step(dt, t, sndRaw || snd);

      // the curtain: drag pulls it, release settles it with weight
      if (!dragSide) {
        const k = clamp(dt * 9, 0.04, 0.4);
        const accel = (openGoal - open) * 26 - openVel * 7.4;
        openVel += accel * dt;
        open += openVel * dt;
        openGoal += Math.sin(t * 0.13) * 0.00022;
        if (Math.abs(openGoal - open) < 0.002 && Math.abs(openVel) < 0.01) {
          open += (openGoal - open) * k;
          openVel *= 0.9;
        }
      } else {
        open += (openGoal - open) * clamp(dt * 16, 0.1, 0.6);
      }
      open = clamp(open, 0, 1);

      // type
      const idx = indexAt(t);
      if (idx !== lastIdx) {
        lastIdx = idx;
        setLine(textAt(idx));
        lineEls.forEach((el, i) => {
          el.classList.toggle("now", i === idx);
          el.classList.toggle("past", i < idx);
        });
        const act = lineEls[idx];
        if (act && act.scrollIntoView) {
          try {
            act.scrollIntoView({ block: "nearest", behavior: "smooth" });
          } catch {}
        }
      }

      // the sign reacts
      const flash = clamp(1 - (t - snapAt) / 0.5, 0, 1);
      mq.classList.toggle("flash", flash > 0.05 || trk.kickHit);
      lineEls.forEach((el, i) => {
        if (i === idx) el.classList.toggle("spot", t - spotAt < 1.6);
        else if (el.classList.contains("spot")) el.classList.remove("spot");
      });

      paint(t, snd);
      paintOverlay(t, snd);

      const pct = duration > 0 ? clamp(t / duration, 0, 1) : 0;
      if (fillEl) fillEl.style.width = `${(pct * 100).toFixed(2)}%`;
      if (knobEl) knobEl.style.left = `${(pct * 100).toFixed(2)}%`;
      if (timeEl) {
        timeEl.textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")} / ${
          Number.isFinite(duration) ? `${Math.floor(duration / 60)}:${String(Math.floor(duration % 60)).padStart(2, "0")}` : "--:--"
        }`;
      }
      const playing = controls.isPlaying?.() !== false;
      const glyph = playing ? "pause" : "play";
      if (playBtn && playBtn.textContent !== glyph) playBtn.textContent = glyph;
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };
}
