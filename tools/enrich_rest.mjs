#!/usr/bin/env node
// Fill in the remaining Top-100 tracks WITHOUT yt-dlp:
//   • cover art        → iTunes artwork (1200px) / Deezer cover_xl
//   • synced lyrics    → lrclib.net (synced first, plain fallback)
//   • audio telemetry  → 30 s iTunes/Deezer preview decoded by ffmpeg (20 fps
//                        FFT bands + beat grid, temp audio deleted immediately)
//   • YouTube id       → search-results scrape (title/channel/duration scored)
//
// Usage:
//   node tools/enrich_rest.mjs --missing                 # every rank with no JSON yet
//   node tools/enrich_rest.mjs --ranks 12,13,16 --force
//   node tools/enrich_rest.mjs --missing --cot 4         # parallelism
//
// Existing tracks are never touched unless --force is passed, so the original
// full-length YouTube-telemetry tracks keep their richer analysis.

import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { analyzeAudioFile, makeHeatmap } from "./lib/telemetry.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SONGS_JSON = path.join(ROOT, "data", "songs.json");
const TRACKS_DIR = path.join(ROOT, "data", "tracks");
const COVERS_DIR = path.join(ROOT, "assets", "covers");
const COVERS_REL = "assets/covers";
const TMP_DIR = path.join(ROOT, "tools", ".tmp-enrich");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

// ---------------------------------------------------------------- args
const argv = process.argv.slice(2);
const hasFlag = (f) => argv.includes(f);
const argVal = (f, d = null) => {
  const i = argv.indexOf(f);
  return i !== -1 && argv[i + 1] ? argv[i + 1] : d;
};
const FORCE = hasFlag("--force");
const ONLY = argVal("--ranks");
const CONCURRENCY = Math.max(1, Number(argVal("--cot", "4")) || 4);

function parseRanks(raw) {
  const set = new Set();
  for (const part of String(raw).split(",")) {
    const m = part.trim().match(/^(\d+)-(\d+)$/);
    if (m) for (let r = Number(m[1]); r <= Number(m[2]); r++) set.add(r);
    else if (/^\d+$/.test(part.trim())) set.add(Number(part.trim()));
  }
  return [...set].sort((a, b) => a - b);
}

function normalizeStr(s) {
  return (s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[łđ∂∫Ω¶£§ë]/g, "e")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findOnPath(cmd) {
  const exts = (process.env.PATHEXT || ".EXE;.CMD;.BAT").split(";").filter(Boolean);
  for (const dir of (process.env.PATH || "").split(path.delimiter)) {
    if (!dir) continue;
    for (const ext of ["", ...exts]) {
      const candidate = path.join(dir, cmd + ext.toLowerCase());
      try {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
      } catch {}
    }
  }
  return null;
}

function ensureFfmpeg() {
  const p = findOnPath("ffmpeg");
  if (!p) throw new Error("ffmpeg not found on PATH");
  return p;
}

// ---------------------------------------------------------------- network
async function jget(url, headers = {}) {
  const res = await fetch(url, { headers: { "User-Agent": UA, ...headers }, redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

async function deezerLookup(song) {
  const out = { duration: 0, previewUrl: null, coverUrl: null, albumTitle: null, title: null };
  const queries = [
    `${song.artist} ${song.title}`,
    song.album ? `${song.artist} ${song.album}` : null,
  ].filter(Boolean);
  const sArtist = normalizeStr(song.artist);
  for (const q of queries) {
    let data;
    try {
      data = await jget(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=8`);
    } catch {
      continue;
    }
    const hits = data?.data || [];
    if (!hits.length) continue;
    const sTitle = normalizeStr(song.title);
    const sAlbum = normalizeStr(song.album || "");
    const scored = hits
      .map((h) => {
        let sc = 0;
        const hTitle = normalizeStr(h.title);
        const hArtist = normalizeStr(h.artist?.name);
        const hAlbum = normalizeStr(h.album?.title);
        if (hTitle === sTitle) sc += 40;
        else if (sTitle && hTitle.includes(sTitle)) sc += 22;
        if (sArtist && (hArtist.includes(sArtist) || sArtist.includes(hArtist))) sc += 28;
        if (sAlbum && hAlbum === sAlbum) sc += 18;
        else if (sAlbum && hAlbum.includes(sAlbum)) sc += 8;
        if (h.preview) sc += 6;
        return { h, sc };
      })
      .sort((a, b) => b.sc - a.sc);
    const best = scored[0];
    if (!best || best.sc < 18) continue;
    out.duration = Number(best.h.duration) || 0;
    out.previewUrl = best.h.preview || out.previewUrl;
    out.coverUrl = best.h.album?.cover_xl || best.h.album?.cover_big || out.coverUrl;
    out.albumTitle = best.h.album?.title || null;
    out.title = best.h.title || null;
    if (out.previewUrl && out.coverUrl) break;
  }
  return out;
}

async function itunesLookup(song) {
  const out = { duration: 0, previewUrl: null, coverUrl: null, albumTitle: null, title: null };
  const sArtist = normalizeStr(song.artist);
  const sTitle = normalizeStr(song.title);
  const sAlbum = normalizeStr(song.album || "");
  const attempts = [
    `https://itunes.apple.com/search?term=${encodeURIComponent(`${song.artist} ${song.title}`)}&entity=song&limit=8`,
    song.album
      ? `https://itunes.apple.com/search?term=${encodeURIComponent(`${song.artist} ${song.album}`)}&entity=song&limit=8`
      : null,
  ].filter(Boolean);
  for (const url of attempts) {
    let data;
    try {
      data = await jget(url);
    } catch {
      continue;
    }
    const results = data?.results || [];
    if (!results.length) continue;
    const scored = results
      .map((r) => {
        let sc = 0;
        const rTitle = normalizeStr(r.trackName);
        const rArtist = normalizeStr(r.artistName);
        const rAlbum = normalizeStr(r.collectionName);
        if (rTitle === sTitle) sc += 40;
        else if (sTitle && rTitle.includes(sTitle)) sc += 20;
        if (sArtist && (rArtist.includes(sArtist) || sArtist.includes(rArtist))) sc += 26;
        if (sAlbum && rAlbum === sAlbum) sc += 18;
        else if (sAlbum && rAlbum.includes(sAlbum)) sc += 8;
        if (r.previewUrl) sc += 6;
        if (/live|karaoke|tribute/i.test(r.trackName) && !/live/i.test(song.title)) sc -= 25;
        return { r, sc };
      })
      .sort((a, b) => b.sc - a.sc);
    const best = scored[0];
    if (!best || best.sc < 18) continue;
    out.duration = Math.round((Number(best.r.trackTimeMillis) || 0) / 1000);
    out.previewUrl = best.r.previewUrl || out.previewUrl;
    if (best.r.artworkUrl100) {
      out.coverUrl = best.r.artworkUrl100.replace(/\/\d+x\d+bb\.(jpg|png)/i, "/1200x1200bb.jpg");
    }
    out.albumTitle = best.r.collectionName || null;
    out.title = best.r.trackName || null;
    break;
  }
  return out;
}

function parseLengthText(s) {
  if (!s) return 0;
  const parts = s.split(":").map((x) => Number(x));
  if (parts.some((x) => !Number.isFinite(x))) return 0;
  return parts.reduce((acc, v) => acc * 60 + v, 0);
}

async function youtubeSearch(song) {
  const queries = [`${song.artist} ${song.title}`, song.album ? `${song.artist} ${song.album} ${song.title}` : null].filter(Boolean);
  const sTitle = normalizeStr(song.title);
  const sArtist = normalizeStr(song.artist);
  const cands = [];
  for (const q of queries) {
    let html;
    try {
      const res = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en&gl=US`, {
        headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" },
      });
      if (!res.ok) continue;
      html = await res.text();
    } catch {
      continue;
    }
    const blocks = html.split('"videoRenderer":').slice(1, 9);
    for (const b of blocks) {
      const id = b.match(/"videoId":"([\w-]{11})"/)?.[1];
      if (!id) continue;
      const title = b.match(/"title":\{"runs":\[\{"text":"(.*?)"/)?.[1] || "";
      const channel = b.match(/"ownerText":\{"runs":\[\{"text":"(.*?)"/)?.[1] || "";
      const length = parseLengthText(b.match(/"lengthText":\{[^}]*?"simpleText":"([\d:]+)"/)?.[1]);
      let sc = 0;
      const nTitle = normalizeStr(title);
      const nChan = normalizeStr(channel);
      if (sTitle && nTitle.includes(sTitle)) sc += 35;
      if (sArtist && (nTitle.includes(sArtist) || nChan.includes(sArtist))) sc += 30;
      if (nChan.includes("topic")) sc += 25;
      if (length >= 60 && length <= 540) sc += 12;
      if (length > 900) sc -= 60;
      if (/live|cover|remix|karaoke|reaction|lesson|slowed|nightcore/i.test(nTitle) && !/live/i.test(sTitle)) sc -= 45;
      cands.push({ id, title, channel, length, sc });
    }
    if (cands.length) break;
  }
  cands.sort((a, b) => b.sc - a.sc);
  const best = cands[0];
  if (!best) return null;
  return { youtubeId: best.id, youtubeTitle: best.title, thumbnail: `https://i.ytimg.com/vi/${best.id}/hqdefault.jpg`, duration: best.length };
}

async function fetchCover(ffmpeg, urls, outPath) {
  for (const url of urls.filter(Boolean)) {
    try {
      const res = await fetch(url, { redirect: "follow", headers: { "User-Agent": UA } });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 4096) continue;
      const rawPath = `${outPath}.raw`;
      fs.writeFileSync(rawPath, buf);
      const conv = spawnSync(ffmpeg, ["-v", "error", "-y", "-i", rawPath, "-vf", "scale='min(1200,iw)':-2", "-q:v", "2", outPath], { stdio: "ignore" });
      fs.rmSync(rawPath, { force: true });
      if (conv.status === 0 && fs.existsSync(outPath) && fs.statSync(outPath).size > 5120) {
        return { size: fs.statSync(outPath).size, source: url };
      }
    } catch {}
  }
  return null;
}

// ---------------------------------------------------------------- lyrics
function parseLrc(lrcText) {
  const raw = [];
  const re = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  for (const line of lrcText.split(/\r?\n/)) {
    const tags = [...line.matchAll(re)];
    if (tags.length === 0) continue;
    const text = line.replace(re, "").replace(/\s+/g, " ").trim();
    for (const m of tags) {
      const min = Number(m[1]);
      const sec = Number(m[2]);
      const ms = (m[3] || "0").padEnd(3, "0").slice(0, 3);
      raw.push({ t: Math.round((min * 60 + sec + Number(ms) / 1000) * 100) / 100, text });
    }
  }
  raw.sort((a, b) => a.t - b.t);
  const out = [];
  if (raw.length && raw[0].t > 8) out.push({ t: 0.5, text: "" });
  for (let i = 0; i < raw.length; i++) {
    const cur = raw[i];
    if (!cur.text) continue;
    out.push(cur);
    const next = raw.slice(i + 1).find((x) => x.text);
    if (next && next.t - cur.t > 7) out.push({ t: Math.round((cur.t + 3.5) * 100) / 100, text: "" });
  }
  return out;
}

async function fetchLyrics(song, refDuration) {
  if (song.language === "conlang") return { lyricsMode: "instrumental", lyrics: [], plainLyrics: null };
  const headers = { "User-Agent": "ReallyBigTowersRecap/1.0 (local-personal)" };
  const queries = [
    `https://lrclib.net/api/search?track_name=${encodeURIComponent(song.title)}&artist_name=${encodeURIComponent(song.artist)}`,
    `https://lrclib.net/api/search?q=${encodeURIComponent(`${song.artist} ${song.title}`)}`,
    song.album ? `https://lrclib.net/api/search?q=${encodeURIComponent(`${song.artist} ${song.album}`)}` : null,
  ].filter(Boolean);
  for (const url of queries) {
    try {
      const hits = await jget(url, headers);
      if (!Array.isArray(hits) || !hits.length) continue;
      const sTitle = normalizeStr(song.title);
      const sArtist = normalizeStr(song.artist);
      const scored = hits
        .map((h) => {
          let sc = 0;
          const nTitle = normalizeStr(h.trackName);
          if (nTitle === sTitle) sc += 30;
          else if (sTitle && nTitle.includes(sTitle)) sc += 14;
          if (normalizeStr(h.artistName).includes(sArtist)) sc += 25;
          if (h.syncedLyrics) sc += 40;
          else if (h.plainLyrics) sc += 15;
          if (refDuration > 0 && h.duration) {
            const d = Math.abs(h.duration - refDuration);
            if (d <= 15) sc += 20;
            else if (d > 45) sc -= 20;
          }
          return { h, sc };
        })
        .sort((a, b) => b.sc - a.sc);
      const best = scored[0]?.h;
      if (!best || scored[0].sc < 20) continue;
      if (best.syncedLyrics) {
        const parsed = parseLrc(best.syncedLyrics);
        if (parsed.length) return { lyricsMode: "synced", lyrics: parsed, plainLyrics: null };
      }
      if (best.plainLyrics && best.plainLyrics.trim()) {
        const lines = best.plainLyrics.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
        if (lines.length) return { lyricsMode: "plain", lyrics: [], plainLyrics: lines };
      }
    } catch {}
  }
  return { lyricsMode: "instrumental", lyrics: [], plainLyrics: null };
}

// ---------------------------------------------------------------- audio
async function previewTelemetry(ffmpeg, previewUrl, pad) {
  if (!previewUrl) return null;
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const ext = /\.m4a/i.test(previewUrl) ? "m4a" : "mp3";
  const file = path.join(TMP_DIR, `${pad}.${ext}`);
  try {
    const res = await fetch(previewUrl, { headers: { "User-Agent": UA } });
    if (!res.ok) return null;
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    return analyzeAudioFile(ffmpeg, file);
  } catch (err) {
    return { error: String(err.message || err) };
  } finally {
    fs.rmSync(file, { force: true });
  }
}

// ---------------------------------------------------------------- main
async function enrichOne(ffmpeg, song) {
  const pad = String(song.rank).padStart(3, "0");
  const report = { rank: song.rank, pad, title: song.title, artist: song.artist, warnings: [] };

  const yt = await youtubeSearch(song);
  const [dz, it] = await Promise.all([deezerLookup(song), itunesLookup(song)]);

  report.youtubeId = yt?.youtubeId || null;
  if (!yt) report.warnings.push("no-youtube");

  const duration = dz.duration || it.duration || yt?.duration || 210;
  const coverOut = path.join(COVERS_DIR, `${pad}.jpg`);
  // Prefer the artwork whose album tag matches our scrobble album.
  const sAlbum = normalizeStr(song.album || "");
  const dzMatch = sAlbum && normalizeStr(dz.albumTitle).includes(sAlbum);
  const itMatch = sAlbum && normalizeStr(it.albumTitle).includes(sAlbum);
  const coverUrls = [
    itMatch ? it.coverUrl : null,
    dzMatch ? dz.coverUrl : null,
    it.coverUrl,
    dz.coverUrl,
    yt?.thumbnail,
  ];
  const cover = await fetchCover(ffmpeg, coverUrls, coverOut);
  if (!cover) report.warnings.push("no-cover");

  const lyr = await fetchLyrics(song, duration);
  if (lyr.lyricsMode === "instrumental") report.warnings.push("no-lyrics");

  const previewUrl = dz.previewUrl || it.previewUrl;
  const aud = await previewTelemetry(ffmpeg, previewUrl, pad);
  if (!aud || aud.error) report.warnings.push("no-audio");

  const track = {
    rank: song.rank,
    title: song.title,
    artist: song.artist,
    album: song.album,
    cluster: song.cluster,
    language: song.language,
    scrobbles: song.scrobbles,
    youtubeId: report.youtubeId,
    youtubeTitle: yt?.youtubeTitle || null,
    duration,
    cover: `${COVERS_REL}/${pad}.jpg`,
    heatmap: aud && aud.analysis ? makeHeatmap(aud.analysis) : null,
    lyricsMode: lyr.lyricsMode,
    lyrics: lyr.lyrics,
    plainLyrics: lyr.plainLyrics,
    analysisSource: aud && aud.analysis ? "preview_30s" : "none",
    bpm: aud && aud.analysis ? aud.bpm : 100,
    beats: aud && aud.analysis ? aud.beats : [],
    analysis: aud && aud.analysis ? aud.analysis : null,
    samplerate: aud?.audioDuration || 0,
  };
  fs.writeFileSync(path.join(TRACKS_DIR, `${pad}.json`), JSON.stringify(track), "utf8");

  report.lyricsMode = lyr.lyricsMode;
  report.lyricsLines = lyr.lyricsMode === "synced" ? lyr.lyrics.filter((l) => l.text).length : (lyr.plainLyrics || []).length;
  report.duration = duration;
  report.bpm = track.bpm;
  report.frames = aud?.analysis ? aud.analysis.rms.length : 0;
  report.coverKB = cover ? Math.round(cover.size / 1024) : 0;
  return report;
}

function rebuildIndex() {
  const indexMap = {};
  for (const f of fs.readdirSync(TRACKS_DIR).sort()) {
    if (!/^\d{3}\.json$/.test(f)) continue;
    const tr = JSON.parse(fs.readFileSync(path.join(TRACKS_DIR, f), "utf8"));
    indexMap[tr.rank] = tr;
  }
  const sorted = {};
  for (const k of Object.keys(indexMap).map(Number).sort((a, b) => a - b)) sorted[k] = indexMap[k];
  const body = "// Auto-generated by tools/enrich_rest.mjs\n" + `window.RECAP_TRACKS = ${JSON.stringify(sorted)};\n`;
  fs.writeFileSync(path.join(TRACKS_DIR, "index.js"), body, "utf8");
  return { count: Object.keys(sorted).length, bytes: Buffer.byteLength(body) };
}

async function main() {
  const ffmpeg = ensureFfmpeg();

  // --patch-youtube: retry only the YouTube lookup for tracks whose id is still
  // missing (search HTML occasionally fails on a cold first request).
  if (hasFlag("--patch-youtube")) {
    const files = fs.readdirSync(TRACKS_DIR).filter((f) => /^\d{3}\.json$/.test(f));
    let fixed = 0;
    for (const f of files) {
      const p = path.join(TRACKS_DIR, f);
      const tr = JSON.parse(fs.readFileSync(p, "utf8"));
      if (tr.youtubeId) continue;
      const song = { rank: tr.rank, title: tr.title, artist: tr.artist, album: tr.album };
      const yt = await youtubeSearch(song);
      if (yt?.youtubeId) {
        tr.youtubeId = yt.youtubeId;
        tr.youtubeTitle = yt.youtubeTitle;
        fs.writeFileSync(p, JSON.stringify(tr), "utf8");
        fixed++;
        console.log(`[${f.slice(0, 3)}] patched youtube ${yt.youtubeId} "${yt.youtubeTitle}"`);
      } else {
        console.log(`[${f.slice(0, 3)}] still no youtube: ${tr.title}`);
      }
    }
    const idx = rebuildIndex();
    console.log(`\nPatched ${fixed} YouTube ids. Index: ${idx.count} tracks, ${(idx.bytes / 1024 / 1024).toFixed(2)} MB`);
    return;
  }

  const data = JSON.parse(fs.readFileSync(SONGS_JSON, "utf8"));
  const byRank = new Map(data.songs.map((s) => [s.rank, s]));

  let targets;
  if (ONLY) targets = parseRanks(ONLY).filter((r) => byRank.has(r));
  else if (hasFlag("--missing")) {
    targets = data.songs
      .map((s) => s.rank)
      .filter((r) => FORCE || !fs.existsSync(path.join(TRACKS_DIR, `${String(r).padStart(3, "0")}.json`)));
  } else {
    targets = data.songs.map((s) => s.rank);
  }
  targets = targets.filter((r) => FORCE || !fs.existsSync(path.join(TRACKS_DIR, `${String(r).padStart(3, "0")}.json`)));

  fs.mkdirSync(COVERS_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });
  console.log(`Enriching ${targets.length} tracks with concurrency ${CONCURRENCY}: ${targets.join(",")}`);

  const reports = [];
  let cursor = 0;
  async function worker() {
    while (cursor < targets.length) {
      const rank = targets[cursor++];
      const song = byRank.get(rank);
      try {
        const rep = await enrichOne(ffmpeg, song);
        reports.push(rep);
        console.log(
          `[${rep.pad}] ok  ${String(rep.lyricsMode).padEnd(12)} ${String(rep.lyricsLines).padStart(3)} lines · ` +
            `${rep.bpm} BPM · ${rep.frames} frames · ${rep.coverKB} KB · ${rep.duration}s` +
            (rep.warnings.length ? `  ⚠ ${rep.warnings.join(",")}` : "")
        );
      } catch (err) {
        console.error(`[${String(rank).padStart(3, "0")}] FAIL ${song.title}: ${err.message}`);
        reports.push({ rank, error: String(err.message || err) });
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  const idx = rebuildIndex();
  const failed = reports.filter((r) => r.error);
  const warned = reports.filter((r) => r.warnings?.length);
  fs.writeFileSync(path.join(ROOT, "out", "enrich_rest_report.json"), JSON.stringify({ reports, failed, warned }, null, 2), "utf8");
  console.log(`\nIndex rebuilt: ${idx.count} tracks, ${(idx.bytes / 1024 / 1024).toFixed(2)} MB`);
  if (failed.length) console.log(`FAILED (${failed.length}): ${failed.map((f) => f.rank).join(",")}`);
  if (warned.length) console.log(`WARNED (${warned.length}): ${warned.map((w) => `${w.rank}:${w.warnings.join("+")}`).join(" ")}`);
}

main().catch((err) => {
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  console.error(err);
  process.exit(1);
});
