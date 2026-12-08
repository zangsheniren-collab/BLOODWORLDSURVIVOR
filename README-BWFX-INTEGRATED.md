# BLOODWORLD : SURVIVAL v0.39 — Background / UI / Performance Update

## Updated background files
- `background-garden.webp` — detailed overgrown garden courtyard
- `background-ruins.webp` — ruined gothic city under a blood moon
- `background-industrial.webp` — industrial factory yard, pipes, furnace and machinery

All three images are stored in the repository root beside `index.html`.

## Changes
- Replaced procedural tile terrain with the three static environment images.
- Removed the animated procedural background layer and its script.
- Removed the minimap UI and its rendering routine. The playable world, camera, and movement remain.
- Removed the enemy-target information bar, including distance, species/name, threat, and intent details. The boss HP panel remains.
- Reduced the canvas pixel-ratio cap to reduce rendering load on mobile and desktop.
- Removed the full-screen vignette canvas and lowered the active visual effect entity caps slightly.
- The shared visual engine now sleeps when no particles, flashes, or active renderers are present.
- Existing skill effects, bullet visuals, boss UI, save data, audio assets, and the main game loop are retained.

## GitHub Pages deployment
Extract the ZIP and upload every file to the repository root. Do not create subfolders. Back up the current repository before replacing files.
