// #18 Cultura — Palavra Cantada (120 BPM, 2.34 kicks/sec, Brazilian MPB concrete poetry)
// Motif: Playful Brazilian modernist biolab & riddle engine — petri-dish culture rings,
// zebra optical stripes ("metade da zebra"), branching sap roots ("veias da seiva"),
// turtle/egg hexagons, and bouncy 120 BPM samba-funk percussion rings.

import {
  clamp,
  drawAnalogOverlay,
  drawBeatDial,
  drawBeatStepRack,
  drawOscRibbon,
  drawRhythmHUD,
  getLyricCue,
  makeBeatTracker,
  seeded,
} from "../rhythm.js";

export function mount({ canvas, stageRoot, lyrBox, track, w, h, dpr }) {
  const ctx = canvas.getContext("2d");
  const tracker = makeBeatTracker(4);
  let width = w;
  let height = h;
  let ratio = dpr;

  const microbes = Array.from({ length: 34 }, (_, i) => ({
    a: seeded(i * 4 + 1) * Math.PI * 2,
    r: 0.12 + seeded(i * 4 + 2) * 0.76,
    sz: 5 + seeded(i * 4 + 3) * 12,
    sp: (seeded(i * 4 + 4) - 0.5) * 0.7,
    col: i % 3 === 0 ? "#f4c95d" : i % 3 === 1 ? "#3ec9a7" : "#f26b5e",
  }));

  stageRoot.style.setProperty("--st-accent", "#f4c95d");
  stageRoot.style.setProperty("--st-accent-2", "#3ec9a7");
  stageRoot.style.setProperty("--st-ink", "#fff9eb");
  stageRoot.style.setProperty("--st-soft", "rgba(255, 249, 235, 0.66)");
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
      const isZebra = /zebra|escuro/.test(cue.text);
      const isRoots = /raízes|seiva|veias/.test(cue.text);
      const isSnake = /cobra|pescoço|girino|gato|bigode/.test(cue.text);
      const isCulture = /cultura|bactérias|dragão|papagaio|ovo|tartaruga/.test(cue.text);

      if (trk.onBeat || trk.kickHit) {
        tracker.rings.push({
          age: 0,
          life: 0.82,
          strength: 0.45 + snd.low * 0.65,
          accent: trk.onDownbeat,
        });
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Warm tropical modernist deep emerald-teal background
      const bg = ctx.createRadialGradient(width * 0.5, height * 0.46, 20, width * 0.5, height * 0.46, Math.max(width, height) * 0.72);
      bg.addColorStop(0, "#12302b");
      bg.addColorStop(0.65, "#0b1e1c");
      bg.addColorStop(1, "#061110");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.48;
      const dishR = Math.min(width, height) * (0.28 + snd.low * 0.05);

      // 1) "O escuro é a metade da zebra" — bold modernist optical zebra stripes pulsing on beat
      if (isZebra) {
        ctx.save();
        const stripes = 14;
        const sw = width / stripes;
        for (let i = 0; i < stripes; i++) {
          if ((i + trk.barBeat) % 2 === 0) {
            ctx.fillStyle = "rgba(255, 249, 235, 0.08)";
            ctx.fillRect(i * sw, 0, sw * 0.5, height);
          }
        }
        ctx.restore();
      }

      // 2) "As raízes são as veias da seiva" — symmetrical pulsing sap veins growing outward on kick
      if (isRoots) {
        ctx.save();
        ctx.strokeStyle = "#3ec9a7";
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.5 + snd.beatPulse * 0.4;
        for (let b = 0; b < 8; b++) {
          const ang = (b / 8) * Math.PI * 2 + Math.PI / 8;
          const len = dishR * (1.1 + snd.low * 0.5);
          const x1 = cx + Math.cos(ang) * len;
          const y1 = cy + Math.sin(ang) * len;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(
            cx + Math.cos(ang + 0.25) * len * 0.55,
            cy + Math.sin(ang + 0.25) * len * 0.55,
            x1,
            y1
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3) Central Biolab Petri Dish ("Bactérias num meio, é cultura") + 16-tick Brazilian groove dial
      drawBeatDial(ctx, cx, cy, dishR + 8, 16, snd.beatIndex, snd.beatPulse, "#f4c95d", "rgba(62, 201, 167, 0.35)");

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, dishR, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(20, 62, 54, 0.34)";
      ctx.fill();
      ctx.strokeStyle = "#3ec9a7";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Dividing/dancing petri-dish microbes bouncing strictly with 120 BPM beatPhase
      for (let i = 0; i < microbes.length; i++) {
        const m = microbes[i];
        const ang = m.a + t * m.sp;
        const dist = m.r * dishR * (0.85 + Math.sin(t * 2 + i) * 0.08 + snd.kick * 0.08);
        const mx = cx + Math.cos(ang) * dist;
        const my = cy + Math.sin(ang) * dist;
        const active = (i % 4) === trk.barBeat;
        const r = m.sz * (active ? 1.15 + snd.beatPulse * 0.45 : 0.72 + snd.low * 0.25) * (isCulture ? 1.25 : 1);

        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.strokeStyle = m.col;
        ctx.lineWidth = active ? 2.2 : 1.2;
        ctx.globalAlpha = active ? 0.88 : 0.36;
        ctx.stroke();

        // Nucleus dot inside cell
        ctx.beginPath();
        ctx.arc(mx + Math.cos(t * 3 + i) * r * 0.25, my + Math.sin(t * 3 + i) * r * 0.25, Math.max(1.8, r * 0.26), 0, Math.PI * 2);
        ctx.fillStyle = m.col;
        ctx.fill();
      }
      ctx.restore();

      // Beat-spawned culture rings
      for (const ring of tracker.rings) {
        const u = ring.age / ring.life;
        ctx.beginPath();
        ctx.arc(cx, cy, dishR * 0.4 + u * dishR * 1.1, 0, Math.PI * 2);
        ctx.strokeStyle = ring.accent ? "#f4c95d" : "#f26b5e";
        ctx.globalAlpha = (1 - u) * 0.5 * ring.strength;
        ctx.lineWidth = ring.accent ? 2.4 : 1.3;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 4) Bouncy snake/tadpole/cat-whisker sine wave across bottom + 4-beat percussion rack
      drawOscRibbon(
        ctx,
        width * 0.08,
        height * 0.79,
        width * 0.84,
        (isSnake ? 32 : 16) + snd.low * 26 + snd.mid * 18,
        snd,
        t,
        "rgba(244, 201, 93, 0.82)",
        2.2,
        isSnake ? 6 : 3
      );
      drawOscRibbon(
        ctx,
        width * 0.12,
        height * 0.79,
        width * 0.76,
        10 + snd.high * 22,
        snd,
        -t * 1.3,
        "rgba(242, 107, 94, 0.62)",
        1.4,
        5
      );

      const rackW = Math.min(340, width * 0.44);
      drawBeatStepRack(ctx, cx - rackW * 0.5, height - 134, rackW, 7, trk.barBeat, 4, snd.beatPulse, "#f4c95d", "rgba(62, 201, 167, 0.28)");

      drawRhythmHUD(ctx, width, height, track, t, snd, trk, "#f4d996");
      drawAnalogOverlay(ctx, width, height, { t, scanAlpha: 0.08, grainAlpha: 0.06, vignette: 0.36 });
    },
    dispose() {},
  };
}
