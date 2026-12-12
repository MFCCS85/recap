#!/usr/bin/env node
// Ask the capture daemon for screenshots and wait for them.
//
//   node tools/shoot.mjs 18@41 20@30
//   node tools/shoot.mjs wall_default --timeout 150
//
// Prints the daemon's result lines and exits 1 if any capture failed.
// Screenshots land in out/captures/stage_<rank>_t<sec>.png

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const Q_DIR = path.join(ROOT, "out", "q");
fs.mkdirSync(Q_DIR, { recursive: true });

const args = process.argv.slice(2);
const id = `t${process.pid}-${Date.now().toString(36)}`;
const ticket = path.join(Q_DIR, `${id}.txt`);
const done = `${ticket}.done`;

const specs = args.map((a) => a.replace(/^wall$/, "wall").trim()).filter((a) => a && !a.startsWith("--"));
if (!specs.length) {
  console.error("usage: node tools/shoot.mjs <rank@seconds> [...]");
  process.exit(2);
}

fs.writeFileSync(ticket, `${specs.join("\n")}\n`, "utf8");

const DEADLINE = Date.now() + Math.max(150, specs.length * 45) * 1000;
let waited = 0;
while (Date.now() < DEADLINE) {
  if (fs.existsSync(done)) {
    const out = fs.readFileSync(done, "utf8").trim();
    try {
      fs.rmSync(done, { force: true });
    } catch {}
    console.log(out || "(no output)");
    const failed = /FAILED/.test(out);
    if (failed) {
      console.error(
        "\nThe capture daemon may not be running. Start it once with:\n" +
          "  node tools/capture_daemon.mjs\n"
      );
      process.exit(1);
    }
    process.exit(0);
  }
  await new Promise((r) => setTimeout(r, 400));
  waited += 400;
  if (waited % 6000 === 0) console.log(`… still waiting for ${specs.length} capture(s)`);
}

console.error(`timed out waiting for ${path.basename(done)} — is tools/capture_daemon.mjs running?`);
process.exit(1);
