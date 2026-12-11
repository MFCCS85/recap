// Shared plumbing for full-screen album worlds. Visual design stays per-album;
// this only wires the boring parts (transport buttons, seek drag, time text, lyric cue lookup).

import { drawSmoothReplay, fmtTime } from "../engine.js";
import { clamp } from "../rhythm.js";

export function bindSeek(el, controls) {
  let down = false;
  const go = (cx) => {
    const r = el.getBoundingClientRect();
    controls.seek(clamp((cx - r.left) / r.width, 0, 1) * controls.duration());
  };
  el.addEventListener("pointerdown", (e) => {
    down = true;
    el.setPointerCapture(e.pointerId);
    go(e.clientX);
  });
  el.addEventListener("pointermove", (e) => { if (down) go(e.clientX); });
  el.addEventListener("pointerup", () => { down = false; });
}

// Expects elements inside `scope` with data-act="prev|play|next|clock|close", an <input type=range data-role="vol">,
// data-role="graph" canvas, "rail"/"seek-area" seek surfaces, "fill", "knob", "time".
export function wireTransport(scope, controls, labels = {}) {
  const L = {
    pause: "pause", play: "play", yt: "audio: yt", visual: "audio: visual", ...labels,
  };
  const q = (s) => scope.querySelector(s);
  const playBtn = q('[data-act="play"]');
  const clockBtn = q('[data-act="clock"]');
  q('[data-act="prev"]')?.addEventListener("click", () => controls.prev());
  q('[data-act="next"]')?.addEventListener("click", () => controls.next());
  q('[data-act="close"]')?.addEventListener("click", () => controls.close());
  playBtn?.addEventListener("click", () => {
    playBtn.textContent = controls.togglePlay() ? L.pause : L.play;
  });
  clockBtn?.addEventListener("click", () => {
    clockBtn.textContent = controls.toggleClockSource() ? L.yt : L.visual;
  });
  q('[data-role="vol"]')?.addEventListener("input", (e) => controls.setVolume(Number(e.target.value)));
  const area = q('[data-role="seek-area"]');
  const rail = q('[data-role="rail"]');
  if (area) bindSeek(area, controls);
  if (rail) bindSeek(rail, controls);

  const fill = q('[data-role="fill"]');
  const knob = q('[data-role="knob"]');
  const time = q('[data-role="time"]');
  const graph = q('[data-role="graph"]');

  return {
    setClockLabel(isYt) {
      if (clockBtn) clockBtn.textContent = isYt ? L.yt : L.visual;
    },
    update(track, t, dur, graphOpts) {
      const pct = dur > 0 ? clamp(t / dur, 0, 1) : 0;
      if (fill) fill.style.width = `${(pct * 100).toFixed(2)}%`;
      if (knob) knob.style.left = `${(pct * 100).toFixed(2)}%`;
      if (time) time.textContent = `${fmtTime(t)} / ${fmtTime(dur)}`;
      if (graph) drawSmoothReplay(graph, track, pct, graphOpts);
    },
  };
}

// Drop duplicate/overlapping karaoke cues (lrclib sometimes stacks the same words at the same stamp).
export function cleanCues(lyrics) {
  const out = [];
  for (const c of lyrics || []) {
    const text = (c.text || "").trim();
    if (!text) {
      out.push({ t: c.t, text: "" });
      continue;
    }
    const prev = [...out].reverse().find((x) => x.text);
    if (prev && Math.abs(prev.t - c.t) < 1.6 && (prev.text.startsWith(text) || text.startsWith(prev.text))) {
      if (text.length > prev.text.length) prev.text = text;
      continue;
    }
    out.push({ t: c.t, text });
  }
  return out;
}

export function activeCueIndex(cues, t) {
  let idx = -1;
  for (let i = 0; i < cues.length; i++) {
    if (cues[i].t <= t + 0.14) idx = i;
    else break;
  }
  return idx;
}
