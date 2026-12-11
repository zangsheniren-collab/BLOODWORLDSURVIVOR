# BLOODWORLD : SURVIVAL v0.41 — Home Navigation & Arcade UI

## Home navigation
- Replaced the four expandable home groups with four large navigation cards.
- Settings opens its own settings panel; Game, Items and Collection open a dedicated full-screen category panel.
- The category content is moved between the hidden source bank and the category panel instead of duplicated, preserving unique element IDs and existing event handlers.
- Difficulty selection now lives in Game with the game modes, stage selection and mini-game entry.
- Collection provides a BGM selector and apply button. Settings provides the same selector; both use one saved preference and remain synchronized.
- BGM preference supports AUTO (original area/boss adaptive switching) and the 13 existing BGM tracks.

## Mini-game stake setting
- Added a persistent casino-ticket amount setting to the Arcade District hub, labelled specifically for Daily Roulette.
- The configured amount is used by Daily Roulette and is stored in localStorage. The input shows both the selected amount and current ticket balance.
- The roulette start button is disabled when the selected stake exceeds the available ticket balance.
- Other arcade challenges (including High & Low and Slot) remain score-only and do not consume tickets.

## Slot motion
- Replaced interval-based symbol swapping with requestAnimationFrame-driven vertical reel strips.
- Reels accelerate into a steady spin; each STOP triggers an individual 360–550 ms eased deceleration and snap-to-cell, with a stronger ease-out curve.
- Added braking, stopped-reel flash, near-alignment anticipation, jackpot impact and FEVER lighting effects.
- Slot remains a score-only timing challenge; no tickets or redeemable currency are consumed or awarded.

## Compatibility
- Root-only flat file layout retained for GitHub Pages.
- Existing saved game data and balances are preserved. New preferences use separate localStorage keys.
- Cache version bumped to v0.41 so clients request the updated files.
