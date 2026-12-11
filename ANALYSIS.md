# Analysis of `a327ex`'s Approach (`/2026-recap` + Logs 1 & 2)

Sources analyzed:
- `https://a327ex.com/logs/youtube-2026-recap-1` (Rounds 0–10)
- `https://a327ex.com/logs/youtube-2026-recap-2` (Rounds 11–19)
- `https://a327ex.com/2026-recap` (live published page)

---

## 1. Process & Control Loop (How He Built It Without Going Off-Track)

`a327ex`'s biggest insight was **how to mix AI automation with human taste** so an agent doesn't spend hours polishing something the owner dislikes at the end.

1. **Stage 0 — Real Input & Platform Audit first**:
   Before designing anything, audit the actual data (`songs.txt`, durations, title lengths, album clusters, missing covers/captions, framing/CSP rules) and spot edge cases early (e.g., 1–73 char titles, CJK, repeated Topic covers, embed-blocked tracks).
2. **4-State Decision Lock Register (`STATUS.md`)**:
   Every design/tech question lives in one of four states: `OPEN`, `EXPLORING`, `DEFAULT` (agent picks a sensible default without pestering the owner with 20 questions), or `LOCKED`.
3. **Cheap-to-Expensive Staged Owner Gates**:
   - **Gate 1 (Concept & Structure)**: Build 5 *working, real-data HTML sketches* (`Sleeve`, `Chart`, `Radio`, `Wall`, `Pages`) rather than static mockups — lets the owner pick spatial structure in ~2 minutes.
   - **Gate 2 (Visual Reference & Taste Rules)**: Lock art direction, typography, palette, and `TASTE.md` rules before scaling out.
   - **Gate 3 (Interactive Vertical Slice)**: Prove the full stage architecture, transitions, audio sync, and lyric modes on the first 5 songs.
   - **Gate 4 (Autonomous Scale-Out + Polish)**: Fan out across remaining songs under strict rules, then run automated verification (`open_time`, `long_run`, `check_zoom`, `check_play_through`) and interactive before/after slider reviews.
4. **Separation of Concerns**:
   - *"You lock, the agent only culls."* Critics and subagents filter broken or weak candidates, never make final taste locks.
   - **Machine Load Cap**: After hitting memory/GPU saturation under 11 parallel workers, he capped concurrency to **max 2 workers** and **1 throttled browser**.

---

## 2. Technical & Creative Architecture of `/2026-recap`

- **Offline Precomputation (Zero Runtime Audio-Analysis Hacks)**:
  Because YouTube IFrame audio can't be read by the Web Audio API, he downloaded audio offline, extracted frequency bands (`low`, `kick`, spectrum frames) and beat grids (`beats.json` with harmonic & tempo-drift fixes), **deleted the audio**, and shipped only lightweight JSON measurements.
- **High-Res Visual Assets & Baked Lyrics**:
  - Replaced blurry 16:9 YouTube Topic thumbnails with 3000px Apple/Deezer covers (`cover_hi.png`) or curated stills (all video tracks converted to stills + custom visuals; no embedded YouTube video shown).
  - Ear-checked and pre-baked synced lyrics + English translations + `{t, text: ""}` instrumental rest gaps (`♪`) into per-song JS modules (`song-NNN.js`).
- **Lazy Loading & Self-Contained Deployment**:
  Initial wall payload stayed ~1.5 MB; per-song data, pictures, and Three.js / WebGL2 shaders load only on demand (`dispose()` frees GPU/memory on exit).
- **The `windows` Wall (WebGL2 + Editorial HTML Overlays)**:
  - Deep obsidian `#050506` cabinet paired with antique gold (`#e4bd6a` / `#f1d58f`) and ivory (`#f6f0e2`), using `Bodoni Moda` (rank numbers), `Shippori Mincho B1` (titles), and `Jost` (metadata/timers).
  - Adaptive column packing across desktop (`8–10` columns) and mobile (density rows), keeping all songs in one non-scrolling viewport sized by rank.
  - **Hover Physics**: Window opens to ~330–440px with spring overshoot, neighbors gently warp outward without reshuffling order, and a gold-bordered plate animates the rank stamp, rising title, and self-drawing replay curve.
  - **Live-Stage Click Zoom**: Clicking a window mounts the real song stage off-screen and CSS-zooms directly out of the tile's bounding box (`~0.5s`), with `0.72s` direct cross-slide between songs.
- **Shared Stage Engine (`makeStage`, `makeBar`, `makeLyrics`, `makeSound`, `makeGL`)**:
  - Dual full-bleed canvases (`bg` + `fx`), clickable title metadata (`.yt-link` with `.en-spell` subtitles), five lyric modes (`line`, `sheet`, `poster`, `roll`, `columns`), and a custom replay-curve scrub bar + steady internal clock nudged to YouTube's player.

---

## 3. Core Taste Rules (`TASTE.md`) Distilled from Both Logs

1. **One unified composition filling the screen** — nearly every rejected page was "cover on the left + floating widget in a flat panel."
2. **Build effects from the picture's own material** — match the texture, palette, and silhouette of the art rather than slapping generic bars/circles on top.
3. **Motion matches mood** — calm tracks stay serene; aggressive tracks drive sharp beat/kick responses. No sideways screen shake.
4. **Keep hover alive without rearranging the wall** — neighbors react subtly, never jump columns.
5. **No meta-commentary** on song pages, and **don't illustrate every lyric line**.

---

## 4. Adapting This to Your Last.fm Top 100 (`ReallyBigTowers`)

### What Transfers Directly
- The gated workflow (`Stage 0` → `Gate 1` structure pick → `Gate 2` art/taste → `Gate 3` 5-song slice → `Gate 4` scale-out).
- Obsidian/gold editorial presentation, rank-weighted spatial hierarchy, hidden YouTube audio + steady clock (or external links if preferred), and custom per-song/per-cluster stages.

### What Is Even Richer in Your Dataset
- **Exact scrobble weights (`56` down to `12`)**: `a327ex` only had YouTube rank order; you have true play counts, letting rank sizes, typography, and charts reflect real listening gravity (e.g., `#1 Gloria` at 56 is 4.7× `#100`).
- **Monthly 2026 listening arc**: Your PDF includes the Jan–Dec scrobble skyline (with an April ~1,350-scrobble spike) that can anchor the header or year-in-review view.
- **Extraordinary album & artist-universe cohesion**:
  - **Damián Ojeda Universe** spans **16 tracks** across 4 aliases (`trhä`, `NINATAHEC`, `Life`, `Sadness`).
  - **Mineral** alone accounts for **11 tracks** (9 from *The Power of Failing*), plus Brand New (2) for 13 90s/00s emo tracks.
  - **Top 6 albums hold 37 of your 100 tracks**, and **11 Brazilian artists** form an 18-track wing alongside `america is a mistake` (7), `My Chemical Romance` (7), `David Kauffman` (5), and `Drake` (5).

### Edge Cases Flagged for Stage 1
- **Extreme title variance**: `teq` / `GJS` (3 chars) vs. `trhä` `#23` and `#60` (94–129+ chars with phonetic/conlang glyphs `∂ ∫ Ω ¶ £ § ë đ`, truncated by Last.fm's PDF).
- **7 missing album tags** (`#24` Yonlu, `#36` Moleque De Rua, `#41` Azumi Takahashi, `#57` Novos Baianos, `#58` Ryan Gosling, `#74` Iris Bilinsky, `#84` Christine Baranski).
- **YouTube IDs, 3000px covers, lyrics, and beat telemetry**: Not yet present in the PDF export — these will be fetched in Stage 1 once you choose your Gate 1 concept and playback mode.
