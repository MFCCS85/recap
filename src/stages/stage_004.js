// #4 My Soviet Passport — america is a mistake (80 / 160 BPM)
// User Motif: Quiet math-rock airport reading Mayakovsky (snowy Moscow in reach) ->
// Constructivist Soviet crimson explosion ("paper tigers", "you're my soviet passport") ->
// radiant utopian trance ("liberation of the workers of the world") ->
// desperate screaming finale ("I want you to be back around").

import {
  clamp,
  drawAnalogOverlay,
  drawBeatDial,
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

  const snow = Array.from({ length: 110 }, (_, i) => ({
    x: seeded(i * 4 + 1),
    y: seeded(i * 4 + 2),
    sz: 1.2 + seeded(i * 4 + 3) * 2.6,
    sp: 0.06 + seeded(i * 4 + 4) * 0.16,
    wind: 0.04 + seeded(i * 7) * 0.09,
  }));

  const MOTIFS = [
    { from: 0, to: 16, text: "AIRPORT TERMINAL // READING MAYAKOVSKY", sub: "SNOWY MOSCOW STILL IN REACH" },
    { from: 16, to: 72, text: "REMEMBER WHEN WE LAUGHED AT PAPER TIGERS", sub: "YOU'RE MY SOVIET PASSPORT" },
    { from: 72, to: 138, text: "SNOWY MOSCOW // BORDER STAMP", sub: "YOU'RE MY SOVIET PASSPORT" },
    { from: 138, to: 186, text: "FILLED WITH HOPES THAT NEVER WERE", sub: "LIBERATION OF THE WORKERS OF THE WORLD" },
    { from: 186, to: 225, text: "I WANT YOU TO BE BACK AROUND", sub: "I WANT YOU TO BE BACK AROUND" },
  ];

  stageRoot.style.setProperty("--st-accent", "#e63946");
  stageRoot.style.setProperty("--st-accent-2", "#f1dca7");
  stageRoot.style.setProperty("--st-ink", "#f4ecdc");
  stageRoot.style.setProperty("--st-soft", "rgba(244, 236, 220, 0.65)");
  lyrBox?.classList.remove("light-ink");

  return {
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
    },
    draw(dt, t, snd) {
      const trk = tracker.step(dt, t, snd);
      const airportAmt = 1 - smoothstep(10, 18, t);
      const tranceAmt = smoothstep(138, 150, t) * (1 - smoothstep(184, 192, t));
      const screamAmt = smoothstep(185, 192, t) * (1 - smoothstep(214, 221, t));

      if (trk.kickHit || trk.onBeat) {
        tracker.rings.push({
          age: 0,
          life: tranceAmt > 0.4 ? 1.4 : 0.7,
          strength: 0.5 + snd.rms * 0.6,
          accent: trk.onDownbeat,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Constructivist ink-black & deep crimson field (with brief red strobe pulse on final scream)
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, screamAmt > 0.3 && trk.onBeat ? "#3d0b10" : tranceAmt > 0.4 ? "#1d0c10" : "#0b0b0e");
      bg.addColorStop(1, "#14090c");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.48;

      // 1) Constructivist El Lissitzky / Rodchenko diagonal red wedge slamming on every beat
      ctx.save();
      ctx.translate(cx, cy);
      const wedgeRot = airportAmt > 0.5 ? -0.35 : -0.45 + trk.barBeat * 0.14 + Math.sin(t * 0.4) * 0.08;
      ctx.rotate(wedgeRot);

      const wedgeLen = Math.max(width, height) * (0.32 + snd.rms * 0.34 + (1 - airportAmt) * 0.18);
      ctx.beginPath();
      ctx.moveTo(-wedgeLen * 0.85, -36 - snd.kick * 34);
      ctx.lineTo(wedgeLen * 0.65, 0);
      ctx.lineTo(-wedgeLen * 0.85, 36 + snd.kick * 34);
      ctx.closePath();
      ctx.fillStyle = tranceAmt > 0.4 ? "rgba(232, 168, 72, 0.24)" : "rgba(218, 42, 54, 0.34)";
      ctx.fill();
      ctx.strokeStyle = tranceAmt > 0.4 ? "#f1dca7" : "#e63946";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Intersecting bone-white constructivist bar
      ctx.fillStyle = "rgba(244, 236, 220, 0.12)";
      ctx.fillRect(-18 - snd.mid * 18, -height * 0.6, 36 + snd.mid * 36, height * 1.2);
      ctx.restore();

      // 2) Utopian trance sunburst rays (138s-186s)
      if (tranceAmt > 0.04) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * 0.22);
        const rays = 16;
        for (let i = 0; i < rays; i++) {
          const a = (i / rays) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, Math.max(width, height) * 0.65, a, a + Math.PI / rays * 0.55);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? `rgba(241, 210, 130, ${(0.11 * tranceAmt).toFixed(3)})` : `rgba(230, 57, 70, ${(0.08 * tranceAmt).toFixed(3)})`;
          ctx.fill();
        }
        ctx.restore();
      }

      // 3) Passport border-stamp circular beat dial (ticks sharply on every beat!)
      const dialR = Math.min(width, height) * (0.2 + snd.kick * 0.04);
      drawBeatDial(ctx, cx, cy, dialR, 16, snd.beatIndex, snd.beatPulse, "#e63946", "rgba(244, 236, 220, 0.35)");

      // Inner passport stamp rings + 5-point star pulsing on kick
      ctx.save();
      ctx.strokeStyle = "rgba(244, 236, 220, 0.36)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, dialR * 0.84, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotating 5-point Soviet star wireframe
      ctx.beginPath();
      const sOut = dialR * (0.34 + snd.kick * 0.14);
      const sIn = sOut * 0.42;
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? sOut : sIn;
        const a = -Math.PI / 2 + (i * Math.PI) / 5 + (tranceAmt * t * 0.5);
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = tranceAmt > 0.4 ? "#f1dca7" : "#e63946";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();

      // Kick stamp shockwaves
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        ctx.beginPath();
        ctx.arc(cx, cy, dialR * 0.5 + u * dialR * 1.9, 0, Math.PI * 2);
        ctx.strokeStyle = ring.accent ? "#f1dca7" : "#e63946";
        ctx.globalAlpha = (1 - u) * 0.55 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.4 : 1.3;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 4) Slanted Moscow snowstorm driven by high-frequency treble energy
      ctx.fillStyle = "#eef4ff";
      for (const f of snow) {
        const mult = 0.6 + snd.high * 2.2 + screamAmt * 1.4;
        const fx = ((f.x + t * f.wind * mult) % 1 + 1) % 1 * width;
        const fy = ((f.y + t * f.sp * mult) % 1 + 1) % 1 * height;
        ctx.globalAlpha = 0.22 + snd.high * 0.5;
        ctx.fillRect(fx, fy, f.sz, f.sz);
      }
      ctx.globalAlpha = 1;

      // 5) Constructivist split-flap / poster kinetic motif caption (since no lrclib lyrics)
      const activeMotif = MOTIFS.find((m) => t >= m.from && t < m.to) || MOTIFS[MOTIFS.length - 1];
      ctx.save();
      ctx.textAlign = "center";
      const kickScale = 1 + snd.beatPulse * (screamAmt > 0.3 ? 0.08 : 0.03);
      ctx.translate(cx, cy);
      ctx.scale(kickScale, kickScale);

      // Stark black placard bar behind typography
      ctx.font = '700 clamp(18px, 2.4vw, 30px) "JetBrains Mono", ui-monospace, monospace';
      const titleText = activeMotif.text;
      const tw = Math.min(width * 0.84, Math.max(320, titleText.length * 14));
      ctx.fillStyle = "rgba(8, 8, 11, 0.78)";
      ctx.fillRect(-tw * 0.5 - 16, -26, tw + 32, 58);
      ctx.strokeStyle = screamAmt > 0.3 ? "#ff4d5a" : "#e63946";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-tw * 0.5 - 16, -26, tw + 32, 58);

      ctx.fillStyle = "#f4ecdc";
      ctx.font = `700 ${Math.round(clamp(width * 0.02, 14, 24))}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(titleText, 0, 2);

      ctx.fillStyle = tranceAmt > 0.4 ? "#f1dca7" : "#ff6b74";
      ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(activeMotif.sub, 0, 22);
      ctx.restore();

      // 6) Treble wire oscilloscope & 4-beat airport flap rack
      drawOscRibbon(
        ctx,
        width * 0.08,
        height * 0.79,
        width * 0.84,
        12 + snd.high * 34 + screamAmt * 22,
        snd,
        t,
        screamAmt > 0.3 ? "#ff525f" : "rgba(244, 236, 220, 0.72)",
        1.8,
        6
      );

      const rackW = Math.min(320, width * 0.42);
      drawBeatStepRack(
        ctx,
        (width - rackW) * 0.5,
        height - 134,
        rackW,
        6,
        trk.barBeat,
        4,
        snd.beatPulse,
        "#e63946",
        "rgba(244, 236, 220, 0.22)"
      );

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#f1dca7");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.13, grainAlpha: 0.1, vignette: 0.52 });
    },
    dispose() {},
  };
}
