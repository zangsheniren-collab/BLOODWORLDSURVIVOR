/* BLOODWORLD : SURVIVAL v0.38 — flat-root offline cache */
const CACHE_NAME = "bloodworld-survival-v038";
const APP_ASSETS = [
  "./.nojekyll",
  "./AUDIO-ASSETS.md",
  "./README.md",
  "./TEST-REPORT.md",
  "./audio-bgm-arcade-night.mp3",
  "./audio-bgm-battle-drive.mp3",
  "./audio-bgm-menu-ambience.mp3",
  "./audio-sfx-arcade-early.mp3",
  "./audio-sfx-arcade-hit.mp3",
  "./audio-sfx-arcade-target.mp3",
  "./audio-sfx-arcade-victory.mp3",
  "./audio-sfx-boss-victory.mp3",
  "./audio-sfx-card-flip.mp3",
  "./audio-sfx-combat-hit.mp3",
  "./audio-sfx-combat-shot.mp3",
  "./audio-sfx-combo.mp3",
  "./audio-sfx-enemy-down.mp3",
  "./audio-sfx-game-start.mp3",
  "./audio-sfx-highlow-correct.mp3",
  "./audio-sfx-highlow-wrong.mp3",
  "./audio-sfx-item-pickup.mp3",
  "./audio-sfx-level-up.mp3",
  "./audio-sfx-memory-match.mp3",
  "./audio-sfx-memory-miss.mp3",
  "./audio-sfx-player-damage.mp3",
  "./audio-sfx-roulette-spin.mp3",
  "./audio-sfx-roulette-stop.mp3",
  "./audio-sfx-roulette-tick.mp3",
  "./audio-sfx-skill-leaf.mp3",
  "./audio-sfx-skill-lightning.mp3",
  "./audio-sfx-slot-anticipation.mp3",
  "./audio-sfx-slot-charge.mp3",
  "./audio-sfx-slot-climax.mp3",
  "./audio-sfx-slot-jackpot.mp3",
  "./audio-sfx-slot-miss.mp3",
  "./audio-sfx-slot-pair.mp3",
  "./audio-sfx-slot-reel-stop.mp3",
  "./audio-sfx-slot-tick.mp3",
  "./audio-sfx-ui-back.mp3",
  "./audio-sfx-ui-confirm.mp3",
  "./audio-sfx-ui-pause.mp3",
  "./audio-sfx-ui-resume.mp3",
  "./audio-sfx-upgrade.mp3",
  "./audio-sfx-wave-start.mp3",
  "./audio-sfx-xp-pickup.mp3",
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
