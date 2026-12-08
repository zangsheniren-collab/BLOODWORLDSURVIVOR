# BLOODWORLD : SURVIVAL v0.39

## v0.39 --- Music-first audio update

-   Original background music expanded to **13 tracks**: 3 carried over
    from v0.38 plus 10 new tracks.
-   Adaptive music changes by region, difficulty, boss encounter, boss
    final phase, victory, and defeat.
-   Added a BGM preview selector to the sound console.
-   Reduced the sound-effect library from 38 assets to **11 shared SFX
    assets**.
-   Reduced repeated combat-hit/shot sound frequency and volume so
    combat does not drown out the music.
-   Normal enemies no longer show HP bars or HP numbers. Bosses retain
    their HP display.
-   Existing flat-file project structure is preserved.

## Publish with GitHub Pages

1.  Extract the ZIP.
2.  Select all files inside it.
3.  Upload every file directly to the repository root.
4.  Do not create folders or move the audio files into folders.
5.  Enable GitHub Pages.

All HTML, JavaScript, CSS, images, and MP3 files are in the same
directory.

## Audio

-   `audio-bgm-*.mp3`: 13 background music tracks.
-   `audio-sfx-*.mp3`: 11 shared sound effects.
-   The sound engine is `sound-engine.js`.
-   BGM crossfades between scenes; the first user interaction unlocks
    browser audio playback.

## Background / UI / performance update

- Three static background images are now used for the garden, ruins, and industrial zones.
- The animated procedural background overlay, minimap UI, and enemy target information bar have been removed.
- The world movement and camera are retained; the boss HP panel remains.
- Rendering quality caps and temporary effect limits were tuned downward slightly for smoother mobile play.
