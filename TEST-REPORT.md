# BLOODWORLD : SURVIVAL v0.41 — Test report

## Static checks

| Check | Result |
|---|---:|
| JavaScript syntax (`*.js`) | PASS — 15 files |
| HTML IDs | 216 checked, 0 duplicates |
| HTML local asset references | 0 missing |
| Service Worker cache entries | 54 checked, 0 missing |
| CSS brace balance | 1,076 opening / 1,076 closing |
| CSS local `url()` references | 0 missing |
| ZIP integrity | PASS |
| ZIP subdirectories | 0 |

## Feature wiring checks

- Four home navigation cards exist: Settings, Game, Items, Collection.
- Difficulty controls are located inside the Game content source.
- Settings and Collection each contain a BGM selector; both selectors share the same saved preference key and are synchronized.
- BGM options match the preference validator and audio-engine tracks (AUTO is the adaptive sentinel).
- Daily Roulette has one persistent ticket-stake input; it is clamped to 1–999,999 and the spin button checks the current ticket balance.
- High & Low and Slot remain score-only challenges without ticket consumption or currency payout.
- Starting Survival / Endless or a selected Stage closes and restores the home category source before gameplay.
- New BGM and Roulette stake preferences are included in the full data-reset key list.
- Slot reels use `requestAnimationFrame`, accelerate into a steady spin, then individually decelerate over approximately 360–550 ms with an eased snap-to-cell. Stop, near-match and jackpot feedback are wired.

## Verification limits

The static checks above passed. A full interactive Chromium session could not be completed in this environment, so page navigation, touch behavior, audio playback and real-device frame pacing still require a check on the published GitHub Pages site, especially on Android.
