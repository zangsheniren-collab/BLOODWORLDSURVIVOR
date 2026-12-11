# BLOODWORLD : SURVIVAL v0.43 — STORY ROAD 01 LEVEL GATES

## Automated static checks

| Check | Result |
|---|---:|
| JavaScript syntax (`*.js`) | 15 files PASS |
| HTML IDs | 233 checked, 0 duplicates |
| Local HTML `src` / `href` / `poster` references | 23 checked, 0 missing |
| Service Worker precache assets | 64 checked, 0 missing |
| CSS `url()` references | 1 checked, 0 missing |
| Story BGM MP3 decoding | 2 / 2 decoded successfully |

## Story level-gate logic checks

A Node.js VM test exercised the story phase transition function with deterministic mocked dependencies:

- Outbreak remains in the regular-monster phase at Lv.14.
- Outbreak transitions to the Maruti gate at Lv.15.
- Ark approach remains in the regular-monster phase at Lv.29.
- Ark approach transitions to the Nitro gate at Lv.30.
- Regular enemy spawning continues below each target level.
- After a target level is reached, the phase is cleared and the scene transition is requested.
- After the final level-up choice, the boss-gate check runs before leftover XP can schedule another level-up.
- The regular `spawnEnemy` function includes a Story Mode guard for active `maruti` and `nitro` phases.

All checks above passed. These are isolated code-level tests; they do not replace a full playthrough in the browser.

## Dedicated music

- `audio-bgm-story-maruti.mp3`: 53.37 seconds; FFmpeg decode PASS.
- `audio-bgm-story-nitro.mp3`: 60.03 seconds; FFmpeg decode PASS.

The tracks are registered in the audio engine and included in the Service Worker precache list. Actual speaker listening and browser autoplay behavior were not evaluated in this run.

## Boss-only rule and presentation

- The Story Mode enemy-spawn function returns without creating regular enemies while Maruti or Nitro is active.
- Maruti's six action IDs and Nitro's eight action IDs remain boss action patterns; their VFX and pre-action warning cues are implemented separately.
- The scene background continues to use Canvas pixel tiles and primitive pixel props. No full-screen raster background image was added.
- BGM changes to the respective dedicated track when the story boss is spawned and returns to the route/result track after the encounter.

## Limitations

- A full interactive Chromium/browser playthrough was not completed in this run.
- Android physical-device testing, frame-rate measurement, and subjective audio listening remain outstanding.
- Story Road 01 still ends after the Ark back entrance is unlocked; later chapters are future content.
