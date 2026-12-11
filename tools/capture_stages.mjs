#!/usr/bin/env node
// Headless Chrome screenshot harness (inspired by a327ex's check_slice.mjs)
// Captures real 1280x720 screenshots of bespoke stages at chosen timestamps.
// Usage: node tools/capture_stages.mjs 1@95 3@20 3@120 3@210 11@80

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "out", "captures");
fs.mkdirSync(OUT_DIR, { recursive: true });

const BROWSERS = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];

const browser = BROWSERS.find((p) => fs.existsSync(p));
if (!browser) {
  console.error("No Chrome or Edge executable found.");
  process.exit(1);
}

const specs = process.argv.slice(2);
if (!specs.length) {
  console.error("Provide specs like: node tools/capture_stages.mjs 1@95 3@20 3@210 11@80");
  process.exit(1);
}

// Start local server
const srv = spawn(process.execPath, [path.join(ROOT, "tools", "serve.mjs")], {
  cwd: ROOT,
  stdio: "ignore",
  windowsHide: true,
});

await new Promise((r) => setTimeout(r, 900));

const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), "recap-cap-"));

try {
  for (const spec of specs) {
    let mode = "default";
    let body = spec;
    if (spec.startsWith("ana:")) {
      mode = "ana";
      body = spec.slice(4);
    }

    let outFile;
    let url;
    if (body === "wall") {
      outFile = path.join(OUT_DIR, mode === "ana" ? "wall_ana.png" : "wall_default.png");
      url = mode === "ana" ? "http://127.0.0.1:4173/?mode=ana" : "http://127.0.0.1:4173/";
    } else {
      const [mainPart, ...extraParts] = body.split("&");
      const [rankStr, timeStr = "45"] = mainPart.split("@");
      const rank = Number(rankStr);
      const t = Number(timeStr);
      const extraQuery = extraParts.length ? `&${extraParts.join("&")}` : "";
      const extraTag = extraParts.length ? `_${extraParts.join("_").replace(/[^a-zA-Z0-9_-]/g, "")}` : "";
      const prefix = mode === "ana" ? "ana_stage_" : "stage_";
      outFile = path.join(OUT_DIR, `${prefix}${String(rank).padStart(3, "0")}_t${Math.round(t)}${extraTag}.png`);
      url = `http://127.0.0.1:4173/?${mode === "ana" ? "mode=ana&" : ""}stage=${rank}&t=${t}&demo=1&paused=1${extraQuery}`;
    }

    const res = spawnSync(
      browser,
      [
        "--headless=new",
        `--user-data-dir=${tmpProfile}`,
        "--disable-extensions",
        "--no-first-run",
        "--disable-gpu-sandbox",
        "--enable-webgl",
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--window-size=1280,720",
        "--virtual-time-budget=3200",
        "--hide-scrollbars",
        `--screenshot=${outFile}`,
        url,
      ],
      { encoding: "utf8", timeout: 30000 }
    );

    if (fs.existsSync(outFile) && fs.statSync(outFile).size > 5000) {
      console.log(`CAPTURED: ${path.relative(ROOT, outFile)} (${(fs.statSync(outFile).size / 1024).toFixed(1)} KB)`);
    } else {
      console.error(`FAILED ${spec}:`, res.stderr?.slice(0, 300) || res.status);
    }
  }
} finally {
  srv.kill();
  try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
}
