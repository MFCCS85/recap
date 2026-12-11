// #2 Parking Lot — Mineral (133 BPM)
// Motif: 2:00 a.m. sodium-vapor tarmac & solitary streetlamp cone exploding into
// floodlight catharsis on the 3 dynamic cliffs, salt grains, and "Laugh at myself" strobes.

import {
  clamp,
  drawAnalogOverlay,
  drawBeatStepRack,
  drawEqualizerRack,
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

  const salt = Array.from({ length: 90 }, (_, i) => ({
    x: seeded(i * 4 + 1),
    y: seeded(i * 4 + 2),
    sz: 1 + seeded(i * 4 + 3) * 2.2,
    vy: 0.03 + seeded(i * 4 + 4) * 0.09,
    drift: (seeded(i * 9) - 0.5) * 0.04,
  }));

  stageRoot.style.setProperty("--st-accent", "#f2ae43");
  stageRoot.style.setProperty("--st-accent-2", "#d95b38");
  stageRoot.style.setProperty("--st-ink", "#f4ecd8");
  stageRoot.style.setProperty("--st-soft", "rgba(244, 236, 216, 0.56)");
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
      const isQuietIntro = t < 61;
      const isSaltGrace = /salt|grace|ground/.test(cue.text);
      const isDarkness = /darkness|fear/.test(cue.text);
      const isSunlight = /sunlight|naked|pride/.test(cue.text);
      const isLaugh = /laugh/.test(cue.text) || (t >= 205 && t <= 223);
      const isCut = t >= 225;

      if ((trk.kickHit || trk.onBeat) && !isQuietIntro && !isCut) {
        tracker.rings.push({
          age: 0,
          life: isLaugh ? 0.55 : 0.9,
          strength: clamp(snd.rms * 1.2, 0.25, 1),
          accent: trk.onDownbeat || isLaugh,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Wet blacktop night sky -> blinding amber-white sunlight on final explosion
      const sunFlood = isCut ? 0 : isSunlight ? 0.7 : isLaugh ? 0.55 + snd.beatPulse * 0.35 : clamp((snd.rms - 0.32) * 0.9, 0, 0.5);
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, isDarkness ? "#030406" : `rgb(${Math.round(lerp(7, 46, sunFlood))}, ${Math.round(lerp(8, 29, sunFlood))}, ${Math.round(lerp(12, 16, sunFlood))})`);
      bg.addColorStop(0.54, `rgb(${Math.round(lerp(11, 64, sunFlood))}, ${Math.round(lerp(12, 38, sunFlood))}, ${Math.round(lerp(16, 18, sunFlood))})`);
      bg.addColorStop(1, "#050608");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // 1) Solitary sodium-vapor streetlamp pole & volumetric cone (right side, leaving left clear for lyrics)
      const lampX = width * 0.73;
      const lampY = height * 0.16;
      const horizonY = height * 0.56;

      // Lamp flicker on quiet intro, massive floodlight on choruses
      const flicker = isQuietIntro ? 0.65 + 0.18 * Math.sin(t * 17) * Math.sin(t * 5.3) : 0.85 + snd.kick * 0.35;
      const coneSpread = width * (0.14 + snd.rms * 0.28 + (isSunlight ? 0.18 : 0));

      if (!isCut) {
        const coneGrad = ctx.createRadialGradient(lampX, lampY, 6, lampX, horizonY, coneSpread * 1.65);
        coneGrad.addColorStop(0, `rgba(255, 224, 152, ${(0.55 * flicker).toFixed(3)})`);
        coneGrad.addColorStop(0.35, `rgba(242, 162, 54, ${(0.22 + snd.rms * 0.25).toFixed(3)})`);
        coneGrad.addColorStop(1, "rgba(242, 140, 40, 0)");

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(lampX - 10, lampY);
        ctx.lineTo(lampX + 10, lampY);
        ctx.lineTo(lampX + coneSpread, height);
        ctx.lineTo(lampX - coneSpread * 1.15, height);
        ctx.closePath();
        ctx.fillStyle = coneGrad;
        ctx.fill();
        ctx.restore();

        // Pole & glowing bulb head
        ctx.strokeStyle = "rgba(244, 230, 198, 0.28)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lampX + 46, height);
        ctx.lineTo(lampX + 46, lampY - 12);
        ctx.lineTo(lampX, lampY);
        ctx.stroke();

        ctx.fillStyle = isLaugh ? "#ffffff" : "#ffe6a8";
        ctx.beginPath();
        ctx.arc(lampX, lampY, 5 + snd.kick * 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2) Perspective parking-lot stall lines marching forward strictly on the 133 BPM beat
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonY, width, height - horizonY);
      ctx.clip();

      const vpX = lampX;
      const vpY = horizonY - 10;
      const stalls = 11;
      for (let i = -5; i <= 5; i++) {
        const active = ((i + 5) % 4) === trk.barBeat;
        ctx.beginPath();
        ctx.moveTo(vpX + i * 26, horizonY);
        ctx.lineTo(vpX + i * width * 0.22, height + 20);
        ctx.strokeStyle = active && !isQuietIntro ? "#f7c25e" : "rgba(244, 232, 200, 0.16)";
        ctx.lineWidth = active && !isQuietIntro ? 2.2 + snd.beatPulse * 2 : 1.1;
        ctx.stroke();
      }

      // Horizontal beat-phase tarmac bars scrolling toward viewer
      const rows = 8;
      const scroll = isQuietIntro ? (t * 0.25) % 1 : ((trk.barIndex * 4 + trk.barBeat + snd.beatPhase) * 0.25) % 1;
      for (let r = 0; r < rows; r++) {
        const u = ((r / rows) + scroll) % 1;
        const y = horizonY + u * u * (height - horizonY);
        ctx.strokeStyle = `rgba(242, 174, 67, ${(0.08 + u * 0.34 * (isQuietIntro ? 0.35 : 0.6 + snd.kick * 0.6)).toFixed(3)})`;
        ctx.lineWidth = 1 + u * 2.2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // Horizon hairline
      ctx.strokeStyle = `rgba(242, 174, 67, ${(0.25 + snd.rms * 0.55).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width, horizonY);
      ctx.stroke();

      // 3) Kick shockwaves radiating from the lamp / tarmac center during heavy waves
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        const rx = 20 + u * width * 0.42;
        const ry = rx * 0.32;
        ctx.beginPath();
        ctx.ellipse(lampX, horizonY + 50, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isLaugh ? "#fff1d0" : ring.accent ? "#f5b84c" : "#d95b38";
        ctx.globalAlpha = (1 - u) * 0.65 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.6 : 1.4;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 4) Salt-of-the-earth luminous dust particles (rise gently in "grace", whip fast in choruses)
      ctx.fillStyle = isSaltGrace ? "#fff4d6" : "#f2c672";
      for (const p of salt) {
        const speedMult = isQuietIntro ? 0.25 : 0.7 + snd.rms * 2.4;
        const px = ((p.x + t * p.drift * speedMult) % 1 + 1) % 1 * width;
        const py = ((p.y - t * p.vy * speedMult) % 1 + 1) % 1 * height;
        ctx.globalAlpha = clamp((isSaltGrace ? 0.75 : 0.2 + snd.high * 0.55) * (isCut ? 0.1 : 1), 0.05, 0.9);
        ctx.fillRect(px, py, p.sz, p.sz);
      }
      ctx.globalAlpha = 1;

      // 5) Right-edge vertical equalizer tower + bottom 4-beat step rack
      const eqW = Math.min(180, width * 0.2);
      drawEqualizerRack(
        ctx,
        width - eqW - 28,
        horizonY - 96,
        eqW,
        88,
        snd,
        t,
        14,
        "rgba(242, 174, 67, 0.78)",
        "#fff2d0"
      );

      const rackW = Math.min(300, width * 0.38);
      drawBeatStepRack(
        ctx,
        28,
        height - 134,
        rackW,
        6,
        trk.barBeat,
        4,
        isQuietIntro ? snd.beatPulse * 0.3 : snd.beatPulse,
        "#f2ae43",
        "rgba(242, 174, 67, 0.2)"
      );

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#f2c678");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.12, grainAlpha: 0.09, vignette: 0.52 });
    },
    dispose() {},
  };
}
