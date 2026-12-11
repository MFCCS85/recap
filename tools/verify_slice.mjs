import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert";
import { execFileSync } from "node:child_process";

const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 18, 20, 22, 25, 29, 36, 56, 61];

for (const rank of RANKS) {
  const pad = String(rank).padStart(3, "0");
  const jsonPath = `data/tracks/${pad}.json`;
  const covPath = `assets/covers/${pad}.jpg`;

  assert(fs.existsSync(jsonPath), `Missing ${jsonPath}`);
  assert(fs.existsSync(covPath), `Missing ${covPath}`);
  assert(fs.statSync(covPath).size > 5120, `${covPath} too small`);

  const tr = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  assert.strictEqual(tr.rank, rank);
  assert(typeof tr.youtubeId === "string" && tr.youtubeId.length >= 6, `Invalid youtubeId on #${rank}`);
  assert(tr.duration > 0, `Invalid duration on #${rank}`);
  assert(tr.bpm >= 60 && tr.bpm <= 220, `Invalid bpm on #${rank}: ${tr.bpm}`);
  assert(Array.isArray(tr.beats) && tr.beats.length > 10, `Missing beats on #${rank}`);
  for (const k of ["rms", "low", "kick", "mid", "high"]) {
    assert(Array.isArray(tr.analysis?.[k]) && tr.analysis[k].length > 100, `Missing analysis.${k} on #${rank}`);
  }
}

const idxCtx = { window: {} };
vm.runInNewContext(fs.readFileSync("data/tracks/index.js", "utf8"), idxCtx);
assert.strictEqual(Object.keys(idxCtx.window.RECAP_TRACKS).length, RANKS.length, `Expected ${RANKS.length} tracks in index.js`);

const anaIdxCtx = { window: {} };
vm.runInNewContext(fs.readFileSync("data/tracks_ana/index.js", "utf8"), anaIdxCtx);
assert.strictEqual(Object.keys(anaIdxCtx.window.RECAP_TRACKS_ANA).length, 8, "Expected 8 Modo Ana enriched tracks");

assert(fs.existsSync("src/lib/three.module.min.js"), "Missing local Three.js bundle");
assert(!fs.existsSync("src/collage.js"), "src/collage.js should be removed");
assert(!fs.existsSync("assets/bands"), "assets/bands should be removed");
assert(!fs.existsSync("assets/collage"), "assets/collage should be removed");
assert(!fs.existsSync("tools/.tmp"), "tools/.tmp was not cleaned up!");

const jsFiles = [
  "tools/serve.mjs",
  "tools/enrich_slice.mjs",
  "tools/capture_stages.mjs",
  "src/engine.js",
  "src/rhythm.js",
  "src/app.js",
  "src/stages/world_kit.js",
  "src/stages/view_power_of_failing.js",
  "src/stages/view_ninatahec.js",
  "src/stages/view_america_mistake.js",
  "src/stages/view_pernadas.js",
  "src/stages/view_bedroque.js",
  "src/stages/view_iceman.js",
  "src/stages/view_moleque.js",
  "src/stages/view_trha.js",
  "src/stages/view_buckley.js",
  "src/stages/view_hotel_ugly.js",
  "src/stages/view_milton.js",
  "src/stages/view_lamp.js",
  "src/stages/view_selvagens.js",
  "src/stages/stage_004.js",
  "src/stages/stage_005.js",
  "src/stages/stage_010.js",
  "src/stages/stage_018.js",
  "src/stages/stage_020.js",
  "src/stages/stage_default.js",
];

for (const f of jsFiles) {
  execFileSync(process.execPath, ["--check", f], { stdio: "inherit" });
}

console.log(
  `SLICE VERIFIED: ${RANKS.length} default + 8 Modo Ana enriched tracks, 13 flagship album worlds + Three.js local, 0 temp audio, ${jsFiles.length} JS modules syntax-checked.`
);
