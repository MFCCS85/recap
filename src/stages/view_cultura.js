// Album World: Palavra Cantada — "Canções Curiosas" · #18 Cultura
//
// Concept: O GABINETE DE CURIOSIDADES.
// The cover is hand-drawn ink doodles on periwinkle paper, so the world is built
// from the same material: ink line-work, flat children's-book colour, and a
// real 3D curio cabinet in the middle of the page. Every lyric couplet calls a
// NEW model into the display (tadpole → cat → horse → snake → zebra → petri
// dish …), each one drawn on, spun, then shelved as a specimen. The shelf is
// clickable: pick a specimen and the song jumps to the line that introduced it.
//
// Interaction: drag = orbit the specimen · wheel = zoom · hover = the creature
// leans toward your cursor · click = it hops and showers doodle sparks.

import { clamp, seeded, makeBeatTracker } from "../rhythm.js";
import {
  injectStyle,
  makeScope,
  makePointer,
  makeThreeKit,
  makeOrbitCam,
  makePicker,
  mountLyrics,
  mountTransport,
  fitCanvas,
  drawGrain,
  imageToAlpha,
  hexToRgba,
  sketchStroke,
  ease,
} from "./album_kit.js";

const STYLE_ID = "style-view-cultura";
const PAPER = "#555BA8";
const INK = "#241C4E";
const CREAM = "#FBF2E1";
const CORAL = "#E76F63";
const YELLOW = "#F3C544";
const MINT = "#93D9A9";
const CYAN = "#55C6DC";
const PLUM = "#7B57B8";

function injectStyles() {
  injectStyle(
    STYLE_ID,
    `
    .cult-world { position:absolute; inset:0; overflow:hidden; background:${PAPER};
      color:${CREAM}; font-family:"Baloo 2", "Plus Jakarta Sans", system-ui, sans-serif;
      user-select:none; cursor:crosshair; }
    .cult-bg, .cult-gl, .cult-ink { position:absolute; inset:0; width:100%; height:100%; display:block; }
    .cult-bg { z-index:1; }
    .cult-gl { z-index:2; }
    .cult-ink { z-index:7; pointer-events:none; }

    /* top bar: hand-drawn nav + oval prize stamp */
    .cult-top { position:absolute; z-index:12; left:0; right:0; top:16px; display:flex;
      align-items:flex-start; justify-content:space-between; padding:0 26px; pointer-events:none; }
    .cult-nav { pointer-events:auto; display:flex; align-items:center; gap:12px; }
    .cult-oval { appearance:none; border:none; background:transparent; cursor:pointer;
      font-family:"Caveat", cursive; font-size:21px; font-weight:700; color:${CREAM};
      padding:2px 14px; border:2.4px solid ${CREAM}; border-radius:50% / 50%;
      transform:rotate(-2.6deg); transition:transform .2s ease, background .2s ease, color .2s ease; }
    .cult-oval:hover { background:${CORAL}; border-color:${CORAL}; color:#fff; transform:rotate(1.4deg) scale(1.04); }
    .cult-crest { text-align:center; pointer-events:none; }
    .cult-crest b { display:block; font-family:"Baloo 2", sans-serif; font-weight:800;
      font-size:clamp(13px,1.35vw,17px); letter-spacing:.22em; text-transform:uppercase; }
    .cult-crest span { display:block; font-family:"Caveat", cursive; font-size:17px; color:${YELLOW}; margin-top:-2px; }
    .cult-stampbox { pointer-events:auto; position:relative; width:104px; height:104px;
      display:grid; place-items:center; }
    .cult-stamp-ring { position:absolute; inset:0; }
    .cult-stamp-in { text-align:center; line-height:1; }
    .cult-stamp-in b { font-family:"Baloo 2", sans-serif; font-weight:800; font-size:30px; color:${YELLOW}; }
    .cult-stamp-in span { display:block; font-family:"Caveat", cursive; font-size:15px; color:${CREAM}; margin-top:2px; }

    /* specimen nameplate */
    .cult-plate { position:absolute; z-index:9; pointer-events:none; text-align:left;
      transition:opacity .28s ease; }
    .cult-plate .num { font-family:"JetBrains Mono", monospace; font-size:10px; letter-spacing:.28em;
      color:${YELLOW}; text-transform:uppercase; }
    .cult-plate .name { font-family:"Baloo 2", sans-serif; font-weight:800; line-height:.98;
      font-size:clamp(26px,3.1vw,44px); color:${CREAM}; text-transform:lowercase;
      text-shadow:3px 3px 0 ${INK}; }
    .cult-plate .latin { font-family:"Caveat", cursive; font-size:19px; color:${CYAN}; margin-top:2px; }

    /* lyric column — hand-written, left side, clear of the exhibit */
    .cult-lyriccol { position:absolute; z-index:8; left:max(26px, 4.2vw); width:min(37vw, 520px);
      pointer-events:none; }
    .cult-lyriccol .ak-lyrics { pointer-events:none; }
    .cult-lyriccol .ak-cur { color:${CREAM}; text-shadow:2px 3px 0 ${INK}, 0 0 26px rgba(36,28,78,.5);
      font-family:"Caveat", cursive; font-weight:700; }
    .cult-lyriccol .ak-prev, .cult-lyriccol .ak-next { font-family:"Caveat", cursive;
      color:rgba(251,242,225,.34); }
    .cult-lyriccol .ak-progress { display:none; }

    /* the shelf of collected specimens */
    .cult-shelfwrap { position:absolute; z-index:10; left:50%; transform:translateX(-50%);
      bottom:78px; display:flex; flex-direction:column; align-items:center; gap:6px; pointer-events:none; }
    .cult-shelf { display:flex; align-items:flex-end; gap:7px; pointer-events:auto; }
    .cult-spec { position:relative; width:34px; height:40px; padding:0; border:none; background:transparent;
      cursor:pointer; opacity:.42; transition:opacity .25s ease, transform .25s ease; }
    .cult-spec:hover { opacity:1; transform:translateY(-3px); }
    .cult-spec.is-now { opacity:1; transform:translateY(-4px); }
    .cult-spec canvas { display:block; width:100%; height:100%; }
    .cult-spec.is-now::after { content:""; position:absolute; left:50%; bottom:-6px;
      width:16px; height:2px; background:${CORAL}; transform:translateX(-50%); border-radius:2px; }
    .cult-shelfline { width:min(52vw, 620px); height:2px; background:rgba(251,242,225,.22);
      border-radius:2px; }

    .cult-hint { position:absolute; z-index:11; right:26px; bottom:22px; text-align:right;
      font-family:"Caveat", cursive; font-size:17px; color:rgba(251,242,225,.5); pointer-events:none; }
    @media (max-width: 900px) {
      .cult-lyriccol { width:min(52vw, 420px); left:18px; }
      .cult-plate .name { font-size:26px; }
      .cult-crest { display:none; }
    }
  `
  );
}

// Hand-drawn specimen glyphs for the shelf (crisp at 34×40).
function drawGlyph(ctx, key, w, h, ink, opts = {}) {
  if (opts.clear !== false && w > 0 && h > 0) ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = opts.lineWidth || 1.9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const s = opts.s ?? Math.min(w, h) * 0.34;
  const cx = opts.cx ?? w / 2;
  const cy = opts.cy ?? h / 2 + 2;
  const P = (pts, close = false) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(cx + x * s, cy + y * s) : ctx.moveTo(cx + x * s, cy + y * s)));
    if (close) ctx.closePath();
    ctx.stroke();
  };
  const C = (x, y, r) => {
    ctx.beginPath();
    ctx.arc(cx + x * s, cy + y * s, r * s, 0, Math.PI * 2);
    ctx.stroke();
  };
  switch (key) {
    case "tadpole":
      C(-0.35, -0.1, 0.42);
      P([[-0.1, 0.05], [0.5, -0.25], [0.95, 0.15]]);
      C(-0.5, -0.28, 0.08);
      break;
    case "mouth":
      P([[-1, 0], [-0.5, -0.6], [0.5, -0.6], [1, 0], [0.5, 0.6], [-0.5, 0.6]], true);
      P([[-0.55, 0], [0.55, 0]]);
      break;
    case "cat":
      C(0, 0, 0.75);
      P([[-0.6, -0.6], [-0.75, -1.15], [-0.2, -0.8]]);
      P([[0.6, -0.6], [0.75, -1.15], [0.2, -0.8]]);
      P([[-0.85, 0], [-1.4, -0.2]]);
      P([[-0.85, 0.16], [-1.4, 0.2]]);
      P([[0.85, 0], [1.4, -0.2]]);
      P([[0.85, 0.16], [1.4, 0.2]]);
      break;
    case "horse":
      P([[-0.9, -0.1], [-0.2, -0.55], [0.45, -0.4], [0.7, 0.35]]);
      P([[-0.85, -0.1], [-0.9, 0.75]]);
      P([[-0.35, -0.3], [-0.4, 0.8]]);
      P([[0.55, -0.35], [0.6, 0.8]]);
      P([[0.55, -0.4], [0.95, -1.05], [1.3, -1.0]]);
      break;
    case "goat":
      C(-0.2, 0, 0.55);
      P([[-0.7, -0.4], [-0.95, -1.05], [-1.15, -0.6]]);
      P([[-0.15, -0.5], [0.05, -1.15], [0.3, -0.75]]);
      P([[0.2, 0.4], [0.25, 1.0]]);
      P([[-0.6, 0.45], [-0.6, 1.0]]);
      break;
    case "snake":
      P([[-1.1, 0.6], [-0.5, -0.2], [0.35, 0.25], [0.7, -0.55], [0.1, -0.95]]);
      C(0.05, -1.0, 0.14);
      break;
    case "pig":
      C(0, 0.05, 0.62);
      C(-0.72, 0.05, 0.3);
      P([[-1.0, 0.05], [-1.0, 0.05]]);
      P([[0.25, -0.6], [0.55, -1.0]]);
      P([[0.5, -0.5], [0.85, -0.85]]);
      P([[0.6, 0.2], [0.95, 0.35], [1.0, -0.15]]);
      break;
    case "chicken":
      C(0, 0.15, 0.55);
      C(0.6, -0.45, 0.28);
      P([[0.85, -0.45], [1.25, -0.32], [0.85, -0.2]]);
      P([[0.45, -0.7], [0.6, -1.0], [0.75, -0.7]]);
      P([[-0.5, 0.1], [-0.95, 0.35]]);
      break;
    case "heart":
      P([[0, 0.95], [-0.95, -0.05], [-0.55, -0.85], [0, -0.35], [0.55, -0.85], [0.95, -0.05]], true);
      break;
    case "stork":
      P([[-0.7, -0.2], [-0.1, 0.05], [0.45, -0.2]]);
      P([[0.4, -0.2], [0.55, -1.0]]);
      P([[0.55, -1.0], [1.05, -1.1]]);
      P([[-0.3, 0.1], [-0.35, 1.0]]);
      P([[0.1, 0.1], [0.1, 1.0]]);
      break;
    case "dog":
      P([[-0.85, 0], [0.1, -0.25], [0.75, 0.1]]);
      P([[0.7, -0.1], [1.15, -0.5], [1.25, -0.15]]);
      P([[-0.8, 0.1], [-0.85, 0.85]]);
      P([[0.4, 0.1], [0.45, 0.9]]);
      P([[-0.8, 0], [-1.15, -0.45]]);
      break;
    case "zebra":
      ctx.beginPath();
      ctx.rect(cx - s, cy - 0.55 * s, 2 * s, 1.1 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(cx - s, cy - 0.55 * s, s, 1.1 * s);
      ctx.fillStyle = ink;
      ctx.fill();
      P([[-1.25, -0.3], [-1.55, -1.0]]);
      break;
    case "roots":
      P([[0, -1.0], [0.05, -0.2], [-0.45, 0.6], [-0.6, 1.05]]);
      P([[0.05, -0.2], [0.5, 0.5], [0.45, 1.05]]);
      P([[0.05, -0.2], [-0.9, 0.1]]);
      P([[-0.45, 0.6], [-1.0, 0.75]]);
      break;
    case "camel":
      C(-0.15, 0.1, 0.5);
      C(0.4, 0.1, 0.5);
      C(0.95, 0.1, 0.5);
      P([[1.05, -0.1], [1.4, -0.85], [1.75, -0.8]]);
      P([[-0.6, 0.4], [-0.65, 1.05]]);
      P([[0.9, 0.4], [0.9, 1.05]]);
      break;
    case "turtle":
      P([[-1.0, 0.35], [-0.7, -0.55], [0.7, -0.55], [1.0, 0.35]], true);
      P([[-0.35, -0.5], [-0.35, 0.3]]);
      P([[0.35, -0.5], [0.35, 0.3]]);
      P([[1.05, 0.1], [1.5, 0.05], [1.45, -0.2]]);
      P([[-0.65, 0.4], [-0.7, 0.95]]);
      P([[0.65, 0.4], [0.7, 0.95]]);
      break;
    case "foal":
      C(0, 0, 0.5);
      P([[0.25, -0.45], [0.45, -1.05], [0.8, -0.95]]);
      P([[-0.35, 0.4], [-0.4, 1.05]]);
      P([[0.3, 0.4], [0.35, 1.05]]);
      break;
    case "swords":
      P([[-0.9, 0.9], [0.85, -0.9]]);
      P([[-0.85, -0.95], [0.9, 0.85]]);
      P([[-0.55, 0.55], [-0.95, 0.75]]);
      P([[0.5, -0.55], [0.9, -0.75]]);
      break;
    case "parrot":
      C(0, 0.05, 0.55);
      P([[0.5, -0.1], [0.95, -0.35], [1.05, 0.05]]);
      P([[0.35, -0.5], [0.55, -1.05], [0.2, -0.85]]);
      P([[-0.55, -0.2], [-1.15, -0.55], [-0.75, 0.2]]);
      P([[-0.2, 0.5], [-0.35, 1.05]]);
      break;
    case "bacteria":
      C(0, 0, 0.95);
      C(-0.3, -0.2, 0.18);
      C(0.32, 0.12, 0.16);
      C(0.05, 0.42, 0.13);
      P([[-0.55, -0.45], [-0.75, -0.8]]);
      P([[0.55, 0.3], [0.8, 0.6]]);
      break;
    case "paulo":
      C(0, -0.55, 0.34);
      P([[-0.3, -0.15], [-0.3, 0.65]]);
      P([[0.3, -0.15], [0.3, 0.65]]);
      P([[-0.3, 0.65], [-0.7, 1.05]]);
      P([[0.3, 0.65], [0.7, 1.05]]);
      P([[-0.3, 0.0], [-0.95, -0.25]]);
      P([[0.3, 0.0], [0.95, -0.35]]);
      P([[-0.4, -0.75], [0.4, -0.75]]);
      break;
    default:
      C(0, 0, 0.7);
  }
  ctx.restore();
}

/* --------------------------------------------------------------- curios */
// Every specimen is a tiny hand-inked 3D model built from primitives. No two
// share a silhouette, and each one names what the lyric is actually about.
const CURIOS = [
  {
    key: "tadpole",
    match: /girino/i,
    name: "o girino",
    latin: "peixinho do sapo",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      const body = part(T.SphereGeometry(0.44, 20, 16), fill(MINT), [0, 0, 0]);
      g.add(body);
      g.add(part(T.SphereGeometry(0.12, 12, 10), fill(CREAM), [-0.16, 0.14, 0.36]));
      g.add(part(T.SphereGeometry(0.06, 8, 8), ink(), [-0.16, 0.14, 0.45]));
      for (let i = 0; i < 4; i++) {
        const t = i / 3;
        g.add(
          part(T.SphereGeometry(0.2 - t * 0.09, 10, 8), fill(CYAN), [-0.5 - t * 0.34, Math.sin(t * 4) * 0.1, 0])
        );
      }
      return g;
    },
  },
  {
    key: "mouth",
    match: /papo/i,
    name: "o papo",
    latin: "o começo é o silêncio",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.SphereGeometry(0.5, 20, 16), fill(CREAM), [0, 0.12, 0]));
      g.add(part(T.ConeGeometry(0.18, 0.34, 4), fill(CREAM), [-0.3, -0.34, 0], [0, 0, 2.7]));
      const zip = new T.Group();
      for (let i = 0; i < 5; i++) zip.add(part(T.BoxGeometry(0.06, 0.08, 0.02), ink(), [-0.24 + i * 0.12, 0.1, 0.48]));
      g.add(zip);
      g.add(part(T.TorusGeometry(0.34, 0.035, 8, 24, Math.PI * 0.6), fill(CORAL), [0.62, 0.62, 0.1], [0, 0, 2.2]));
      return g;
    },
  },
  {
    key: "cat",
    match: /gato/i,
    name: "o gato",
    latin: "bigode de antena",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.SphereGeometry(0.52, 22, 18), fill(YELLOW), [0, 0, 0]));
      g.add(part(T.ConeGeometry(0.17, 0.34, 4), fill(YELLOW), [-0.28, 0.5, 0], [0, 0, 0.15]));
      g.add(part(T.ConeGeometry(0.17, 0.34, 4), fill(YELLOW), [0.28, 0.5, 0], [0, 0, -0.15]));
      g.add(part(T.SphereGeometry(0.1, 12, 10), fill(CREAM), [-0.18, 0.08, 0.44]));
      g.add(part(T.SphereGeometry(0.1, 12, 10), fill(CREAM), [0.18, 0.08, 0.44]));
      g.add(part(T.SphereGeometry(0.045, 8, 8), ink(), [-0.18, 0.08, 0.52]));
      g.add(part(T.SphereGeometry(0.045, 8, 8), ink(), [0.18, 0.08, 0.52]));
      const whisk = new T.Group();
      for (let s = -1; s <= 1; s += 2) {
        for (let i = 0; i < 3; i++) {
          const y = -0.12 - i * 0.12;
          whisk.add(part(T.CylinderGeometry(0.014, 0.014, 0.62, 6), ink(), [s * 0.42, y, 0.2], [0, 0, Math.PI / 2 + s * 0.12]));
          whisk.add(part(T.SphereGeometry(0.045, 8, 8), fill(CORAL), [s * 0.74, y + 0.05, 0.2]));
        }
      }
      g.add(whisk);
      return g;
    },
  },
  {
    key: "horse",
    match: /cavalo|carrapato/i,
    name: "o cavalo",
    latin: "pasto do carrapato",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.CapsuleGeometry(0.3, 0.66, 8, 18), fill(CORAL), [0, 0.25, 0], [0, 0, Math.PI / 2]));
      for (const [x, z] of [
        [-0.34, -0.14],
        [-0.34, 0.14],
        [0.34, -0.14],
        [0.34, 0.14],
      ]) {
        g.add(part(T.CylinderGeometry(0.06, 0.05, 0.72, 8), fill(CORAL), [x, -0.14, z]));
      }
      g.add(part(T.CapsuleGeometry(0.13, 0.4, 6, 12), fill(CORAL), [0.42, 0.55, 0], [0, 0, -0.5]));
      g.add(part(T.BoxGeometry(0.34, 0.16, 0.18), fill(CREAM), [0.6, 0.78, 0], [0, 0, -0.22]));
      g.add(part(T.ConeGeometry(0.1, 0.22, 4), fill(INK), [0.36, 0.84, 0], [0, 0, 0.3]));
      for (let i = 0; i < 4; i++) {
        g.add(part(T.BoxGeometry(0.09, 0.16, 0.03), ink(), [0.12 + i * 0.1, 0.9 - i * 0.03, 0], [0, 0, -0.5]));
      }
      // the tick riding on its back
      const tick = new T.Group();
      tick.add({ ...part(T.SphereGeometry(0.14, 14, 12), fill(PLUM), [0, 0, 0]) });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        tick.add(part(T.CylinderGeometry(0.014, 0.014, 0.2, 5), ink(), [Math.cos(a) * 0.16, -0.06, Math.sin(a) * 0.16], [0.7, 0, a]));
      }
      tick.position.set(-0.12, 0.62, 0);
      g.add(tick);
      return g;
    },
  },
  {
    key: "goat",
    match: /cabrito|cabra/i,
    name: "o cabrito",
    latin: "cordeiro da cabra",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.CapsuleGeometry(0.27, 0.6, 8, 16), fill(CREAM), [0, 0.22, 0], [0, 0, Math.PI / 2]));
      for (const [x, z] of [
        [-0.3, -0.13],
        [-0.3, 0.13],
        [0.3, -0.13],
        [0.3, 0.13],
      ]) {
        g.add(part(T.CylinderGeometry(0.05, 0.045, 0.62, 7), fill(CREAM), [x, -0.14, z]));
      }
      g.add(part(T.SphereGeometry(0.2, 16, 12), fill(CREAM), [0.42, 0.52, 0]));
      g.add(part(T.TorusGeometry(0.14, 0.035, 6, 14, Math.PI * 1.2), fill(CORAL), [0.34, 0.72, -0.08], [0, 0.3, 0.5]));
      g.add(part(T.TorusGeometry(0.14, 0.035, 6, 14, Math.PI * 1.2), fill(CORAL), [0.34, 0.72, 0.08], [0, -0.3, 0.5]));
      g.add(part(T.SphereGeometry(0.05, 8, 8), ink(), [0.55, 0.56, 0.12]));
      g.add(part(T.SphereGeometry(0.05, 8, 8), ink(), [0.55, 0.56, -0.12]));
      g.add(part(T.ConeGeometry(0.06, 0.24, 6), fill(MINT), [-0.34, 0.3, 0], [0, 0, 1.3]));
      return g;
    },
  },
  {
    key: "snake",
    match: /cobra/i,
    name: "a cobra",
    latin: "pescoço de barriga",
    build(T, { part, fill, ink }) {
      const g = new T.Group();
      const pts = [];
      for (let i = 0; i <= 26; i++) {
        const u = i / 26;
        const a = u * Math.PI * 3.4;
        const r = 0.6 * (1 - u * 0.55);
        pts.push(new T.Vector3(Math.cos(a) * r, -0.5 + u * 1.15, Math.sin(a) * r));
      }
      const curve = new T.CatmullRomCurve3(pts);
      g.add(part(new T.TubeGeometry(curve, 90, 0.11, 10, false), fill(MINT)));
      g.add(part(T.SphereGeometry(0.16, 16, 12), fill(MINT), [pts[26].x, pts[26].y, pts[26].z]));
      g.add(part(T.SphereGeometry(0.035, 8, 8), ink(), [pts[26].x + 0.1, pts[26].y + 0.05, pts[26].z + 0.1]));
      g.add(part(T.SphereGeometry(0.035, 8, 8), ink(), [pts[26].x - 0.1, pts[26].y + 0.05, pts[26].z + 0.1]));
      g.add(part(T.ConeGeometry(0.05, 0.16, 8), fill(CORAL), [pts[26].x, pts[26].y + 0.14, pts[26].z]));
      return g;
    },
  },
  {
    key: "pig",
    match: /leitão|porco|porquinho/i,
    name: "o leitão",
    latin: "porquinho mais novo",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.SphereGeometry(0.46, 20, 16), fill(CORAL), [0, 0.1, 0]));
      g.add(part(T.CylinderGeometry(0.17, 0.19, 0.16, 16), fill(YELLOW), [0, 0.14, 0.44], [Math.PI / 2, 0, 0]));
      g.add(part(T.SphereGeometry(0.03, 6, 6), ink(), [-0.06, 0.16, 0.53]));
      g.add(part(T.SphereGeometry(0.03, 6, 6), ink(), [0.06, 0.16, 0.53]));
      g.add(part(T.ConeGeometry(0.14, 0.2, 4), fill(CORAL), [-0.22, 0.48, 0.06], [0, 0, 0.34]));
      g.add(part(T.ConeGeometry(0.14, 0.2, 4), fill(CORAL), [0.22, 0.48, 0.06], [0, 0, -0.34]));
      g.add(part(T.SphereGeometry(0.045, 8, 8), ink(), [-0.17, 0.2, 0.4]));
      g.add(part(T.SphereGeometry(0.045, 8, 8), ink(), [0.17, 0.2, 0.4]));
      for (const [x, z] of [
        [-0.26, -0.18],
        [-0.26, 0.18],
        [0.26, -0.18],
        [0.26, 0.18],
      ]) {
        g.add(part(T.CylinderGeometry(0.07, 0.06, 0.3, 8), fill(CORAL), [x, -0.28, z]));
      }
      const tail = part(T.TorusGeometry(0.12, 0.028, 6, 16, Math.PI * 1.6), fill(CORAL), [-0.44, 0.16, 0], [0, 1.2, 0.4]);
      g.add(tail);
      return g;
    },
  },
  {
    key: "chicken",
    match: /galinha|ovo/i,
    name: "a galinha",
    latin: "um pouquinho do ovo",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.SphereGeometry(0.4, 20, 16), fill(CREAM), [0, 0.1, 0]));
      g.add(part(T.SphereGeometry(0.19, 14, 12), fill(CREAM), [0.3, 0.44, 0]));
      g.add(part(T.ConeGeometry(0.07, 0.2, 6), fill(YELLOW), [0.46, 0.42, 0], [0, 0, -1.4]));
      g.add(part(T.SphereGeometry(0.05, 8, 8), ink(), [0.36, 0.48, 0.1]));
      g.add(part(T.TorusGeometry(0.07, 0.022, 5, 10, Math.PI), fill(CORAL), [0.3, 0.6, 0], [0, 0, 1.57]));
      g.add(part(T.SphereGeometry(0.16, 14, 12), fill(CREAM), [-0.36, 0.16, 0], [0, 0, 0.3]));
      g.add(part(T.BoxGeometry(0.02, 0.16, 0.02), ink(), [-0.14, -0.2, 0.06]));
      g.add(part(T.BoxGeometry(0.02, 0.16, 0.02), ink(), [-0.14, -0.2, -0.06]));
      // the egg it is "a little bit of"
      const egg = part(T.SphereGeometry(0.2, 18, 14), fill(YELLOW), [0.5, -0.26, 0.3]);
      egg.scale.set(1, 1.28, 1);
      g.add(egg);
      return g;
    },
  },
  {
    key: "heart",
    match: /desejo|corpo/i,
    name: "o desejo",
    latin: "o começo do corpo",
    build(T, { part, fill, ink, shape }) {
      const g = new T.Group();
      const heart = new T.Shape();
      heart.moveTo(0, 0.5);
      heart.bezierCurveTo(0.1, 0.95, 0.95, 0.8, 0.7, 0.1);
      heart.bezierCurveTo(0.55, -0.28, 0.16, -0.6, 0, -0.82);
      heart.bezierCurveTo(-0.16, -0.6, -0.55, -0.28, -0.7, 0.1);
      heart.bezierCurveTo(-0.95, 0.8, -0.1, 0.95, 0, 0.5);
      const geo = new T.ExtrudeGeometry(heart, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 22 });
      geo.center();
      g.add(part(geo, fill(CORAL), [0, 0.15, 0]));
      // a body that the desire is the beginning of
      g.add(part(T.CapsuleGeometry(0.1, 0.34, 6, 12), fill(CREAM), [0, -0.5, 0]));
      g.add(part(T.SphereGeometry(0.14, 14, 12), fill(CREAM), [0, -0.9, 0]));
      return g;
    },
  },
  {
    key: "stork",
    match: /cegonha|ganso|girafa/i,
    name: "a cegonha",
    latin: "girafa do ganso",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.SphereGeometry(0.24, 16, 12), fill(CREAM), [0, 0.5, 0]));
      g.add(part(T.CylinderGeometry(0.03, 0.03, 0.7, 6), fill(CORAL), [-0.1, 0.1, 0.05]));
      g.add(part(T.CylinderGeometry(0.03, 0.03, 0.7, 6), fill(CORAL), [0.1, 0.1, -0.05]));
      g.add(part(T.CylinderGeometry(0.045, 0.05, 0.62, 8), fill(CREAM), [0, 0.85, 0]));
      g.add(part(T.SphereGeometry(0.13, 14, 12), fill(CREAM), [0, 1.16, 0]));
      g.add(part(T.ConeGeometry(0.045, 0.5, 6), fill(CORAL), [0, 1.16, 0.3], [Math.PI / 2, 0, 0]));
      g.add(part(T.SphereGeometry(0.03, 6, 6), ink(), [0.09, 1.2, 0.06]));
      g.add(part(T.SphereGeometry(0.03, 6, 6), ink(), [-0.09, 1.2, 0.06]));
      for (const s of [-1, 1]) {
        g.add(part(T.ConeGeometry(0.15, 0.5, 5), fill(MINT), [s * 0.2, 0.44, -0.05], [0, 0, s * 0.9]));
      }
      // the giraffe-neck joke
      g.add(part(T.CylinderGeometry(0.05, 0.07, 0.34, 8), fill(YELLOW), [0, 1.42, 0]));
      return g;
    },
  },
  {
    key: "dog",
    match: /cachorro|lobo/i,
    name: "o cachorro",
    latin: "um lobo mais manso",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.CapsuleGeometry(0.26, 0.58, 8, 16), fill(PLUM), [0, 0.2, 0], [0, 0, Math.PI / 2]));
      for (const [x, z] of [
        [-0.3, -0.14],
        [-0.3, 0.14],
        [0.3, -0.14],
        [0.3, 0.14],
      ]) {
        g.add(part(T.CylinderGeometry(0.055, 0.05, 0.6, 8), fill(PLUM), [x, -0.12, z]));
      }
      g.add(part(T.SphereGeometry(0.2, 16, 12), fill(PLUM), [0.42, 0.5, 0]));
      g.add(part(T.ConeGeometry(0.08, 0.22, 5), fill(PLUM), [0.52, 0.62, 0.13], [0, 0, -0.3]));
      g.add(part(T.ConeGeometry(0.08, 0.22, 5), fill(PLUM), [0.52, 0.62, -0.13], [0, 0, -0.3]));
      g.add(part(T.CapsuleGeometry(0.07, 0.1, 6, 10), fill(INK), [0.6, 0.44, 0]));
      g.add(part(T.SphereGeometry(0.04, 8, 8), fill(CREAM), [0.46, 0.55, 0.14]));
      g.add(part(T.SphereGeometry(0.04, 8, 8), fill(CREAM), [0.46, 0.55, -0.14]));
      g.add(part(T.CapsuleGeometry(0.05, 0.26, 6, 8), fill(PLUM), [-0.42, 0.34, 0], [0, 0, 1.0]));
      const collar = part(T.TorusGeometry(0.15, 0.03, 6, 16), fill(CORAL), [0.42, 0.3, 0], [Math.PI / 2, 0, 0]);
      g.add(collar);
      return g;
    },
  },
  {
    key: "zebra",
    match: /zebra|escuro/i,
    name: "a zebra",
    latin: "metade do escuro",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      // literally half dark: two half-cylinders split down the spine
      const halfA = part(new T.CylinderGeometry(0.34, 0.34, 1.0, 24, 1, false, 0, Math.PI), fill(CREAM), [0, 0.25, 0], [0, 0, Math.PI / 2]);
      const halfB = part(new T.CylinderGeometry(0.34, 0.34, 1.0, 24, 1, false, Math.PI, Math.PI), fill(INK), [0, 0.25, 0], [0, 0, Math.PI / 2]);
      g.add(halfA, halfB);
      // stripes live only on the lit half — the other half is the dark itself
      for (let i = 0; i < 5; i++) {
        const stripe = part(T.TorusGeometry(0.345, 0.028, 6, 24, Math.PI), fill(PLUM), [-0.4 + i * 0.2, 0.25, 0], [0, Math.PI / 2, Math.PI / 2]);
        stripe.scale.set(1, 1, 1.02);
        g.add(stripe);
      }
      for (const [x, z] of [
        [-0.34, -0.16],
        [-0.34, 0.16],
        [0.34, -0.16],
        [0.34, 0.16],
      ]) {
        g.add(part(T.CylinderGeometry(0.06, 0.05, 0.66, 8), fill(CREAM), [x, -0.16, z]));
      }
      g.add(part(T.CapsuleGeometry(0.15, 0.42, 6, 12), fill(CREAM), [0.44, 0.58, 0], [0, 0, -0.4]));
      g.add(part(T.BoxGeometry(0.32, 0.17, 0.17), fill(CREAM), [0.62, 0.82, 0], [0, 0, -0.2]));
      for (let i = 0; i < 4; i++) {
        g.add(part(T.BoxGeometry(0.04, 0.15, 0.18), fill(INK), [0.36 + i * 0.09, 0.68 - i * 0.03, 0], [0, 0, -0.4]));
      }
      g.add(part(T.ConeGeometry(0.06, 0.16, 4), fill(INK), [0.54, 0.94, 0.06]));
      g.add(part(T.ConeGeometry(0.06, 0.16, 4), fill(INK), [0.54, 0.94, -0.06]));
      g.add(part(T.SphereGeometry(0.035, 8, 8), fill(INK), [0.72, 0.86, 0.05]));
      g.add(part(T.CapsuleGeometry(0.05, 0.3, 6, 8), fill(INK), [-0.5, 0.3, 0], [0, 0, 1.2]));
      return g;
    },
  },
  {
    key: "roots",
    match: /raízes|seiva|veias/i,
    name: "as raízes",
    latin: "veias da seiva",
    build(T, { part, fill, ink }) {
      const g = new T.Group();
      const branch = (pts, r, col) => {
        const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
        g.add(part(new T.TubeGeometry(curve, 40, r, 8, false), fill(col)));
      };
      branch(
        [
          [0, -0.9, 0],
          [0.04, -0.2, 0.05],
          [-0.1, 0.5, 0],
        ],
        0.075,
        CORAL
      );
      branch(
        [
          [0.02, -0.1, 0.02],
          [-0.42, 0.1, 0.1],
          [-0.72, -0.1, 0.16],
        ],
        0.05,
        CORAL
      );
      branch(
        [
          [0.02, -0.15, 0],
          [0.4, 0.02, -0.1],
          [0.66, 0.3, -0.16],
        ],
        0.05,
        CORAL
      );
      branch(
        [
          [-0.1, 0.5, 0],
          [-0.34, 0.86, 0],
        ],
        0.035,
        MINT
      );
      branch(
        [
          [-0.1, 0.5, 0],
          [0.14, 0.92, 0.06],
        ],
        0.035,
        MINT
      );
      for (let i = 0; i < 3; i++) {
        const leaf = part(T.SphereGeometry(0.12, 14, 10), fill(MINT), [0.1 + i * 0.12, 0.94 + i * 0.04, 0]);
        leaf.scale.set(1.5, 0.45, 0.6);
        g.add(leaf);
      }
      g.add(part(T.SphereGeometry(0.32, 18, 14), fill(PLUM), [0, -0.9, 0]));
      return g;
    },
  },
  {
    key: "camel",
    match: /camelo/i,
    name: "o camelo",
    latin: "cavalo sem sede",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.CapsuleGeometry(0.24, 0.6, 8, 14), fill(YELLOW), [0, 0.25, 0], [0, 0, Math.PI / 2]));
      g.add(part(T.SphereGeometry(0.26, 16, 12), fill(YELLOW), [-0.08, 0.5, 0]));
      g.add(part(T.SphereGeometry(0.24, 16, 12), fill(YELLOW), [0.28, 0.48, 0]));
      for (const [x, z] of [
        [-0.3, -0.13],
        [-0.3, 0.13],
        [0.3, -0.13],
        [0.3, 0.13],
      ]) {
        g.add(part(T.CylinderGeometry(0.055, 0.05, 0.66, 8), fill(YELLOW), [x, -0.14, z]));
      }
      g.add(part(T.CapsuleGeometry(0.1, 0.4, 6, 10), fill(YELLOW), [0.56, 0.6, 0], [0, 0, -0.85]));
      g.add(part(T.BoxGeometry(0.28, 0.14, 0.15), fill(YELLOW), [0.76, 0.8, 0]));
      g.add(part(T.SphereGeometry(0.03, 6, 6), ink(), [0.82, 0.84, 0.08]));
      g.add(part(T.SphereGeometry(0.03, 6, 6), ink(), [0.82, 0.84, -0.08]));
      // a dry canteen, because it never drinks
      const flask = part(T.CylinderGeometry(0.1, 0.1, 0.16, 12), fill(CYAN), [-0.5, 0.4, 0.18]);
      g.add(flask);
      return g;
    },
  },
  {
    key: "turtle",
    match: /tartaruga|parede/i,
    name: "a tartaruga",
    latin: "por dentro é parede",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      const shell = part(T.SphereGeometry(0.52, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2), fill(MINT), [0, 0.02, 0]);
      g.add(shell);
      // the wall inside the shell
      for (let row = 0; row < 2; row++) {
        for (let i = -1; i <= 1; i++) {
          g.add(part(T.BoxGeometry(0.16, 0.07, 0.03), ink(), [i * 0.18, 0.16 + row * 0.14, 0.42 - row * 0.1]));
        }
      }
      g.add(part(T.SphereGeometry(0.15, 14, 12), fill(YELLOW), [0.52, 0.06, 0]));
      g.add(part(T.SphereGeometry(0.03, 6, 6), ink(), [0.6, 0.1, 0.08]));
      for (const [x, z] of [
        [-0.34, -0.28],
        [-0.34, 0.28],
        [0.3, -0.3],
        [0.3, 0.3],
      ]) {
        g.add(part(T.CapsuleGeometry(0.06, 0.12, 6, 8), fill(YELLOW), [x, -0.12, z], [0.4, 0, 0]));
      }
      g.add(part(T.ConeGeometry(0.06, 0.2, 6), fill(MINT), [-0.52, 0.04, 0], [0, 0, 1.57]));
      return g;
    },
  },
  {
    key: "foal",
    match: /potrinho|égua|bezerro/i,
    name: "o potrinho",
    latin: "bezerro da égua",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.CapsuleGeometry(0.22, 0.5, 8, 14), fill(CYAN), [0, 0.24, 0], [0, 0, Math.PI / 2]));
      for (const [x, z] of [
        [-0.26, -0.12],
        [-0.26, 0.12],
        [0.26, -0.12],
        [0.26, 0.12],
      ]) {
        g.add(part(T.CylinderGeometry(0.05, 0.042, 0.72, 8), fill(CYAN), [x, -0.16, z]));
      }
      g.add(part(T.CapsuleGeometry(0.1, 0.42, 6, 12), fill(CYAN), [0.4, 0.6, 0], [0, 0, -0.62]));
      g.add(part(T.BoxGeometry(0.3, 0.15, 0.16), fill(CYAN), [0.58, 0.88, 0], [0, 0, -0.2]));
      g.add(part(T.SphereGeometry(0.035, 8, 8), ink(), [0.64, 0.92, 0.07]));
      g.add(part(T.SphereGeometry(0.035, 8, 8), ink(), [0.64, 0.92, -0.07]));
      g.add(part(T.ConeGeometry(0.07, 0.16, 4), fill(CORAL), [0.44, 0.95, 0.05], [0, 0, 0.2]));
      g.add(part(T.ConeGeometry(0.07, 0.16, 4), fill(CORAL), [0.44, 0.95, -0.05], [0, 0, 0.2]));
      return g;
    },
  },
  {
    key: "swords",
    match: /batalha|trégua/i,
    name: "a batalha",
    latin: "começo da trégua",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      const sword = (dir) => {
        const s = new T.Group();
        const blade = part(T.BoxGeometry(0.09, 1.15, 0.03), fill(CREAM), [0, 0.55, 0]);
        s.add(blade);
        s.add(part(T.BoxGeometry(0.34, 0.06, 0.07), fill(YELLOW), [0, 0.0, 0]));
        s.add(part(T.CylinderGeometry(0.04, 0.04, 0.3, 8), fill(CORAL), [0, -0.16, 0]));
        s.add(part(T.SphereGeometry(0.055, 10, 8), fill(CORAL), [0, -0.32, 0]));
        s.rotation.z = dir * 0.5;
        return s;
      };
      const a = sword(1);
      const b = sword(-1);
      b.scale.x = -1;
      g.add(a, b);
      // the white flag of the truce already tied to a blade
      g.add(part(T.CylinderGeometry(0.015, 0.015, 0.9, 6), fill(INK), [0.34, 0.3, 0.2]));
      const flag = part(T.PlaneGeometry(0.44, 0.28, 8, 4), fill(CREAM), [0.56, 0.66, 0.2], [0, 0.2, 0]);
      g.add(flag);
      return g;
    },
  },
  {
    key: "parrot",
    match: /papagaio|dragão/i,
    name: "o papagaio",
    latin: "um dragão miniatura",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.SphereGeometry(0.34, 20, 16), fill(MINT), [0, 0.1, 0]));
      g.add(part(T.SphereGeometry(0.19, 16, 12), fill(MINT), [0.26, 0.44, 0]));
      g.add(part(T.ConeGeometry(0.07, 0.2, 8), fill(YELLOW), [0.42, 0.42, 0.02], [0, 0, -1.3]));
      g.add(part(T.SphereGeometry(0.045, 8, 8), ink(), [0.32, 0.5, 0.11]));
      g.add(part(T.SphereGeometry(0.045, 8, 8), ink(), [0.32, 0.5, -0.11]));
      // dragon wings
      for (const s of [-1, 1]) {
        const wing = part(T.ConeGeometry(0.3, 0.7, 3), fill(CORAL), [0, 0.2, s * 0.34], [s * 0.4, 0, s * 1.2]);
        wing.scale.z = 0.28;
        g.add(wing);
      }
      // mini horns
      g.add(part(T.ConeGeometry(0.045, 0.16, 5), fill(YELLOW), [0.2, 0.62, 0.07]));
      g.add(part(T.ConeGeometry(0.045, 0.16, 5), fill(YELLOW), [0.2, 0.62, -0.07]));
      // tail feathers
      for (let i = -1; i <= 1; i++) {
        g.add(part(T.BoxGeometry(0.05, 0.5, 0.1), fill(CYAN), [-0.4, -0.02, i * 0.08], [0, 0, 0.5 + i * 0.1]));
      }
      const perch = part(T.CylinderGeometry(0.035, 0.035, 1.1, 8), fill(PLUM), [-0.1, -0.36, 0], [0, 0, Math.PI / 2]);
      g.add(perch);
      return g;
    },
  },
  {
    key: "bacteria",
    match: /bactérias|cultura/i,
    name: "a cultura",
    latin: "bactérias num meio",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      const dish = part(T.CylinderGeometry(0.62, 0.58, 0.1, 32), fill("#CFE9F2"), [0, -0.22, 0]);
      dish.material.transparent = true;
      dish.material.opacity = 0.55;
      g.add(dish);
      g.add(part(T.TorusGeometry(0.6, 0.035, 8, 36), fill(CREAM), [0, -0.17, 0], [Math.PI / 2, 0, 0]));
      for (let i = 0; i < 7; i++) {
        const a = seeded(i * 3.1) * Math.PI * 2;
        const r = 0.14 + seeded(i * 7.7) * 0.36;
        const col = [CORAL, YELLOW, MINT, CYAN, PLUM][i % 5];
        const rod = part(T.CapsuleGeometry(0.055, 0.16 + seeded(i) * 0.16, 6, 10), fill(col), [Math.cos(a) * r, -0.1, Math.sin(a) * r], [seeded(i * 2) * 1.2, a, seeded(i * 5) * 0.8]);
        g.add(rod);
        for (let k = 0; k < 3; k++) {
          g.add(
            part(
              T.CylinderGeometry(0.008, 0.008, 0.16, 4),
              fill(CREAM),
              [Math.cos(a) * r + 0.07, -0.14, Math.sin(a) * r + 0.05],
              [1.2, a + k * 0.4, 0.6]
            )
          );
        }
      }
      return g;
    },
  },
  {
    key: "paulo",
    match: /paulo|ele faz|minutinho/i,
    name: "o paulo",
    latin: "ele faz… um minutinho!",
    build(T, { part, ink, fill }) {
      const g = new T.Group();
      g.add(part(T.SphereGeometry(0.26, 18, 14), fill(CREAM), [0, 0.62, 0]));
      g.add(part(T.CapsuleGeometry(0.18, 0.3, 8, 14), fill(CORAL), [0, 0.16, 0]));
      g.add(part(T.CylinderGeometry(0.055, 0.05, 0.34, 8), fill(PLUM), [-0.1, -0.28, 0], [0, 0, 0.1]));
      g.add(part(T.CylinderGeometry(0.055, 0.05, 0.34, 8), fill(PLUM), [0.1, -0.28, 0], [0, 0, -0.1]));
      g.add(part(T.CylinderGeometry(0.045, 0.045, 0.36, 8), fill(CORAL), [-0.24, 0.2, 0], [0, 0, 1.2]));
      g.add(part(T.CylinderGeometry(0.045, 0.045, 0.36, 8), fill(CORAL), [0.24, 0.26, 0], [0, 0, -1.9]));
      g.add(part(T.CylinderGeometry(0.3, 0.3, 0.04, 20), fill(YELLOW), [0, 0.84, 0]));
      g.add(part(T.CylinderGeometry(0.16, 0.19, 0.16, 16), fill(YELLOW), [0, 0.92, 0]));
      g.add(part(T.SphereGeometry(0.03, 6, 6), ink(), [-0.08, 0.64, 0.22]));
      g.add(part(T.SphereGeometry(0.03, 6, 6), ink(), [0.08, 0.64, 0.22]));
      return g;
    },
  },
];

/* ------------------------------------------------------------------ world */

export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  injectStyles();
  const scope = makeScope();

  const root = document.createElement("div");
  root.className = "cult-world";

  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "cult-bg";
  const glCanvas = document.createElement("canvas");
  glCanvas.className = "cult-gl";
  const inkCanvas = document.createElement("canvas");
  inkCanvas.className = "cult-ink";

  const top = document.createElement("div");
  top.className = "cult-top";
  top.innerHTML = `
    <div class="cult-nav">
      <button type="button" class="cult-oval" data-act="close">← parede</button>
      <button type="button" class="cult-oval" data-act="prev">◀</button>
      <button type="button" class="cult-oval" data-act="next">▶</button>
    </div>
    <div class="cult-crest">
      <b>canções curiosas</b>
      <span>palavra cantada · ${new Date().getFullYear()} recap</span>
    </div>
    <div class="cult-stampbox">
      <canvas class="cult-stamp-ring" width="208" height="208"></canvas>
      <div class="cult-stamp-in"><b>${String(song.rank).padStart(2, "0")}</b><span>${song.scrobbles}×</span></div>
    </div>
  `;

  const plate = document.createElement("div");
  plate.className = "cult-plate";
  plate.innerHTML = `<div class="num"></div><div class="name"></div><div class="latin"></div>`;

  const lyricCol = document.createElement("div");
  lyricCol.className = "cult-lyriccol";

  const shelfWrap = document.createElement("div");
  shelfWrap.className = "cult-shelfwrap";
  shelfWrap.innerHTML = `<div class="cult-shelf"></div><div class="cult-shelfline"></div>`;
  const shelf = shelfWrap.querySelector(".cult-shelf");

  const hint = document.createElement("div");
  hint.className = "cult-hint";
  hint.textContent = "arraste para girar · clique na criatura";

  root.append(bgCanvas, glCanvas, plate, lyricCol, shelfWrap, hint, inkCanvas, top);
  world.appendChild(root);

  const lyric = mountLyrics(lyricCol, track, controls, {
    style: "stack",
    align: "left",
    size: "clamp(24px, 2.9vw, 44px)",
    ink: CREAM,
    dim: "rgba(251,242,225,.34)",
    accent: CORAL,
  });
  scope.add(() => lyric.dispose?.());

  const transport = mountTransport({
    root,
    controls,
    track,
    song,
    variant: "corner",
    theme: { ink: CREAM, dim: "rgba(251,242,225,.55)", accent: CORAL, accent2: CYAN, bg: "rgba(36,28,78,.55)", border: "rgba(251,242,225,.28)" },
  });
  scope.add(() => transport.dispose());

  top.querySelector('[data-act="close"]').addEventListener("click", () => controls.close());
  top.querySelector('[data-act="prev"]').addEventListener("click", () => controls.prev());
  top.querySelector('[data-act="next"]').addEventListener("click", () => controls.next());

  /* stamp: hand-drawn oval prize badge, echoing the cover's "prêmio" seal */
  const stampCtx = top.querySelector(".cult-stamp-ring").getContext("2d");
  (function drawStamp() {
    stampCtx.setTransform(2, 0, 0, 2, 0, 0);
    stampCtx.clearRect(0, 0, 104, 104);
    stampCtx.strokeStyle = YELLOW;
    stampCtx.lineWidth = 2.2;
    for (let k = 0; k < 3; k++) {
      stampCtx.beginPath();
      for (let i = 0; i <= 44; i++) {
        const a = (i / 44) * Math.PI * 2;
        const rr = 0.5 + (k - 1) * 0.06;
        const wob = 1 + Math.sin(a * 7 + k * 2) * 0.014;
        const x = 52 + Math.cos(a) * 46 * wob * rr * 1.06;
        const y = 52 + Math.sin(a) * 46 * wob * rr;
        if (i === 0) stampCtx.moveTo(x, y);
        else stampCtx.lineTo(x, y);
      }
      stampCtx.closePath();
      stampCtx.stroke();
    }
  })();

  /* ---------------------------------------------------------- paper field */
  const bgCtx = bgCanvas.getContext("2d");
  const inkCtx = inkCanvas.getContext("2d");
  let width = w;
  let height = h;
  let ratio = dpr;

  // Strip the periwinkle ground out of the cover so its doodle line-work can
  // float as parallax paper texture — the world is literally made of the art.
  let doodleTex = null;
  if (coverImg) {
    try {
      doodleTex = imageToAlpha(coverImg, { ground: PAPER, tolerance: 62, feather: 60 });
    } catch {
      doodleTex = null;
    }
  }

  // fixed doodle marks: eyes, spirals, arrows, stars (the cover's vocabulary)
  const marks = Array.from({ length: 26 }, (_, i) => ({
    x: seeded(i * 11 + 1),
    y: seeded(i * 11 + 2),
    kind: Math.floor(seeded(i * 11 + 3) * 5),
    size: 12 + seeded(i * 11 + 4) * 46,
    rot: seeded(i * 11 + 5) * Math.PI * 2,
    seed: i * 3.7 + 1,
  }));

  /* ------------------------------------------------------------- three.js */
  let kit = null;
  let orbit = null;
  let picker = null;
  let toonGradient = null;
  let exhibitRoot = null;
  let currentGroup = null;
  let currentKey = null;
  let enterAt = 0;
  let flashAt = -9;
  let hovered = false;
  let hoverGlow = 0;

  const pointer = makePointer(root, {
    onDown: () => {
      // click = the specimen hops; drag = orbit (distinguished on pointerup)
    },
    onUp: (st, e, moved) => {
      if (moved < 8) poke();
    },
  });
  scope.add(() => pointer.dispose());

  function makeFill(colorHex) {
    return new THREE.MeshToonMaterial({ color: new THREE.Color(colorHex), gradientMap: toonGradient });
  }
  let THREE = null;
  // Specimen builders read like plain calls (`T.SphereGeometry(...)`) for
  // legibility, so hand them a proxy that constructs three.js classes either way.
  let G = null;
  function makeGeoProxy(T) {
    return new Proxy(
      {},
      {
        get(_, key) {
          const Cls = T[key];
          if (typeof Cls !== "function") return Cls;
          function Wrapped(...args) {
            return new Cls(...args);
          }
          Wrapped.prototype = Cls.prototype;
          return Wrapped;
        },
      }
    );
  }

  function part(geo, material, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(...pos);
    m.rotation.set(...rot);
    const hull = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(INK), side: THREE.BackSide }));
    hull.scale.multiplyScalar(1.055);
    m.add(hull);
    return m;
  }

  const findCurio = (text) => CURIOS.find((c) => c.match.test(text || "")) || null;

  // lyric cue list (mirrors the kit's own dedupe so shelf clicks line up)
  const cueTimes = (() => {
    const out = [];
    for (const c of track.lyrics || []) {
      const text = (c.text || "").trim();
      if (!text) continue;
      if (out.length && Math.abs(out[out.length - 1].t - c.t) < 0.3) continue;
      out.push({ t: c.t, text });
    }
    return out;
  })();

  const shelfButtons = new Map();
  function addSpecimen(curio, cueT) {
    if (shelfButtons.has(curio.key)) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cult-spec";
    btn.title = `${curio.name} — ${curio.latin}`;
    const c = document.createElement("canvas");
    c.width = 34 * 2;
    c.height = 40 * 2;
    const cx = c.getContext("2d");
    cx.scale(2, 2);
    drawGlyph(cx, curio.key, 34, 40, CREAM);
    btn.appendChild(c);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      controls.seek(Math.max(0, cueT + 0.05));
    });
    shelf.appendChild(btn);
    shelfButtons.set(curio.key, btn);
  }

  function setSpecimenNow(key) {
    for (const [k, b] of shelfButtons) b.classList.toggle("is-now", k === key);
  }

  function buildCurio(curio) {
    const g = curio.build(G, { part, ink: () => new THREE.MeshBasicMaterial({ color: new THREE.Color(INK) }), fill: makeFill, shape: null });
    g.userData.curio = curio;
    return g;
  }

  function spawn(key, tNow, instant = false) {
    if (currentGroup) {
      const old = currentGroup;
      let age = 0;
      const fade = (dt) => {
        age += dt;
        const k = clamp(age / 0.42, 0, 1);
        old.scale.setScalar(1 - ease.outCubic(k) * 0.9);
        old.position.y += dt * 0.9;
        old.rotation.y += dt * 2.4;
        if (k >= 1) {
          exhibitRoot.remove(old);
          return true;
        }
        return false;
      };
      fading.push(fade);
      currentGroup = null;
    }
    const curio = CURIOS.find((c) => c.key === key);
    if (!curio) return;
    const g = buildCurio(curio);
    g.userData.instant = instant;
    g.scale.setScalar(instant ? 1 : 0.001);
    exhibitRoot.add(g);
    currentGroup = g;
    currentKey = key;
    enterAt = tNow;
    plate.querySelector(".num").textContent = `espécime nº ${String(shelfButtons.size + 1).padStart(2, "0")}`;
    plate.querySelector(".name").textContent = curio.name;
    plate.querySelector(".latin").textContent = curio.latin;
    plate.style.opacity = "1";
  }
  const fading = [];

  function poke() {
    if (!currentGroup) return;
    flashAt = perfNow;
    currentGroup.userData.hop = 0.001;
    burst();
  }

  let perfNow = 0;
  let sparks = [];

  function burst() {
    if (!exhibitCenter) return;
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 220;
      sparks.push({
        x: exhibitCenter.x,
        y: exhibitCenter.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.7 + Math.random() * 0.5,
        age: 0,
        kind: Math.floor(Math.random() * 3),
      });
    }
  }

  let exhibitCenter = null;

  /* ------------------------------------------------------------ main draw */
  const tracker = makeBeatTracker(4);
  let layout = {};

  function computeLayout() {
    const size = Math.min(width, height) * 0.66;
    layout = {
      ex: width * (width < 900 ? 0.5 : 0.645),
      ey: height * (width < 900 ? 0.4 : 0.44),
      size,
      shelfBottom: 78,
      plateX: width * (width < 900 ? 0.5 : 0.645) - size * 0.27,
      plateY: height * (width < 900 ? 0.4 : 0.44) + size * 0.38,
      lyricTop: height * (width < 900 ? 0.60 : 0.28),
    };
    plate.style.left = `${Math.round(layout.plateX)}px`;
    plate.style.top = `${Math.round(layout.plateY)}px`;
    lyricCol.style.top = `${Math.round(layout.lyricTop)}px`;
  }

  async function initGl() {
    kit = await makeThreeKit({
      container: root,
      canvas: glCanvas,
      alpha: true,
      antialias: true,
      fov: 36,
      near: 0.1,
      far: 60,
      w: width,
      h: height,
      cameraPosition: [0, 0.5, 5.2],
    });
    THREE = kit.THREE;
    G = makeGeoProxy(THREE);
    kit.renderer.setClearAlpha(0);

    // 3-step toon ramp → children's-book cel shading, not plastic PBR
    const data = new Uint8Array([70, 150, 255]);
    toonGradient = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
    toonGradient.needsUpdate = true;
    toonGradient.minFilter = THREE.NearestFilter;
    toonGradient.magFilter = THREE.NearestFilter;

    kit.scene.add(new THREE.AmbientLight(new THREE.Color(CREAM), 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(2.4, 4.2, 3.4);
    kit.scene.add(key);
    const rim = new THREE.DirectionalLight(new THREE.Color(CYAN), 0.9);
    rim.position.set(-4, 1.4, -3);
    kit.scene.add(rim);

    exhibitRoot = new THREE.Group();
    kit.scene.add(exhibitRoot);

    orbit = makeOrbitCam(kit.camera, pointer, {
      target: { x: 0, y: 0.1, z: 0 },
      radius: 5.0,
      phi: 1.28,
      theta: 0.5,
      phiMin: 0.5,
      phiMax: 2.2,
      radiusMin: 3.2,
      radiusMax: 8.5,
      damping: 7,
      speed: 0.0055,
    });
    picker = makePicker(THREE, kit.camera, pointer);

    // specimen plinth: concentric ink rings floating under the model
    const ringGeo = new THREE.TorusGeometry(0.95, 0.007, 4, 96);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(i === 1 ? YELLOW : CREAM), transparent: true, opacity: i === 1 ? 0.5 : 0.22 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.82 - i * 0.015;
      ring.scale.setScalar(1 + i * 0.16);
      exhibitRoot.add(ring);
    }
  }

  computeLayout();
  const ready = initGl().then(() => {
    if (glCanvas.width < 4) kit.resize(width, height, ratio);
  });
  scope.add(() => {
    if (kit) kit.dispose();
  });

  let lastCurioKey = null;
  let lastActiveT = null;

  return {
    onClockStatus(label, isYt) {
      transport.setClockLabel(isYt);
    },
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr || ratio;
      computeLayout();
      paintBackground(0, 0);
      fitCanvas(inkCanvas, width, height, ratio);
      if (kit) kit.resize(width, height, ratio);
    },
    draw(dt, t, snd, dur) {
      perfNow = t;
      const trk = tracker.step(dt, t, snd);
      pointer.update(dt);
      lyric.update(t, snd);
      transport.update(t, dur);

      // ---- which specimen belongs to the current line?
      let active = null;
      let activeIdx = -1;
      for (let i = 0; i < cueTimes.length; i++) if (cueTimes[i].t <= t + 0.12) activeIdx = i;
      if (activeIdx >= 0) active = cueTimes[activeIdx];
      const curio = active ? findCurio(active.text) : null;
      // when mounting (or seeking) mid-song, back-fill the shelf and cabinet with
      // every specimen the song has already named — the museum is never empty
      if (curio && kit) {
        for (let i = 0; i < activeIdx; i++) {
          const c = findCurio(cueTimes[i].text);
          if (c && !shelfButtons.has(c.key)) addSpecimen(c, cueTimes[i].t);
        }
      }
      if (curio && curio.key !== currentKey && kit) {
        addSpecimen(curio, active.t);
        setSpecimenNow(curio.key);
        // when the world mounts mid-song (or you scrub), the specimen is
        // already there — only fresh cues get the draw-on entrance
        spawn(curio.key, t, t - active.t > 1.1);
      } else if (curio) {
        setSpecimenNow(curio.key);
      }
      if (!curio) plate.style.opacity = "0";

      // ---- background paper
      paintBackground(t, snd, trk);

      // ---- 3D exhibit
      if (kit) {
        try {
        for (let i = fading.length - 1; i >= 0; i--) if (fading[i](dt)) fading.splice(i, 1);
        const k = orbit.update(dt);
        if (currentGroup) {
          const age = t - enterAt;
          const instant = Boolean(currentGroup.userData.instant);
          const s = instant ? 1 : ease.outElastic(clamp(age / 0.9, 0, 1));
          const base = 0.92;
          currentGroup.scale.setScalar(Math.max(0.001, base * s));
          currentGroup.rotation.y += dt * (0.5 + snd.rms * 1.2);
          currentGroup.position.y = Math.sin(t * 1.5) * 0.045 + (currentGroup.userData.hop || 0);
          if (currentGroup.userData.hop) {
            currentGroup.userData.hop *= Math.exp(-dt * 6);
            if (currentGroup.userData.hop < 0.004) currentGroup.userData.hop = 0;
          }
          // lean toward the cursor while hovering
          const targetTiltX = pointer.state.inside ? -pointer.state.ny * 0.16 : 0;
          const targetTiltZ = pointer.state.inside ? pointer.state.nx * 0.14 : 0;
          currentGroup.rotation.x += (targetTiltX - currentGroup.rotation.x) * clamp(dt * 4, 0, 1);
          currentGroup.rotation.z += (targetTiltZ - currentGroup.rotation.z) * clamp(dt * 4, 0, 1);
          // beat squash
          const sq = 1 + snd.kick * 0.035;
          currentGroup.scale.y *= sq;
          currentGroup.scale.x *= 1 / Math.sqrt(sq);
          // cursor proximity → crest flash
          const hit = picker.pick([currentGroup]);
          const wasHover = hovered;
          hovered = Boolean(hit);
          if (hovered && !wasHover) hoverGlow = 0.001;
          hoverGlow = Math.max(0, (hoverGlow || 0) - dt * 2);
        }
        kit.render();
        // screen-space anchor for the nameplate + sparks
        exhibitCenter = { x: layout.ex, y: layout.ey + 20 };
        } catch (err) {
          plate.querySelector(".num").textContent = `ERR ${String(err && err.message).slice(0, 80)}`;
        }
      }

      // ---- hand-drawn overlay (underlines, sparks, doodles on top)
      inkCtx.clearRect(0, 0, width, height);
      const curEl = lyricCol.querySelector(".ak-cur");
      if (curEl && curEl.textContent) {
        const r = curEl.getBoundingClientRect();
        const rr = root.getBoundingClientRect();
        const x = r.left - rr.left;
        const y = r.top - rr.top + r.height - 4;
        const wdt = r.width;
        const p = clamp(((t - (active?.t ?? 0)) / 2.6) % 1, 0, 1);
        const pts = [];
        const n = 16;
        for (let i = 0; i <= n; i++) {
          const u = (i / n) * p;
          pts.push([x + u * wdt, y + Math.sin(u * 9 + t * 0.6) * 2.4 + 3]);
        }
        if (pts.length > 1) sketchStroke(inkCtx, pts, { color: CORAL, width: 3.4, seed: 4, jitter: 1.6 });
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 620 * dt;
        const a = clamp(1 - s.age / s.life, 0, 1);
        if (a <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        inkCtx.save();
        inkCtx.globalAlpha = a;
        inkCtx.strokeStyle = [CORAL, YELLOW, CREAM][s.kind];
        inkCtx.lineWidth = 2.2;
        inkCtx.beginPath();
        if (s.kind === 0) {
          inkCtx.arc(s.x, s.y, 5 * a + 1.5, 0, Math.PI * 2);
        } else if (s.kind === 1) {
          inkCtx.moveTo(s.x - 4, s.y);
          inkCtx.lineTo(s.x + 4, s.y);
          inkCtx.moveTo(s.x, s.y - 4);
          inkCtx.lineTo(s.x, s.y + 4);
        } else {
          inkCtx.moveTo(s.x - 5, s.y + 3);
          inkCtx.quadraticCurveTo(s.x, s.y - 6, s.x + 5, s.y + 3);
        }
        inkCtx.stroke();
        inkCtx.restore();
      }
    },
    dispose() {
      scope.dispose();
      root.remove();
    },
  };

  /* ------------------------------------------------------ background paint */
  function paintBackground(t, snd, trk) {
    const ctx = fitCanvas(bgCanvas, width, height, ratio);
    ctx.clearRect(0, 0, width, height);

    // matte periwinkle paper with a soft radial lift behind the exhibit
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, width, height);
    const g = ctx.createRadialGradient(layout.ex, layout.ey, 40, layout.ex, layout.ey, Math.max(width, height) * 0.72);
    g.addColorStop(0, "rgba(126,132,210,0.55)");
    g.addColorStop(0.45, "rgba(85,91,168,0.15)");
    g.addColorStop(1, "rgba(30,24,70,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    // the cover's ink line-work, kept to a whisper of paper texture
    if (doodleTex) {
      const drift = (pointer.state.nx || 0) * 10;
      ctx.save();
      ctx.globalAlpha = 0.05;
      const tileW = width * 1.06;
      const tileH = tileW * (doodleTex.height / doodleTex.width);
      ctx.drawImage(doodleTex, -tileW * 0.03 + drift, -tileH * 0.06, tileW, tileH);
      ctx.restore();
    }

    // the cabinet wall: a faint grid of specimen cells that fills up as the
    // song names each creature — the museum assembles itself behind the exhibit
    const cols = Math.max(6, Math.round(width / 210));
    const rows = 4;
    const cellW = width / cols;
    const cellH = (height * 0.74) / rows;
    const collected = [...shelfButtons.keys()];
    ctx.save();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = c * cellW + cellW / 2;
        const cy = 8 + r * cellH + cellH / 2;
        const idx = r * cols + c;
        ctx.globalAlpha = 0.07;
        ctx.strokeStyle = CREAM;
        ctx.lineWidth = 1;
        ctx.strokeRect(c * cellW + 6, 8 + r * cellH + 6, cellW - 12, cellH - 12);
        const key = collected[idx];
        if (key) {
          const isNow = key === currentKey;
          ctx.globalAlpha = isNow ? 0.3 : 0.15;
          drawGlyph(ctx, key, 0, 0, CREAM, { clear: false, cx, cy, s: Math.min(cellW, cellH) * 0.22, lineWidth: 1.5 });
        } else {
          ctx.globalAlpha = 0.05;
          ctx.fillStyle = CREAM;
          ctx.font = '9px "JetBrains Mono", monospace';
          ctx.textAlign = "center";
          ctx.fillText("—", cx, cy + 3);
        }
      }
    }
    ctx.restore();

    // hand-drawn vocabulary of the cover: eyes, spirals, arrows, stars, grids
    ctx.save();
    ctx.globalAlpha = 0.2;
    for (const m of marks) {
      const bob = Math.sin(t * 0.7 + m.seed) * 3;
      const mx = m.x * width + (pointer.state.nx || 0) * 6;
      const my = m.y * height + bob;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(m.rot + Math.sin(t * 0.3 + m.seed) * 0.04);
      const s = m.size;
      if (m.kind === 0) {
        // eye
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.6, s * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.12, 0, Math.PI * 2);
        ctx.stroke();
      } else if (m.kind === 1) {
        // spiral
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = i / 40 * Math.PI * 3.4;
          const rr = (i / 40) * s * 0.5;
          const x = Math.cos(a) * rr;
          const y = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (m.kind === 2) {
        // arrow
        ctx.beginPath();
        ctx.moveTo(-s * 0.5, 0);
        ctx.lineTo(s * 0.5, 0);
        ctx.moveTo(s * 0.2, -s * 0.2);
        ctx.lineTo(s * 0.5, 0);
        ctx.lineTo(s * 0.2, s * 0.2);
        ctx.stroke();
      } else if (m.kind === 3) {
        // sparkle star
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * s * 0.08, Math.sin(a) * s * 0.08);
          ctx.lineTo(Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34);
          ctx.stroke();
        }
      } else {
        // hatch grid
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(-s * 0.34, i * s * 0.16);
          ctx.lineTo(s * 0.34, i * s * 0.16);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.restore();

    // soft spotlight pool on the paper beneath the exhibit
    const pool = ctx.createRadialGradient(layout.ex, layout.ey + layout.size * 0.26, 8, layout.ex, layout.ey + layout.size * 0.26, layout.size * 0.44);
    pool.addColorStop(0, "rgba(210,216,255,0.16)");
    pool.addColorStop(0.55, "rgba(180,186,240,0.06)");
    pool.addColorStop(1, "rgba(85,91,168,0)");
    ctx.fillStyle = pool;
    ctx.fillRect(layout.ex - layout.size * 0.5, layout.ey - layout.size * 0.2, layout.size, layout.size * 0.9);

    // beat-locked pulse ring around the plinth
    if (trk?.onDownbeat) {
      ctx.save();
      ctx.strokeStyle = "rgba(231,111,99,0.42)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(layout.ex, layout.ey + layout.size * 0.245, layout.size * (0.24 + snd.kick * 0.05), layout.size * (0.06 + snd.kick * 0.014), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawGrain(ctx, width, height, t, 0.055, 160);
  }
}
