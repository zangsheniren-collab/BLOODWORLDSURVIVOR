# BLOODWORLD : SURVIVAL v0.39

This flat-root package contains the GitHub Pages game build.

## Environment rendering
- The game uses its pixel-art tile terrain renderer; no full-screen background image files are used.
- Regional appearance changes are restrained: moss and small plants in overgrown areas, cracks and rubble in ruined areas, and plates and worn metal details in industrial areas.
- Terrain is cached as a static canvas patch to avoid rebuilding tile details every frame.
- No animated background particles, fog or lighting overlays are present.

## Controls and interface
- The minimap stays removed.
- The enemy target information bar (species/name/distance/threat/intent) stays removed.
- Boss HP display remains available.

## Deployment
Upload all files directly to the repository root. Keep the flat structure; do not place files in subfolders.
