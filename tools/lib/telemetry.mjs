// Shared offline audio telemetry: decode any audio file through ffmpeg and
// derive 20 fps band arrays + a beat grid. No runtime audio analysis happens
// in the browser — only these baked measurements ship with the recap.

import fs from "node:fs";
import { spawnSync } from "node:child_process";

export const FPS = 20;
export const SR = 16000;
export const WIN = 1024;
export const HOP = SR / FPS; // 800 samples = 50 ms per frame

function buildFftTables(n) {
  const rev = new Uint16Array(n);
  const bits = Math.log2(n);
  for (let i = 0; i < n; i++) {
    let x = i;
    let r = 0;
    for (let b = 0; b < bits; b++) {
      r = (r << 1) | (x & 1);
      x >>= 1;
    }
    rev[i] = r;
  }
  const cos = new Float32Array(n / 2);
  const sin = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    const a = (-2 * Math.PI * i) / n;
    cos[i] = Math.cos(a);
    sin[i] = Math.sin(a);
  }
  const hann = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
  }
  return { rev, cos, sin, hann };
}

const FFT = buildFftTables(WIN);
const reBuf = new Float32Array(WIN);
const imBuf = new Float32Array(WIN);

function computeSpectrumBands(samples, offset) {
  let sumSq = 0;
  for (let i = 0; i < WIN; i++) {
    const s = offset + i < samples.length ? samples[offset + i] : 0;
    sumSq += s * s;
    const j = FFT.rev[i];
    reBuf[j] = s * FFT.hann[i];
    imBuf[j] = 0;
  }

  for (let size = 2; size <= WIN; size <<= 1) {
    const half = size >> 1;
    const step = WIN / size;
    for (let i = 0; i < WIN; i += size) {
      for (let k = 0; k < half; k++) {
        const tw = k * step;
        const c = FFT.cos[tw];
        const s = FFT.sin[tw];
        const tre = reBuf[i + k + half] * c - imBuf[i + k + half] * s;
        const tim = reBuf[i + k + half] * s + imBuf[i + k + half] * c;
        reBuf[i + k + half] = reBuf[i + k] - tre;
        imBuf[i + k + half] = imBuf[i + k] - tim;
        reBuf[i + k] += tre;
        imBuf[i + k] += tim;
      }
    }
  }

  // binHz = 16000 / 1024 = 15.625 Hz
  let lowE = 0;
  let midE = 0;
  let highE = 0;
  for (let b = 3; b <= 10; b++) lowE += Math.hypot(reBuf[b], imBuf[b]);
  for (let b = 11; b <= 128; b++) midE += Math.hypot(reBuf[b], imBuf[b]);
  for (let b = 129; b <= 480; b++) highE += Math.hypot(reBuf[b], imBuf[b]);

  return { rms: Math.sqrt(sumSq / WIN), low: lowE / 8, mid: midE / 118, high: highE / 352 };
}

function quantizeRobust(arr) {
  const sorted = [...arr].sort((a, b) => a - b);
  const p99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))] || 1e-6;
  const denom = Math.max(p99, 1e-6);
  return arr.map((v) => Math.max(0, Math.min(255, Math.round((v / denom) * 255))));
}

function estimateBpmAndBeats(kickRaw, lowRaw) {
  const n = kickRaw.length;
  const onset = new Float32Array(n);
  let mean = 0;
  for (let i = 0; i < n; i++) {
    onset[i] = kickRaw[i] * 0.72 + (i > 0 ? Math.max(0, lowRaw[i] - lowRaw[i - 1]) : 0) * 0.28;
    mean += onset[i];
  }
  mean /= Math.max(1, n);

  let bestLag = 10;
  let bestScore = -Infinity;
  for (let lag = 6; lag <= 17; lag++) {
    let ac = 0;
    for (let i = 0; i < n - lag; i++) ac += (onset[i] - mean) * (onset[i + lag] - mean);
    const bpmCand = (FPS * 60) / lag;
    const prior = bpmCand >= 85 && bpmCand <= 165 ? 1.12 : 0.92;
    if (ac * prior > bestScore) {
      bestScore = ac * prior;
      bestLag = lag;
    }
  }

  const bpm = Math.round((FPS * 60) / bestLag);
  const beatInterval = 60 / bpm;

  const minGapFrames = Math.max(4, Math.round(bestLag * 0.55));
  const peaks = [];
  const winRad = 12;
  for (let i = 2; i < n - 2; i++) {
    let localAvg = 0;
    const a = Math.max(0, i - winRad);
    const b = Math.min(n - 1, i + winRad);
    for (let j = a; j <= b; j++) localAvg += onset[j];
    localAvg /= b - a + 1;
    if (onset[i] > localAvg * 1.45 && onset[i] >= onset[i - 1] && onset[i] >= onset[i + 1]) {
      if (peaks.length === 0 || i - peaks[peaks.length - 1] >= minGapFrames) peaks.push(i);
      else if (onset[i] > onset[peaks[peaks.length - 1]]) peaks[peaks.length - 1] = i;
    }
  }

  let bestPhase = 0;
  let bestPhaseEnergy = -1;
  const periodFrames = (FPS * 60) / bpm;
  const steps = Math.max(4, Math.round(periodFrames));
  for (let ph = 0; ph < steps; ph++) {
    let e = 0;
    for (let t = ph; t < n; t += periodFrames) {
      const idx = Math.round(t);
      if (idx < n) e += onset[idx];
    }
    if (e > bestPhaseEnergy) {
      bestPhaseEnergy = e;
      bestPhase = ph / FPS;
    }
  }

  const dur = n / FPS;
  const beats = [];
  for (let t = bestPhase; t < dur; t += beatInterval) {
    let snapped = t;
    const fCenter = Math.round(t * FPS);
    for (const p of peaks) {
      if (Math.abs(p - fCenter) <= 1) {
        snapped = p / FPS;
        break;
      }
    }
    beats.push(Math.round(snapped * 100) / 100);
  }

  return { bpm, beats };
}

// NOTE: the sandbox forbids piped child stdio, so we decode to a temp .pcm file
// instead of streaming f32le through a pipe.
export function analyzeAudioFile(ffmpeg, audioPath) {
  const pcmPath = `${audioPath}.pcm`;
  const proc = spawnSync(
    ffmpeg,
    ["-v", "error", "-y", "-i", audioPath, "-ac", "1", "-ar", String(SR), "-f", "f32le", pcmPath],
    { stdio: "ignore" }
  );
  if (proc.status !== 0) throw new Error(`ffmpeg decode failed for ${audioPath}`);
  let buf;
  try {
    buf = fs.readFileSync(pcmPath);
  } finally {
    fs.rmSync(pcmPath, { force: true });
  }
  if (buf.length < SR * 4) throw new Error(`ffmpeg decode produced no audio for ${audioPath}`);
  const samples = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4));
  const audioDuration = Math.round((samples.length / SR) * 10) / 10;
  if (audioDuration < 6) throw new Error(`audio too short (${audioDuration}s)`);

  const rmsArr = [];
  const lowArr = [];
  const midArr = [];
  const highArr = [];
  const kickArr = [];
  let prevLow = 0;

  for (let off = 0; off + WIN <= samples.length; off += HOP) {
    const b = computeSpectrumBands(samples, off);
    rmsArr.push(b.rms);
    lowArr.push(b.low);
    midArr.push(b.mid);
    highArr.push(b.high);
    kickArr.push(Math.max(0, b.low - prevLow));
    prevLow = b.low;
  }

  const { bpm, beats } = estimateBpmAndBeats(kickArr, lowArr);

  return {
    audioDuration,
    bpm,
    beats,
    analysis: {
      fps: FPS,
      rms: quantizeRobust(rmsArr),
      low: quantizeRobust(lowArr),
      kick: quantizeRobust(kickArr),
      mid: quantizeRobust(midArr),
      high: quantizeRobust(highArr),
    },
  };
}

// A tiny 100-point energy silhouette for wall hover sparklines.
export function makeHeatmap(analysis) {
  const rms = analysis?.rms;
  if (!Array.isArray(rms) || rms.length < 10) return null;
  const count = 100;
  const out = [];
  const max = Math.max(...rms, 1);
  for (let i = 0; i < count; i++) {
    const pos = (i / (count - 1)) * (rms.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(rms.length - 1, lo + 1);
    const frac = pos - lo;
    out.push(Math.round(((rms[lo] * (1 - frac) + rms[hi] * frac) / max) * 1000) / 1000);
  }
  return out;
}
