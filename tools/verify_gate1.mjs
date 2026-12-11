import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert";

const json = JSON.parse(fs.readFileSync("data/songs.json", "utf8"));
assert.strictEqual(json.songs.length, 100);
for (let i = 0; i < 100; i++) {
  assert.strictEqual(json.songs[i].rank, i + 1);
  if (i > 0) assert(json.songs[i - 1].scrobbles >= json.songs[i].scrobbles);
}
assert.strictEqual(json.songs[0].scrobbles, 56);
assert.strictEqual(json.songs[99].scrobbles, 12);

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync("data/songs.js", "utf8"), ctx);
assert.strictEqual(ctx.window.RECAP_DATA.songs.length, 100);

for (const doc of ["audit.md", "ANALYSIS.md", "STATUS.md"]) {
  assert(fs.statSync(doc).size > 200, `${doc} empty`);
}

const sketches = [
  "01-wall.html",
  "02-chart.html",
  "03-sleeves.html",
  "04-constellation.html",
  "05-editorial.html"
];
const idxHtml = fs.readFileSync("sketches/index.html", "utf8");
for (const f of sketches) {
  assert(idxHtml.includes(f), `index.html missing ${f}`);
}

for (const f of ["index.html", ...sketches]) {
  const html = fs.readFileSync(`sketches/${f}`, "utf8");
  assert(html.length > 500, `${f} too small`);
  if (f !== "index.html") {
    assert(html.includes("../data/songs.js"), `${f} missing data/songs.js script`);
  }
  const scripts = [...html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)];
  for (const m of scripts) {
    const code = m[1].trim();
    if (code) new Function(code);
  }
}

console.log("ALL CHECKS PASSED: 100 songs verified, data/songs.js VM-tested, 3 docs + 6 HTML sketches syntax-checked.");
