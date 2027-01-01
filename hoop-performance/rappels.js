// Notification de fin de repos, téléphone verrouillé. Une app web ne peut pas programmer elle-même une notification sur
// iPhone : ntfy.sh (gratuit, sans compte) l'envoie à l'heure voulue, et la montre reçoit celles de l'iPhone verrouillé.
// ntfy ne reçoit qu'une heure et un canal tiré au hasard. L'exercice et la charge restent ici, sw.js les ajoute à l'affichage.
(() => {
  const L = globalThis.HoopLogique, SERVEUR = "https://ntfy.sh", CLE = "hoop-performance-rappels", BOITE = "hoop-rappel";
  const CLE_PUBLIQUE = "BEMjM0sNxh41x0a6Lz3YaqkJ7AUhZefxsOQgw-at69i0fM1CybVBcj7-QQXf4N_tPCgFnOXdRbQ5jrSrr9Yg9Lc"; // celle de ntfy.sh/v1/config
  // actif, canal, abonne : heure du dernier abonnement confirmé (0 = à refaire), prevu : fin du repos déjà annoncée à ntfy
  let d = { actif: false, canal: "", abonne: 0, prevu: 0 }, voulu = null, enCours = false, minuterie = 0, panne = false, surPanne = () => {};
  try { Object.assign(d, JSON.parse(localStorage.getItem(CLE))); } catch {}
  const ecrire = () => { try { localStorage.setItem(CLE, JSON.stringify(d)); } catch {} };
  const nouveauCanal = () => "hoop-" + [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, "0")).join("");
  const possible = () => !globalThis.claude?.use && isSecureContext && "serviceWorker" in navigator && "PushManager" in globalThis && "Notification" in globalThis;
  // claude : page ouverte dans Claude ; installer : Safari sans icône sur l'écran d'accueil ; bloque : refusé dans les réglages du téléphone
  const etat = () => globalThis.claude?.use ? "claude" : !possible() ? "installer" : Notification.permission === "denied" ? "bloque" : d.actif && Notification.permission === "granted" ? "actif" : "eteint";

  // Requêtes « simples » (texte, sans en-tête) : une seule par appel. keepalive : elles partent même si on verrouille aussitôt.
  async function envoyer(chemin, corps, method = "POST") {
    const r = await fetch(SERVEUR + chemin, { method, body: corps, keepalive: true, credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout?.(15000) });
    if (!r.ok) throw new Error("ntfy " + r.status);
  }
  const publier = (suite, secondes, texte) => envoyer(`/${d.canal}/${suite}?at=${secondes}&firebase=no`, texte);
  async function abonner() {
    const reg = await navigator.serviceWorker.ready;
    const s = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: d.cle || CLE_PUBLIQUE });
    const { endpoint, keys } = s.toJSON();
    d.canal ||= nouveauCanal();
    await envoyer("/v1/webpush", JSON.stringify({ endpoint, auth: keys.auth, p256dh: keys.p256dh, topics: [d.canal] })); // remplace les anciens canaux
    d.abonne = Date.now(); ecrire();
  }
  const abonnementFrais = () => Date.now() - d.abonne < 20 * 3600000; // ntfy oublie un téléphone après 60 jours sans nouvelles

  // Ce que sw.js affichera : gardé dans le cache, seul endroit commun à la page et à sw.js.
  const noter = async r => { try { const c = await caches.open(BOITE); await c.put("rappel", new Response(JSON.stringify(r))); } catch {} };

  // Rapproche ce que ntfy a prévu de ce que l'app veut. Un nouveau repos remplace l'ancien (même nom). Pour annuler, on change
  // de canal : supprimer le message enverrait une notification vide, et iOS coupe l'abonnement au bout de trois.
  async function rapprocher() {
    if (enCours || !d.actif) return;
    enCours = true;
    try {
      for (;;) {
        const r = voulu, t = Date.now(), heure = r && L.heureRappel(r.fin, t);
        if (heure ? d.prevu === r.fin : d.prevu <= t) break;
        if (heure) {
          if (!abonnementFrais()) await abonner();
          await publier("repos", heure, "Repos terminé"); d.prevu = r.fin;
        } else { d.canal = nouveauCanal(); d.abonne = 0; d.prevu = 0; ecrire(); await abonner(); }
        ecrire(); panne = false;
      }
    } catch { if (!panne && voulu) surPanne(); panne = true; } // l'app sonne toujours elle-même si elle est ouverte
    enCours = false;
  }
  // Appelé à chaque enregistrement, avec le repos en cours ou null.
  function suivre(r) {
    if (!d.actif) return;
    const avant = voulu; voulu = r;
    if (r ? r.fin !== avant?.fin || r.texte !== avant?.texte : avant && avant.fin > Date.now() + 1000) noter(r || { passe: true });
    clearTimeout(minuterie);
    if (r && avant && r.debut === avant.debut && r.fin !== avant.fin) minuterie = setTimeout(rapprocher, 700); // plusieurs appuis sur ±15
    else rapprocher();
  }

  // À appeler directement dans un appui : iOS n'affiche la demande d'autorisation que dans ce cas.
  async function activer() {
    const p = await Notification.requestPermission(); if (p !== "granted") return p === "denied" ? "bloque" : "eteint";
    try {
      const cle = await fetch(SERVEUR + "/v1/config", { credentials: "omit", referrerPolicy: "no-referrer" }).then(r => r.json()).then(c => c.web_push_public_key).catch(() => "") || CLE_PUBLIQUE;
      const reg = await navigator.serviceWorker.ready;
      if (d.cle !== cle) await (await reg.pushManager.getSubscription())?.unsubscribe();
      Object.assign(d, { cle, canal: nouveauCanal(), prevu: 0 }); await abonner(); d.actif = true; ecrire(); return "actif";
    } catch { return "panne"; }
  }
  async function desactiver() {
    d.actif = false; d.abonne = 0; d.prevu = 0; ecrire();
    try {
      const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!s) return;
      const { endpoint, keys } = s.toJSON(); await s.unsubscribe();
      await envoyer("/v1/webpush", JSON.stringify({ endpoint, auth: keys.auth }), "DELETE");
    } catch {} // sans réseau : le téléphone n'écoute plus, ntfy oubliera tout seul
  }
  async function essayer() {
    try { if (!abonnementFrais()) await abonner(); await publier("essai", Math.ceil(Date.now() / 1000) + 12, "Essai"); return true; } catch { return false; }
  }
  // À l'ouverture : renouvelle l'abonnement (une fois par jour au plus) et retire les notifications déjà lues.
  async function preparer() { if (etat() === "actif" && !abonnementFrais()) try { await abonner(); } catch {} rapprocher(); }
  async function nettoyer() { if (d.actif) try { for (const n of await (await navigator.serviceWorker.ready).getNotifications()) n.close(); } catch {} }
  addEventListener("online", preparer);

  globalThis.HoopRappels = { etat, activer, desactiver, essayer, suivre, preparer, nettoyer, surPanne: f => { surPanne = f; } };
})();
