// album_kit.js — shared, *optional* plumbing for the bespoke album worlds.
//
// Design rule: the kit only wires the boring parts (pointer math, canvas fit,
// three.js scaffold, studio env, lyric flow engines, transport variants).
// Every visual decision — palette, type, layout, motion, material — belongs to
// the individual world file. No two worlds should share a look just because
// they share this kit.
//
// Import what you need:
//   import { injectStyle, makeScope, fitCanvas, makePointer } from "./album_kit.js";

import { clamp } from "../rhythm.js";
import { wireTransport } from "./world_kit.js";

/* ------------------------------------------------------------------ utils */

export function injectStyle(id, css) {
  if (document.getElementById(id)) return;
  const st = document.createElement("style");
  st.id = id;
  st.textContent = css;
  document.head.appendChild(st);
}

// Collect teardown callbacks so dispose() is never forgotten.
export function makeScope() {
  const jobs = [];
  return {
    add(fn) {
      if (typeof fn === "function") jobs.push(fn);
      return fn;
    },
    dispose() {
      for (const fn of jobs.splice(0)) {
        try {
          fn();
        } catch {}
      }
    },
  };
}

export const ease = {
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outQuint: (x) => 1 - Math.pow(1 - x, 5),
  outBack: (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2),
  outElastic: (x) => (x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  smooth: (x) => x * x * (3 - 2 * x),
};

export function hexToRgba(hex, alpha = 1) {
  const h = String(hex).replace("#", "");
  const s = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(s, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function relativeLuminance(hex) {
  const h = String(hex).replace("#", "");
  const s = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(s, 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/* --------------------------------------------------------------- canvases */

// Size a canvas backing store to the viewport * dpr and return a ctx whose
// transform is already in CSS pixels.
export function fitCanvas(canvas, w, h, dpr) {
  const bw = Math.max(1, Math.floor(w * dpr));
  const bh = Math.max(1, Math.floor(h * dpr));
  if (canvas.width !== bw) canvas.width = bw;
  if (canvas.height !== bh) canvas.height = bh;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

// A reusable analog grain tile (cheap, cached by size/alpha bucket).
const grainCache = new Map();
export function grainTile(size = 128, alpha = 26) {
  const key = `${size}:${alpha}`;
  if (grainCache.has(key)) return grainCache.get(key);
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = alpha;
  }
  ctx.putImageData(img, 0, 0);
  grainCache.set(key, c);
  return c;
}

export function drawGrain(ctx, w, h, t, alpha = 0.06, size = 128) {
  if (alpha <= 0) return;
  const tile = grainTile(size, 26);
  const pat = ctx.createPattern(tile, "repeat");
  if (!pat) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const ox = Math.floor((t * 61) % size);
  const oy = Math.floor((t * 43) % size);
  ctx.translate(-ox, -oy);
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, w + size, h + size);
  ctx.restore();
}

// Hand-drawn looking stroke: subdivide and jitter with a deterministic seed so
// consecutive frames breathe but never shimmer.
export function sketchStroke(ctx, pts, opts = {}) {
  const { width = 1.6, color = "#000", seed = 1, jitter = 1.4, close = false, alpha = 1 } = opts;
  if (!pts || pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i];
    const j = Math.sin((i + seed) * 12.9898) * 43758.5453;
    const jx = ((j - Math.floor(j)) - 0.5) * jitter;
    const j2 = Math.sin((i + seed) * 78.233) * 43758.5453;
    const jy = ((j2 - Math.floor(j2)) - 0.5) * jitter;
    if (i === 0) ctx.moveTo(x + jx, y + jy);
    else ctx.lineTo(x + jx, y + jy);
  }
  if (close) ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

export function halftone(ctx, { x, y, w, h, step = 10, radius = 2.4, color = "#000", alpha = 1, value = () => 1 }) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  for (let yy = 0; yy < h; yy += step) {
    for (let xx = 0; xx < w; xx += step) {
      const r = radius * clamp(value(xx / w, yy / h), 0, 1);
      if (r < 0.25) continue;
      ctx.beginPath();
      ctx.arc(x + xx + step / 2, y + yy + step / 2, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Cut a white (or black) ground out of an image into true alpha. Used when a
// paper-white cover must live on a dark world (TASTE law #4: never blend modes).
export function imageToAlpha(img, { ground = "white", tolerance = 26, feather = 18 } = {}) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  let rr = 255;
  let gg = 255;
  let bb = 255;
  if (typeof ground === "string" && ground.startsWith("#")) {
    const s = ground.slice(1);
    const hex = s.length === 3 ? s.split("").map((x) => x + x).join("") : s;
    const n = parseInt(hex, 16);
    rr = (n >> 16) & 255;
    gg = (n >> 8) & 255;
    bb = n & 255;
  } else if (ground === "black") {
    rr = 0;
    gg = 0;
    bb = 0;
  } else if (Array.isArray(ground)) {
    [rr, gg, bb] = ground;
  }
  for (let i = 0; i < px.length; i += 4) {
    const d = Math.max(Math.abs(px[i] - rr), Math.abs(px[i + 1] - gg), Math.abs(px[i + 2] - bb));
    let a = 255;
    if (d < tolerance) a = 0;
    else if (d < tolerance + feather) a = Math.round(((d - tolerance) / feather) * 255);
    px[i + 3] = Math.min(px[i + 3], a);
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

// Downscale cover art to a soft blurred backdrop (for behind-type atmospheres).
export function blurredCover(img, w, h, blur = 48, tint = null) {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.floor(w));
  c.height = Math.max(2, Math.floor(h));
  const ctx = c.getContext("2d");
  ctx.filter = `blur(${blur}px)`;
  const scale = Math.max(w / img.width, h / img.height) * 1.12;
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  ctx.filter = "none";
  if (tint) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  return c;
}

/* ---------------------------------------------------------------- pointer */

// Normalized pointer with drag deltas, velocity, hover state and wheel input.
// Everything is registered on `el` and removed by dispose().
export function makePointer(el, opts = {}) {
  const state = {
    x: opts.w ? opts.w / 2 : 0,
    y: opts.h ? opts.h / 2 : 0,
    nx: 0,
    ny: 0,
    px: 0,
    py: 0,
    vx: 0,
    vy: 0,
    down: false,
    dragging: false,
    hover: false,
    wheel: 0,
    inside: false,
    lastMove: -1e9,
    t: 0,
  };
  let startX = 0;
  let startY = 0;
  const listeners = [];
  const on = (target, type, fn, o) => {
    target.addEventListener(type, fn, o);
    listeners.push(() => target.removeEventListener(type, fn, o));
  };

  const setFromEvent = (e) => {
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    state.vx = x - state.x;
    state.vy = y - state.y;
    state.x = x;
    state.y = y;
    state.nx = (x / Math.max(1, r.width)) * 2 - 1;
    state.ny = (y / Math.max(1, r.height)) * 2 - 1;
    state.inside = true;
    state.lastMove = state.t;
  };

  on(el, "pointermove", (e) => {
    setFromEvent(e);
    if (state.down) state.dragging = true;
    state.hover = true;
    opts.onMove?.(state, e);
  });
  on(el, "pointerdown", (e) => {
    setFromEvent(e);
    state.down = true;
    state.dragging = false;
    startX = state.x;
    startY = state.y;
    try {
      el.setPointerCapture?.(e.pointerId);
    } catch {}
    opts.onDown?.(state, e);
  });
  const up = (e) => {
    const moved = Math.hypot(state.x - startX, state.y - startY);
    state.down = false;
    state.dragging = false;
    opts.onUp?.(state, e, moved);
  };
  on(window, "pointerup", up);
  on(el, "pointerenter", () => {
    state.hover = true;
  });
  on(el, "pointerleave", () => {
    state.hover = false;
    state.inside = false;
    opts.onLeave?.();
  });
  on(
    el,
    "wheel",
    (e) => {
      state.wheel += e.deltaY;
      opts.onWheel?.(state, e);
    },
    { passive: true }
  );

  return {
    state,
    // Call once per frame with dt: eases velocity back to rest.
    update(dt) {
      state.t += dt;
      const k = Math.exp(-dt * 8);
      state.vx *= k;
      state.vy *= k;
      state.wheel *= Math.exp(-dt * 6);
    },
    dispose() {
      for (const off of listeners.splice(0)) off();
    },
  };
}

/* ------------------------------------------------------------- three.js */

// Lazy three.js scaffold. Only pays the import cost in worlds that ask for it.
export async function makeThreeKit(opts = {}) {
  const THREE = await import("../lib/three.module.min.js");
  const container = opts.container;
  const canvas = opts.canvas;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: opts.antialias !== false,
    alpha: opts.alpha !== false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(opts.maxDpr || 2, window.devicePixelRatio || 1));
  renderer.toneMapping = opts.toneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 1;
  if (opts.shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const scene = new THREE.Scene();
  if (opts.background) scene.background = new THREE.Color(opts.background);
  if (opts.fog) scene.fog = opts.fog(THREE);

  const camera = new THREE.PerspectiveCamera(opts.fov || 38, 1, opts.near || 0.1, opts.far || 120);
  if (opts.cameraPosition) camera.position.set(...opts.cameraPosition);

  let w = opts.w || container?.clientWidth || 1280;
  let h = opts.h || container?.clientHeight || 720;

  const kit = {
    THREE,
    renderer,
    scene,
    camera,
    get w() {
      return w;
    },
    get h() {
      return h;
    },
    resize(nw, nh, dpr) {
      w = Math.max(1, nw);
      h = Math.max(1, nh);
      if (dpr) renderer.setPixelRatio(Math.min(opts.maxDpr || 2, dpr));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    render() {
      renderer.render(scene, camera);
    },
    // High-contrast studio environment so physical materials never look like
    // flat vector shapes (TASTE law #3).
    addStudioEnv(colors = ["#ffffff"], opts2 = {}) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(opts2.base || 0x000000);
      const gaps = opts2.gaps || colors.length;
      colors.forEach((col, i) => {
        const a = (i / gaps) * Math.PI * 2;
        const dist = opts2.dist || 9;
        const panel = new THREE.Mesh(
          new THREE.PlaneGeometry(opts2.size || 7, opts2.height || 2.4),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(col), side: THREE.DoubleSide })
        );
        panel.position.set(Math.cos(a) * dist, opts2.y ?? 0.6, Math.sin(a) * dist);
        panel.lookAt(0, opts2.y ?? 0.6, 0);
        envScene.add(panel);
      });
      if (opts2.top !== false) {
        const top = new THREE.Mesh(
          new THREE.PlaneGeometry(20, 20),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(opts2.topColor || "#ffffff"), side: THREE.DoubleSide })
        );
        top.position.set(0, 12, 0);
        top.rotation.x = Math.PI / 2;
        envScene.add(top);
      }
      const target = pmrem.fromScene(envScene, 0.02);
      scene.environment = target.texture;
      pmrem.dispose();
      envScene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      return target;
    },
    raycaster() {
      return new THREE.Raycaster();
    },
    dispose() {
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose?.();
        const m = o.material;
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose?.());
        else m?.dispose?.();
        if (o.material?.map) o.material.map.dispose?.();
      });
      scene.clear?.();
      renderer.dispose();
      renderer.forceContextLoss?.();
    },
  };
  kit.resize(w, h);
  return kit;
}

// Drag-to-orbit + wheel/zoom with damping. Returns { update(dt), setTarget, get }.
export function makeOrbitCam(camera, pointer, opts = {}) {
  const sph = {
    target: opts.target || { x: 0, y: 0, z: 0 },
    radius: opts.radius ?? 6,
    phi: opts.phi ?? Math.PI / 2.4,
    theta: opts.theta ?? 0,
    radiusMin: opts.radiusMin ?? 2.5,
    radiusMax: opts.radiusMax ?? 16,
  };
  const goal = { ...sph, target: { ...sph.target } };
  let last = { x: 0, y: 0 };
  return {
    get: () => goal,
    setTarget(x, y, z) {
      goal.target = { x, y, z };
    },
    update(dt) {
      const st = pointer.state;
      if (st.down) {
        goal.theta -= (st.x - last.x) * (opts.speed ?? 0.006);
        goal.phi = clamp(goal.phi - (st.y - last.y) * (opts.speed ?? 0.006), opts.phiMin ?? 0.35, opts.phiMax ?? Math.PI - 0.35);
      }
      last = { x: st.x, y: st.y };
      if (Math.abs(st.wheel) > 0.5) {
        goal.radius = clamp(goal.radius + st.wheel * 0.0015 * goal.radius, goal.radiusMin, goal.radiusMax);
      }
      goal.theta += (opts.autoSpin ?? 0) * dt;
      const k = 1 - Math.exp(-dt * (opts.damping ?? 9));
      sph.theta += (goal.theta - sph.theta) * k;
      sph.phi += (goal.phi - sph.phi) * k;
      sph.radius += (goal.radius - sph.radius) * k;
      sph.target.x += (goal.target.x - sph.target.x) * k;
      sph.target.y += (goal.target.y - sph.target.y) * k;
      sph.target.z += (goal.target.z - sph.target.z) * k;
      const sp = Math.sin(sph.phi);
      camera.position.set(
        sph.target.x + sph.radius * sp * Math.sin(sph.theta),
        sph.target.y + sph.radius * Math.cos(sph.phi),
        sph.target.z + sph.radius * sp * Math.cos(sph.theta)
      );
      camera.lookAt(sph.target.x, sph.target.y, sph.target.z);
      return sph;
    },
  };
}

// Project pointer into the scene and hit-test a dynamic list of objects.
export function makePicker(THREE, camera, pointer) {
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  return {
    pick(objects) {
      if (!pointer.state.inside) return null;
      ndc.set(pointer.state.nx, -pointer.state.ny);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(objects, true);
      return hits.length ? hits[0] : null;
    },
  };
}

/* --------------------------------------------------------------- lyrics */

const REST = "♪";

function cueList(track) {
  const raw = Array.isArray(track?.lyrics) ? track.lyrics : [];
  const out = [];
  for (const c of raw) {
    const text = (c.text || "").trim();
    if (!text) {
      if (out.length && out[out.length - 1].text !== "") out.push({ t: c.t, text: "" });
      continue;
    }
    const prev = out[out.length - 1];
    if (prev && prev.text && Math.abs(prev.t - c.t) < 0.35 && prev.text === text) continue;
    out.push({ t: c.t, text });
  }
  if (!out.length) return [];
  if (out[0].t > 6) out.unshift({ t: 0.4, text: "" });
  return out;
}

function plainList(track) {
  const lines = Array.isArray(track?.plainLyrics) ? track.plainLyrics : [];
  return lines.filter(Boolean).map((text) => ({ t: null, text }));
}

function activeIndex(cues, t) {
  let idx = -1;
  for (let i = 0; i < cues.length; i++) {
    if (cues[i].t !== null && cues[i].t <= t + 0.12) idx = i;
    else if (cues[i].t === null) continue;
    else break;
  }
  return idx;
}

/**
 * mountLyrics(container, track, controls, spec)
 *
 * spec.style:
 *   "sheet"      full lyric sheet in flow columns, active line lit, click to seek
 *   "stack"      three-line stack (prev/dim, current/bright, next/ghost)
 *   "poster"     one oversized display line at a time, hard cut per cue
 *   "ticker"     bottom-anchored single line + cue progress hairline
 *   "karaoke"    one line, words light up progressively across the cue
 *   "columns"    vertical columns, active column highlighted + scrolled
 *   "caption"    small mono caption block, typewriter reveal
 *   "card"       single line on a rotated paper card, restacks each cue
 *   "scatter"    stanza words placed in a loose constellation, active ignites
 *   "none"       no lyrics (instrumental worlds draw their own glyphs)
 *
 * spec.align: "left" | "center" | "right"
 * spec.ink / spec.dim / spec.accent / spec.font / spec.className / spec.maxCues
 */
export function mountLyrics(container, track, controls, spec = {}) {
  const style = spec.style || "stack";
  injectStyle("ak-lyric-css", LYRIC_CSS);
  const cues = track?.lyricsMode === "synced" ? cueList(track) : [];
  const plain = track?.lyricsMode === "plain" ? plainList(track) : [];
  if (!cues.length && !plain.length) {
    container.innerHTML = "";
    return { style: "none", update() {}, dispose() {} };
  }
  container.innerHTML = "";
  container.classList.add("ak-lyrics", `ak-${style}`);
  if (spec.className) container.classList.add(spec.className);
  container.style.textAlign = spec.align || "center";
  if (spec.ink) container.style.setProperty("--ak-ink", spec.ink);
  if (spec.dim) container.style.setProperty("--ak-dim", spec.dim);
  if (spec.accent) container.style.setProperty("--ak-accent", spec.accent);
  if (spec.font) container.style.setProperty("--ak-font", spec.font);
  if (spec.size) container.style.setProperty("--ak-size", spec.size);

  const el = document.createElement("div");
  el.className = "ak-lv";
  container.appendChild(el);
  let lastIdx = -2;
  let wordSpans = [];
  let dispose = () => {};
  let timed = cues.length ? cues : plain.map((p, i) => ({ ...p, t: null, idx: i }));
  const isPlain = !cues.length;

  function lineDuration(i) {
    if (isPlain) return 0;
    const cur = cues[i];
    const next = cues.slice(i + 1).find((c) => c.text);
    const span = next ? next.t - cur.t : 4;
    return clamp(span, 1.2, 12);
  }

  if (style === "sheet" || style === "columns") {
    el.classList.add("ak-flow");
    const items = timed.map((c, i) => {
      const d = document.createElement("div");
      d.className = "ak-line";
      d.textContent = c.text || REST;
      if (c.t !== null) d.addEventListener("click", () => controls?.seek?.(c.t));
      el.appendChild(d);
      return d;
    });
    return {
      style,
      update(t) {
        const idx = isPlain ? (t / Math.max(1, track.duration || 180)) * 0.999 * timed.length | 0 : activeIndex(cues, t);
        if (idx !== lastIdx) {
          lastIdx = idx;
          items.forEach((d, i) => {
            d.classList.toggle("is-active", i === idx);
            d.classList.toggle("is-past", i < idx);
          });
          const act = items[idx];
          if (act && act.scrollIntoView) {
            try {
              act.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
            } catch {}
          }
        }
      },
      dispose() {
        container.innerHTML = "";
      },
    };
  }

  if (style === "karaoke") {
    el.classList.add("ak-line", "ak-karaoke");
    const lineEl = document.createElement("div");
    lineEl.className = "ak-k-text";
    el.appendChild(lineEl);
    const bar = document.createElement("div");
    bar.className = "ak-k-bar";
    const barFill = document.createElement("i");
    bar.appendChild(barFill);
    el.appendChild(bar);
    return {
      style,
      update(t) {
        const idx = activeIndex(cues, t);
        if (idx !== lastIdx) {
          lastIdx = idx;
          const text = idx >= 0 ? cues[idx].text : "";
          lineEl.innerHTML = "";
          wordSpans = (idx >= 0 && text ? text.split(/\s+/) : [REST]).map((wd) => {
            const s = document.createElement("span");
            s.className = "ak-word";
            s.textContent = wd;
            lineEl.appendChild(s);
            lineEl.appendChild(document.createTextNode(" "));
            return s;
          });
        }
        if (idx >= 0) {
          const p = clamp((t - cues[idx].t) / lineDuration(idx), 0, 1);
          const lit = p * wordSpans.length;
          wordSpans.forEach((s, i) => s.classList.toggle("is-lit", i < lit));
          barFill.style.width = `${(p * 100).toFixed(2)}%`;
        }
      },
      dispose,
    };
  }

  if (style === "ticker" || style === "caption" || style === "card" || style === "poster" || style === "typewriter") {
    el.classList.add("ak-line", `ak-${style}`);
    const cur = document.createElement("div");
    cur.className = "ak-cur";
    const next = document.createElement("div");
    next.className = "ak-next";
    const prev = document.createElement("div");
    prev.className = "ak-prev";
    if (style === "poster") el.append(cur, next);
    else if (style === "card") el.append(cur, next);
    else el.append(prev, cur, next);
    const progress = document.createElement("i");
    progress.className = "ak-progress";
    if (style === "ticker" || style === "caption") el.appendChild(progress);

    return {
      style,
      update(t) {
        const idx = isPlain ? Math.min(plain.length - 1, (t / Math.max(1, track.duration || 180)) * plain.length | 0) : activeIndex(cues, t);
        const local = idx >= 0 ? (isPlain ? 0 : clamp((t - cues[idx].t) / lineDuration(idx), 0, 1)) : 0;
        if (idx !== lastIdx) {
          lastIdx = idx;
          const text = idx >= 0 ? timed[idx].text : "";
          cur.textContent = text || REST;
          prev.textContent = idx > 0 ? timed[idx - 1].text : "";
          next.textContent = idx + 1 < timed.length ? timed[idx + 1].text : "";
          el.classList.remove("is-in");
          void el.offsetWidth;
          el.classList.add("is-in");
          if (style === "typewriter") {
            cur.textContent = "";
            cur.dataset.full = text || REST;
          }
          if (style === "card") {
            const rot = ((idx * 37) % 9) - 4;
            el.style.setProperty("--ak-tilt", `${rot}deg`);
          }
        }
        if (style === "typewriter" && cur.dataset.full) {
          const full = cur.dataset.full;
          const n = Math.round(local * full.length);
          cur.textContent = full.slice(0, Math.max(1, n));
        }
        if (progress) progress.style.width = `${(local * 100).toFixed(2)}%`;
      },
      dispose,
    };
  }

  if (style === "scatter") {
    el.classList.add("ak-scatter");
    const items = timed.slice(0, spec.maxCues || 16).map((c, i) => {
      const d = document.createElement("div");
      d.className = "ak-scat";
      d.textContent = c.text || REST;
      const col = i % 4;
      const row = Math.floor(i / 4) % 4;
      d.style.setProperty("--ax", `${(col + (i % 3) * 0.22) / 4}`);
      d.style.setProperty("--ay", `${(row + (i % 5) * 0.16) / 4}`);
      d.style.setProperty("--rot", `${((i * 53) % 11) - 5}deg`);
      if (c.t !== null) d.addEventListener("click", () => controls?.seek?.(c.t));
      el.appendChild(d);
      return d;
    });
    return {
      style,
      update(t) {
        const idx = activeIndex(cues, t) % Math.max(1, items.length);
        if (idx !== lastIdx) {
          lastIdx = idx;
          items.forEach((d, i) => d.classList.toggle("is-active", i === idx));
        }
      },
      dispose,
    };
  }

  // default: stack
  el.classList.add("ak-line", "ak-stack");
  const prev = document.createElement("div");
  prev.className = "ak-prev";
  const cur = document.createElement("div");
  cur.className = "ak-cur";
  const next = document.createElement("div");
  next.className = "ak-next";
  el.append(prev, cur, next);
  const progress = document.createElement("i");
  progress.className = "ak-progress";
  el.appendChild(progress);
  return {
    style: "stack",
    update(t) {
      const idx = isPlain ? Math.min(plain.length - 1, (t / Math.max(1, track.duration || 180)) * plain.length | 0) : activeIndex(cues, t);
      const local = idx >= 0 ? (isPlain ? 0 : clamp((t - cues[idx].t) / lineDuration(idx), 0, 1)) : 0;
      if (idx !== lastIdx) {
        lastIdx = idx;
        cur.textContent = idx >= 0 ? timed[idx].text || REST : "";
        prev.textContent = idx > 0 ? timed[idx - 1].text : "";
        next.textContent = idx + 1 < timed.length ? timed[idx + 1].text : "";
        el.classList.remove("is-in");
        void el.offsetWidth;
        el.classList.add("is-in");
      }
      progress.style.width = `${(local * 100).toFixed(2)}%`;
    },
    dispose,
  };
}

// Base lyric CSS shared by every style (worlds override tokens freely).
export const LYRIC_CSS = `
.ak-lyrics { --ak-ink:#fff; --ak-dim:rgba(255,255,255,.42); --ak-accent:#f2b950;
  --ak-font:"Plus Jakarta Sans", system-ui, sans-serif; --ak-size:32px;
  font-family: var(--ak-font); color: var(--ak-ink); pointer-events: none; }
.ak-lyrics .ak-line { pointer-events: auto; }
.ak-lv { will-change: transform, opacity; }
.ak-prev, .ak-next { color: var(--ak-dim); }
.ak-progress { display:block; height:2px; width:0%; background: var(--ak-accent); opacity:.55; margin-top:10px; }
.ak-stack .ak-cur, .ak-ticker .ak-cur, .ak-card .ak-cur, .ak-poster .ak-cur, .ak-caption .ak-cur {
  font-size: var(--ak-size); line-height:1.14; }
.ak-stack .ak-next, .ak-stack .ak-prev { font-size: calc(var(--ak-size) * .62); opacity:.6; }
.ak-flow { display:flex; flex-direction:column; gap:2px; overflow:auto; scrollbar-width:none; }
.ak-flow::-webkit-scrollbar { display:none; }
.ak-flow .ak-line { color: var(--ak-dim); cursor:pointer; transition: color .22s ease, transform .22s ease; }
.ak-flow .ak-line:hover { color: var(--ak-ink); }
.ak-flow .ak-line.is-past { color: color-mix(in srgb, var(--ak-dim) 82%, var(--ak-ink)); }
.ak-flow .ak-line.is-active { color: var(--ak-ink); font-weight: 700; transform: translateX(4px); }
.ak-karaoke .k-text, .ak-karaoke .ak-k-text { font-size: var(--ak-size); line-height:1.16; }
.ak-word { color: var(--ak-dim); transition: color .08s linear; }
.ak-word.is-lit { color: var(--ak-ink); }
.ak-k-bar { height:2px; background: color-mix(in srgb, var(--ak-dim) 40%, transparent); margin-top:12px; }
.ak-k-bar i { display:block; height:100%; width:0%; background: var(--ak-accent); }
.ak-scatter { position:relative; }
.ak-scat { position:absolute; left: calc(var(--ax) * 100%); top: calc(var(--ay) * 100%);
  transform: translate(-50%,-50%) rotate(var(--rot)); opacity:.28; transition: opacity .3s ease, transform .3s ease; }
.ak-scat.is-active { opacity:1; transform: translate(-50%,-50%) rotate(var(--rot)) scale(1.08); }
.ak-card { transform: rotate(var(--ak-tilt,0deg)); transition: transform .4s cubic-bezier(.2,.9,.2,1.1); }
.ak-poster .ak-cur { font-weight: 800; letter-spacing: -0.02em; }
.is-in .ak-cur { animation: akRise .34s cubic-bezier(.2,.9,.2,1) both; }
@keyframes akRise { from { opacity:0; transform: translateY(10px); } to { opacity:1; transform:none; } }
`;

/* ------------------------------------------------------------ transport */

const DOCK_CSS = `
.ak-dock { pointer-events:auto; }
.ak-dock [data-role="rail"] { cursor:pointer; }
.ak-btn { appearance:none; border:none; background:transparent; cursor:pointer;
  font-family: inherit; font-size: 11px; letter-spacing: .08em; text-transform: lowercase; padding: 3px 6px; }
.ak-btn:hover { text-decoration: underline; }
.ak-time { font-variant-numeric: tabular-nums; }
.ak-vol { -webkit-appearance:none; appearance:none; width:64px; height:3px; border-radius:99px; cursor:pointer; }
.ak-vol::-webkit-slider-thumb { -webkit-appearance:none; appearance:none; width:9px; height:9px; border-radius:50%; cursor:pointer; }
`;

/**
 * mountTransport({ root, controls, track, song, variant, theme, labels })
 * variant: "bar" | "corner" | "rail" | "tape" | "minimal"
 * theme:   { ink, dim, accent, accent2, bg, border, font, mono }
 */
export function mountTransport(opts) {
  const { root, controls, track, song, variant = "bar", theme = {} } = opts;
  injectStyle("ak-dock-css", DOCK_CSS);
  const th = {
    ink: theme.ink || "#f6f2e8",
    dim: theme.dim || "rgba(246,242,232,.6)",
    accent: theme.accent || "#f2b950",
    accent2: theme.accent2 || "#6ea88c",
    bg: theme.bg || "rgba(9,10,15,.72)",
    border: theme.border || "rgba(255,255,255,.2)",
    font: theme.font || '"JetBrains Mono", ui-monospace, monospace',
    mono: theme.mono || '"JetBrains Mono", ui-monospace, monospace',
  };
  const dock = document.createElement("div");
  dock.className = `ak-dock ak-dock-${variant}`;
  dock.style.cssText = `position:absolute; z-index:20; color:${th.ink}; font-family:${th.font};
    --ak-dock-accent:${th.accent};`;

  const btn = (act, label) => `<button type="button" class="ak-btn" data-act="${act}" style="color:${th.ink}">${label}</button>`;
  const vol = `<input class="ak-vol" type="range" data-role="vol" min="0" max="100" value="${controls.getVolume?.() ?? 80}"
    style="background:${th.border}; accent-color:${th.accent}">`;
  const clockBtn = `<button type="button" class="ak-btn" data-act="clock" style="color:${th.dim}">audio: yt</button>`;
  const closeBtn = `<button type="button" class="ak-btn" data-act="close" style="color:${th.dim}">← wall</button>`;
  const rail = (h = 2) => `<div data-role="rail" style="position:relative;width:100%;height:${h}px;background:${th.border}">
      <div data-role="fill" style="position:absolute;left:0;top:0;height:100%;width:0%;background:${th.accent}"></div>
      <div data-role="knob" style="position:absolute;top:50%;left:0%;width:8px;height:8px;border-radius:50%;
        transform:translate(-50%,-50%);background:${th.accent}"></div>
    </div>`;
  const time = `<span class="ak-time" data-role="time" style="color:${th.dim};font-size:11px">0:00 / 0:00</span>`;

  if (variant === "bar") {
    dock.style.cssText += `left:50%; transform:translateX(-50%); bottom:18px; width:min(900px,92vw);
      padding:8px 14px 10px; background:${th.bg}; border:1px solid ${th.border};
      border-radius:10px; backdrop-filter:blur(10px); display:flex; flex-direction:column; gap:6px;`;
    dock.innerHTML = `
      <div data-role="seek-area" style="cursor:pointer"><canvas data-role="graph" style="width:100%;height:26px;display:block"></canvas></div>
      ${rail(2)}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:11px">
        <div style="display:flex;align-items:center;gap:8px">${btn("prev", "← prev")}${btn("play", "pause")}${btn("next", "next →")}${time}</div>
        <div style="display:flex;align-items:center;gap:8px">${clockBtn}${vol}${closeBtn}</div>
      </div>`;
  } else if (variant === "corner") {
    dock.style.cssText += `right:22px; bottom:20px; display:flex; flex-direction:column; gap:6px; align-items:flex-end;
      background:${th.bg}; border:1px solid ${th.border}; border-radius:8px; padding:8px 12px; backdrop-filter:blur(8px);`;
    dock.innerHTML = `
      <div style="width:220px" data-role="seek-area"><canvas data-role="graph" style="width:100%;height:20px;display:block"></canvas></div>
      <div style="width:220px">${rail(2)}</div>
      <div style="display:flex;align-items:center;gap:6px;font-size:11px">${btn("prev", "←")}${btn("play", "pause")}${btn("next", "→")}${time}</div>
      <div style="display:flex;align-items:center;gap:6px">${clockBtn}${closeBtn}</div>`;
  } else if (variant === "rail") {
    dock.style.cssText += `right:16px; top:50%; transform:translateY(-50%); display:flex; flex-direction:column;
      align-items:center; gap:10px; padding:12px 8px; background:${th.bg}; border:1px solid ${th.border}; border-radius:99px;`;
    dock.innerHTML = `
      ${btn("play", "▶")}${btn("prev", "◀")}${btn("next", "▶")}
      <div style="width:80px;transform:rotate(-90deg);margin:26px 0" data-role="seek-area">${rail(2)}</div>
      <span class="ak-time" data-role="time" style="color:${th.dim};font-size:10px;writing-mode:vertical-rl">0:00</span>
      ${closeBtn}`;
  } else if (variant === "tape") {
    dock.style.cssText += `left:0; right:0; bottom:0; padding:10px 18px 12px; display:flex; align-items:center; gap:16px;
      background:${th.bg}; border-top:1px solid ${th.border};`;
    dock.innerHTML = `
      ${btn("play", "❚❚")}${btn("prev", "◀◀")}${btn("next", "▶▶")}
      <div style="flex:1"><div data-role="seek-area">${rail(3)}</div></div>
      ${time}${clockBtn}${vol}${closeBtn}`;
  } else {
    dock.style.cssText += `left:24px; bottom:22px; display:flex; align-items:center; gap:10px; font-size:11px;`;
    dock.innerHTML = `${btn("play", "pause")}${time}${clockBtn}${closeBtn}`;
  }
  root.appendChild(dock);

  const graph = dock.querySelector('[data-role="graph"]');
  const ui = wireTransport(dock, controls, {
    pause: "pause",
    play: "play",
    yt: "audio: yt",
    visual: "audio: visual",
  });
  const clockEl = dock.querySelector('[data-act="clock"]');
  const playEl = dock.querySelector('[data-act="play"]');
  return {
    el: dock,
    update(t, dur, pct) {
      ui.update(track, t, dur, {
        fillPlayed: hexToRgba(th.accent, 0.3),
        strokePlayed: th.accent,
        fillUnplayed: "rgba(255,255,255,0.06)",
        strokeUnplayed: th.dim,
      });
      if (variant === "rail") {
        const tm = dock.querySelector('[data-role="time"]');
        if (tm) tm.textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
      }
      if (playEl) {
        const playing = controls.isPlaying?.() !== false;
        const glyph = variant === "rail" ? (playing ? "❚❚" : "▶") : variant === "tape" ? (playing ? "❚❚" : "▶") : playing ? "pause" : "play";
        if (playEl.textContent !== glyph) playEl.textContent = glyph;
      }
    },
    setClockLabel(isYt) {
      if (clockEl) clockEl.textContent = isYt ? "audio: yt" : "audio: visual";
    },
    dispose() {
      dock.remove();
    },
  };
}

/* ------------------------------------------------------------ misc wiring */

// Small helper: standard close/next/prev buttons wired outside the dock.
export function wireButtons(root, controls) {
  root.querySelectorAll("[data-act]").forEach((el) => {
    const act = el.getAttribute("data-act");
    if (act === "close") el.addEventListener("click", () => controls.close());
    else if (act === "prev") el.addEventListener("click", () => controls.prev());
    else if (act === "next") el.addEventListener("click", () => controls.next());
    else if (act === "play") el.addEventListener("click", () => controls.togglePlay());
  });
}

// Format a scrobble stamp the way the wall does, per-world type optional.
export function stamp(song) {
  return `${String(song.rank).padStart(2, "0")}`;
}
