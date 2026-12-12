import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert";
import { execFileSync } from "node:child_process";

// ------------------------------------------------------------------ tracks
const songsCtx = { window: {} };
vm.runInNewContext(fs.readFileSync("data/songs.js", "utf8"), songsCtx);
const SONGS = songsCtx.window.RECAP_DATA.songs;

const idxCtx = { window: {} };
vm.runInNewContext(fs.readFileSync("data/tracks/index.js", "utf8"), idxCtx);
const TRACKS = idxCtx.window.RECAP_TRACKS;

assert.strictEqual(SONGS.length, 100, "Expected 100 songs in songs.js");
assert.strictEqual(Object.keys(TRACKS).length, 100, "Expected 100 enriched tracks in data/tracks/index.js");

const gaps = { noYt: [], noAnalysis: [], noLyrics: [] };
for (const song of SONGS) {
  const pad = String(song.rank).padStart(3, "0");
  const jsonPath = `data/tracks/${pad}.json`;
  const covPath = `assets/covers/${pad}.jpg`;
  assert(fs.existsSync(jsonPath), `Missing ${jsonPath}`);
  assert(fs.existsSync(covPath), `Missing ${covPath}`);
  assert(fs.statSync(covPath).size > 5120, `${covPath} too small`);

  const tr = TRACKS[song.rank];
  assert(tr, `Track #${song.rank} missing from index.js`);
  assert.strictEqual(tr.rank, song.rank);
  assert.strictEqual(tr.title, song.title, `Title mismatch on #${song.rank}`);
  assert(tr.duration > 0, `Invalid duration on #${song.rank}`);
  assert(tr.bpm >= 60 && tr.bpm <= 220, `Invalid bpm on #${song.rank}: ${tr.bpm}`);
  assert(["synced", "plain", "instrumental"].includes(tr.lyricsMode), `Bad lyricsMode on #${song.rank}`);
  assert(tr.cover === `assets/covers/${pad}.jpg`, `Bad cover path on #${song.rank}`);
  if (tr.analysis) {
    for (const k of ["rms", "low", "kick", "mid", "high"]) {
      assert(Array.isArray(tr.analysis[k]) && tr.analysis[k].length > 100, `Missing analysis.${k} on #${song.rank}`);
    }
    assert(Array.isArray(tr.beats) && tr.beats.length > 4, `Missing beats on #${song.rank}`);
  } else {
    gaps.noAnalysis.push(song.rank);
  }
  if (!tr.youtubeId) gaps.noYt.push(song.rank);
  if (tr.lyricsMode === "instrumental") gaps.noLyrics.push(song.rank);
}

// ------------------------------------------------------------------ worlds
const anaIdxCtx = { window: {} };
vm.runInNewContext(fs.readFileSync("data/tracks_ana/index.js", "utf8"), anaIdxCtx);
assert.strictEqual(Object.keys(anaIdxCtx.window.RECAP_TRACKS_ANA).length, 8, "Expected 8 Modo Ana enriched tracks");

const regCtx = { window: {} };
const regSrc = fs
  .readFileSync("src/stages/world_registry.js", "utf8")
  .replace("export const ALBUM_WORLDS", "window.ALBUM_WORLDS");
vm.runInNewContext(regSrc, regCtx);
const REGISTRY = regCtx.window.ALBUM_WORLDS;

const mappedRanks = Object.keys(REGISTRY).map(Number).sort((a, b) => a - b);
const songRanks = SONGS.map((s) => s.rank).sort((a, b) => a - b);
assert.deepStrictEqual(mappedRanks, songRanks, "world_registry.js must map every Top-100 rank");

const worldFiles = [...new Set(Object.values(REGISTRY))].map((p) => p.replace("./", "src/"));
for (const f of worldFiles) {
  assert(fs.existsSync(f), `Missing world module ${f}`);
  const src = fs.readFileSync(f, "utf8");
  assert(/export function mount\s*\(/.test(src), `${f} must export mount()`);
  assert(/dispose\s*\(/.test(src), `${f} must return a dispose()`);
}

assert(fs.existsSync("src/lib/three.module.min.js"), "Missing local Three.js bundle");
assert(!fs.existsSync("src/collage.js"), "src/collage.js should be removed");
for (const junk of ["tools/.tmp", "tools/.tmp-enrich"]) {
  assert(!fs.existsSync(junk), `${junk} was not cleaned up!`);
}

// ------------------------------------------------------------------ syntax
const jsFiles = [
  "tools/serve.mjs",
  "tools/enrich_slice.mjs",
  "tools/enrich_rest.mjs",
  "tools/capture_stages.mjs",
  "tools/capture_daemon.mjs",
  "tools/shoot.mjs",
  "tools/verify_slice.mjs",
  "tools/lib/telemetry.mjs",
  "src/engine.js",
  "src/rhythm.js",
  "src/app.js",
  "src/stages/world_kit.js",
  "src/stages/album_kit.js",
  "src/stages/world_registry.js",
  ...worldFiles,
  ...fs
    .readdirSync("src/stages")
    .filter((f) => /^(stage_|view_)/.test(f) && f.endsWith(".js"))
    .map((f) => `src/stages/${f}`),
];
for (const f of [...new Set(jsFiles)]) {
  execFileSync(process.execPath, ["--check", f], { stdio: "inherit" });
}

console.log(
  `SLICE VERIFIED: ${SONGS.length} enriched default tracks (+${Object.keys(anaIdxCtx.window.RECAP_TRACKS_ANA).length} Modo Ana), ` +
    `${worldFiles.length} album worlds covering all 100 ranks, ${jsFiles.length} JS modules syntax-checked.`
);
if (gaps.noAnalysis.length) console.log(`  ⚠ no audio telemetry: ${gaps.noAnalysis.join(",")}`);
if (gaps.noYt.length) console.log(`  ⚠ no YouTube id (visual clock only): ${gaps.noYt.join(",")}`);
if (gaps.noLyrics.length) console.log(`  · instrumental/conlang tracks: ${gaps.noLyrics.length}`);
