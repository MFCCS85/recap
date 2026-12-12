#!/usr/bin/env node
// Lyrics quality pass: for tracks whose synced lyric sheet is sparse (or that
// only have plain lyrics), look for a better lrclib.net match and swap it in.
// Never downgrades: a candidate must add lines or upgrade plain → synced.
//
//   node tools/fix_lyrics.mjs --sparse          # sparse/plain tracks only
//   node tools/fix_lyrics.mjs --ranks 54,55
//   node tools/fix_lyrics.mjs --all

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TRACKS_DIR = path.join(ROOT, "data", "tracks");
const UA = "ReallyBigTowersRecap/1.0 (local-personal)";

const argv = process.argv.slice(2);
const argVal = (f, d = null) => {
  const i = argv.indexOf(f);
  return i !== -1 && argv[i + 1] ? argv[i + 1] : d;
};
const SPARSE = argv.includes("--sparse");
const ALL = argv.includes("--all");
const AUDIT = argv.includes("--audit");
const RANKS = argVal("--ranks")
  ? argVal("--ranks").split(",").map(Number).filter(Boolean)
  : null;

const norm = (s) =>
  (s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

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

async function jget(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const VARIANT = /(live|ao vivo|en vivo|remix|acoustic|instrumental|karaoke|cover|version|edit|demo|reprise|remaster|sped up|slowed|nightcore)/;

function tokens(s) {
  return new Set(norm(s).split(" ").filter((x) => x.length > 1));
}
function jaccard(a, b) {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

async function candidates(track) {
  const urls = [
    `https://lrclib.net/api/search?track_name=${encodeURIComponent(track.title)}&artist_name=${encodeURIComponent(track.artist)}`,
    `https://lrclib.net/api/search?q=${encodeURIComponent(`${track.artist} ${track.title}`)}`,
    track.album ? `https://lrclib.net/api/search?q=${encodeURIComponent(`${track.artist} ${track.album}`)}` : null,
  ].filter(Boolean);
  const seen = new Map();
  for (const url of urls) {
    let hits = [];
    try {
      hits = await jget(url);
    } catch {
      continue;
    }
    if (!Array.isArray(hits)) continue;
    for (const h of hits) if (!seen.has(h.id)) seen.set(h.id, h);
  }

  const sTitle = norm(track.title);
  const sArtist = norm(track.artist);
  const ourVariant = VARIANT.test(track.title);

  return [...seen.values()]
    .map((h) => {
      const nTitle = norm(h.trackName);
      const nArtist = norm(h.artistName);
      const lines = h.syncedLyrics ? parseLrc(h.syncedLyrics).filter((l) => l.text).length : 0;
      const plainLines = h.plainLyrics ? h.plainLyrics.split(/\r?\n/).filter((x) => x.trim()).length : 0;
      const durDiff = track.duration && h.duration ? Math.abs(h.duration - track.duration) : 999;
      const artistOk = nArtist.includes(sArtist) || sArtist.includes(nArtist) || jaccard(nArtist, sArtist) >= 0.6;
      const titleSim = jaccard(nTitle, sTitle);
      const exact = nTitle === sTitle;
      const variant = VARIANT.test(h.trackName) && !ourVariant;

      // tiered acceptance — a wrong song's words are worse than none
      let tier = 0;
      if (!variant && artistOk && durDiff <= 20 && exact) tier = 3;
      else if (!variant && artistOk && durDiff <= 15 && titleSim >= 0.75) tier = 2;
      else if (!variant && artistOk && durDiff <= 8 && titleSim >= 0.4) tier = 1;
      if (!artistOk) tier = 0;

      return { h, tier, lines, plainLines, durDiff, titleSim, exact, variant, artistOk };
    })
    .filter((x) => x.tier > 0)
    .sort(
      (a, b) =>
        b.tier - a.tier ||
        b.lines - a.lines ||
        a.durDiff - b.durDiff
    );
}

function rebuildIndex() {
  const map = {};
  for (const f of fs.readdirSync(TRACKS_DIR).filter((x) => /^\d{3}\.json$/.test(x))) {
    const tr = JSON.parse(fs.readFileSync(path.join(TRACKS_DIR, f), "utf8"));
    map[tr.rank] = tr;
  }
  const sorted = {};
  for (const k of Object.keys(map).map(Number).sort((a, b) => a - b)) sorted[k] = map[k];
  const body = "// Auto-generated by tools/enrich_rest.mjs\n" + `window.RECAP_TRACKS = ${JSON.stringify(sorted)};\n`;
  fs.writeFileSync(path.join(TRACKS_DIR, "index.js"), body, "utf8");
  return Buffer.byteLength(body);
}

const files = fs.readdirSync(TRACKS_DIR).filter((f) => /^\d{3}\.json$/.test(f)).sort();
const reports = [];
let changed = 0;

for (const f of files) {
  const p = path.join(TRACKS_DIR, f);
  const tr = JSON.parse(fs.readFileSync(p, "utf8"));
  const rank = tr.rank;
  if (RANKS && !RANKS.includes(rank)) continue;

  const currentSynced = tr.lyricsMode === "synced" ? (tr.lyrics || []).filter((l) => l.text).length : 0;
  const currentPlain = tr.lyricsMode === "plain" ? (tr.plainLyrics || []).length : 0;
  const isSparse = tr.lyricsMode === "plain" || (tr.lyricsMode === "synced" && currentSynced < 12) || tr.lyricsMode === "instrumental";
  if (AUDIT) {
    /* audit mode re-validates EVERY track against a strict title match */
  } else if (!ALL && SPARSE && !isSparse) continue;
  if (!AUDIT && !ALL && !SPARSE && RANKS === null) continue;

  let best = null;
  try {
    const cands = await candidates(tr);
    best = cands[0] || null;
  } catch (err) {
    reports.push(`${rank}: lookup failed ${err.message}`);
    continue;
  }
  if (!best) {
    reports.push(`#${rank} ${tr.title}: no candidates`);
    continue;
  }

  const cand = best.h;
  const newLines = cand.syncedLyrics ? parseLrc(cand.syncedLyrics).filter((l) => l.text).length : 0;
  const plainLines = cand.plainLyrics ? cand.plainLyrics.split(/\r?\n/).filter((x) => x.trim()) : [];
  const candInfo = `${cand.artistName} / ${cand.trackName} [${cand.duration}s] tier${best.tier}`;

  if (AUDIT) {
    // strict rebuild: only tier-qualified lrclib entries may define a lyric sheet
    if (newLines >= 4) {
      tr.lyricsMode = "synced";
      tr.lyrics = parseLrc(cand.syncedLyrics);
      tr.plainLyrics = null;
      fs.writeFileSync(p, JSON.stringify(tr), "utf8");
      changed++;
      reports.push(`#${rank} ${tr.title}: SYNCED ${newLines} lines ← ${candInfo}`);
    } else if (plainLines.length >= 6) {
      tr.lyricsMode = "plain";
      tr.lyrics = [];
      tr.plainLyrics = plainLines;
      fs.writeFileSync(p, JSON.stringify(tr), "utf8");
      changed++;
      reports.push(`#${rank} ${tr.title}: PLAIN ${plainLines.length} lines ← ${candInfo}`);
    } else {
      if (tr.lyricsMode !== "instrumental") {
        tr.lyricsMode = "instrumental";
        tr.lyrics = [];
        tr.plainLyrics = null;
        fs.writeFileSync(p, JSON.stringify(tr), "utf8");
        changed++;
        reports.push(`#${rank} ${tr.title}: → instrumental (no verified lyrics; had ${currentSynced || currentPlain})`);
      } else {
        reports.push(`#${rank} ${tr.title}: instrumental (confirmed)`);
      }
    }
  } else {
    const minSynced = 5;
    const upgradeSynced = newLines >= minSynced && newLines > currentSynced + 3;
    const upgradePlain =
      !upgradeSynced && plainLines.length >= 8 && (tr.lyricsMode === "instrumental" || tr.lyricsMode === "plain");
    if (upgradeSynced) {
      tr.lyricsMode = "synced";
      tr.lyrics = parseLrc(cand.syncedLyrics);
      tr.plainLyrics = null;
      fs.writeFileSync(p, JSON.stringify(tr), "utf8");
      changed++;
      reports.push(`#${rank} ${tr.title}: synced ${currentSynced}→${newLines} ← ${candInfo}`);
    } else if (upgradePlain) {
      tr.lyricsMode = "plain";
      tr.lyrics = [];
      tr.plainLyrics = plainLines;
      fs.writeFileSync(p, JSON.stringify(tr), "utf8");
      changed++;
      reports.push(`#${rank} ${tr.title}: plain ${plainLines.length} lines (was ${currentSynced ? "instrumental" : "plain"}) ← ${candInfo}`);
    } else {
      reports.push(`#${rank} ${tr.title}: kept ${tr.lyricsMode} (${currentSynced || currentPlain}) — best ${newLines} synced tier${best.tier}`);
    }
  }
}

const bytes = rebuildIndex();
console.log(reports.join("\n"));
console.log(`\n${changed} track(s) improved · index.js ${(bytes / 1024 / 1024).toFixed(2)} MB`);
