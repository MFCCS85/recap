import { AudioClock, drawBarGraph, fmtTime, loadCoverImage, makeLyrics, makeSound } from "./engine.js";

window.__RECAP_BOOTED = true;

const CLUSTER_COLORS_DEFAULT = {
  "Mineral / 90s Emo": ["#281d16", "#0e0a08"],
  "Damian Ojeda Universe": ["#26152c", "#0c070f"],
  "america is a mistake": ["#2b1613", "#0e0807"],
  "My Chemical Romance": ["#2a1015", "#0c0607"],
  "Brazilian": ["#12241a", "#070e0a"],
  "David Kauffman": ["#18202a", "#090c10"],
  "Hip-Hop / 2026": ["#181f29", "#080b0f"],
  "Musicals & Showtunes": ["#2a2011", "#0e0b06"],
  "Japan / K-Pop": ["#18212f", "#090c12"],
  "Lusophone & Latin": ["#261d13", "#0c0906"],
  "Indie / Folk / Other": ["#1d211b", "#090b08"],
};

// Sober, softly feminine editorial swatches for Modo Ana (blush linen, champagne, muted rose, sage, mauve)
const CLUSTER_COLORS_ANA = {
  "Forró & Piseiro": ["#f7e7e2", "#ecd4cd"],
  "MPB & Clássicos": ["#f6efe4", "#eae0cf"],
  "Rock Brasileiro": ["#f3e4e8", "#e5cfd6"],
  "Dream Pop & Romance": ["#f6e6ee", "#e9d2df"],
  "Indie & Bedroom": ["#eef1ec", "#dde4da"],
  "Japan / Shibuya-kei": ["#f4ebf2", "#e6d8e4"],
  "Latin, Soul & R&B": ["#f6eae3", "#ead8cd"],
  "Classic & Alt Rock": ["#f1e8e4", "#e3d6d0"],
};

const COL_BUCKETS = [
  [1, 3],
  [4, 9],
  [10, 17],
  [18, 27],
  [28, 39],
  [40, 52],
  [53, 67],
  [68, 83],
  [84, 100],
];

// Full-screen bespoke album-world stages per mode
const ALBUM_WORLDS_DEFAULT = {
  1: "./stages/view_power_of_failing.js",
  2: "./stages/view_power_of_failing.js",
  8: "./stages/view_power_of_failing.js",
  9: "./stages/view_power_of_failing.js",
  3: "./stages/view_ninatahec.js",
  4: "./stages/view_america_mistake.js",
  5: "./stages/view_america_mistake.js",
  10: "./stages/view_america_mistake.js",
  15: "./stages/view_america_mistake.js",
  25: "./stages/view_america_mistake.js",
  29: "./stages/view_america_mistake.js",
  61: "./stages/view_america_mistake.js",
  6: "./stages/view_pernadas.js",
  7: "./stages/view_bedroque.js",
  11: "./stages/view_iceman.js",
  14: "./stages/view_moleque.js",
  22: "./stages/view_trha.js",
  36: "./stages/view_moleque.js",
  56: "./stages/view_moleque.js",
  68: "./stages/view_selvagens.js",
};

const ALBUM_WORLDS_ANA = {
  1: "./stages/view_buckley.js",
  2: "./stages/view_hotel_ugly.js",
  3: "./stages/view_milton.js",
  4: "./stages/view_lamp.js",
  7: "./stages/view_selvagens.js",
  12: "./stages/view_hotel_ugly.js",
  57: "./stages/view_selvagens.js",
  72: "./stages/view_selvagens.js",
};

const BESPOKE_CANVAS_RANKS_DEFAULT = new Set([18, 20]);

const MODES = {
  default: () => ({
    id: "default",
    data: window.RECAP_DATA,
    tracksMap: window.RECAP_TRACKS || {},
    albumWorlds: ALBUM_WORLDS_DEFAULT,
    bespokeCanvas: BESPOKE_CANVAS_RANKS_DEFAULT,
    clusterColors: CLUSTER_COLORS_DEFAULT,
    flagshipCount: 9,
    brand: "2026_RECAP.WALL",
    playLabel: "Play Live Stages",
    searchPlaceholder: "grep track / artist…",
  }),
  ana: () => ({
    id: "ana",
    data: window.RECAP_DATA_ANA || window.RECAP_DATA,
    tracksMap: window.RECAP_TRACKS_ANA || {},
    albumWorlds: ALBUM_WORLDS_ANA,
    bespokeCanvas: new Set(),
    clusterColors: CLUSTER_COLORS_ANA,
    flagshipCount: 5,
    brand: "ana’s 2026 recap",
    playLabel: "Play Ana’s Worlds",
    searchPlaceholder: "buscar música…",
  }),
};

let activeModeId = "default";
let modeCfg = MODES.default();
let songs = modeCfg.data.songs;
let meta = modeCfg.data.meta;
let tracksMap = modeCfg.tracksMap;
let enrichedRanks = new Set(Object.keys(tracksMap).map(Number));
let tileRefs = [];

function getTrack(song) {
  return tracksMap[song.rank] || {
    ...song,
    youtubeId: null,
    duration: 210,
    cover: null,
    lyricsMode: "instrumental",
    lyrics: [],
    bpm: 112,
    beats: [],
    analysis: null,
  };
}

// DOM Elements
const isHttp = location.protocol.startsWith("http");
const badgeEl = document.getElementById("audioModeBadge");
badgeEl.textContent = isHttp ? "HTTP :: YT_AUDIO" : "FILE :: DEMO_CLK";
if (!isHttp) badgeEl.classList.add("demo");

const deckBrand = document.getElementById("deckBrand");
const summarySpan = document.getElementById("summarySpan");
const playShowcaseBtn = document.getElementById("playShowcaseBtn");
const modeAnaBtn = document.getElementById("modeAnaBtn");
const miniArc = document.getElementById("miniArc");
const clusterSelect = document.getElementById("clusterFilter");
const searchBox = document.getElementById("searchBox");
const wallEl = document.getElementById("wall");

const plate = document.getElementById("hoverPlate");
const hpCoverWrap = document.getElementById("hpCoverWrap");
const hpCoverImg = document.getElementById("hpCoverImg");
const hpCoverTag = document.getElementById("hpCoverTag");
const hpRank = document.getElementById("hpRank");
const hpScrob = document.getElementById("hpScrob");
const hpTitle = document.getElementById("hpTitle");
const hpSub = document.getElementById("hpSub");
const hpSpark = document.getElementById("hpSpark");
const hpCluster = document.getElementById("hpCluster");
const hpHint = document.getElementById("hpHint");

function drawHoverSpark(track, song) {
  const dpr = window.devicePixelRatio || 1;
  const w = hpSpark.clientWidth || 320;
  const h = 28;
  hpSpark.width = Math.floor(w * dpr);
  hpSpark.height = Math.floor(h * dpr);
  const ctx = hpSpark.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const isAna = activeModeId === "ana";
  if (track?.analysis?.rms?.length > 8) {
    const arr = track.analysis.rms;
    const step = Math.max(1, Math.floor(arr.length / 80));
    ctx.beginPath();
    let idx = 0;
    const pts = Math.ceil(arr.length / step);
    for (let i = 0; i < arr.length; i += step) {
      const x = (idx / Math.max(1, pts - 1)) * w;
      const y = h - Math.max(0.08, arr[i] / 255) * (h - 4) - 2;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      idx++;
    }
    ctx.strokeStyle = isAna ? "#b35372" : "#d4a24c";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    const frac = song.scrobbles / songs[0].scrobbles;
    ctx.fillStyle = isAna ? "rgba(179, 83, 114, 0.12)" : "rgba(230, 224, 210, 0.08)";
    ctx.fillRect(0, 12, w, 6);
    ctx.fillStyle = isAna ? "#b35372" : "#6ea88c";
    ctx.fillRect(0, 12, w * frac, 6);
  }
}

function showPlate(song, e) {
  const tr = getTrack(song);
  const isLive = enrichedRanks.has(song.rank);
  const isFlagship = Boolean(modeCfg.albumWorlds[song.rank]);

  if (isLive && tr.cover) {
    hpCoverWrap.classList.add("has-media");
    hpCoverImg.src = tr.cover;
    hpCoverTag.textContent = isFlagship
      ? `FLAGSHIP WORLD · ${tr.bpm} BPM`
      : `${tr.bpm} BPM · ${tr.lyricsMode === "synced" ? "SYNCED LYRICS" : "BEAT STAGE"}`;
  } else {
    hpCoverWrap.classList.remove("has-media");
  }

  hpRank.textContent = activeModeId === "ana" ? `#${String(song.rank).padStart(2, "0")}` : `[${String(song.rank).padStart(2, "0")}]`;
  hpScrob.textContent = isLive
    ? `${tr.bpm} BPM · ${fmtTime(tr.duration)}`
    : activeModeId === "ana"
    ? `TOP ${song.rank} · ANA`
    : `${song.scrobbles}× SCROBBLES`;
  hpTitle.textContent = song.title;
  hpSub.textContent = `${song.artist}${song.album ? " · " + song.album : ""}`;
  hpCluster.textContent = song.cluster;
  hpHint.textContent = isFlagship
    ? "BESPOKE 3D WORLD"
    : isLive
    ? "LIVE BEAT STAGE"
    : "CLICK TO PREVIEW";

  plate.classList.add("show");
  drawHoverSpark(tr, song);
  movePlate(e);
}

function movePlate(e) {
  const pad = 14;
  const w = 348;
  const h = plate.offsetHeight || 200;
  let x = e.clientX + 18;
  let y = e.clientY - h / 2;
  if (x + w + pad > window.innerWidth) x = e.clientX - w - 18;
  if (y < pad) y = pad;
  if (y + h + pad > window.innerHeight) y = window.innerHeight - h - pad;
  plate.style.left = `${x}px`;
  plate.style.top = `${y}px`;
}

function hidePlate() {
  plate.classList.remove("show");
}

function renderWallForActiveMode() {
  modeCfg = MODES[activeModeId]();
  songs = modeCfg.data.songs;
  meta = modeCfg.data.meta;
  tracksMap = modeCfg.tracksMap;
  enrichedRanks = new Set(Object.keys(tracksMap).map(Number));
  tileRefs = [];

  const isAna = activeModeId === "ana";
  document.body.classList.toggle("modo-ana", isAna);
  document.title = isAna ? "Ana’s 2026 Recap // Modo Ana" : "2026 Recap // Analog Wall — ReallyBigTowers";
  deckBrand.textContent = modeCfg.brand;
  playShowcaseBtn.innerHTML = `<span class="rec-dot"></span> ${modeCfg.playLabel}`;
  searchBox.placeholder = modeCfg.searchPlaceholder;
  searchBox.value = "";
  modeAnaBtn.textContent = isAna ? "← modo analog" : "✿ modo ana";
  modeAnaBtn.title = isAna ? "Voltar para a Analog Wall" : "Entrar no Modo Ana (100 músicas)";

  const flagshipRanksCount = Object.keys(modeCfg.albumWorlds).filter((r) => enrichedRanks.has(Number(r))).length;
  if (isAna) {
    summarySpan.textContent = `100 músicas · ${flagshipRanksCount} faixas em 5 mundos 3D`;
  } else {
    const totalScrob = songs.reduce((a, b) => a + b.scrobbles, 0);
    summarySpan.textContent = `${songs.length} tracks · ${totalScrob.toLocaleString()} top-100 plays · ${enrichedRanks.size} live stages (${modeCfg.flagshipCount} flagship album worlds)`;
  }

  // Monthly arc
  miniArc.innerHTML = "";
  const months = meta.monthly_scrobbles_approx.months;
  const maxM = Math.max(...months.map((m) => m.scrobbles));
  months.forEach((m) => {
    const bar = document.createElement("i");
    if (m.scrobbles === maxM) bar.className = "peak";
    bar.style.height = `${Math.max(3, Math.round((m.scrobbles / maxM) * 16))}px`;
    miniArc.appendChild(bar);
  });

  // Filter dropdown
  clusterSelect.innerHTML = "";
  const clusterOpts = ["ALL", "FLAGSHIP ALBUMS", "LIVE STAGES", ...new Set(songs.map((s) => s.cluster))];
  clusterOpts.forEach((optVal) => {
    const opt = document.createElement("option");
    opt.value = optVal;
    opt.textContent =
      optVal === "ALL"
        ? isAna ? "TODAS AS MÚSICAS (100)" : "ALL CLUSTERS (100)"
        : optVal === "FLAGSHIP ALBUMS"
        ? isAna ? `MUNDOS 3D (${flagshipRanksCount})` : `FLAGSHIP ALBUMS (${flagshipRanksCount})`
        : optVal === "LIVE STAGES"
        ? `ALL LIVE STAGES (${enrichedRanks.size})`
        : optVal;
    clusterSelect.appendChild(opt);
  });

  // Build 9 rank-weighted columns
  wallEl.innerHTML = "";
  COL_BUCKETS.forEach(([start, end]) => {
    const col = document.createElement("div");
    col.className = "col";

    songs.slice(start - 1, end).forEach((song) => {
      const tr = getTrack(song);
      const isLive = enrichedRanks.has(song.rank);
      const isFlagship = Boolean(modeCfg.albumWorlds[song.rank]);
      const tier = song.rank <= 3 ? "hero" : song.rank <= 17 || isLive ? "mid" : "compact";

      const tile = document.createElement("div");
      const hasCover = isLive && Boolean(tr.cover);
      tile.className = `tile ${tier}` + (isLive ? " live" : "") + (hasCover ? " has-cover" : "");
      tile.style.flexGrow = String(Math.max(1, song.scrobbles));
      const [c1, c2] = modeCfg.clusterColors[song.cluster] || (isAna ? ["#f6ece8", "#eadad4"] : ["#1a1c20", "#08090b"]);
      tile.style.setProperty("--c1", c1);
      tile.style.setProperty("--c2", c2);
      tile.title = `#${song.rank} ${song.title} — ${song.artist}`;

      if (hasCover) {
        const artBox = document.createElement("div");
        artBox.className = "tile-art";
        artBox.innerHTML = `
          <img class="tile-cover" src="${tr.cover}" alt="" loading="lazy">
          <div class="tile-scrim"></div>
        `;
        tile.appendChild(artBox);
      }

      const top = document.createElement("div");
      top.className = "tile-top";
      const starBadge = isAna
        ? '<span class="live-tag" style="background:#b35372;color:#fff8fa;">✿</span>'
        : '<span class="live-tag" style="background:#d4a24c;color:#050608;">★</span>';
      top.innerHTML = `
        <span class="r">${isAna ? String(song.rank).padStart(2, "0") : `[${String(song.rank).padStart(2, "0")}]`}</span>
        <span style="display:flex;align-items:center;gap:4px;">
          ${isFlagship ? starBadge : isLive ? '<span class="live-tag">REC</span>' : ""}
          ${isAna ? "" : `<span class="sc">${song.scrobbles}×</span>`}
        </span>
      `;
      tile.appendChild(top);

      const metaDiv = document.createElement("div");
      metaDiv.className = "meta";
      metaDiv.innerHTML = `<div class="t"></div><div class="a"></div>`;
      metaDiv.querySelector(".t").textContent = song.title;
      metaDiv.querySelector(".a").textContent = song.artist;
      tile.appendChild(metaDiv);

      tile.addEventListener("mouseenter", (e) => showPlate(song, e));
      tile.addEventListener("mousemove", movePlate);
      tile.addEventListener("mouseleave", hidePlate);
      tile.addEventListener("click", () => openStage(song.rank - 1));

      col.appendChild(tile);
      tileRefs.push({ song, tile, isLive, isFlagship });
    });

    const ruler = document.createElement("div");
    ruler.className = "col-ruler";
    ruler.textContent = `${String(start).padStart(2, "0")}–${String(end).padStart(2, "0")}`;
    col.appendChild(ruler);
    wallEl.appendChild(col);
  });
}

function switchMode(nextMode, instant = false) {
  if (nextMode !== "ana" && nextMode !== "default") return;
  if (stageRoot.classList.contains("open")) closeStage();
  hidePlate();

  if (instant) {
    activeModeId = nextMode;
    renderWallForActiveMode();
    return;
  }

  wallEl.classList.add("switching");
  setTimeout(() => {
    activeModeId = nextMode;
    renderWallForActiveMode();
    requestAnimationFrame(() => {
      wallEl.classList.remove("switching");
    });
  }, 210);
}

modeAnaBtn.addEventListener("click", () => {
  switchMode(activeModeId === "ana" ? "default" : "ana", false);
});

function applyWallFilter() {
  const cl = clusterSelect.value;
  const q = searchBox.value.trim().toLowerCase();
  const filtering = cl !== "ALL" || q.length > 0;

  for (const { song, tile, isLive, isFlagship } of tileRefs) {
    let ok = true;
    if (cl === "FLAGSHIP ALBUMS") ok = isFlagship && isLive;
    else if (cl === "LIVE STAGES") ok = isLive;
    else if (cl !== "ALL") ok = song.cluster === cl;

    if (ok && q) {
      ok =
        song.title.toLowerCase().includes(q) ||
        song.artist.toLowerCase().includes(q) ||
        (song.album || "").toLowerCase().includes(q);
    }

    tile.classList.toggle("dimmed", filtering && !ok);
    tile.classList.toggle("matched", filtering && ok);
  }
}

clusterSelect.addEventListener("change", applyWallFilter);
searchBox.addEventListener("input", applyWallFilter);

// ============================================================
// Stage Runner (Classic Canvas Stages + Full-Screen Album Worlds)
// ============================================================
const stageRoot = document.getElementById("stage-root");
const stageWorld = document.getElementById("stageWorld");
const stageCanvas = document.getElementById("stageCanvas");
const lyrBox = document.getElementById("lyrBox");
const barGraph = document.getElementById("barGraph");
const seekRail = document.getElementById("seekRail");
const seekFill = document.getElementById("seekFill");
const seekKnob = document.getElementById("seekKnob");
const dockPlay = document.getElementById("dockPlay");
const dockTime = document.getElementById("dockTime");
const dockClockToggle = document.getElementById("dockClockToggle");
const stClockChip = document.getElementById("stClockChip");

let currentStageIdx = 0;
let activeStageInstance = null;
let activeSound = null;
let activeLyrics = null;
let activeTrack = null;
let isCustomStage = false;
let rafId = 0;
let lastFrameTs = 0;
let stageLoadToken = 0;

const clock = new AudioClock({
  onStatus(label) {
    stClockChip.textContent = label;
    dockClockToggle.textContent = clock.useYouTube ? "Audio: YouTube" : "Audio: Visual Clock";
    activeStageInstance?.onClockStatus?.(label, clock.useYouTube);
  },
  onEnded() {
    if (stageRoot.classList.contains("open")) {
      openStage((currentStageIdx + 1) % songs.length);
    }
  },
});

async function loadStageModule(rank) {
  if (modeCfg.albumWorlds[rank]) {
    return import(modeCfg.albumWorlds[rank]);
  }
  const pad = String(rank).padStart(3, "0");
  if (modeCfg.bespokeCanvas.has(rank)) {
    return import(`./stages/stage_${pad}.js`);
  }
  return import("./stages/stage_default.js");
}

function resizeStageCanvas() {
  if (!stageRoot.classList.contains("open")) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (!isCustomStage) {
    stageCanvas.width = Math.floor(w * dpr);
    stageCanvas.height = Math.floor(h * dpr);
  }
  activeStageInstance?.resize?.(w, h, dpr);
}

function makeControls() {
  return {
    close: () => closeStage(),
    prev: () => openStage(currentStageIdx - 1),
    next: () => openStage(currentStageIdx + 1),
    togglePlay: () => {
      const next = !clock.playing;
      clock.setPlaying(next);
      dockPlay.textContent = next ? "Pause" : "Play";
      return next;
    },
    isPlaying: () => clock.playing,
    seek: (sec) => clock.seek(sec),
    setVolume: (v) => clock.setVolume(v),
    getVolume: () => clock.volume,
    toggleClockSource: () => clock.toggleSource(),
    isYouTube: () => clock.useYouTube,
    duration: () => clock.duration || activeTrack?.duration || 180,
    ytUrl: (track, song) =>
      track.youtubeId
        ? `https://www.youtube.com/watch?v=${track.youtubeId}`
        : `https://www.youtube.com/results?search_query=${encodeURIComponent(song.artist + " " + song.title)}`,
  };
}

async function openStage(idx, opts = {}) {
  const token = ++stageLoadToken;
  currentStageIdx = (idx + songs.length) % songs.length;
  const song = songs[currentStageIdx];
  const track = getTrack(song);

  if (activeStageInstance) {
    activeStageInstance.dispose?.();
    activeStageInstance = null;
  }
  stageWorld.innerHTML = "";

  activeTrack = track;
  activeSound = makeSound(track);
  isCustomStage = Boolean(modeCfg.albumWorlds[song.rank]);
  stageRoot.classList.toggle("custom-stage", isCustomStage);

  if (!isCustomStage) {
    activeLyrics = makeLyrics(lyrBox, track);
    document.getElementById("stNo").textContent = String(song.rank).padStart(2, "0");
    const stTitle = document.getElementById("stTitle");
    stTitle.textContent = song.title;
    stTitle.title = song.title;
    document.getElementById("stSub").textContent =
      `${song.artist}${song.album ? " · " + song.album : ""}`;

    const ytLink = document.getElementById("dockYtLink");
    ytLink.href = makeControls().ytUrl(track, song);

    const accent = activeModeId === "ana" ? "#d97b9b" : "#d4a24c";
    stageRoot.style.setProperty("--st-accent", accent);
    stageRoot.style.setProperty("--st-accent-2", "#6ea88c");
    stageRoot.style.setProperty("--st-ink", "#e6e0d2");
    stageRoot.style.setProperty("--st-soft", "rgba(230, 224, 210, 0.65)");
  } else {
    activeLyrics = null;
  }

  hidePlate();
  stageRoot.classList.add("open");
  dockPlay.textContent = "Pause";

  if (opts.forceDemo) {
    clock.useYouTube = false;
  }

  const [mod, coverImg] = await Promise.all([
    loadStageModule(song.rank),
    loadCoverImage(track.cover),
  ]);
  if (token !== stageLoadToken) return;

  await clock.loadTrack(track, !opts.paused);
  if (token !== stageLoadToken) return;

  if (Number.isFinite(opts.startTime) && opts.startTime > 0) {
    clock.seek(opts.startTime);
  }

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (!isCustomStage) {
    stageCanvas.width = Math.floor(window.innerWidth * dpr);
    stageCanvas.height = Math.floor(window.innerHeight * dpr);
  }

  activeStageInstance = await mod.mount({
    canvas: stageCanvas,
    world: stageWorld,
    stageRoot,
    lyrBox,
    track,
    song,
    sound: activeSound,
    controls: makeControls(),
    coverImg,
    w: window.innerWidth,
    h: window.innerHeight,
    dpr,
  });
  if (token !== stageLoadToken) {
    activeStageInstance?.dispose?.();
    activeStageInstance = null;
    return;
  }

  const t0 = clock.clockTime;
  const dur0 = clock.duration || activeTrack?.duration || 180;
  const snd0 = activeSound.sample(t0, 0.016);
  activeStageInstance?.draw?.(0.016, t0, snd0, dur0);

  if (!rafId) {
    lastFrameTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }
}

function closeStage() {
  stageLoadToken++;
  clock.stop();
  if (activeStageInstance) {
    activeStageInstance.dispose?.();
    activeStageInstance = null;
  }
  stageWorld.innerHTML = "";
  stageRoot.classList.remove("open", "custom-stage");
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function loop(now) {
  if (!stageRoot.classList.contains("open")) {
    rafId = 0;
    return;
  }
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
  lastFrameTs = now;

  try {
    const t = clock.step(dt);
    const dur = clock.duration || activeTrack?.duration || 180;
    const snd = activeSound.sample(t, dt);

    activeStageInstance?.draw?.(dt, t, snd, dur);

    if (!isCustomStage) {
      activeLyrics?.update?.(t, dur, snd);
      const pct = dur > 0 ? (t / dur) * 100 : 0;
      seekFill.style.width = `${pct.toFixed(2)}%`;
      seekKnob.style.left = `${pct.toFixed(2)}%`;
      dockTime.textContent = `${fmtTime(t)} / ${fmtTime(dur)}`;
      drawBarGraph(barGraph, activeTrack, t / dur);
    }
  } catch (err) {
    console.error("Stage frame error:", err);
  }

  rafId = requestAnimationFrame(loop);
}

function seekFromClientX(clientX, rect) {
  const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  clock.seek(frac * (clock.duration || activeTrack?.duration || 180));
}

[seekRail, barGraph].forEach((el) => {
  let dragging = false;
  el.addEventListener("pointerdown", (e) => {
    dragging = true;
    el.setPointerCapture(e.pointerId);
    seekFromClientX(e.clientX, el.getBoundingClientRect());
  });
  el.addEventListener("pointermove", (e) => {
    if (dragging) seekFromClientX(e.clientX, el.getBoundingClientRect());
  });
  el.addEventListener("pointerup", () => { dragging = false; });
});

playShowcaseBtn.addEventListener("click", () => openStage(0));
document.getElementById("stClose").addEventListener("click", closeStage);
document.getElementById("dockPrev").addEventListener("click", () => openStage(currentStageIdx - 1));
document.getElementById("dockNext").addEventListener("click", () => openStage(currentStageIdx + 1));
dockPlay.addEventListener("click", () => {
  const next = !clock.playing;
  clock.setPlaying(next);
  dockPlay.textContent = next ? "Pause" : "Play";
});
dockClockToggle.addEventListener("click", () => clock.toggleSource());
document.getElementById("dockVol").addEventListener("input", (e) => clock.setVolume(Number(e.target.value)));

window.addEventListener("resize", resizeStageCanvas);
window.addEventListener("keydown", (e) => {
  if (!stageRoot.classList.contains("open")) return;
  if (e.key === "Escape") closeStage();
  else if (e.key === " ") {
    e.preventDefault();
    const next = !clock.playing;
    clock.setPlaying(next);
    dockPlay.textContent = next ? "Pause" : "Play";
  } else if (e.key === "ArrowLeft") openStage(currentStageIdx - 1);
  else if (e.key === "ArrowRight") openStage(currentStageIdx + 1);
  else if (e.key.toLowerCase() === "m") {
    const volEl = document.getElementById("dockVol");
    const nextVol = Number(volEl.value) > 0 ? 0 : 80;
    volEl.value = String(nextVol);
    clock.setVolume(nextVol);
  }
});

// Boot mode & deep-link support: ?mode=ana&stage=1&t=95&demo=1
const params = new URLSearchParams(location.search);
const initMode = params.get("mode") === "ana" ? "ana" : "default";
switchMode(initMode, true);

if (params.has("stage")) {
  const r = Number(params.get("stage"));
  const t = Number(params.get("t") || "0");
  const demo = params.get("demo") === "1";
  const paused = params.get("paused") === "1";
  if (r >= 1 && r <= songs.length) {
    openStage(r - 1, { startTime: t, forceDemo: demo, paused });
  }
}
