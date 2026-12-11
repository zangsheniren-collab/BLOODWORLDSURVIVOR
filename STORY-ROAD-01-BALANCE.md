# BLOODWORLD : SURVIVAL v0.44 — STORY ROAD 01 balance update

## Progression gates
- First road / outbreak phase: Maruti encounter starts at **Lv.20** (previously Lv.15).
- Ark approach phase: Nitro encounter starts at **Lv.40** (previously Lv.30).
- Milestone gate is checked after the level-up choices are completed.

## Road enemies
- Active regular-enemy cap: 14 on the first route, 16 on the Ark approach (previous cap: 8).
- Spawn interval: 0.52 s on the first route, 0.44 s on the Ark approach.
- Story-specific enemy stat scaling begins below the standard enemy baseline and gradually increases with player level:
  - HP multiplier: 0.45 at Lv.1, +0.0135 per level (0.7065 at Lv.20; 0.9765 at Lv.40).
  - Damage multiplier: 0.50 at Lv.1, +0.0088 per level (0.6672 at Lv.20; 0.8432 at Lv.40).
  - Speed multiplier: 0.82 at Lv.1, +0.0035 per level (0.8865 at Lv.20; 0.9565 at Lv.40).
  - XP multiplier: 1.00 at Lv.1, +0.045 per level (1.855 at Lv.20; 2.755 at Lv.40).
- Story-route enemies no longer gain additional strength merely because the session timer elapsed; their growth is driven by player level.
- Normal enemy types continue to unlock by their existing `unlockLevel`. Stage-exclusive families are introduced in five-level bands (stage 1 at Lv.1, stage 2 at Lv.6, through stage 8 at Lv.36), so the roster broadens with progression rather than exposing every late-game monster at the start.

## Story boss HP
Base HP at Normal difficulty (before difficulty modifiers):
- Maruti: **5,700 HP** (approximately 10x the former 570 HP baseline).
- Nitro: **11,400 HP** (2x Maruti's new base HP).

Boss-only battles continue to contain no regular enemy units. Existing dedicated boss music and scene transitions are retained.

## Notes
- No full-screen background images were added; story environments continue to use cached pixel-art terrain rendering.
- Boss HP remains subject to the selected difficulty's `bossHp` multiplier.
