# BLOODWORLD : SURVIVAL v0.44 — STORY ROAD 01 BALANCE

## Automated static checks

| Check | Result |
|---|---:|
| JavaScript syntax | 15 files PASS |
| HTML IDs | 233 checked, 0 duplicates |
| Local HTML asset references | 19 checked, 0 missing |
| Service Worker precache assets | 65 checked, 0 missing |
| CSS `url()` references | 1 checked, 0 missing |
| Dedicated story BGM MP3 decoding | 2 / 2 PASS |
| ZIP integrity | PASS |
| ZIP directory entries | 0 |

## Story progression and balance logic

Source-level Node.js tests exercised the current `tickStoryFlow`, `getEnemyScaling`, and `getUnlockedEnemyTypes` functions with deterministic mock state:

- Lv.19 remains in the outbreak phase; Lv.20 enters the Maruti transition.
- Lv.39 remains on the Ark approach; Lv.40 enters the Nitro transition.
- First route maintains up to 14 active regular enemies.
- Ark approach maintains up to 16 active regular enemies.
- Story enemy HP / damage / speed multipliers increase monotonically from Lv.1 through Lv.40 while remaining below the standard base multiplier through Lv.40.
- Stage-exclusive enemy families unlock by level in five-level bands from Lv.1 to Lv.36.
- Maruti base HP is 5,700 (10x the former 570 baseline).
- Nitro base HP is 11,400 (2x Maruti).
- The regular-enemy spawn guard remains active while either story boss is fighting.

All source-level checks passed.

## Implemented tuning values

| Parameter | Outbreak route | Ark approach |
|---|---:|---:|
| Boss level gate | Lv.20 | Lv.40 |
| Regular-enemy live cap | 14 | 16 |
| Spawn interval | 0.52 s | 0.44 s |

Story enemy stat multipliers:

| Level | HP | Damage | Speed | XP |
|---:|---:|---:|---:|---:|
| 1 | 0.4500x | 0.5000x | 0.8200x | 1.000x |
| 20 | 0.7065x | 0.6672x | 0.8865x | 1.855x |
| 40 | 0.9765x | 0.8432x | 0.9565x | 2.755x |

Elapsed-time-only enemy stat pressure is disabled in Story Mode; strength is based on player level instead. Existing difficulty multipliers still apply.

## Verification limitations

A full Chromium browser run could not be completed because navigation to the local test page was blocked by the execution environment's browser policy. Android physical-device testing, frame-rate measurement, speaker listening, and full manual playthrough are not claimed.
