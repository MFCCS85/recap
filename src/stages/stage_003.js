// #3 ënlhejda brhénmara — NINATAHEC (120 BPM)
// User Motif: "Fairy Punk" — starts bubbly, cute, Kevin MacLeod toy-box melody ->
// erupts into hot-pink fairy-punk fuzz -> transforms at 3/4 (~3:05-3:55) into cold,
// nocturnal cathedral blue with hallowed unison chorals -> returns to cute MacLeod melody.

import {
  clamp,
  drawAnalogOverlay,
  drawBeatStepRack,
  drawOscRibbon,
  drawRhythmHUD,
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

  const fairies = Array.from({ length: 42 }, (_, i) => ({
    x: seeded(i * 5 + 1),
    y: seeded(i * 5 + 2),
    r: 3 + seeded(i * 5 + 3) * 7,
    speed: 0.25 + seeded(i * 5 + 4) * 0.7,
    phase: seeded(i * 5 + 5) * Math.PI * 2,
  }));

  function drawStar(x, y, spikes, outerR, innerR, rot) {
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = rot + (i * Math.PI) / spikes;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  return {
    resize(nw, nh, ndpr) {
      width = nw;
      height = nh;
      ratio = ndpr;
    },
    draw(dt, t, snd) {
      const trk = tracker.step(dt, t, snd);

      // 4-Act weight curves based on exact telemetry + user description:
      // Act 1: 0-46s cute MacLeod bubbly intro
      // Act 2: 46-184s hot-pink fairy-punk fuzz surge
      // Act 3: 184-238s (3/4 peak!) cold nocturnal cathedral blue hallowed chorals
      // Act 4: 238-261s return to cute MacLeod melody
      const punkAmt = smoothstep(43, 50, t) * (1 - smoothstep(182, 194, t));
      const choralAmt = smoothstep(182, 196, t) * (1 - smoothstep(235, 245, t));
      const cuteAmt = clamp(1 - punkAmt - choralAmt, 0, 1);

      // Dynamically update stage HUD palette across the pink -> cold cathedral blue shift!
      const accent = choralAmt > 0.45 ? "#90d5ff" : punkAmt > 0.35 ? "#ff5cc8" : "#ff9fd6";
      const accent2 = choralAmt > 0.45 ? "#c8b8ff" : "#ffe066";
      stageRoot.style.setProperty("--st-accent", accent);
      stageRoot.style.setProperty("--st-accent-2", accent2);
      stageRoot.style.setProperty("--st-ink", choralAmt > 0.45 ? "#eaf6ff" : "#fff2fa");
      stageRoot.style.setProperty("--st-soft", choralAmt > 0.45 ? "rgba(205, 232, 255, 0.65)" : "rgba(255, 224, 244, 0.68)");
      lyrBox?.classList.remove("light-ink");

      if (trk.onBeat || trk.kickHit) {
        tracker.rings.push({
          age: 0,
          life: choralAmt > 0.4 ? 1.5 : 0.72,
          strength: 0.45 + snd.rms * 0.75,
          accent: trk.onDownbeat,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Background color morph: pastel pink dusk -> electric punk magenta -> cold midnight cathedral blue
      const rTop = Math.round(cuteAmt * 42 + punkAmt * 56 + choralAmt * 7);
      const gTop = Math.round(cuteAmt * 22 + punkAmt * 12 + choralAmt * 16);
      const bTop = Math.round(cuteAmt * 40 + punkAmt * 46 + choralAmt * 44);

      const rBot = Math.round(cuteAmt * 20 + punkAmt * 24 + choralAmt * 4);
      const gBot = Math.round(cuteAmt * 11 + punkAmt * 6 + choralAmt * 9);
      const bBot = Math.round(cuteAmt * 24 + punkAmt * 24 + choralAmt * 24);

      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, `rgb(${rTop}, ${gTop}, ${bTop})`);
      bg.addColorStop(1, `rgb(${rBot}, ${gBot}, ${bBot})`);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.47;

      // ACT 1 & 4: Bubbly, cute Kevin MacLeod toy-box xylophone bars bouncing strictly on 120 BPM beat
      if (cuteAmt > 0.03) {
        ctx.save();
        ctx.globalAlpha = cuteAmt;
        const keys = 8;
        const kw = Math.min(460, width * 0.66) / keys;
        const startX = cx - (kw * keys) * 0.5;
        const baseY = height * 0.66;
        const pastel = ["#ff9ad5", "#ffd166", "#9ef0f0", "#c7a4ff", "#ffb3c6", "#b8f2e6", "#ffe38e", "#f7a8e0"];
        for (let i = 0; i < keys; i++) {
          const active = (trk.barBeat * 2 + (snd.beatPhase > 0.5 ? 1 : 0)) % keys === i;
          const hop = active ? Math.sin(snd.beatPhase * Math.PI) * 24 : 0;
          const bh = 28 + (keys - i) * 7 + (active ? 14 : 0);
          ctx.fillStyle = pastel[i % pastel.length];
          ctx.globalAlpha = cuteAmt * (active ? 0.92 : 0.36);
          ctx.beginPath();
          ctx.roundRect(startX + i * kw + 5, baseY - bh - hop, kw - 10, bh, 9);
          ctx.fill();
        }
        ctx.restore();
      }

      // ACT 2: Electric pink Fairy-Punk starbursts, spiky punk chevrons & moshing fairy sparks
      if (punkAmt > 0.03) {
        ctx.save();
        ctx.globalAlpha = punkAmt;

        // Rotating spiky punk starburst behind center, pumping on every 120 BPM kick
        const spikes = 12;
        const outR = Math.min(width, height) * (0.24 + snd.kick * 0.14 + snd.mid * 0.08);
        const inR = outR * (0.48 + snd.beatPulse * 0.14);
        drawStar(cx, cy, spikes, outR, inR, t * 0.8 + trk.barBeat * 0.25);
        ctx.fillStyle = "rgba(255, 76, 190, 0.16)";
        ctx.fill();
        ctx.strokeStyle = "#ff68cc";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Second counter-rotating jagged star
        drawStar(cx, cy, 8, outR * 0.72, inR * 0.62, -t * 1.15);
        ctx.strokeStyle = "#ffe66d";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Punk zig-zag lightning rails on left & right walls synced to beat
        const zigs = 10;
        for (const side of [-1, 1]) {
          const bx = side < 0 ? width * 0.1 : width * 0.9;
          ctx.beginPath();
          for (let z = 0; z <= zigs; z++) {
            const zy = height * 0.18 + (z / zigs) * height * 0.64;
            const zx = bx + (z % 2 === 0 ? -1 : 1) * (12 + snd.kick * 24) * side;
            if (z === 0) ctx.moveTo(zx, zy);
            else ctx.lineTo(zx, zy);
          }
          ctx.strokeStyle = trk.barBeat % 2 === 0 ? "#ff5cc8" : "#8cf6ff";
          ctx.lineWidth = 2.4;
          ctx.globalAlpha = punkAmt * (0.35 + snd.beatPulse * 0.55);
          ctx.stroke();
        }
        ctx.restore();
      }

      // ACT 3 (3/4 PEAK): Cold Nocturnal Cathedral Blue + Hallowed Unison Chorals
      if (choralAmt > 0.03) {
        ctx.save();
        ctx.globalAlpha = choralAmt;

        // Cold lunar/spiritual radial aura
        const moon = ctx.createRadialGradient(cx, cy - 20, 12, cx, cy, Math.min(width, height) * 0.58);
        moon.addColorStop(0, `rgba(180, 232, 255, ${(0.36 + snd.rms * 0.26).toFixed(3)})`);
        moon.addColorStop(0.45, "rgba(72, 134, 224, 0.18)");
        moon.addColorStop(1, "rgba(6, 12, 34, 0)");
        ctx.fillStyle = moon;
        ctx.fillRect(0, 0, width, height);

        // Tall Gothic cathedral organ pipes rising in unison with choral midrange
        const pipes = 15;
        const spanW = Math.min(width * 0.72, 760);
        const startX = cx - spanW * 0.5;
        const pw = spanW / pipes;
        for (let i = 0; i < pipes; i++) {
          const distCenter = Math.abs(i - (pipes - 1) * 0.5) / ((pipes - 1) * 0.5);
          const archH = (1 - distCenter * 0.62) * height * (0.38 + snd.mid * 0.24 + snd.beatPulse * 0.08);
          const px = startX + i * pw + 4;
          const py = height * 0.76 - archH;
          const grad = ctx.createLinearGradient(px, py, px, height * 0.76);
          grad.addColorStop(0, "rgba(195, 238, 255, 0.78)");
          grad.addColorStop(0.5, "rgba(96, 162, 240, 0.28)");
          grad.addColorStop(1, "rgba(20, 42, 92, 0.05)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(px, height * 0.76);
          ctx.lineTo(px, py + 16);
          ctx.quadraticCurveTo(px + (pw - 8) * 0.5, py - 10, px + pw - 8, py + 16);
          ctx.lineTo(px + pw - 8, height * 0.76);
          ctx.closePath();
          ctx.fill();
        }

        // Stained-glass cathedral rose halo pulsing in unison
        const roseR = Math.min(width, height) * (0.21 + snd.rms * 0.08);
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + t * 0.15;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 20);
          ctx.lineTo(cx + Math.cos(a) * roseR, cy - 20 + Math.sin(a) * roseR);
          ctx.strokeStyle = "rgba(182, 232, 255, 0.45)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy - 20, roseR, 0, Math.PI * 2);
        ctx.strokeStyle = "#c8ecff";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.restore();
      }

      // Beat-spawned rings (bubbles in cute mode, spiky halos in punk, luminous ripples in cathedral blue)
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        const rr = 34 + u * Math.min(width, height) * 0.46;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.strokeStyle = choralAmt > 0.45 ? "#a8e0ff" : punkAmt > 0.35 ? "#ff68cc" : "#ffd166";
        ctx.globalAlpha = (1 - u) * 0.55 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.4 : 1.3;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Floating fairy-spark particles (bubbles -> frantic sparkles -> ascending cathedral stars)
      for (const f of fairies) {
        const fx = ((f.x + Math.sin(t * f.speed + f.phase) * (0.04 + punkAmt * 0.08)) % 1 + 1) % 1 * width;
        const fy = ((f.y - t * (0.04 + choralAmt * 0.08 + punkAmt * 0.12) * f.speed) % 1 + 1) % 1 * height;
        const sz = f.r * (0.7 + snd.high * 0.8);
        ctx.save();
        if (choralAmt > 0.45) {
          // Cold silver-blue 4-point spiritual star
          drawStar(fx, fy, 4, sz * 1.4, sz * 0.35, t * 0.5 + f.phase);
          ctx.fillStyle = "#d8f2ff";
          ctx.globalAlpha = 0.35 + snd.high * 0.55;
          ctx.fill();
        } else if (punkAmt > 0.35) {
          // Spiky fairy-punk sparkle
          drawStar(fx, fy, 5, sz * 1.3, sz * 0.45, t * 3 + f.phase);
          ctx.fillStyle = f.phase > 3.1 ? "#ff77d6" : "#fff08a";
          ctx.globalAlpha = 0.45 + snd.beatPulse * 0.5;
          ctx.fill();
        } else {
          // Cute MacLeod pastel bubble
          ctx.beginPath();
          ctx.arc(fx, fy, sz, 0, Math.PI * 2);
          ctx.strokeStyle = "#ffc2e8";
          ctx.lineWidth = 1.4;
          ctx.globalAlpha = 0.55;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Fuzz/choral oscilloscope + 120 BPM step rack
      drawOscRibbon(
        ctx,
        width * 0.1,
        height * 0.8,
        width * 0.8,
        8 + snd.mid * 28 + punkAmt * 14,
        snd,
        t,
        choralAmt > 0.45 ? "rgba(160, 224, 255, 0.78)" : "rgba(255, 118, 206, 0.78)",
        1.8,
        choralAmt > 0.45 ? 2 : 5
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
        accent,
        "rgba(255, 255, 255, 0.18)"
      );

      // Subtle phase label for this instrumental/conlang story
      ctx.save();
      ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.72;
      const phaseLabel =
        choralAmt > 0.45
          ? "ACT III · NOCTURNAL CATHEDRAL CHORALS"
          : punkAmt > 0.35
          ? "ACT II · FAIRY PUNK OVERDRIVE"
          : t > 200
          ? "ACT IV · TOY-BOX RETURN"
          : "ACT I · BUBBLY TOY-BOX PRELUDE";
      ctx.fillText(phaseLabel, cx, height * 0.2);
      ctx.restore();

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, accent);
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.09, grainAlpha: 0.07, vignette: 0.42 });
    },
    dispose() {},
  };
}
