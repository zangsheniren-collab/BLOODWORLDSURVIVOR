# BLOODWORLD : SURVIVAL — Background / UI / Performance update

## Changes
- Replaced the procedural tile terrain with three pre-rendered static background images: garden, ruins, and industrial fringe.
- Removed the animated procedural background scene layer and its runtime bridge.
- Removed the minimap UI and minimap drawing routine. The playable world and camera remain intact.
- Removed the enemy target information bar (name/threat/distance/intent). Boss HP UI remains.
- Reduced canvas pixel ratio caps to 1.0 on narrow/mobile screens and 1.35 on larger screens.
- Removed the per-frame screen vignette canvas.
- Reduced the visual stylesheet to combat-only FX layer and simplified shake effects.
- Updated the offline service-worker cache key and pre-cache list for the new background images.

## Notes
Background files are stored beside `index.html` (no subfolders). All three assets are static WebP images. Combat particles, boss HP, skill effects, and projectile systems remain enabled.
