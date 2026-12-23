// Hors ligne : tout est servi depuis le cache, même avec un mauvais réseau à la salle.
// À chaque modification de l'app, augmenter le numéro de version pour que les téléphones se mettent à jour.
const CACHE = "hoop-performance-v2";
const FICHIERS = ["./index.html", "./style.css", "./donnees.js", "./logique.js", "./stockage.js", "./app.js", "./manifest.webmanifest",
  "./icone.svg", "./icone-180.png", "./icone-512.png", "./polices/dm-sans.woff2", "./polices/barlow-condensed-700.woff2"];
self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE && k.startsWith("hoop-performance-")) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    return await c.match(e.request.mode === "navigate" ? "./index.html" : e.request, { ignoreSearch: true }) || fetch(e.request);
  })());
});
