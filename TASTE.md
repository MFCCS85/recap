# Taste & Visual Direction (`TASTE.md`)

**Core Rule (Learned from `a327ex` + Round 2 Visual Critic)**:
Every flagship stage is designed **directly out of visual inspection of its high-res album cover** — owning 100% of the viewport (layout, typography, lyric presentation, custom scrubber, shaders/Three.js, and material fidelity) and verified with real `1280×720` headless Chrome screenshots before handover.

---

## Hard-Won Visual Laws

1. **Always Inspect the Real Cover First**: Never guess a cover's vibe from its title (e.g., Drake's *ICEMAN* is pitch-black paparazzi-flash AB rhinestones + white letter beads, zero snow/ice; Mineral's *The Power of Failing* is 65% stark `#FFFFFF` Swiss print + cold cyanotype snow-bench; NINATAHEC's *ninatahec+2* is 90% pure `#FFFFFF` with chunky MS-Paint pixel hearts + silky 6-ray airbrush pink sparkles).
2. **Seamless Ground Continuity**: Match the cover's exact ground (`#FFFFFF` matte paper, `#000000` flash void, etc.) with zero borders and zero drop-shadow boxes. Never fake a flush-bleed edge with a smooth CSS gradient — anchor flush-bleed covers directly to the viewport edge (`left: 0` or `bottom: 0`).
3. **Material Matching**: Never put flat vector circles or sharp sawtooth triangles next to soft-focus 35mm analog photography; never leave Three.js `MeshPhysicalMaterial` without a high-contrast studio `PMREMGenerator` environment map or wrap it in amateur `LineSegments` wireframes.
4. **No CSS Blend-Mode Stacking Traps**: When inverting or recoloring white-ground covers onto dark scenes (like NINATAHEC Act III Cathedral Blue), pre-mask pixels to true alpha transparency on an offscreen canvas (`ctx.drawImage`) instead of relying on CSS `mix-blend-mode` under transformed wrappers.
5. **Typography & Layer Discipline**: Keep particles strictly behind lyric sheets; keep 3D objects in dedicated negative-space zones with zero text collision; vary lyric presentation per album (2-column full lyric sheets, dark-void stacks, vertical columns, etc.); style native range inputs so no stray charcoal track pixels break monochrome pages.
6. **Zero Sideways Screen Shake**: Use damped mechanical spring recoil, flash intensity bursts, smooth Bezier drifts, and beat-locked light ticks.
