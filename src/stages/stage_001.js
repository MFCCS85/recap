// #1 Gloria — Mineral (171 BPM)
// Motif: Harsh morning light through Venetian blinds, potter's clay wheel,
// soaring wing arcs, violent quiet/loud cliffs, and a silent closing grace.

import {
  clamp,
  drawAnalogOverlay,
  drawBeatStepRack,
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

  const wings = Array.from({ length: 18 }, (_, i) => ({
    x: seeded(i * 3 + 1),
    y: 0.14 + seeded(i * 3 + 2) * 0.62,
    speed: 0.04 + seeded(i * 3 + 3) * 0.09,
    span: 14 + seeded(i * 5 + 4) * 22,
    phase: seeded(i * 7) * Math.PI * 2,
  }));

  function applyPalette(silenceAmt) {
    stageRoot.style.setProperty("--st-accent", silenceAmt > 0.5 ? "#e8c888" : "#e59a3c");
    stageRoot.style.setProperty("--st-accent-2", "#c85a32");
    stageRoot.style.setProperty("--st-ink", "#f7efe0");
    stageRoot.style.setProperty("--st-soft", "rgba(247, 239, 224, 0.58)");
    lyrBox?.classList.remove("light-ink");
  }
  applyPalette(0);

  return {
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
    },
    draw(dt, t, snd) {
      const trk = tracker.step(dt, t, snd);
      const cue = getLyricCue(track, t);
      const isWings = /wings|fly|morning/.test(cue.text);
      const isClay = /clay|mud|hands/.test(cue.text);
      const isSorrow = /sorrow|defeat|shoulders/.test(cue.text);
      const isSilent = t >= 186 || /silent|glory/.test(cue.text);
      const silenceAmt = smoothstep(182, 198, t);

      if (trk.kickHit || trk.onDownbeat) {
        tracker.rings.push({
          age: 0,
          life: isSilent ? 1.5 : 0.85,
          strength: isSilent ? 0.35 : 0.6 + snd.kick * 0.6,
          accent: trk.onDownbeat,
        });
      }

      applyPalette(silenceAmt);

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Morning glare sky backdrop that swells hot during choruses and calms in valleys
      const heat = clamp(snd.rms * 1.25 - silenceAmt * 0.55, 0, 1);
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, isSorrow ? "#111014" : `rgb(${Math.round(lerp(18, 56, heat))}, ${Math.round(lerp(15, 34, heat))}, ${Math.round(lerp(16, 22, heat))})`);
      bg.addColorStop(0.55, `rgb(${Math.round(lerp(14, 42, heat))}, ${Math.round(lerp(11, 24, heat))}, ${Math.round(lerp(12, 18, heat))})`);
      bg.addColorStop(1, "#09080a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // 1) Beat-locked Venetian blind slats across backdrop (open/flare on beat & cymbals)
      const slats = 16;
      const slatH = height / slats;
      for (let i = 0; i < slats; i++) {
        const activeBand = (i % 4) === trk.barBeat;
        const openAmt = clamp(
          0.08 + heat * 0.35 + (activeBand ? snd.beatPulse * 0.36 : 0) + snd.high * 0.18,
          0.04,
          0.85
        );
        const y = i * slatH;
        const glow = activeBand ? "238, 178, 92" : "212, 138, 66";
        ctx.fillStyle = `rgba(${glow}, ${(openAmt * 0.18 * (1 - silenceAmt * 0.65)).toFixed(3)})`;
        ctx.fillRect(0, y + slatH * (1 - openAmt) * 0.5, width, Math.max(1.5, slatH * openAmt * 0.55));
      }

      // 2) Morning sun / potter's wheel concentric rings (central rhythmic engine)
      const cx = width * 0.5;
      const cy = height * 0.48;
      const baseR = Math.min(width, height) * (0.19 + snd.rms * 0.08 * (1 - silenceAmt * 0.5));

      // Warm morning sun halo
      const sunGrad = ctx.createRadialGradient(cx, cy, baseR * 0.1, cx, cy, baseR * 2.4);
      sunGrad.addColorStop(0, `rgba(246, 198, 114, ${(0.24 + heat * 0.25).toFixed(3)})`);
      sunGrad.addColorStop(0.5, `rgba(200, 92, 48, ${(0.08 + heat * 0.12).toFixed(3)})`);
      sunGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, width, height);

      // Spinning clay-wheel contours reacting to beat & "clay in your hands"
      const ringCount = isClay ? 9 : 6;
      for (let rIdx = 0; rIdx < ringCount; rIdx++) {
        const frac = (rIdx + 1) / ringCount;
        const rad = baseR * (0.45 + frac * 1.15);
        const wobble = (isClay ? 18 : 7) * (0.3 + snd.mid * 0.9) * (1 - silenceAmt * 0.7);
        const rot = t * (0.35 + rIdx * 0.08) * (rIdx % 2 === 0 ? 1 : -1);
        ctx.beginPath();
        const segs = 72;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const deform =
            Math.sin(a * 3 + rot * 2.2) * wobble * 0.55 +
            Math.cos(a * 5 - rot * 1.5) * wobble * snd.kick * 0.65;
          const rr = rad + deform;
          const px = cx + Math.cos(a) * rr;
          const py = cy + Math.sin(a) * rr * (isClay ? 0.88 : 1);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = rIdx === ringCount - 1 ? "#f3c87a" : "#d9843b";
        ctx.globalAlpha = clamp((0.14 + (1 - frac) * 0.34 + snd.beatPulse * 0.18) * (1 - silenceAmt * 0.45), 0.06, 0.75);
        ctx.lineWidth = rIdx % 2 === 0 ? 1.8 : 1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Kick-spawned expanding shock rings
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        const rr = baseR * 0.4 + u * Math.min(width, height) * 0.52;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.strokeStyle = ring.accent ? "#ffe0a3" : "#e59a3c";
        ctx.globalAlpha = (1 - u) * 0.52 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.4 : 1.3;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 3) Thought-wing silhouettes flapping on beat/mid swells
      const wingAlpha = (isWings ? 0.78 : 0.24 + snd.high * 0.3) * (1 - silenceAmt * 0.6);
      ctx.save();
      ctx.strokeStyle = "#fae4b8";
      ctx.lineWidth = 1.6;
      for (const b of wings) {
        const bx = ((b.x + t * b.speed * (0.7 + snd.rms)) % 1.15 - 0.075) * width;
        const by = b.y * height + Math.sin(t * 2.1 + b.phase) * 14;
        const flap = Math.sin(t * (6.5 + snd.mid * 6) + b.phase + snd.beatPhase * Math.PI) * b.span * 0.45;
        ctx.globalAlpha = wingAlpha * (0.5 + 0.5 * Math.sin(b.phase + t));
        ctx.beginPath();
        ctx.moveTo(bx - b.span, by + flap);
        ctx.quadraticCurveTo(bx - b.span * 0.4, by - Math.abs(flap) * 0.8 - 5, bx, by);
        ctx.quadraticCurveTo(bx + b.span * 0.4, by - Math.abs(flap) * 0.8 - 5, bx + b.span, by + flap);
        ctx.stroke();
      }
      ctx.restore();

      // 4) Lower-horizon 171 BPM guitar-string oscilloscope & 4-beat step rack
      const oscAmp = isSilent ? 3 + snd.rms * 8 : 14 + snd.mid * 36 + snd.high * 22;
      drawOscRibbon(ctx, width * 0.08, height * 0.78, width * 0.84, oscAmp, snd, t, "rgba(246, 204, 126, 0.72)", 1.9, 4);
      drawOscRibbon(ctx, width * 0.12, height * 0.78, width * 0.76, oscAmp * 0.55, snd, t * 1.4, "rgba(217, 110, 56, 0.48)", 1.1, 7);

      const rackW = Math.min(340, width * 0.45);
      drawBeatStepRack(
        ctx,
        (width - rackW) * 0.5,
        height - 134,
        rackW,
        6,
        trk.barBeat,
        4,
        isSilent ? snd.beatPulse * 0.25 : snd.beatPulse,
        "#f6c878",
        "rgba(246, 200, 120, 0.25)"
      );

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#f3d9a8");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.1, grainAlpha: 0.08, vignette: 0.48 });
    },
    dispose() {},
  };
}
