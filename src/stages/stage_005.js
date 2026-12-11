// #5 Skippy — america is a mistake (80 / 160 BPM, 2.20 strong kicks/sec)
// Deduced Motif: Incapacity to connect due to psychological issues — two live
// signal waves surging toward each other across an unbreakable static glass seam,
// heavy basement low-end stomp, rebounding into interference on every kick hit.

import {
  clamp,
  drawAnalogOverlay,
  drawBeatStepRack,
  drawEqualizerRack,
  drawRhythmHUD,
  makeBeatTracker,
  seeded,
} from "../rhythm.js";

export function mount({ canvas, stageRoot, lyrBox, track, w, h, dpr }) {
  const ctx = canvas.getContext("2d");
  const tracker = makeBeatTracker(4);
  let width = w;
  let height = h;
  let ratio = dpr;

  const sparks = Array.from({ length: 48 }, (_, i) => ({
    y: 0.14 + seeded(i * 4 + 1) * 0.72,
    side: i % 2 === 0 ? -1 : 1,
    speed: 0.35 + seeded(i * 4 + 2) * 0.9,
    len: 10 + seeded(i * 4 + 3) * 36,
    phase: seeded(i * 4 + 4) * Math.PI * 2,
  }));

  stageRoot.style.setProperty("--st-accent", "#7be0a2");
  stageRoot.style.setProperty("--st-accent-2", "#f08c4b");
  stageRoot.style.setProperty("--st-ink", "#e8f0ea");
  stageRoot.style.setProperty("--st-soft", "rgba(232, 240, 234, 0.58)");
  lyrBox?.classList.remove("light-ink");

  return {
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
    },
    draw(dt, t, snd) {
      const trk = tracker.step(dt, t, snd);
      const isDropEnd = t >= 198;

      if (trk.kickHit || trk.onBeat) {
        tracker.rings.push({
          age: 0,
          life: 0.62,
          strength: clamp(snd.rms * 1.15, 0.3, 1),
          accent: trk.onDownbeat,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Dark oscilloscope CRT cabinet backdrop
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#090d0c");
      bg.addColorStop(0.5, "#111417");
      bg.addColorStop(1, "#0b0908");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.48;

      // 1) Two nodes on left (phosphor mint) and right (warm amber) trying to reach across the central barrier
      const reach = isDropEnd ? 0.08 : clamp(0.28 + snd.rms * 0.48 + snd.kick * 0.16, 0.2, 0.92);
      const gap = Math.max(14, (1 - reach) * width * 0.28);
      const leftX = cx - gap;
      const rightX = cx + gap;

      // Dual mirrored waveform arms stretching from edges to the near-miss nodes
      const drawArm = (startX, endX, color, dir) => {
        ctx.save();
        ctx.beginPath();
        const segs = 60;
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const x = startX + (endX - startX) * u;
          const amp = (14 + snd.mid * 52 + snd.low * 24) * Math.sin(u * Math.PI * 0.85 + 0.15);
          const y =
            cy +
            Math.sin(u * 14 + t * 8.5 * dir) * amp * 0.55 +
            Math.cos(u * 29 - t * 13 * dir) * amp * snd.high * 0.45;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2 + snd.kick * 1.4;
        ctx.stroke();

        // Pulsing terminal node trying to bridge the gap
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(endX, cy, 7 + snd.kick * 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      drawArm(width * 0.04, leftX, "#7be0a2", 1);
      drawArm(width * 0.96, rightX, "#f08c4b", -1);

      // 2) Central unbreakable glass/static barrier splitting the screen
      const barrierAlpha = 0.28 + snd.high * 0.5 + snd.beatPulse * 0.2;
      ctx.save();
      ctx.fillStyle = `rgba(220, 235, 228, ${(0.06 + snd.kick * 0.09).toFixed(3)})`;
      ctx.fillRect(cx - 5, height * 0.12, 10, height * 0.72);

      ctx.strokeStyle = `rgba(235, 242, 238, ${clamp(barrierAlpha, 0.2, 0.95).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, height * 0.12);
      ctx.lineTo(cx, height * 0.84);
      ctx.stroke();

      // Interference rebound sparks firing horizontally off the glass wall on kick hits
      for (const s of sparks) {
        const y = s.y * height;
        const burst = Math.abs(Math.sin(t * 5 * s.speed + s.phase + snd.beatIndex * 0.7));
        const len = s.len * (0.25 + snd.kick * 1.35) * burst;
        ctx.strokeStyle = s.side < 0 ? "#7be0a2" : "#f08c4b";
        ctx.globalAlpha = clamp(0.18 + snd.high * 0.55, 0.1, 0.85);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx + s.side * 6, y);
        ctx.lineTo(cx + s.side * (6 + len), y + Math.sin(s.phase + t * 9) * 4);
        ctx.stroke();
      }
      ctx.restore();

      // Rebounding half-arcs off the central divider on every beat/kick
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        const r = 18 + u * Math.min(width, height) * 0.42;
        ctx.save();
        ctx.globalAlpha = (1 - u) * 0.55 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.4 : 1.4;

        ctx.beginPath();
        ctx.arc(cx - 6, cy, r, Math.PI * 0.5, Math.PI * 1.5);
        ctx.strokeStyle = "#7be0a2";
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx + 6, cy, r, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.strokeStyle = "#f08c4b";
        ctx.stroke();
        ctx.restore();
      }

      // Status caption: NO CARRIER // SIGNAL REFLECTED
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = '700 12px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = trk.barBeat % 2 === 0 ? "#7be0a2" : "#f08c4b";
      ctx.globalAlpha = 0.78;
      ctx.fillText(
        isDropEnd ? "CARRIER LOST" : "SIGNAL PROXIMITY // UNABLE TO BRIDGE",
        cx,
        height * 0.2
      );
      ctx.restore();

      // Heavy low-end basement equalizer along bottom + 4-beat rack
      const eqW = Math.min(440, width * 0.56);
      drawEqualizerRack(ctx, cx - eqW * 0.5, height * 0.72, eqW, 56, snd, t, 22, "rgba(123, 224, 162, 0.65)", "#f08c4b");

      const rackW = Math.min(320, width * 0.42);
      drawBeatStepRack(ctx, cx - rackW * 0.5, height - 134, rackW, 6, trk.barBeat, 4, snd.beatPulse, "#7be0a2", "rgba(232, 240, 234, 0.2)");

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#c8e6d5");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.13, grainAlpha: 0.09, vignette: 0.5 });
    },
    dispose() {},
  };
}
