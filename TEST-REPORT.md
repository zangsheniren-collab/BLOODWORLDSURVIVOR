# BLOODWORLD : SURVIVAL v0.39 --- Test report

## Automated checks

  -----------------------------------------------------------------------
  Check                                                            Result
  ------------------------------ ----------------------------------------
  JavaScript syntax (`game.js`,                                      PASS
  `sound-engine.js`,             
  `save-manager.js`,             
  `service-worker.js`, and       
  `data-*.js`)                   

  HTML IDs                                      214 checked, 0 duplicates

  Local HTML asset references                                   0 missing

  CSS brace balance                             991 opening / 991 closing

  Background music files                                               13

  Shared SFX files                                                     11

  Audio assets listed by Service                            24, 0 missing
  Worker                         

  MP3 decoding                          All 24 files decoded successfully

  Mock Web Audio engine preload                              24/24 loaded

  Mock BGM playback routing                      All 13 BGM keys accepted

  Normal-enemy HP UI references                                         0

  Boss HP UI references                                          Retained

  ZIP integrity                                                      PASS

  ZIP directory entries                                                 0
  -----------------------------------------------------------------------

## Implemented behavior checked

-   Region music: garden, ruins, and industrial zone.
-   Boss music and low-HP final-phase music.
-   Nightmare-specific music.
-   Victory and defeat result music.
-   Mini-game music and menu ambience retained.
-   BGM preview selector added to the sound console.
-   Old default mixer settings are migrated to a music-forward mix (SFX
    42%, BGM 55%); user-customized values are preserved.
-   Repeated combat shot/hit SE are throttled and quieter.
-   Normal enemies have no HP bar above their sprites and no HP amount
    in the target HUD or normal-enemy codex stats.
-   Bosses retain their dedicated HP bar and numeric HP.

## Verification limitation

The Web Audio routing and file decoding were tested with a mocked
AudioContext in Node.js. A full interactive browser session and
listening evaluation on a physical Android speaker were not available in
this run, so final subjective audio balance should be checked on the
published site/device.
