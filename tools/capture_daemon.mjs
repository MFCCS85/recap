#!/usr/bin/env node
// Long-lived screenshot worker. Headless Chrome needs OS IPC that the agent's
// file sandbox denies, so this daemon is started once (with wider permissions)
// and everyone else just drops tickets in out/q/.
//
//   node tools/capture_daemon.mjs
//
// Ticket protocol (any file matching out/q/*.txt):
//   one spec per line:  "18@41" | "ana:1@30" | "wall"
//   optional flags:     "18@41 --wait 1200"  (extra settle time, ms)
// The daemon writes out/q/<ticket>.done with one result line per spec and
// deletes the ticket. Create out/q/STOP to shut it down.
//
// Specs map to:  http://127.0.0.1:4173/?stage=18&t=41&demo=1&paused=1

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "out", "captures");
const Q_DIR = path.join(ROOT, "out", "q");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(Q_DIR, { recursive: true });

const BROWSERS = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];
const browser = BROWSERS.find((p) => fs.existsSync(p));
if (!browser) {
  console.error("No Chrome/Edge executable found.");
  process.exit(1);
}

let server = null;
function startServer() {
  if (server && server.exitCode === null) return;
  server = spawn(process.execPath, [path.join(ROOT, "tools", "serve.mjs")], {
    cwd: ROOT,
    stdio: "ignore",
    windowsHide: true,
  });
}
startServer();
await new Promise((r) => setTimeout(r, 1200));

function chromeUrl(spec) {
  let body = spec.trim();
  let mode = "default";
  if (body.startsWith("ana:")) {
    mode = "ana";
    body = body.slice(4);
  }
  if (body === "wall") {
    return {
      url: mode === "ana" ? "http://127.0.0.1:4173/?mode=ana" : "http://127.0.0.1:4173/",
      file: mode === "ana" ? "wall_ana.png" : "wall_default.png",
    };
  }
  const [main] = body.split("&");
  const [rankStr, timeStr = "45"] = main.split("@");
  const rank = Number(rankStr);
  const t = Number(timeStr);
  const prefix = mode === "ana" ? "ana_stage_" : "stage_";
  return {
    url: `http://127.0.0.1:4173/?${mode === "ana" ? "mode=ana&" : ""}stage=${rank}&t=${t}&demo=1&paused=1`,
    file: `${prefix}${String(rank).padStart(3, "0")}_t${Math.round(t)}.png`,
  };
}

function capture(spec, waitMs, tag) {
  const { url, file } = chromeUrl(spec);
  const outFile = path.join(OUT_DIR, file);
  try {
    fs.rmSync(outFile, { force: true });
  } catch {}
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "recap-cap-"));
  const args = [
    "--headless=new",
    `--user-data-dir=${prof}`,
    "--disable-extensions",
    "--no-first-run",
    "--disable-gpu-sandbox",
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--window-size=1280,720",
    `--virtual-time-budget=${Math.max(3200, waitMs)}`,
    "--hide-scrollbars",
    `--screenshot=${outFile}`,
    url,
  ];
  const res = spawnSync(browser, args, { stdio: "ignore", timeout: 45000 });
  try {
    fs.rmSync(prof, { recursive: true, force: true });
  } catch {}
  if (fs.existsSync(outFile) && fs.statSync(outFile).size > 4000) {
    const kb = (fs.statSync(outFile).size / 1024).toFixed(1);
    return `CAPTURED: out/captures/${file} (${kb} KB) [${spec}]`;
  }
  return `FAILED [${spec}] exit=${res.status} url=${url}`;
}

console.log("capture daemon ready (watching out/q/*.txt)");
let idleLogged = false;
for (;;) {
  if (fs.existsSync(path.join(Q_DIR, "STOP"))) {
    console.log("STOP requested");
    break;
  }
  let tickets = [];
  try {
    tickets = fs.readdirSync(Q_DIR).filter((f) => f.endsWith(".txt")).sort();
  } catch {}
  if (!tickets.length) {
    if (!idleLogged) {
      console.log("idle…");
      idleLogged = true;
    }
    startServer();
    await new Promise((r) => setTimeout(r, 500));
    continue;
  }
  idleLogged = false;
  for (const ticket of tickets) {
    const ticketPath = path.join(Q_DIR, ticket);
    let raw = "";
    try {
      raw = fs.readFileSync(ticketPath, "utf8");
    } catch {
      continue;
    }
    const lines = raw.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    const results = [];
    for (const line of lines) {
      const waitMatch = line.match(/--wait\s+(\d+)/);
      const spec = line.replace(/--wait\s+\d+/, "").trim();
      if (!spec) continue;
      const started = Date.now();
      const res = capture(spec, waitMatch ? Number(waitMatch[1]) : 3400, ticket);
      results.push(res);
      console.log(`  ${res} (${Date.now() - started} ms)`);
    }
    try {
      fs.writeFileSync(`${ticketPath}.done`, `${results.join("\n")}\n`, "utf8");
    } catch {}
    try {
      fs.rmSync(ticketPath, { force: true });
    } catch {}
    startServer();
  }
  await new Promise((r) => setTimeout(r, 250));
}

try {
  server?.kill();
} catch {}
process.exit(0);
