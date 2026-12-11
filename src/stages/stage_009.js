// #9 Slower — Mineral (109 BPM, 5:47, heaviest average low-end weight)
// Motif: Heavy rain-swept rooftop against a tarnished golden sunset ("sold your soul
// to send the rain away", "stand on a building and throw up my arms to the sky"),
// receding into a cavernous quiet valley at 4:28 before the massive 4:44 cymbal tsunami.

import {
  clamp,
  drawAnalogOverlay,
  drawBeatStepRack,
  drawEqualizerRack,
  drawOscRibbon,
  drawRhythmHUD,
  getLyricCue,
  lerp,
  makeBeatTracker,
  seeded,
  smoothstep,
} from "../rhythm.js";

export function mount({ canvas, stageRoot, lyrBox, track, w, h, dpr }) {
  const ctx = canvas.getContext("2d");
  const tracker = makeBeatTracker(4);
  let width = w;
  let height = h;
  let ratio = dpr;

  const rain = Array.from({ length: 130 }, (_, i) => ({
    x: seeded(i * 4 + 1),
    y: seeded(i * 4 + 2),
    len: 14 + seeded(i * 4 + 3) * 28,
    sp: 0.35 + seeded(i * 4 + 4) * 0.55,
  }));

  stageRoot.style.setProperty("--st-accent", "#e3a84f");
  stageRoot.style.setProperty("--st-accent-2", "#6892b8");
  stageRoot.style.setProperty("--st-ink", "#f1eadc");
  stageRoot.style.setProperty("--st-soft", "rgba(241, 234, 220, 0.58)");
  lyrBox?.classList.remove("light-ink");

  return {
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
    },
    draw(dt, t, snd) {
      const trk = tracker.step(dt, t, snd);
      const cue = getLyricCue(track, t);
      const isSunset = /sunset|golden|rain/.test(cue.text);
      const isBuilding = /building|sky|wind/.test(cue.text);
      const valleyDip = smoothstep(258, 274, t) * (1 - smoothstep(278, 286, t));
      const finalWave = smoothstep(282, 294, t) * (1 - smoothstep(340, 347, t));

      if ((trk.kickHit || trk.onDownbeat) && valleyDip < 0.7) {
        tracker.rings.push({
          age: 0,
          life: 1.25,
          strength: 0.45 + snd.low * 0.65,
          accent: trk.onDownbeat,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Stormy slate-navy sky over a thin tarnished golden sunset band
      const goldGlow = clamp((isSunset ? 0.85 : 0.35) + finalWave * 0.65 - valleyDip * 0.5, 0.08, 1);
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#080b12");
      bg.addColorStop(0.5, `rgb(${Math.round(lerp(18, 44, goldGlow))}, ${Math.round(lerp(24, 34, goldGlow))}, ${Math.round(lerp(36, 42, goldGlow))})`);
      bg.addColorStop(0.68, `rgb(${Math.round(lerp(28, 152, goldGlow))}, ${Math.round(lerp(24, 96, goldGlow))}, ${Math.round(lerp(24, 42, goldGlow))})`);
      bg.addColorStop(0.84, "#0d0f15");
      bg.addColorStop(1, "#06070a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const horizonY = height * 0.67;

      // 1) Heavy 109 BPM bass-monolith bars pounding upward from the floor (heaviest low-end in Top 10!)
      const monoCount = 24;
      const monoW = width / monoCount;
      for (let i = 0; i < monoCount; i++) {
        const u = i / (monoCount - 1);
        const wave = 0.55 + 0.45 * Math.sin(u * Math.PI * 3 + t * 1.4);
        const activeCol = (i % 4) === trk.barBeat;
        const bh = (18 + snd.low * 145 * wave + (activeCol ? snd.beatPulse * 42 : 0)) * (1 - valleyDip * 0.72);
        ctx.fillStyle = activeCol
          ? `rgba(227, 168, 79, ${(0.22 + finalWave * 0.25).toFixed(3)})`
          : `rgba(104, 146, 184, ${(0.12 + snd.rms * 0.14).toFixed(3)})`;
        ctx.fillRect(i * monoW + 2, height - bh, monoW - 4, bh);
      }

      // 2) Rooftop building parapet silhouette on right side ("stand on a building and throw up my arms")
      const bX = width * 0.68;
      const bY = height * (isBuilding ? 0.52 : 0.58);
      ctx.fillStyle = "rgba(8, 10, 15, 0.88)";
      ctx.fillRect(bX, bY, width - bX, height - bY);
      ctx.strokeStyle = `rgba(227, 168, 79, ${(0.22 + snd.high * 0.45).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bX, height);
      ctx.lineTo(bX, bY);
      ctx.lineTo(width, bY);
      ctx.stroke();

      // Storm shockwave arcs radiating from the sunset horizon on heavy kicks
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        const r = 30 + u * Math.max(width, height) * 0.55;
        ctx.beginPath();
        ctx.arc(width * 0.72, horizonY, r, Math.PI, Math.PI * 2);
        ctx.strokeStyle = finalWave > 0.3 ? "#ffe7b3" : ring.accent ? "#e3a84f" : "#6892b8";
        ctx.globalAlpha = (1 - u) * 0.48 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.4 : 1.2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 3) Wind-driven rain streaks surging with high-end cymbal wash (especially 4:44 final tsunami!)
      const rainDensity = clamp(0.35 + snd.high * 0.85 + finalWave * 0.65 - valleyDip * 0.4, 0.15, 1.4);
      const slant = 0.28 + snd.mid * 0.25;
      ctx.save();
      ctx.strokeStyle = finalWave > 0.4 ? "#f7e3ba" : "#9ec2e6";
      ctx.lineWidth = 1.1;
      for (const r of rain) {
        const rx = ((r.x - t * r.sp * slant * rainDensity) % 1 + 1) % 1 * width;
        const ry = ((r.y + t * r.sp * rainDensity) % 1 + 1) % 1 * height;
        const len = r.len * (0.65 + snd.high * 0.9 + finalWave * 0.6);
        ctx.globalAlpha = clamp(0.12 + snd.high * 0.42 + finalWave * 0.25, 0.08, 0.78);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - len * slant, ry + len);
        ctx.stroke();
      }
      ctx.restore();

      // 4) Heavy delayed guitar ribbon + right-hand equalizer + left-aligned 4-beat step rack
      drawOscRibbon(
        ctx,
        width * 0.04,
        horizonY,
        width * 0.92,
        (10 + snd.mid * 34 + finalWave * 28) * (1 - valleyDip * 0.6),
        snd,
        t,
        finalWave > 0.35 ? "rgba(255, 224, 152, 0.82)" : "rgba(227, 168, 79, 0.68)",
        2,
        3
      );

      const eqW = Math.min(180, width * 0.2);
      drawEqualizerRack(ctx, width - eqW - 28, bY - 90, eqW, 82, snd, t, 14, "rgba(104, 146, 184, 0.75)", "#f3c878");

      const rackW = Math.min(300, width * 0.38);
      drawBeatStepRack(ctx, 28, height - 134, rackW, 6, trk.barBeat, 4, snd.beatPulse, "#e3a84f", "rgba(241, 234, 220, 0.2)");

      // Epilogue marker after lyrics finish at 3:18
      if (t >= 200) {
        ctx.save();
        ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = "#e3a84f";
        ctx.globalAlpha = 0.7;
        ctx.fillText(
          finalWave > 0.3 ? "EPILOGUE // FINAL RAIN & CYMBAL WAVE" : valleyDip > 0.3 ? "EPILOGUE // QUIET VALLEY" : "INSTRUMENTAL EPILOGUE",
          28,
          height * 0.2
        );
        ctx.restore();
      }

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#e8cda0");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.12, grainAlpha: 0.09, vignette: 0.5 });
    },
    dispose() {},
  };
}
