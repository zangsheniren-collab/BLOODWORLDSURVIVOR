# BLOODWORLD : SURVIVAL v0.40 — Home / Arcade Update Test Report

## Automated static checks

| Check | Result |
|---|---:|
| JavaScript syntax (`*.js`) | PASS — all 15 files |
| HTML IDs | 207 checked, 0 duplicates |
| Local HTML asset references | 19 checked, 0 missing |
| Service Worker precache assets | 53 checked, 0 missing |
| CSS brace balance | 1,013 opening / 1,013 closing |
| ZIP integrity | PASS |
| ZIP root layout | Flat — 0 directory entries |

## Implemented changes checked in source

- Home navigation has four collapsible groups: Settings, Game, Items, Collection.
- Character selection, best record and Start remain visible outside the groups.
- The BGM playlist shortcut opens the sound settings and preview selector.
- HIGH & LOW no longer stakes or pays casino tickets. Local score multipliers are 1.15x for 3/5, 1.35x for 4/5 and 1.65x for 5/5.
- Slot no longer stakes or pays currency. Three independently rotating reels each receive a dedicated STOP button.
- Rare Resonance Fever is set to a 1.5% trigger chance and doubles only the non-transferable score for that run.
- Full data reset includes the new HIGH & LOW and slot best-score keys.
- Service Worker cache key is updated to `bloodworld-survival-v040-home-arcade`.

## Verification limitations

- A full interactive browser session could not be completed in this run; Chromium headless startup timed out in the environment.
- Physical Android testing, frame-rate measurements and sound checks were not available.
- The listed arcade behaviors were checked through source inspection and static validation, not full device playtesting.
