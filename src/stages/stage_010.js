// #10 Rooftop Chin — america is a mistake (133 BPM)
// Deduced Motif from User: "All I want for Christmas is an unavoidable life tragedy" —
// bleak wintry rooftop ledge draped in crooked blinking crimson/emerald holiday lights
// stepping strictly on the 133 BPM beat, dipping in the middle valley, and snapping out at 3:14.

import {
  clamp,
  drawAnalogOverlay,
  drawBeatStepRack,
  drawOscRibbon,
  drawRhythmHUD,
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

  const flakes = Array.from({ length: 95 }, (_, i) => ({
    x: seeded(i * 4 + 1),
    y: seeded(i * 4 + 2),
    r: 1.1 + seeded(i * 4 + 3) * 2.4,
    sp: 0.05 + seeded(i * 4 + 4) * 0.14,
  }));

  const BULB_COLORS = ["#ef3e4a", "#36c97a", "#f4c85b", "#64b6ff"];

  stageRoot.style.setProperty("--st-accent", "#ef3e4a");
  stageRoot.style.setProperty("--st-accent-2", "#36c97a");
  stageRoot.style.setProperty("--st-ink", "#eef3f8");
  stageRoot.style.setProperty("--st-soft", "rgba(238, 243, 248, 0.62)");
  lyrBox?.classList.remove("light-ink");

  return {
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
    },
    draw(dt, t, snd) {
      const trk = tracker.step(dt, t, snd);
      const isCliffStop = t >= 194;
      const climax = smoothstep(144, 158, t) * (1 - smoothstep(190, 196, t));

      if ((trk.onBeat || trk.kickHit) && !isCliffStop) {
        tracker.rings.push({
          age: 0,
          life: 0.78,
          strength: 0.45 + snd.rms * 0.65,
          accent: trk.onDownbeat,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Freezing midnight-blue rooftop sky
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#050912");
      bg.addColorStop(0.62, climax > 0.3 ? "#15121d" : "#0b1320");
      bg.addColorStop(1, "#04060a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;

      // 1) Crooked catenary string of 16 rooftop Christmas bulbs stepping strictly with 133 BPM beats!
      const bulbs = 16;
      const wireY0 = height * 0.17;
      const sag = 58 + snd.low * 18;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const x = width * (0.04 + u * 0.92);
        const y = wireY0 + Math.sin(u * Math.PI) * sag + Math.sin(u * Math.PI * 3) * 8;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(220, 232, 245, 0.28)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      for (let i = 0; i < bulbs; i++) {
        const u = (i + 0.5) / bulbs;
        const bx = width * (0.04 + u * 0.92);
        const by = wireY0 + Math.sin(u * Math.PI) * sag + Math.sin(u * Math.PI * 3) * 8 + 7;
        const col = BULB_COLORS[i % BULB_COLORS.length];
        const isLit = !isCliffStop && ((i % 4) === trk.barBeat || climax > 0.55);
        const glowR = isLit ? 22 + snd.beatPulse * 24 : 7;

        if (isLit) {
          const g = ctx.createRadialGradient(bx, by, 2, bx, by, glowR);
          g.addColorStop(0, col);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.globalAlpha = 0.58 + snd.beatPulse * 0.35;
          ctx.beginPath();
          ctx.arc(bx, by, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = isLit ? 1 : 0.25;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(bx, by, 4, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2) Bleak Rooftop Concrete Ledge Silhouette + City Skyline Windows
      const ledgeY = height * 0.72;
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, ledgeY, width, height - ledgeY);
      ctx.strokeStyle = "rgba(238, 243, 248, 0.24)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, ledgeY);
      ctx.lineTo(width, ledgeY);
      ctx.stroke();

      // Kick-triggered starburst tinsel flares in center sky
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        const rr = 24 + u * Math.min(width, height) * 0.4;
        ctx.beginPath();
        ctx.arc(cx, height * 0.48, rr, 0, Math.PI * 2);
        ctx.strokeStyle = ring.accent ? "#ef3e4a" : "#36c97a";
        ctx.globalAlpha = (1 - u) * 0.45 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.2 : 1.2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 3) Deadpan Holiday-Card Motif Placard
      ctx.save();
      ctx.textAlign = "center";
      const cy = height * 0.48;
      const sc = 1 + snd.beatPulse * (climax > 0.3 ? 0.05 : 0.02);
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);

      ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = trk.barBeat % 2 === 0 ? "#ef3e4a" : "#36c97a";
      ctx.globalAlpha = isCliffStop ? 0.2 : 0.85;
      ctx.fillText("SEASON'S GREETINGS FROM THE LEDGE", 0, -24);

      ctx.font = `600 ${Math.round(clamp(width * 0.024, 16, 30))}px "Fraunces", Georgia, serif`;
      ctx.fillStyle = "#eef3f8";
      ctx.globalAlpha = isCliffStop ? 0.25 : 0.94;
      ctx.fillText("“All I want for Christmas", 0, 6);
      ctx.fillText("is an unavoidable life tragedy”", 0, 38);
      ctx.restore();

      // 4) Cold snowfall reacting to treble
      ctx.fillStyle = "#dce9f8";
      for (const f of flakes) {
        const fx = ((f.x + Math.sin(t * 0.7 + f.y * 8) * 0.02) % 1 + 1) % 1 * width;
        const fy = ((f.y + t * f.sp * (0.6 + snd.high * 1.4)) % 1 + 1) % 1 * height;
        ctx.globalAlpha = 0.22 + snd.high * 0.48;
        ctx.beginPath();
        ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Jagged guitar wire along rooftop ledge + 4-beat step rack
      drawOscRibbon(
        ctx,
        width * 0.06,
        ledgeY,
        width * 0.88,
        isCliffStop ? 2 : 10 + snd.high * 34 + snd.mid * 20,
        snd,
        t,
        trk.barBeat % 2 === 0 ? "rgba(239, 62, 74, 0.76)" : "rgba(54, 201, 122, 0.76)",
        1.8,
        5
      );

      const rackW = Math.min(320, width * 0.42);
      drawBeatStepRack(ctx, cx - rackW * 0.5, height - 134, rackW, 6, trk.barBeat, 4, snd.beatPulse, "#ef3e4a", "rgba(54, 201, 122, 0.25)");

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#cfe0f2");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.11, grainAlpha: 0.08, vignette: 0.48 });
    },
    dispose() {},
  };
}
