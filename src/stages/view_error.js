// Last-resort stage: shown only if an album world module fails to import.
// Keeps the stage usable (title, transport, next-track escape hatch) instead of
// freezing on a black frame.
import { injectStyle, makeScope } from "./album_kit.js";

const STYLE_ID = "style-view-error";

export function mount({ world, song, controls }) {
  injectStyle(
    STYLE_ID,
    `
    .err-world { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center;
      justify-content:center; gap:14px; background:#0b0c10; color:#e6e0d2;
      font-family:"Plus Jakarta Sans", system-ui, sans-serif; text-align:center; padding:32px; }
    .err-world h2 { margin:0; font-family:"Fraunces", Georgia, serif; font-size:clamp(22px,3vw,38px); }
    .err-world p { margin:0; max-width:52ch; line-height:1.5; color:#9b9487; font-size:14px; }
    .err-world code { font-family:"JetBrains Mono", monospace; font-size:12px; color:#d4a24c; }
    .err-world .row { display:flex; gap:10px; margin-top:6px; }
    .err-world button { appearance:none; border:1px solid rgba(230,224,210,.28); background:rgba(230,224,210,.06);
      color:#e6e0d2; padding:8px 16px; border-radius:999px; cursor:pointer; font:inherit; font-size:13px; }
    .err-world button:hover { border-color:#d4a24c; color:#d4a24c; }
  `
  );
  const scope = makeScope();
  const root = document.createElement("div");
  root.className = "err-world";
  root.innerHTML = `
    <h2></h2>
    <p>This album world failed to load, so the recap stepped aside instead of leaving you on a black frame.</p>
    <code data-role="path"></code>
    <div class="row">
      <button type="button" data-act="prev">← prev</button>
      <button type="button" data-act="next">next →</button>
      <button type="button" data-act="close">back to wall (esc)</button>
    </div>
  `;
  root.querySelector("h2").textContent = `${song.title} — ${song.artist}`;
  root.querySelector('[data-role="path"]').textContent = `#${String(song.rank).padStart(2, "0")} · ${song.album || "single"}`;
  root.querySelector('[data-act="prev"]').addEventListener("click", () => controls.prev());
  root.querySelector('[data-act="next"]').addEventListener("click", () => controls.next());
  root.querySelector('[data-act="close"]').addEventListener("click", () => controls.close());
  world.appendChild(root);
  scope.add(() => root.remove());

  return {
    resize() {},
    draw() {},
    dispose() {
      scope.dispose();
    },
  };
}
