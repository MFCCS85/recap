// #7 How To Pretend — Lucy Bedroque (133 BPM double-time digicore / Shibuya-kei)
// Motif: Fragile Nintendo-DS music-box chimes (0-19s, zero bass) dropping into
// a glowing perspective chessboard ("having little pawns all game"), message-ping
// cursors, and escalating opal/prism refraction through "Why do you pretend?".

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
  const tracker = makeBeatTracker(8); // Brisk 8-step digicore hi-hat / snare grid
  let width = w;
  let height = h;
  let ratio = dpr;

  const chimes = Array.from({ length: 36 }, (_, i) => ({
    x: 0.08 + seeded(i * 5 + 1) * 0.84,
    y: 0.1 + seeded(i * 5 + 2) * 0.52,
    sz: 5 + seeded(i * 5 + 3) * 11,
    hue: 190 + seeded(i * 5 + 4) * 145,
    phase: seeded(i * 5 + 5) * Math.PI * 2,
  }));

  stageRoot.style.setProperty("--st-accent", "#a9e4ff");
  stageRoot.style.setProperty("--st-accent-2", "#f5a6e6");
  stageRoot.style.setProperty("--st-ink", "#f4f8ff");
  stageRoot.style.setProperty("--st-soft", "rgba(220, 236, 255, 0.62)");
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
      const dropAmt = smoothstep(18.5, 21.5, t);
      const shimmerClimb = smoothstep(112, 185, t);
      const isChess = /pawn|game|exchange/.test(cue.text);
      const isPretend = /pretend|quiet|message|dancing/.test(cue.text);
      const isOutro = t >= 213;

      if ((trk.onBeat || trk.kickHit) && dropAmt > 0.2 && !isOutro) {
        tracker.rings.push({
          age: 0,
          life: 0.72,
          strength: 0.45 + snd.high * 0.65,
          accent: trk.onDownbeat,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Midnight lavender-to-pearl prism sky brightening as high-frequency shimmer climbs
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, `rgb(${Math.round(lerp(9, 26, shimmerClimb))}, ${Math.round(lerp(11, 20, shimmerClimb))}, ${Math.round(lerp(22, 48, shimmerClimb))})`);
      bg.addColorStop(0.6, `rgb(${Math.round(lerp(14, 34, shimmerClimb))}, ${Math.round(lerp(16, 24, shimmerClimb))}, ${Math.round(lerp(32, 58, shimmerClimb))})`);
      bg.addColorStop(1, "#070812");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const horizonY = height * 0.57;

      // 1) Perspective glowing Chessboard ("having little pawns all game") — reveals cleanly on the 0:20 beat drop
      if (dropAmt > 0.02) {
        ctx.save();
        ctx.globalAlpha = dropAmt * (isOutro ? 0.35 : 1);
        const cols = 8;
        const rows = 6;
        const boardTopW = width * 0.48;
        const boardBotW = width * 1.18;

        for (let r = 0; r < rows; r++) {
          const u0 = r / rows;
          const u1 = (r + 1) / rows;
          const y0 = horizonY + u0 * u0 * (height - horizonY);
          const y1 = horizonY + u1 * u1 * (height - horizonY);
          const w0 = lerp(boardTopW, boardBotW, u0 * u0);
          const w1 = lerp(boardTopW, boardBotW, u1 * u1);

          for (let c = 0; c < cols; c++) {
            const c0 = c / cols - 0.5;
            const c1 = (c + 1) / cols - 0.5;
            const isLight = (r + c) % 2 === 0;
            // Beat-locked knight/diagonal step highlight across board!
            const stepCell = (r + c) % 8 === trk.barBeat;
            const pawnGlow = isChess && (c === trk.barBeat);

            ctx.beginPath();
            ctx.moveTo(cx + c0 * w0, y0);
            ctx.lineTo(cx + c1 * w0, y0);
            ctx.lineTo(cx + c1 * w1, y1);
            ctx.lineTo(cx + c0 * w1, y1);
            ctx.closePath();

            if (stepCell || pawnGlow) {
              const hue = (205 + c * 18 + shimmerClimb * 70) % 360;
              ctx.fillStyle = `hsla(${hue}, 90%, 76%, ${(0.18 + snd.beatPulse * 0.38).toFixed(3)})`;
              ctx.fill();
            } else if (isLight) {
              ctx.fillStyle = "rgba(195, 224, 255, 0.055)";
              ctx.fill();
            }
            ctx.strokeStyle = "rgba(169, 228, 255, 0.14)";
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 2) Central Prism Diamond / Nintendo-DS Music-Box Crystal pulsing strictly on kick & sub-bass
      const cy = height * 0.42;
      const dSize = Math.min(width, height) * (0.11 + dropAmt * 0.07 + snd.kick * 0.06);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(t * 0.9) * 0.08);

      // Iridescent refraction halo
      const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, dSize * 2.8);
      halo.addColorStop(0, `rgba(196, 238, 255, ${(0.22 + snd.high * 0.28 + shimmerClimb * 0.2).toFixed(3)})`);
      halo.addColorStop(0.5, `rgba(245, 166, 230, ${(0.12 + shimmerClimb * 0.16).toFixed(3)})`);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, dSize * 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Faceted crystal diamond wireframe
      for (let layer = 0; layer < 2; layer++) {
        const sc = layer === 0 ? 1 : 0.62;
        ctx.beginPath();
        ctx.moveTo(0, -dSize * sc * 1.25);
        ctx.lineTo(dSize * sc, 0);
        ctx.lineTo(0, dSize * sc * 1.25);
        ctx.lineTo(-dSize * sc, 0);
        ctx.closePath();
        ctx.strokeStyle = layer === 0 ? "#a9e4ff" : "#f5a6e6";
        ctx.lineWidth = layer === 0 ? 2 : 1.3;
        ctx.globalAlpha = 0.45 + snd.beatPulse * 0.45;
        ctx.stroke();
      }
      ctx.restore();

      // Expanding diamond shockwaves on kick/snare hits
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        const rr = dSize * 0.9 + u * Math.min(width, height) * 0.42;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.beginPath();
        ctx.moveTo(0, -rr * 1.15);
        ctx.lineTo(rr, 0);
        ctx.lineTo(0, rr * 1.15);
        ctx.lineTo(-rr, 0);
        ctx.closePath();
        ctx.strokeStyle = ring.accent ? "#f5a6e6" : "#a9e4ff";
        ctx.globalAlpha = (1 - u) * 0.55 * ring.strength;
        ctx.lineWidth = ring.accent ? 2 : 1.1;
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // 3) Floating music-box chimes / digital message pings sparkling on high-frequency hits
      for (let i = 0; i < chimes.length; i++) {
        const c = chimes[i];
        const x = c.x * width;
        const y = c.y * height + Math.sin(t * 1.8 + c.phase) * 10;
        const active = (i % 8) === trk.barBeat;
        const s = c.sz * (active ? 1.35 + snd.beatPulse * 0.7 : 0.6 + snd.high * 0.5);
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = `hsla(${(c.hue + shimmerClimb * 50) % 360}, 95%, 82%, ${(active ? 0.9 : 0.24 + snd.high * 0.45).toFixed(3)})`;
        // Crisp 4-point pixel sparkle
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.25, -s * 0.25);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.25, s * 0.25);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.25, s * 0.25);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.25, -s * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 4) Silky sub-bass & shimmer ribbon + brisk 8-step digicore beat rack
      drawOscRibbon(
        ctx,
        width * 0.1,
        horizonY,
        width * 0.8,
        (isPretend ? 22 : 12) + dropAmt * (snd.low * 24 + snd.high * 22),
        snd,
        t,
        "rgba(169, 228, 255, 0.72)",
        1.7,
        5
      );

      const rackW = Math.min(380, width * 0.5);
      drawBeatStepRack(
        ctx,
        cx - rackW * 0.5,
        height - 134,
        rackW,
        6,
        trk.barBeat,
        8,
        dropAmt > 0.2 ? snd.beatPulse : snd.beatPulse * 0.35,
        "#f5a6e6",
        "rgba(169, 228, 255, 0.22)"
      );

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#c8ecff");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.08, grainAlpha: 0.05, vignette: 0.4 });
    },
    dispose() {},
  };
}
