# BLOODWORLD : SURVIVAL v0.45 — Story Boss Power-Up Test Report

## Automated static checks

| Check | Result |
|---|---:|
| JavaScript syntax (`node --check`) | All JS files PASS |
| HTML IDs | 233 checked, 0 duplicates |
| Local HTML asset references | 19 checked, 0 missing |
| Service Worker precache assets | 67 checked, 0 missing |
| CSS `url()` references | 1 checked, 0 missing |
| CSS brace balance | PASS |
| ZIP integrity | PASS |
| ZIP directory entries | 0 |

## Story boss tuning checks

- Maruti base HP: 11,400 × current difficulty HP modifier × existing level scale.
- Nitro base HP: 45,600 × current difficulty HP modifier × existing level scale.
- Nitro / Maruti base HP ratio at the same difficulty and gate level: 4:1.
- Maruti base attack damage: 9.5 × current difficulty boss-damage modifier × 4.
- Nitro base attack damage: 11 × current difficulty boss-damage modifier × 4.
- Boss projectile and hazard damage preserve the 4x multiplier by using a story-boss-specific safety cap (200 rather than the ordinary 50 cap); contact, projectile, and hazard collision paths use the same story-boss cap.
- Existing Lv.20 Maruti and Lv.40 Nitro level gates remain in place.
- Existing no-add guard remains active during Story Mode boss encounters.
- Attack effects are stronger presentation only; no extra damage sources or enemy units were added by visual effects.

## Visual changes checked in source

- Maruti: compressed-shot charge, ghost-step afterimages, Line Drive slash/beam, radial burst, clone echoes, and Adversity shockwave.
- Nitro: Spring Field target links, Stun Rush impact, support-laser beams, smoke-step transition, aerosol cloud, hoverjet trails, malfunction sparks, and repair pulse.
- Shared boss attack telegraphs use larger sigils/rings and stronger impact cues.

## Verification limitation

The automated Chromium headless page did not complete in this execution environment and timed out. Therefore no claim is made for a browser playthrough, Android-device performance, or physical-speaker listening test. JavaScript syntax, configuration values, local asset references, Service Worker references, CSS structure, and ZIP integrity were checked separately.
