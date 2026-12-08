# BLOODWORLD : SURVIVAL v0.40 — HOME / ARCADE UPDATE

## Home navigation
- Home screen reorganized into four collapsible groups: Settings / Game / Items / Collection.
- Difficulty moved to Settings; mode, stage select and mini-games to Game; gacha, deck and equipment to Items; ability codex, enemy codex, titles and BGM playlist entry to Collection.
- Character selection, best record and Start remain visible on the home screen.
- BGM playlist entry opens the existing sound settings and preview selector.

## HIGH & LOW
- Removed the casino-ticket stake and exchangeable ticket payout from HIGH & LOW.
- Replaced the former 0.2x / 0.6x / 1.5x ticket returns with non-transferable local record-score multipliers: 3/5 x1.15, 4/5 x1.35, 5/5 x1.65.
- Best score, best correct count and play count are stored locally.

## Slot
- Replaced ticket stakes and exchangeable payouts with a free manual timing challenge.
- Three reels spin rapidly and each has its own STOP button.
- Score: triple 100, any pair 35, no match 10.
- Rare 1.5% Resonance Fever doubles the current run's non-transferable score only.
- Best score is stored locally; play count is tracked per local day.

## Save reset
- Full game data reset now also clears the new HIGH & LOW and slot record keys.

## Verification
- All JavaScript files passed `node --check`.
- HTML parser check: 207 IDs, no duplicates.
- Local HTML asset references: no missing files.
- Service Worker cache references: no missing files.
- ZIP integrity and flat-root layout checked after packaging.
- Full interactive browser and physical Android testing were unavailable in this run.
