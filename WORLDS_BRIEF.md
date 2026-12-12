# Album Worlds — Authoring Brief

You are building **one album world** for a personal 2026 music-recap site. A world is a
full-screen, audio-reactive, mouse-interactive lyric stage that replaces the default
visualizer for every track of one album. There are ~45 of them; **every single one must
look like a different hand made it.** Variation is the product.

## Read these first (in this order)

1. `TASTE.md` — the hard-won visual laws. They are non-negotiable.
2. `src/stages/album_kit.js` — the shared, *optional* helper kit (pointer, canvas fit,
   three.js scaffold, studio env, lyric engines, transport variants, ink/grain helpers).
3. `src/stages/view_cultura.js` — reference world A (3D toon "cabinet of curiosities",
   sequential 3D models, shelf interaction).
4. `src/stages/view_black_parade.js` — reference world B (2D paper-cutout diorama, no 3D).
5. `src/stages/view_iceman.js` — reference for a heavier three.js studio scene
   (PMREM env, physical materials).
6. `src/stages/world_kit.js` — transport wiring used by the kit.

## The contract

Create **exactly one** new file at the path you are given. Do not edit any other file
(not `app.js`, not `album_kit.js`, not other worlds). Export:

```js
export function mount({ world, track, song, controls, coverImg, w, h, dpr }) {
  // build DOM inside `world`, return the handle below
  return {
    onClockStatus(label, isYt) {},   // optional
    resize(nw, nh, ndpr) {},         // required
    draw(dt, t, snd, dur) {},        // required — the single frame driver
    dispose() {},                    // required — remove DOM, stop three.js, drop listeners
  };
}
```

- `snd` = `{ rms, low, mid, high, kick, rawKick, beatPhase, beatPulse, beatIndex, bpm }`
  (smoothed, 0..1 bands). `t` = current time in seconds, `dur` = track duration.
- `controls` = `{ close, prev, next, togglePlay, isPlaying, seek(sec), setVolume, getVolume,
  toggleClockSource, isYouTube, duration, ytUrl(track, song) }` — always call through it.
- `track` carries `{ title, artist, album, lyricsMode, lyrics[{t,text}], plainLyrics[],
  bpm, beats[], duration, analysis:{fps,rms,low,kick,mid,high}, heatmap[], scrobbles, rank }`.
  `lyricsMode` may be `"synced"`, `"plain"`, or `"instrumental"` (conlang/ambient) — handle all three.
- The same world serves **every rank of that album** (you'll be given the list). Read
  `song.title`, `song.rank`, `song.scrobbles` and `track` at mount time; nothing may be
  hard-coded per track except structural choices.

## Non-negotiables

1. **Inspect the real cover with `read_image` before you design.** Own its palette, colour
   temperature, paper/print texture, typographic voice. Never guess from the title.
2. **First frame must be complete.** Screenshots seek to an arbitrary timestamp with the
   clock paused; the very first `draw()` must already show the finished composition at
   full scale. No entrance animation gated on elapsed time (see how `view_cultura.js`
   handles `instant` specimens). Ambient motion may build after the first frame.
3. **Zero text/object collisions.** Type lives in its own negative space. Particles and
   3D/diagram elements stay behind or clear of lyrics.
4. **No sideways screen shake**, no unrequested zoom pops, no layout thrash.
5. **Depth must be real.** If you use 3D: `MeshPhysicalMaterial` gets a `PMREMGenerator`
   studio env (`kit.addStudioEnv([...])`); no naked `LineSegments` wireframe cosplay. If
   you stay 2D: build depth with true parallax layers, occlusion, shadow and grain — not
   with drop-shadow boxes stacked in a grid.
6. **Mouse interactivity is required** in a way that is discoverable and never breaks the
   composition. Pick something physical: drag to orbit/slide, hover to lean/lift/ignite,
   click to stamp/spark/stomp, wheel to zoom depth. Always restore state on `pointerleave`.
7. **No new dependencies.** Local `three.module.min.js` and the Google fonts already
   loaded in `index.html` (Bebas Neue, Bodoni Moda, Bricolage Grotesque, Caveat, Cinzel
   Decorative, Cormorant Garamond, Fraunces, IM Fell English, Instrument Serif, JetBrains
   Mono, Oswald, Plus Jakarta Sans, Shippori Mincho B1, Space Grotesk, Special Elite, Syne,
   UnifrakturMaguntia, Anton, Baloo 2) are all you get.
8. **Screenshot budget**: 60 fps on a 1280×720 canvas + one WebGL canvas is the ceiling.
   Cache gradients/patterns, avoid per-frame `createPattern` of large images, keep draw
   calls in the low hundreds, use `InstancedMesh` or sprites above ~200 objects.
9. **Zero console errors.** The stage loop catches and logs `Stage frame error` — if your
   world throws, it silently freezes. Guard optional data (`track.analysis` may be null).
10. **No meta-commentary.** Don't write "a lyric video by…"; don't illustrate every line.

## Typography & text flow (the whole point of this exercise)

Every world gets a *different* answer to "where do the words live and how do they move?".
Yours is specified in your assignment. Use `mountLyrics()` from the kit or write bespoke
DOM/canvas type — but the flow must be genuinely different from the neighbouring worlds
(sheet columns, bottom ticker, vertical columns, poster cards, karaoke fill, scattered
stamps, typed captions, painted-on shapes…). Keep a clickable way to seek (line click or
`controls.seek`).

## Shape of the code (aim 350–750 lines, dense but readable)

```
// header comment: album, ranks, concept, palette, interaction
imports (album_kit helpers, rhythm helpers, ../lib/three.module.min.js only if 3D)
STYLE injection via injectStyle("style-view-<slug>", `...`)
export function mount(...) {
  scope = makeScope()
  DOM shell (canvas layers + type + dock via mountTransport)
  state + layout computation
  interactions (makePointer / makeOrbitCam / makePicker)
  draw(dt, t, snd, dur)  // 1. audio → 2. background → 3. main object → 4. type → 5. dock
  return { resize, draw, dispose, onClockStatus }
}
```

## QA protocol (mandatory, iterate until it is genuinely good)

Headless Chrome runs as a **daemon**; never launch browsers yourself.

```powershell
node tools/shoot.mjs <rank>@<seconds> <rank>@<seconds>     # ~20 s per shot
```
Then `read_image` the PNGs in `out/captures/` (named `stage_<rank>_t<sec>.png`).

- Capture **at least 3 timestamps per world**: intro (before the first lyric), mid-song,
  and a dense lyric moment. Prefer moments where the lyric index changes.
- Inspect at full size. Ask: is the type beautiful and legible? Is the composition
  balanced? Is there real depth? Does the palette match the cover? Is anything colliding,
  clipped, empty or blurry-generic?
- If the daemon isn't running, tell the orchestrator (report it) — do **not** try to start
  Chrome, `tools/capture_stages.mjs`, or a server.
- Iterate at least twice: capture → fix → capture. Aim for a shot you would ship.
- Also run `node --check <yourfile>` before every capture.

## Report back (short!)

```
WORLD <file>
ranks: <list>
shots: out/captures/... (3 bullets on what each proves)
interaction: <one line>
notes: <anything the orchestrator must wire or know>
```
