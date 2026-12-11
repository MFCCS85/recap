// Clean Beat-Locked Analog Fallback Stage (for Gate 4 queue tracks #11-#100)
// Pure procedural CRT oscilloscope + beat-tick dial + equalizer rack (zero photo collages).

import {
  drawAnalogOverlay,
  drawBeatDial,
  drawBeatStepRack,
  drawEqualizerRack,
  drawOscRibbon,
  drawRhythmHUD,
  makeBeatTracker,
} from "../rhythm.js";

const CLUSTER_PALETTES = {
  "Mineral / 90s Emo": ["#1a1410", "#e59a3c", "#c85a32"],
  "Damian Ojeda Universe": ["#180f22", "#e884d4", "#8fd3ff"],
  "america is a mistake": ["#1c0f0e", "#e63946", "#f1dca7"],
  "My Chemical Romance": ["#1b080c", "#e11d38", "#f6d8ae"],
  "Brazilian": ["#0c1f19", "#f4c95d", "#3ec9a7"],
  "David Kauffman": ["#101822", "#88b7d5", "#e2c391"],
  "Hip-Hop / 2026": ["#101620", "#68b5ff", "#e8edf5"],
  "Musicals & Showtunes": ["#1d160c", "#f2c14e", "#e66f51"],
  "Japan / K-Pop": ["#101726", "#7be0ff", "#ff8fd8"],
  "Lusophone & Latin": ["#1b150e", "#f4b942", "#4cc2c9"],
  "Indie / Folk / Other": ["#141914", "#98c9a3", "#e6c78c"],
};

export function mount({ canvas, stageRoot, lyrBox, track, w, h, dpr }) {
  const ctx = canvas.getContext("2d");
  const tracker = makeBeatTracker(4);
  const [bgHex, accent, accent2] = CLUSTER_PALETTES[track.cluster] || ["#0e1014", "#d4a24c", "#6ea88c"];

  stageRoot.style.setProperty("--st-accent", accent);
  stageRoot.style.setProperty("--st-accent-2", accent2);
  stageRoot.style.setProperty("--st-ink", "#f4efe4");
  stageRoot.style.setProperty("--st-soft", "rgba(244, 239, 228, 0.6)");
  lyrBox?.classList.remove("light-ink");

  let width = w;
  let height = h;
  let ratio = dpr;

  return {
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
    },
    draw(dt, t, snd) {
      const trk = tracker.step(dt, t, snd);
      if (trk.onBeat || trk.kickHit) {
        tracker.rings.push({ age: 0, life: 0.85, strength: 0.45 + snd.rms * 0.55, accent: trk.onDownbeat });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const bg = ctx.createRadialGradient(width * 0.5, height * 0.48, 20, width * 0.5, height * 0.48, Math.max(width, height) * 0.72);
      bg.addColorStop(0, bgHex);
      bg.addColorStop(1, "#050608");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.48;
      const dialR = Math.min(width, height) * 0.24;

      drawBeatDial(ctx, cx, cy, dialR, 16, snd.beatIndex, snd.beatPulse, accent, "rgba(244, 239, 228, 0.3)");

      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        ctx.beginPath();
        ctx.arc(cx, cy, dialR * 0.45 + u * dialR * 1.4, 0, Math.PI * 2);
        ctx.strokeStyle = ring.accent ? accent : accent2;
        ctx.globalAlpha = (1 - u) * 0.45 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.2 : 1.2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      drawOscRibbon(ctx, width * 0.08, height * 0.76, width * 0.84, 14 + snd.mid * 30, snd, t, accent, 1.8, 4);

      const eqW = Math.min(340, width * 0.44);
      drawEqualizerRack(ctx, cx - eqW * 0.5, height * 0.54, eqW, 44, snd, t, 18, accent2, accent);

      const rackW = Math.min(300, width * 0.4);
      drawBeatStepRack(ctx, cx - rackW * 0.5, height - 134, rackW, 6, trk.barBeat, 4, snd.beatPulse, accent, "rgba(244, 239, 228, 0.2)");

      if (!track.analysis) {
        ctx.save();
        ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.7;
        ctx.fillText("GATE 4 QUEUE // PROCEDURAL BEAT PREVIEW", cx, height * 0.2);
        ctx.restore();
      }

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, accent2);
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.11, grainAlpha: 0.08, vignette: 0.46 });
    },
    dispose() {},
  };
}
