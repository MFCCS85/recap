// #20 The Sharpest Lives — My Chemical Romance (150 BPM, 2.37 kicks/sec)
// Motif: Theatrical Black Parade velvet cabaret — sweeping dual stage spotlights,
// snapping crimson vampire-fang equalizer jaws, blazing ashamed-sun eclipse ("a light
// to burn all the empires"), and Romeo/Juliet dagger slashes on every 150 BPM kick.

import {
  clamp,
  drawAnalogOverlay,
  drawBeatStepRack,
  drawOscRibbon,
  drawRhythmHUD,
  getLyricCue,
  makeBeatTracker,
  seeded,
} from "../rhythm.js";

export function mount({ canvas, stageRoot, lyrBox, track, w, h, dpr }) {
  const ctx = canvas.getContext("2d");
  const tracker = makeBeatTracker(8); // Fast 150 BPM punk 8-step drive
  let width = w;
  let height = h;
  let ratio = dpr;

  const rain = Array.from({ length: 80 }, (_, i) => ({
    x: seeded(i * 4 + 1),
    y: seeded(i * 4 + 2),
    sp: 0.45 + seeded(i * 4 + 3) * 0.6,
    len: 14 + seeded(i * 4 + 4) * 24,
  }));

  stageRoot.style.setProperty("--st-accent", "#e11d38");
  stageRoot.style.setProperty("--st-accent-2", "#f6d8ae");
  stageRoot.style.setProperty("--st-ink", "#fff5f5");
  stageRoot.style.setProperty("--st-soft", "rgba(255, 224, 226, 0.64)");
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
      const isRain = /rains|pours|couch|drunk/.test(cue.text) || t < 20;
      const isChorus = /shot|sharpest|empires|vampires|sun|surrender/.test(cue.text);
      const isDagger = /juliet|dagger|romeo|blood|cannibal/.test(cue.text);

      if (trk.kickHit || trk.onDownbeat) {
        tracker.rings.push({
          age: 0,
          life: 0.62,
          strength: 0.55 + snd.rms * 0.65,
          accent: trk.onDownbeat || isChorus,
          angle: (seeded(snd.beatIndex * 11 + 3) - 0.5) * Math.PI,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Pitch cabaret velvet black flashing deep arterial crimson on blazing choruses
      const bg = ctx.createRadialGradient(width * 0.5, height * 0.48, 20, width * 0.5, height * 0.48, Math.max(width, height) * 0.72);
      bg.addColorStop(0, isChorus ? `rgba(118, 12, 28, ${(0.45 + snd.beatPulse * 0.35).toFixed(3)})` : "#18090d");
      bg.addColorStop(0.65, "#0b0507");
      bg.addColorStop(1, "#040203");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.48;

      // 1) Twin Crossing Theatrical Cabaret Spotlights sweeping strictly on the 150 BPM beat
      const sweep = Math.sin((trk.barIndex * 8 + trk.barBeat + snd.beatPhase) * Math.PI * 0.25) * 0.45;
      for (const side of [-1, 1]) {
        const sx = side < 0 ? width * 0.1 : width * 0.9;
        const ang = (side < 0 ? 0.52 : Math.PI - 0.52) + sweep * side;
        const beamLen = Math.max(width, height) * 1.1;
        const spread = 0.14 + snd.rms * 0.08;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + Math.cos(ang - spread) * beamLen, Math.sin(ang - spread) * beamLen);
        ctx.lineTo(sx + Math.cos(ang + spread) * beamLen, Math.sin(ang + spread) * beamLen);
        ctx.closePath();
        const beamGrad = ctx.createLinearGradient(sx, 0, cx, height);
        beamGrad.addColorStop(0, isChorus ? "rgba(255, 224, 178, 0.22)" : "rgba(225, 29, 56, 0.18)");
        beamGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = beamGrad;
        ctx.fill();
        ctx.restore();
      }

      // 2) "A light to burn all the empires / So bright, the sun is ashamed to rise" — Burning Crimson Eclipse
      const sunR = Math.min(width, height) * (0.16 + (isChorus ? 0.09 : 0.02) + snd.kick * 0.05);
      const corona = ctx.createRadialGradient(cx, cy, sunR * 0.65, cx, cy, sunR * 2.5);
      corona.addColorStop(0, isChorus ? "rgba(255, 236, 194, 0.72)" : "rgba(225, 29, 56, 0.42)");
      corona.addColorStop(0.4, "rgba(225, 29, 56, 0.24)");
      corona.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Dark eclipse core ringed in molten crimson-gold
      ctx.beginPath();
      ctx.arc(cx, cy, sunR * 0.78, 0, Math.PI * 2);
      ctx.fillStyle = "#080305";
      ctx.fill();
      ctx.strokeStyle = isChorus ? "#ffe3b0" : "#e11d38";
      ctx.lineWidth = isChorus ? 3 : 1.8;
      ctx.stroke();

      // 3) Snapping Vampire-Fang / Razor Equalizer Jaws along top & bottom edges (snaps sharply on kick!)
      const teeth = 18;
      const toothW = width / teeth;
      for (let i = 0; i < teeth; i++) {
        const edgeDist = Math.abs(i - (teeth - 1) * 0.5) / ((teeth - 1) * 0.5);
        const active = (i % 4) === (trk.barBeat % 4);
        const hTooth =
          (14 + (1 - edgeDist * 0.45) * (snd.high * 58 + snd.kick * 46)) *
          (active ? 1.25 : 0.75) *
          (isChorus ? 1.25 : 0.8);

        ctx.fillStyle = active ? "rgba(225, 29, 56, 0.46)" : "rgba(255, 232, 232, 0.14)";
        // Top fang pointing down
        ctx.beginPath();
        ctx.moveTo(i * toothW, 0);
        ctx.lineTo((i + 0.5) * toothW, hTooth);
        ctx.lineTo((i + 1) * toothW, 0);
        ctx.closePath();
        ctx.fill();

        // Bottom fang pointing up
        ctx.beginPath();
        ctx.moveTo(i * toothW, height);
        ctx.lineTo((i + 0.5) * toothW, height - hTooth * 0.85);
        ctx.lineTo((i + 1) * toothW, height);
        ctx.closePath();
        ctx.fill();
      }

      // 4) Razor/Dagger Slash Lines firing across canvas on kicks & "Drop the dagger"
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ring.angle);
        const len = (0.35 + u * 0.55) * Math.max(width, height);
        ctx.strokeStyle = isDagger || ring.accent ? "#ffe3b0" : "#e11d38";
        ctx.globalAlpha = (1 - u) * 0.65 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.8 : 1.4;
        ctx.beginPath();
        ctx.moveTo(-len * 0.5, 0);
        ctx.lineTo(len * 0.5, 0);
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // Rain streaks during opening verse ("Well, it rains and it pours")
      if (isRain) {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 224, 226, 0.35)";
        ctx.lineWidth = 1.1;
        for (const r of rain) {
          const rx = r.x * width;
          const ry = ((r.y + t * r.sp) % 1) * height;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 3, ry + r.len);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5) Razor-edged guitar oscilloscope + fast 8-step punk sequencer rack
      drawOscRibbon(
        ctx,
        width * 0.08,
        height * 0.78,
        width * 0.84,
        14 + snd.mid * 36 + snd.high * 26,
        snd,
        t,
        isChorus ? "rgba(255, 227, 176, 0.85)" : "rgba(225, 29, 56, 0.82)",
        2,
        6
      );

      const rackW = Math.min(380, width * 0.5);
      drawBeatStepRack(ctx, cx - rackW * 0.5, height - 134, rackW, 6, trk.barBeat, 8, snd.beatPulse, "#e11d38", "rgba(255, 227, 176, 0.22)");

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#f6d8ae");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.11, grainAlpha: 0.08, vignette: 0.48 });
    },
    dispose() {},
  };
}
