// #8 Five, Eight and Ten — Mineral (80 BPM, 5:26, loudest peak RMS 237 at 4:48)
// Motif: Stately slow-motion 5-minute ascent — bare crystalline guitars -> surveillance
// vulture-eye arcs ("fixed like a vulture's on me") -> monumental 2.5-minute avalanche
// revealing "purple mountains beneath the orange sky", parting planks, and bleeding heart-light.

import {
  clamp,
  drawAnalogOverlay,
  drawBeatStepRack,
  drawOscRibbon,
  drawRhythmHUD,
  getLyricCue,
  lerp,
  makeBeatTracker,
  smoothstep,
} from "../rhythm.js";

export function mount({ canvas, stageRoot, lyrBox, track, w, h, dpr }) {
  const ctx = canvas.getContext("2d");
  const tracker = makeBeatTracker(4);
  let width = w;
  let height = h;
  let ratio = dpr;

  stageRoot.style.setProperty("--st-accent", "#ff8c42");
  stageRoot.style.setProperty("--st-accent-2", "#b388eb");
  stageRoot.style.setProperty("--st-ink", "#fff3e2");
  stageRoot.style.setProperty("--st-soft", "rgba(255, 243, 226, 0.6)");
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

      // Slow monumental sunrise progress (0-150s dusk/scrutiny -> 152-292s orange/purple avalanche -> 296-326s decay)
      const eyesAmt = smoothstep(88, 96, t) * (1 - smoothstep(148, 160, t));
      const avalanche = smoothstep(152, 275, t) * (1 - smoothstep(302, 322, t));
      const heartLight = smoothstep(268, 286, t) * (1 - smoothstep(304, 322, t));
      const isSparkleGold = /sparkles|gold/.test(cue.text);

      if (trk.onBeat || trk.kickHit) {
        tracker.rings.push({
          age: 0,
          life: 1.35,
          strength: 0.35 + snd.rms * 0.85,
          accent: trk.onDownbeat,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Sky transforms from cold nocturnal slate into blazing orange sky above purple mountains!
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, `rgb(${Math.round(lerp(10, 62, avalanche))}, ${Math.round(lerp(11, 24, avalanche))}, ${Math.round(lerp(18, 56, avalanche))})`);
      bg.addColorStop(0.54, `rgb(${Math.round(lerp(18, 198, avalanche))}, ${Math.round(lerp(16, 86, avalanche))}, ${Math.round(lerp(28, 42, avalanche))})`);
      bg.addColorStop(0.76, `rgb(${Math.round(lerp(14, 92, avalanche))}, ${Math.round(lerp(12, 36, avalanche))}, ${Math.round(lerp(22, 82, avalanche))})`);
      bg.addColorStop(1, "#090710");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const horizonY = height * 0.64;

      // 1) Blinding white-gold "light that bleeds from your heart" sunrise core
      const sunR = Math.min(width, height) * (0.14 + avalanche * 0.36 + heartLight * 0.22 + snd.kick * 0.06);
      const sunGrad = ctx.createRadialGradient(cx, horizonY - 24, 6, cx, horizonY - 24, sunR * 1.9);
      sunGrad.addColorStop(0, `rgba(255, 246, 214, ${(0.22 + avalanche * 0.55 + heartLight * 0.23).toFixed(3)})`);
      sunGrad.addColorStop(0.38, `rgba(255, 140, 66, ${(0.12 + avalanche * 0.44).toFixed(3)})`);
      sunGrad.addColorStop(1, "rgba(179, 136, 235, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, width, height);

      // 2) Stately 80 BPM pendulum arc swinging over the horizon (ticks cleanly with beatPhase)
      const pendAngle = Math.sin((trk.barIndex * 4 + trk.barBeat + snd.beatPhase) * Math.PI * 0.5) * 0.62;
      const pendLen = Math.min(width, height) * 0.34;
      const px = cx + Math.sin(pendAngle) * pendLen;
      const py = height * 0.14 + Math.cos(pendAngle) * pendLen * 0.72;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 214, 150, ${(0.16 + snd.rms * 0.32).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, height * 0.14);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = isSparkleGold ? "#ffe484" : "#ff9b54";
      ctx.beginPath();
      ctx.arc(px, py, 5 + snd.beatPulse * 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3) Surveillance "vulture eyes" arcs during 1:32-2:28 ("fixed like a vulture's on me")
      if (eyesAmt > 0.03) {
        ctx.save();
        ctx.globalAlpha = eyesAmt * 0.65;
        const eyeCount = 7;
        for (let i = 0; i < eyeCount; i++) {
          const ex = width * (0.14 + (i / (eyeCount - 1)) * 0.72);
          const ey = height * (0.24 + Math.abs(i - 3) * 0.055);
          const ew = 30 + snd.mid * 18;
          const eh = 12 + snd.kick * 10;
          ctx.beginPath();
          ctx.moveTo(ex - ew, ey);
          ctx.quadraticCurveTo(ex, ey - eh, ex + ew, ey);
          ctx.quadraticCurveTo(ex, ey + eh, ex - ew, ey);
          ctx.strokeStyle = "#f2c68a";
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(ex, ey, 4 + snd.beatPulse * 3, 0, Math.PI * 2);
          ctx.fillStyle = "#ff8c42";
          ctx.fill();
        }
        ctx.restore();
      }

      // 4) Parting dark wooden "planks out of my eyes" opening away as the avalanche swells
      const plankClose = (1 - avalanche) * 0.22;
      if (plankClose > 0.015) {
        ctx.fillStyle = "rgba(8, 6, 12, 0.55)";
        ctx.fillRect(0, 0, width * plankClose, height);
        ctx.fillRect(width * (1 - plankClose), 0, width * plankClose, height);
      }

      // 5) "Purple mountains beneath the orange sky" — monumental silhouettes pulsing with bass/kick
      const drawMountains = (yBase, peakH, seedOff, fill, edge) => {
        ctx.beginPath();
        ctx.moveTo(0, height);
        const pts = 24;
        for (let i = 0; i <= pts; i++) {
          const u = i / pts;
          const x = u * width;
          const ridge =
            Math.abs(Math.sin(u * Math.PI * 3.1 + seedOff)) * peakH +
            Math.abs(Math.cos(u * Math.PI * 6.4 - seedOff)) * peakH * 0.35;
          const lift = snd.low * (12 + avalanche * 26);
          ctx.lineTo(x, yBase - ridge - lift);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      };

      drawMountains(height * 0.77, 92, 0.4, `rgba(${Math.round(lerp(24, 62, avalanche))}, ${Math.round(lerp(18, 26, avalanche))}, ${Math.round(lerp(42, 88, avalanche))}, 0.82)`, "rgba(255, 166, 94, 0.5)");
      drawMountains(height * 0.85, 64, 2.1, `rgba(${Math.round(lerp(14, 38, avalanche))}, ${Math.round(lerp(11, 16, avalanche))}, ${Math.round(lerp(26, 56, avalanche))}, 0.94)`, "rgba(179, 136, 235, 0.48)");

      // Monumental slow 80 BPM shockwave arcs radiating from the sunrise horizon
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        const r = 40 + u * Math.max(width, height) * 0.6;
        ctx.beginPath();
        ctx.arc(cx, horizonY - 24, r, Math.PI, Math.PI * 2);
        ctx.strokeStyle = ring.accent ? "#ffe4a8" : "#ff8c42";
        ctx.globalAlpha = (1 - u) * 0.52 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.6 : 1.3;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Stacking guitar layers (2 clean strings early -> 5 roaring distortion ribbons in the avalanche!)
      const layers = avalanche > 0.35 ? 4 : 2;
      for (let l = 0; l < layers; l++) {
        drawOscRibbon(
          ctx,
          width * 0.06,
          height * 0.78 + (l - layers * 0.5) * 9,
          width * 0.88,
          8 + snd.mid * (18 + avalanche * 32) + snd.high * 14,
          snd,
          t + l * 0.4,
          l % 2 === 0 ? "rgba(255, 178, 96, 0.72)" : "rgba(192, 152, 245, 0.56)",
          l === 0 ? 2 : 1.2,
          3 + l
        );
      }

      const rackW = Math.min(320, width * 0.42);
      drawBeatStepRack(ctx, cx - rackW * 0.5, height - 134, rackW, 6, trk.barBeat, 4, snd.beatPulse, "#ff9b54", "rgba(255, 224, 180, 0.2)");

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#ffd7a8");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.1, grainAlpha: 0.08, vignette: 0.45 });
    },
    dispose() {},
  };
}
