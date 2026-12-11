// Shared audio-reactive telemetry sampler, hidden YouTube audio clock,
// lyric renderer, and playback dock controller.

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = String(s % 60).padStart(2, "0");
  return `${m}:${r}`;
}

export function loadCoverImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Build sound sampler from enriched analysis arrays or procedural fallback
export function makeSound(track) {
  const a = track?.analysis;
  const beats = Array.isArray(track?.beats) ? track.beats : [];
  const duration = Math.max(30, Number(track?.duration) || 180);
  const bpm = Number(track?.bpm) || 112;

  let smoothRms = 0;
  let smoothLow = 0;
  let smoothKick = 0;
  let smoothMid = 0;
  let smoothHigh = 0;

  function sampleArr(arr, t, fps) {
    if (!arr || arr.length === 0) return 0;
    const pos = clamp(t * fps, 0, arr.length - 1);
    const i0 = Math.floor(pos);
    const i1 = Math.min(arr.length - 1, i0 + 1);
    const frac = pos - i0;
    return lerp(arr[i0], arr[i1], frac) / 255;
  }

  function sampleBeat(t) {
    if (beats.length >= 2) {
      let lo = 0;
      let hi = beats.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (beats[mid] <= t) lo = mid;
        else hi = mid - 1;
      }
      const b0 = beats[lo];
      const b1 = beats[Math.min(beats.length - 1, lo + 1)];
      const span = Math.max(0.22, b1 - b0);
      const since = Math.max(0, t - b0);
      const beatPhase = clamp(since / span, 0, 1);
      const beatPulse = Math.exp(-since * 9.5);
      return { beatPhase, beatPulse, beatIndex: lo };
    }
    const period = 60 / bpm;
    const since = t % period;
    return {
      beatPhase: since / period,
      beatPulse: Math.exp(-since * 9.5),
      beatIndex: Math.floor(t / period),
    };
  }

  return {
    bpm,
    duration,
    hasRealAnalysis: Boolean(a && a.rms && a.rms.length > 0),
    at(t, band = "rms") {
      if (a && a[band] && a[band].length > 0) {
        const fps = a.fps || 20;
        return sampleArr(a[band], clamp(t, 0, duration), fps);
      }
      return 0.35 + 0.25 * Math.sin(t * 0.9);
    },
    sample(t, dt = 0.016) {
      let rms, low, kick, mid, high;
      if (a && a.rms && a.rms.length > 0) {
        const fps = a.fps || 20;
        const sampleT = track.analysisSource === "preview_30s" && a.rms.length / fps < duration * 0.5
          ? t % Math.max(10, a.rms.length / fps)
          : t;
        rms = sampleArr(a.rms, sampleT, fps);
        low = sampleArr(a.low, sampleT, fps);
        kick = sampleArr(a.kick, sampleT, fps);
        mid = sampleArr(a.mid, sampleT, fps);
        high = sampleArr(a.high, sampleT, fps);
      } else {
        // Gentle procedural audio-envelope fallback for #6..#100
        const bFreq = (bpm / 60) * Math.PI * 2;
        const p = (t * (bpm / 60)) % 1;
        kick = Math.exp(-p * 8.5);
        low = 0.35 + 0.45 * kick;
        mid = 0.32 + 0.25 * Math.sin(t * 2.1 + Math.sin(t * 0.7));
        high = 0.2 + 0.25 * Math.abs(Math.sin(t * bFreq * 0.5));
        rms = 0.35 + 0.25 * Math.sin(t * 0.45) + 0.2 * kick;
      }

      const { beatPhase, beatPulse, beatIndex } = sampleBeat(t);
      const alpha = clamp(dt * 12, 0.08, 0.55);
      smoothRms = lerp(smoothRms, rms, alpha);
      smoothLow = lerp(smoothLow, low, alpha);
      smoothKick = lerp(smoothKick, Math.max(kick, beatPulse * 0.65), clamp(dt * 18, 0.15, 0.7));
      smoothMid = lerp(smoothMid, mid, alpha);
      smoothHigh = lerp(smoothHigh, high, alpha);

      return {
        rms: smoothRms,
        low: smoothLow,
        kick: smoothKick,
        mid: smoothMid,
        high: smoothHigh,
        rawKick: kick,
        beatPhase,
        beatPulse,
        beatIndex,
        bpm,
      };
    },
  };
}

// Hidden YouTube IFrame Audio Player + Steady Visual Clock
export class AudioClock {
  constructor({ onStatus, onEnded }) {
    this.onStatus = onStatus;
    this.onEnded = onEnded;
    this.player = null;
    this.ytReady = false;
    this.useYouTube = location.protocol.startsWith("http");
    this.playing = false;
    this.clockTime = 0;
    this.duration = 180;
    this.volume = 80;
    this.currentVideoId = null;
    this.ytBlocked = false;
    this._ytInitPromise = null;
  }

  ensureYtApi() {
    if (!location.protocol.startsWith("http")) return Promise.resolve(false);
    if (this.ytReady && this.player) return Promise.resolve(true);
    if (this._ytInitPromise) return this._ytInitPromise;

    this._ytInitPromise = new Promise((resolve) => {
      const done = (ok) => resolve(ok);
      const timer = setTimeout(() => done(false), 6000);

      const createPlayer = () => {
        if (!window.YT || !window.YT.Player) return;
        this.player = new window.YT.Player("yt-player", {
          height: "120",
          width: "200",
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: location.origin,
          },
          events: {
            onReady: () => {
              clearTimeout(timer);
              this.ytReady = true;
              this.player.setVolume(this.volume);
              done(true);
            },
            onStateChange: (ev) => {
              const st = ev.data;
              if (st === 0 && this.playing && this.useYouTube) {
                this.onEnded?.();
              } else if (st === 1) {
                this.ytBlocked = false;
                this.onStatus?.("YOUTUBE AUDIO");
              }
            },
            onError: () => {
              this.ytBlocked = true;
              this.useYouTube = false;
              this.onStatus?.("VISUAL CLOCK (EMBED BLOCKED)");
            },
          },
        });
      };

      if (window.YT && window.YT.Player) {
        createPlayer();
      } else {
        window.onYouTubeIframeAPIReady = createPlayer;
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.onerror = () => {
          clearTimeout(timer);
          done(false);
        };
        document.head.appendChild(tag);
      }
    });

    return this._ytInitPromise;
  }

  async loadTrack(track, autoPlay = true) {
    this.clockTime = 0;
    this.duration = Math.max(30, Number(track?.duration) || 180);
    this.currentVideoId = track?.youtubeId || null;
    this.playing = autoPlay;

    if (!this.currentVideoId || !location.protocol.startsWith("http")) {
      this.useYouTube = false;
      this.onStatus?.("VISUAL CLOCK");
      return;
    }

    if (!this.useYouTube) {
      this.onStatus?.("VISUAL CLOCK");
      return;
    }

    const ok = await this.ensureYtApi();
    if (!ok || !this.player) {
      this.useYouTube = false;
      this.onStatus?.("VISUAL CLOCK");
      return;
    }

    try {
      this.ytBlocked = false;
      if (autoPlay) {
        this.player.loadVideoById({ videoId: this.currentVideoId, startSeconds: 0 });
        this.player.setVolume(this.volume);
        this.onStatus?.("YOUTUBE AUDIO");
      } else {
        this.player.cueVideoById({ videoId: this.currentVideoId, startSeconds: 0 });
        this.onStatus?.("YOUTUBE READY");
      }
    } catch {
      this.useYouTube = false;
      this.onStatus?.("VISUAL CLOCK");
    }
  }

  setPlaying(next) {
    this.playing = next;
    if (this.useYouTube && this.ytReady && this.player) {
      try {
        if (next) this.player.playVideo();
        else this.player.pauseVideo();
      } catch {}
    }
  }

  seek(sec) {
    this.clockTime = clamp(sec, 0, this.duration);
    if (this.useYouTube && this.ytReady && this.player) {
      try {
        this.player.seekTo(this.clockTime, true);
      } catch {}
    }
  }

  setVolume(vol) {
    this.volume = clamp(vol, 0, 100);
    if (this.ytReady && this.player) {
      try {
        this.player.setVolume(this.volume);
      } catch {}
    }
  }

  toggleSource() {
    if (!this.currentVideoId || !location.protocol.startsWith("http")) {
      this.useYouTube = false;
      this.onStatus?.("VISUAL CLOCK (NO YT ID)");
      return false;
    }
    this.useYouTube = !this.useYouTube;
    if (this.useYouTube) {
      this.ensureYtApi().then((ok) => {
        if (!ok) {
          this.useYouTube = false;
          this.onStatus?.("VISUAL CLOCK");
          return;
        }
        try {
          if (this.playing) {
            this.player.loadVideoById({ videoId: this.currentVideoId, startSeconds: this.clockTime });
          } else {
            this.player.cueVideoById({ videoId: this.currentVideoId, startSeconds: this.clockTime });
          }
          this.player.setVolume(this.volume);
          this.onStatus?.("YOUTUBE AUDIO");
        } catch {
          this.useYouTube = false;
          this.onStatus?.("VISUAL CLOCK");
        }
      });
    } else {
      try {
        this.player?.pauseVideo();
      } catch {}
      this.onStatus?.("VISUAL CLOCK");
    }
    return this.useYouTube;
  }

  step(dt) {
    if (!this.playing) return this.clockTime;
    this.clockTime += dt;

    if (this.useYouTube && this.ytReady && this.player && typeof this.player.getPlayerState === "function") {
      try {
        const st = this.player.getPlayerState();
        if (st === 1) {
          const ytDur = this.player.getDuration?.();
          if (Number.isFinite(ytDur) && ytDur > 10) this.duration = ytDur;
          const ytTime = this.player.getCurrentTime?.();
          if (Number.isFinite(ytTime)) {
            const diff = ytTime - this.clockTime;
            if (Math.abs(diff) > 0.35) this.clockTime = ytTime;
            else this.clockTime += diff * 0.14;
          }
        }
      } catch {}
    }

    if (this.clockTime >= this.duration) {
      this.clockTime = this.duration;
      this.onEnded?.();
    }
    return this.clockTime;
  }

  stop() {
    this.playing = false;
    if (this.ytReady && this.player) {
      try {
        this.player.stopVideo();
      } catch {}
    }
  }
}

// Lyric Renderer (synced, plain, or pure instrumental pulse)
export function makeLyrics(container, track) {
  const mode = track?.lyricsMode || "instrumental";
  const synced = Array.isArray(track?.lyrics) ? track.lyrics : [];
  const plain = Array.isArray(track?.plainLyrics) ? track.plainLyrics : [];

  container.innerHTML = "";
  container.className = "lyr-box";
  if (track?.rank === 2 || track?.rank === 9) container.classList.add("mode-left");

  if (mode === "instrumental" || (mode === "synced" && synced.length === 0) || (mode === "plain" && plain.length === 0)) {
    return {
      mode: "instrumental",
      update() {},
    };
  }

  const prevEl = document.createElement("div");
  prevEl.className = "lyr-prev";
  const curEl = document.createElement("div");
  curEl.className = "lyr-cur";
  const nextEl = document.createElement("div");
  nextEl.className = "lyr-next";
  container.append(prevEl, curEl, nextEl);

  if (mode === "plain") {
    const badge = document.createElement("div");
    badge.className = "lyr-sub-badge";
    badge.textContent = "UNSYNCED LYRICS · PACED TO TRACK";
    container.appendChild(badge);
  }

  let lastIdx = -999;

  return {
    mode,
    update(t, duration, snd) {
      let idx = -1;
      let prevText = "";
      let curText = "";
      let nextText = "";

      if (mode === "synced") {
        for (let i = 0; i < synced.length; i++) {
          if (synced[i].t <= t + 0.12) idx = i;
          else break;
        }
        if (idx >= 0) {
          curText = synced[idx].text;
          prevText = idx > 0 ? synced[idx - 1].text : "";
          nextText = idx + 1 < synced.length ? synced[idx + 1].text : "";
        } else {
          nextText = synced[0]?.text || "";
        }
      } else if (mode === "plain") {
        const dur = Math.max(30, duration || 180);
        const usable = clamp((t - 8) / Math.max(15, dur - 16), 0, 0.999);
        idx = Math.floor(usable * plain.length);
        curText = plain[idx] || "";
        prevText = idx > 0 ? plain[idx - 1] : "";
        nextText = idx + 1 < plain.length ? plain[idx + 1] : "";
      }

      if (idx !== lastIdx) {
        lastIdx = idx;
        prevEl.textContent = prevText;
        nextEl.textContent = nextText;
        if (curText === "" && mode === "synced") {
          curEl.innerHTML = '<span class="lyr-note">♪</span>';
        } else {
          curEl.textContent = curText;
        }
      }

      // Subtle kinetic breath on active line with kick/beat
      if (snd) {
        const scale = 1 + snd.kick * 0.028;
        curEl.style.transform = `scale(${scale.toFixed(4)})`;
      }
    },
  };
}

// Draw smooth continuous energy/heatmap waveform curve on any custom scrubber canvas
export function drawSmoothReplay(canvas, track, progress, opts = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 500;
  const h = canvas.clientHeight || 30;
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const raw = track?.heatmap && track.heatmap.length > 10
    ? track.heatmap
    : track?.analysis?.rms?.length > 10
    ? downsample(track.analysis.rms, 120).map((v) => v / 255)
    : Array.from({ length: 100 }, (_, i) => 0.32 + 0.32 * Math.sin(i * 0.14));

  // Smooth 3-point moving average for YouTube-like continuous silhouette
  const series = raw.map((_, i) => {
    const a = raw[Math.max(0, i - 1)];
    const b = raw[i];
    const c = raw[Math.min(raw.length - 1, i + 1)];
    return (a + b * 2 + c) / 4;
  });

  const fillUnplayed = opts.fillUnplayed || "rgba(255,255,255,0.08)";
  const strokeUnplayed = opts.strokeUnplayed || "rgba(255,255,255,0.22)";
  const fillPlayed = opts.fillPlayed || "rgba(242,185,80,0.34)";
  const strokePlayed = opts.strokePlayed || "#f2b950";
  const splitX = clamp(progress, 0, 1) * w;

  const trace = (fillStyle, strokeStyle) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < series.length; i++) {
      const x = (i / (series.length - 1)) * w;
      const y = h - clamp(series[i], 0.04, 1) * (h - 5) - 2;
      if (i === 0) ctx.lineTo(x, y);
      else {
        const px = ((i - 1) / (series.length - 1)) * w;
        const py = h - clamp(series[i - 1], 0.04, 1) * (h - 5) - 2;
        ctx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
      }
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < series.length; i++) {
      const x = (i / (series.length - 1)) * w;
      const y = h - clamp(series[i], 0.04, 1) * (h - 5) - 2;
      if (i === 0) ctx.moveTo(x, y);
      else {
        const px = ((i - 1) / (series.length - 1)) * w;
        const py = h - clamp(series[i - 1], 0.04, 1) * (h - 5) - 2;
        ctx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
      }
    }
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = opts.lineWidth || 1.5;
    ctx.stroke();
  };

  ctx.save();
  trace(fillUnplayed, strokeUnplayed);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, splitX, h);
  ctx.clip();
  trace(fillPlayed, strokePlayed);
  ctx.restore();
}

// Draw energy/heatmap waveform curve on bottom dock canvas
export function drawBarGraph(canvas, track, progress) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 600;
  const h = canvas.clientHeight || 34;
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const series = track?.heatmap && track.heatmap.length > 10
    ? track.heatmap
    : track?.analysis?.rms?.length > 10
    ? downsample(track.analysis.rms, 100).map((v) => v / 255)
    : Array.from({ length: 100 }, (_, i) => 0.35 + 0.35 * Math.sin(i * 0.16) * Math.cos(i * 0.05));

  const accent = getComputedStyle(document.getElementById("stage-root")).getPropertyValue("--st-accent").trim() || "#f2b950";
  const splitX = clamp(progress, 0, 1) * w;

  const drawCurve = (fillStyle, strokeStyle) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < series.length; i++) {
      const x = (i / (series.length - 1)) * w;
      const y = h - clamp(series[i], 0.05, 1) * (h - 5) - 2;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < series.length; i++) {
      const x = (i / (series.length - 1)) * w;
      const y = h - clamp(series[i], 0.05, 1) * (h - 5) - 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };

  // Unplayed portion
  ctx.save();
  drawCurve("rgba(255,255,255,0.08)", "rgba(255,255,255,0.28)");
  ctx.restore();

  // Played portion clipped to progress
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, splitX, h);
  ctx.clip();
  drawCurve("rgba(242, 185, 80, 0.32)", accent);
  ctx.restore();
}

function downsample(arr, targetCount) {
  const out = [];
  for (let i = 0; i < targetCount; i++) {
    const idx = Math.min(arr.length - 1, Math.floor((i / targetCount) * arr.length));
    out.push(arr[idx]);
  }
  return out;
}
