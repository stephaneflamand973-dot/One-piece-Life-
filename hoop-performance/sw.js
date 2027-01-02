// Hors ligne : tout est servi depuis le cache, même avec un mauvais réseau à la salle.
// À chaque modification de l'app, augmenter le numéro de version pour que les téléphones se mettent à jour.
const CACHE = "hoop-performance-v5";
const FICHIERS = ["./index.html", "./style.css", "./donnees.js", "./logique.js", "./stockage.js", "./rappels.js", "./app.js", "./manifest.webmanifest",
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

// --- Notifications (voir rappels.js) ---
const LOGO = new URL("./icone-180.png", location).href;
async function rappel() {
  try { return await (await (await caches.open("hoop-rappel")).match("rappel")).json(); } catch { return null; }
}
const duree = s => { const n = Math.round(s / 5) * 5, m = Math.floor(n / 60), r = n % 60; return [m && m + " min", r && r + " s"].filter(Boolean).join(" "); };
async function contenu(m) {
  if (m.type === "essai") return { titre: "Notification d'essai", texte: "Tout fonctionne : tes fins de repos arriveront ici." };
  const r = await Promise.race([rappel(), new Promise(f => setTimeout(f, 1000))]), reste = r?.fin ? Math.round((r.fin - Date.now()) / 1000) : 0;
  if (r?.passe || reste < -120) return { titre: "Repos déjà passé", texte: "Rien à faire.", muet: true };
  const suite = r?.texte || "C'est reparti.";
  if (reste > 20) return { titre: `Repos : encore ${duree(reste)}`, texte: `Reprise à ${new Date(r.fin).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}. Ensuite : ${suite}`, muet: true };
  return { titre: reste > 1 ? `Fin du repos dans ${reste} s` : "Repos terminé", texte: suite };
}
// iOS exige une notification visible à chaque message reçu, sinon il coupe l'abonnement.
async function prevenir(donnees) {
  let m = {}; try { m = donnees.json(); } catch {}
  const { titre, texte, muet } = await contenu(m), anciennes = await self.registration.getNotifications().catch(() => []);
  const ouverte = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).some(c => c.visibilityState === "visible"); // l'app sonne déjà
  await self.registration.showNotification(titre, { body: texte, icon: LOGO, lang: "fr", silent: !!muet || (ouverte && m.type !== "essai") });
  for (const n of anciennes) n.close();
}
self.addEventListener("push", e => e.waitUntil(prevenir(e.data)));
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil((async () => { const [c] = await self.clients.matchAll({ type: "window", includeUncontrolled: true }); return c ? c.focus() : self.clients.openWindow("./"); })());
});
