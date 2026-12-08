# BLOODWORLD : SURVIVAL v0.39 — Pixel terrain update

## Background
- Uses procedural pixel-art terrain instead of large background images.
- Garden, old-town ruins and industrial regions have restrained palette differences.
- Small deterministic variations add moss, grass, flowers, cracks, rubble, metal plates and worn stone seams.
- The terrain is cached in a reusable canvas patch; it is not animated and adds no per-frame background particle work.
- No external background image assets are required.

## UI and performance
- The minimap and minimap renderer remain removed; player movement and camera remain.
- The enemy target information bar, including distance, species/name, threat and intent, remains removed. Boss HP remains.
- Canvas pixel-ratio limits and reduced temporary entity caps remain in place.
- Combat skill effects, bullet patterns, boss UI, sound assets and saved data are retained.

## GitHub Pages deployment
Extract the ZIP and upload every file to the repository root. Do not create subfolders.
