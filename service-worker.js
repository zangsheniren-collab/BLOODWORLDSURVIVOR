/* BLOODWORLD : SURVIVAL v0.45 — story boss power-up */
const CACHE_NAME = "bloodworld-survival-v045-story-boss-power-up";
const APP_ASSETS = [
  "./bw-bullet-patterns.js",
  "./bw-skill-effects.js",
  "./bw-visual-engine.js",
  "./bw-visuals.css",

  "./.nojekyll",
  "./AUDIO-ASSETS.md",
  "./README.md",
  "./HOME-ARCADE-UPDATE.md",
  "./HOME-NAVIGATION-UPDATE.md",
  "./STORY-ROAD-01.md",
  "./STORY-ROAD-01-LEVEL-GATES.md",
  "./STORY-ROAD-01-BALANCE.md",
  "./STORY-ROAD-01-BOSS-POWER-UP.md",
  "./audio-bgm-arcade-night.mp3",
  "./audio-bgm-battle-drive.mp3",
  "./audio-bgm-boss-awakening.mp3",
  "./audio-bgm-boss-last-stand.mp3",
  "./audio-bgm-defeat-elegy.mp3",
  "./audio-bgm-endless-nightmare.mp3",
  "./audio-bgm-garden-whispers.mp3",
  "./audio-bgm-industrial-pulse.mp3",
  "./audio-bgm-menu-ambience.mp3",
  "./audio-bgm-ruined-city.mp3",
  "./audio-bgm-sanctuary-memory.mp3",
  "./audio-bgm-story-maruti.mp3",
  "./audio-bgm-story-nitro.mp3",
  "./audio-bgm-victory-afterglow.mp3",
  "./audio-bgm-world-theme.mp3",
  "./audio-sfx-boss-victory.mp3",
  "./audio-sfx-combat-hit.mp3",
  "./audio-sfx-combat-shot.mp3",
  "./audio-sfx-enemy-down.mp3",
  "./audio-sfx-item-pickup.mp3",
  "./audio-sfx-level-up.mp3",
  "./audio-sfx-player-damage.mp3",
  "./audio-sfx-slot-jackpot.mp3",
  "./audio-sfx-slot-reel-stop.mp3",
  "./audio-sfx-ui-confirm.mp3",
  "./audio-sfx-wave-start.mp3",
  "./TEST-REPORT.md",
  "./data-abilities.js",
  "./data-bosses.js",
  "./data-characters.js",
  "./data-commands.js",
  "./data-enemies.js",
  "./data-fusions.js",
  "./data-gacha.js",
  "./data-world.js",
  "./equipment-sprites.png",
  "./favicon-192.png",
  "./favicon-512.png",
  "./favicon.svg",
  "./game.js",
  "./index.html",
  "./manifest.webmanifest",
  "./save-manager.js",
  "./sound-engine.js",
  "./styles.css",
  "./story-maruti-portrait.png",
  "./story-maruti-hurt.png",
  "./story-maruti-sprite.png",
  "./story-nitro-portrait.png",
  "./story-nitro-concerned.png",
  "./story-nitro-sprite.png",
  "./summon-evolved-sprites.png",
  "./summon-sprites.png"
];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const absoluteAssets = APP_ASSETS.map(asset => new URL(asset, self.registration.scope).href);
    await cache.addAll(absoluteAssets);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("bloodworld-survival-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const scopePath = new URL(self.registration.scope).pathname;
  if (url.origin !== self.location.origin || !url.pathname.startsWith(scopePath)) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) (await caches.open(CACHE_NAME)).put("./index.html", response.clone());
        return response;
      } catch (_) {
        return (await caches.match(new URL("index.html", self.registration.scope).href)) || Response.error();
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
      return response;
    } catch (_) {
      return Response.error();
    }
  })());
});
