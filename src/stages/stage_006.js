// #6 Problem Number 6 — Bruno Pernadas (133 BPM, 2.89 kicks/sec — highest percussion density!)
// Motif: Sun-drenched Lisbon carnival & Tuareg-folk polyrhythmic wheel over layered
// blue mountains ("On this old mountain blue"), shifting into nostalgic bittersweet twilight
// at 3:03 ("Long ago was our affair / Never trust a déjà vu / Lost without you").

import {
  clamp,
  drawAnalogOverlay,
  drawBeatStepRack,
  drawRhythmHUD,
  getLyricCue,
  lerp,
  makeBeatTracker,
  smoothstep,
} from "../rhythm.js";

export function mount({ canvas, stageRoot, lyrBox, track, w, h, dpr }) {
  const ctx = canvas.getContext("2d");
  const tracker = makeBeatTracker(6); // Festive 6-step carnival/murga cycle
  let width = w;
  let height = h;
  let ratio = dpr;

  stageRoot.style.setProperty("--st-accent", "#f4b942");
  stageRoot.style.setProperty("--st-accent-2", "#4cc2c9");
  stageRoot.style.setProperty("--st-ink", "#fff8e8");
  stageRoot.style.setProperty("--st-soft", "rgba(255, 248, 232, 0.64)");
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
      const isMountain = /mountain|blue/.test(cue.text);
      const isAffair = t >= 178 || /affair|déjà|lost/.test(cue.text);
      const twilight = smoothstep(176, 194, t);

      if (trk.onBeat || trk.kickHit) {
        tracker.rings.push({
          age: 0,
          life: 0.85,
          strength: 0.45 + snd.kick * 0.65,
          accent: trk.onDownbeat,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Sunlit Mediterranean cobalt-to-terracotta sky shifting to wistful twilight indigo on "affair"
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, `rgb(${Math.round(lerp(18, 16, twilight))}, ${Math.round(lerp(44, 24, twilight))}, ${Math.round(lerp(72, 54, twilight))})`);
      bg.addColorStop(0.58, `rgb(${Math.round(lerp(42, 34, twilight))}, ${Math.round(lerp(56, 30, twilight))}, ${Math.round(lerp(76, 62, twilight))})`);
      bg.addColorStop(1, "#0d121c");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.46;

      // 1) Polyrhythmic Carnival / Tuareg Percussion Wheel (3 concentric beat rings: 12, 8, and 6 steps)
      const maxR = Math.min(width, height) * 0.31;
      const drawPolyRing = (r, steps, speed, activeIdx, colA, colB) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 244, 214, 0.16)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        for (let i = 0; i < steps; i++) {
          const a = (i / steps) * Math.PI * 2 - Math.PI / 2 + t * speed;
          const isLit = i === ((activeIdx % steps) + steps) % steps;
          const dotR = isLit ? 6.5 + snd.beatPulse * 6 : 3 + snd.low * 1.5;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          ctx.beginPath();
          ctx.arc(px, py, dotR, 0, Math.PI * 2);
          ctx.fillStyle = isLit ? colA : colB;
          ctx.globalAlpha = isLit ? 0.98 : 0.42;
          ctx.fill();
        }
        ctx.restore();
      };

      drawPolyRing(maxR, 12, 0.12, snd.beatIndex, "#f4b942", "rgba(76, 194, 201, 0.5)");
      drawPolyRing(maxR * 0.72, 8, -0.18, Math.floor(snd.beatIndex * 1.5), "#ff7b54", "rgba(244, 185, 66, 0.48)");
      drawPolyRing(maxR * 0.46, 6, 0.24, trk.barBeat, "#6ce5e8", "rgba(255, 240, 205, 0.45)");

      // Warm sun disc in the center pulsing with groove
      const sunR = maxR * (0.2 + snd.kick * 0.07);
      const sunGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, sunR * 2.2);
      sunGrad.addColorStop(0, isAffair ? "rgba(255, 146, 114, 0.65)" : "rgba(255, 218, 122, 0.72)");
      sunGrad.addColorStop(0.55, "rgba(244, 160, 66, 0.2)");
      sunGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Expanding rhythmic groove ripples
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * 0.45 + u * maxR * 1.15, 0, Math.PI * 2);
        ctx.strokeStyle = ring.accent ? "#f4b942" : "#4cc2c9";
        ctx.globalAlpha = (1 - u) * 0.48 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.2 : 1.2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 2) "On this old mountain blue" — 3 layered undulating cobalt-blue mountain ridges reacting to low & mid
      const drawRidge = (baseY, amp, freq, phase, fill, stroke) => {
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 14) {
          const u = x / width;
          const h1 = Math.sin(u * Math.PI * freq + phase) * amp;
          const h2 = Math.cos(u * Math.PI * (freq * 2.1) - phase * 0.6) * amp * 0.42;
          const lift = (isMountain ? 18 : 0) + snd.low * 26 * Math.sin(u * Math.PI);
          ctx.lineTo(x, baseY + h1 + h2 - lift);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      };

      drawRidge(height * 0.72, 34, 2.4, t * 0.14, "rgba(38, 76, 134, 0.42)", "rgba(116, 186, 242, 0.45)");
      drawRidge(height * 0.78, 26, 3.3, -t * 0.2 + 1.4, "rgba(24, 52, 98, 0.58)", "rgba(76, 194, 201, 0.48)");
      drawRidge(height * 0.85, 18, 4.6, t * 0.28 + 2.8, "rgba(14, 28, 56, 0.78)", "rgba(244, 185, 66, 0.35)");

      // 3) 6 plucked acoustic Tuareg guitar strings vibrating across lower band on each beat
      const strings = 6;
      for (let s = 0; s < strings; s++) {
        const sy = height * 0.66 + s * 10;
        const activeStr = s === trk.barBeat;
        const vib = activeStr ? (6 + snd.mid * 18) * Math.sin(snd.beatPhase * Math.PI * 6) : snd.high * 3;
        ctx.beginPath();
        ctx.moveTo(width * 0.08, sy);
        ctx.quadraticCurveTo(cx, sy + vib, width * 0.92, sy);
        ctx.strokeStyle = activeStr ? "#f4b942" : "rgba(255, 244, 214, 0.22)";
        ctx.lineWidth = activeStr ? 2 : 1;
        ctx.stroke();
      }

      // 6-beat festive step rack
      const rackW = Math.min(360, width * 0.48);
      drawBeatStepRack(ctx, cx - rackW * 0.5, height - 134, rackW, 6, trk.barBeat, 6, snd.beatPulse, "#f4b942", "rgba(76, 194, 201, 0.25)");

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#f4d690");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.08, grainAlpha: 0.06, vignette: 0.38 });
    },
    dispose() {},
  };
}
