// Shared beat-locked rhythmic visual primitives and analog CRT/phosphor helpers.
// Zero photo collages: pure procedural, beat-synced graphic instruments.

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

export function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Track exact beat edges, bar positions, kick transients, and dynamic surges
export function makeBeatTracker(beatsPerBar = 4) {
  let prevBeatIndex = -1;
  let kickCooldown = 0;
  let prevRms = 0;
  let surge = 0;
  let rings = [];

  return {
    rings,
    step(dt, t, snd) {
      const bIdx = snd.beatIndex ?? 0;
      const onBeat = bIdx !== prevBeatIndex && bIdx >= 0;
      prevBeatIndex = bIdx;

      kickCooldown = Math.max(0, kickCooldown - dt);
      const kickHit = snd.rawKick > 0.34 && kickCooldown <= 0;
      if (kickHit) kickCooldown = 0.14;

      const dRms = Math.max(0, snd.rms - prevRms);
      prevRms = lerp(prevRms, snd.rms, clamp(dt * 4, 0.04, 0.3));
      surge = Math.max(surge * Math.exp(-dt * 4.2), dRms * 3.8);

      const barBeat = ((bIdx % beatsPerBar) + beatsPerBar) % beatsPerBar;
      const barIndex = Math.floor(bIdx / beatsPerBar);
      const onDownbeat = onBeat && barBeat === 0;

      // Update expanding shockwave rings
      for (let i = rings.length - 1; i >= 0; i--) {
        rings[i].age += dt;
        if (rings[i].age >= rings[i].life) rings.splice(i, 1);
      }

      return {
        onBeat,
        onDownbeat,
        kickHit,
        barBeat,
        barIndex,
        beatsPerBar,
        surge: clamp(surge, 0, 1),
        spawnRing(opts = {}) {
          if (rings.length < 28) {
            rings.push({
              age: 0,
              life: opts.life ?? 0.9,
              strength: opts.strength ?? 1,
              accent: Boolean(opts.accent),
              angle: opts.angle ?? 0,
            });
          }
        },
      };
    },
  };
}

// Get currently active synced lyric line & local progress
export function getLyricCue(track, t) {
  const list = Array.isArray(track?.lyrics) ? track.lyrics : [];
  if (!list.length) return { index: -1, text: "", age: 0 };
  let idx = -1;
  for (let i = 0; i < list.length; i++) {
    if (list[i].t <= t + 0.15) idx = i;
    else break;
  }
  if (idx < 0) return { index: -1, text: "", age: 0 };
  return {
    index: idx,
    text: (list[idx].text || "").toLowerCase(),
    raw: list[idx].text || "",
    age: Math.max(0, t - list[idx].t),
  };
}

// Reusable cached grain pattern for cheap analog texture
let grainCanvas = null;
function getGrainTile() {
  if (grainCanvas) return grainCanvas;
  grainCanvas = document.createElement("canvas");
  grainCanvas.width = 128;
  grainCanvas.height = 128;
  const gctx = grainCanvas.getContext("2d");
  const img = gctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 28;
  }
  gctx.putImageData(img, 0, 0);
  return grainCanvas;
}

export function drawAnalogOverlay(ctx, w, h, opts = {}) {
  const scanAlpha = opts.scanAlpha ?? 0.12;
  const grainAlpha = opts.grainAlpha ?? 0.08;
  const vignette = opts.vignette ?? 0.45;
  const step = opts.scanStep ?? 3;

  // Fine CRT scanlines
  if (scanAlpha > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${scanAlpha})`;
    for (let y = 0; y < h; y += step) {
      ctx.fillRect(0, y, w, 1);
    }
    ctx.restore();
  }

  // Drifting film grain tile
  if (grainAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = grainAlpha;
    const pat = ctx.createPattern(getGrainTile(), "repeat");
    if (pat) {
      const ox = Math.floor((opts.t || 0) * 60) % 128;
      const oy = Math.floor((opts.t || 0) * 43) % 128;
      ctx.translate(-ox, -oy);
      ctx.fillStyle = pat;
      ctx.fillRect(ox, oy, w + 128, h + 128);
    }
    ctx.restore();
  }

  // Analog vignette
  if (vignette > 0) {
    const grad = ctx.createRadialGradient(
      w * 0.5, h * 0.5, Math.min(w, h) * 0.25,
      w * 0.5, h * 0.5, Math.max(w, h) * 0.72
    );
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, `rgba(0,0,0,${vignette})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}

// Beat-locked drum-machine step strip (lights up strictly on beat index)
export function drawBeatStepRack(ctx, x, y, w, h, barBeat, beatsPerBar, pulse, activeColor, dimColor) {
  const gap = 6;
  const cellW = (w - gap * (beatsPerBar - 1)) / beatsPerBar;
  for (let i = 0; i < beatsPerBar; i++) {
    const cx = x + i * (cellW + gap);
    const active = i === barBeat;
    ctx.save();
    ctx.fillStyle = active ? activeColor : dimColor;
    ctx.globalAlpha = active ? 0.35 + pulse * 0.65 : 0.28;
    const grow = active ? pulse * 3.5 : 0;
    ctx.fillRect(cx, y - grow * 0.5, cellW, h + grow);
    if (active) {
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.85;
      ctx.strokeRect(cx - 1, y - grow * 0.5 - 1, cellW + 2, h + grow + 2);
    }
    ctx.restore();
  }
}

// Analog oscilloscope ribbon driven by frequency telemetry
export function drawOscRibbon(ctx, x0, y0, w, amp, snd, t, color, lw = 1.8, harmonics = 3) {
  const segs = 120;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = x0 + u * w;
    const env = Math.sin(u * Math.PI);
    let dy =
      Math.sin(u * Math.PI * 2 * harmonics + t * 5.2) * (0.45 + snd.mid * 0.9) +
      Math.sin(u * Math.PI * 2 * (harmonics * 2.5) - t * 9.8) * snd.high * 0.65 +
      Math.sin(u * Math.PI * 4 + snd.beatPhase * Math.PI * 2) * snd.kick * 0.55;
    dy *= amp * env;
    if (i === 0) ctx.moveTo(x, y0 + dy);
    else ctx.lineTo(x, y0 + dy);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

// Segmented analog LED VU / frequency bars
export function drawEqualizerRack(ctx, x, y, w, h, snd, t, bars, color, peakColor) {
  const gap = 4;
  const bw = (w - gap * (bars - 1)) / bars;
  for (let i = 0; i < bars; i++) {
    const u = i / Math.max(1, bars - 1);
    let level;
    if (u < 0.25) level = snd.low * 0.65 + snd.kick * 0.5;
    else if (u < 0.65) level = snd.mid * 0.85 + snd.rms * 0.25;
    else level = snd.high * 0.9 + snd.rms * 0.2;
    const ripple = 0.82 + 0.26 * Math.sin(t * 7.5 + i * 1.15);
    const val = clamp(level * ripple, 0.04, 1);
    const bh = val * h;
    ctx.fillStyle = val > 0.78 ? peakColor : color;
    ctx.globalAlpha = 0.35 + val * 0.65;
    ctx.fillRect(x + i * (bw + gap), y + h - bh, bw, bh);
  }
  ctx.globalAlpha = 1;
}

// Circular beat-tick dial (steps tick by tick with beatIndex)
export function drawBeatDial(ctx, cx, cy, r, tickCount, beatIndex, pulse, color, dimColor) {
  const activeTick = ((beatIndex % tickCount) + tickCount) % tickCount;
  ctx.save();
  for (let i = 0; i < tickCount; i++) {
    const ang = (i / tickCount) * Math.PI * 2 - Math.PI / 2;
    const major = i % 4 === 0;
    const active = i === activeTick;
    const len = active ? 18 + pulse * 14 : major ? 12 : 6;
    const r0 = r;
    const r1 = r + len;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.strokeStyle = active ? color : dimColor;
    ctx.lineWidth = active ? 2.6 : major ? 1.5 : 1;
    ctx.globalAlpha = active ? 0.95 : major ? 0.48 : 0.25;
    ctx.stroke();
  }
  ctx.restore();
}

// Corner technical timecode / BPM HUD stamps (hacky analog feel)
export function drawRhythmHUD(ctx, w, h, track, t, snd, trk, color) {
  ctx.save();
  ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.55;
  const beatStr = `BPM ${String(track.bpm || 120).padStart(3, "0")} · BAR ${String(trk.barIndex + 1).padStart(3, "0")}.${trk.barBeat + 1}`;
  const bandStr = `LO ${Math.round(snd.low * 99).toString().padStart(2, "0")}  MD ${Math.round(snd.mid * 99).toString().padStart(2, "0")}  HI ${Math.round(snd.high * 99).toString().padStart(2, "0")}`;
  ctx.textAlign = "left";
  ctx.fillText(beatStr, 28, h - 118);
  ctx.textAlign = "right";
  ctx.fillText(bandStr, w - 28, h - 118);
  ctx.restore();
}
