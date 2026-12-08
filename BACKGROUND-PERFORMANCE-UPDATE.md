# BLOODWORLD : SURVIVAL — Pixel terrain / UI / Performance update

## Changes
- Removed the three static WebP background images. The battlefield uses the original pixel-art tile renderer again.
- Rebuilt terrain as a deterministic, cached tile field: small variations in stone seams, moss, grass, flowers, cracks, rubble, metal plates and floor wear.
- Regional transitions are muted and limited to a narrow tile edge; stage progression changes the biome palette without replacing the whole scene with a large image.
- Terrain is rendered into a reusable viewport-sized canvas patch and redrawn as one cached image while the camera remains within that patch.
- No animated background scene layer, drifting particles, fog overlay or background lighting effects are used.
- The minimap and its drawing routine remain removed. The playable world and camera remain intact.
- The enemy target information bar (name/species/distance/threat/intent) remains removed. Boss HP UI remains.
- Existing mobile/desktop canvas pixel-ratio limits and entity caps are retained.

## Notes
All files remain in the repository root (no subfolders). Terrain detail is generated with Canvas pixel shapes rather than external background images. The shared combat effects engine remains separate from the static terrain renderer.
