// Notification de fin de repos, téléphone verrouillé. Une app web ne peut pas programmer elle-même une notification sur
// iPhone : un petit relais personnel (dossier relais-rappels) l'envoie à l'heure voulue, et la montre reçoit celles de l'iPhone
// verrouillé. Le relais ne reçoit qu'une durée : l'exercice et la charge restent ici, sw.js les ajoute à l'affichage.
(() => {
  const RELAIS = "https://one-piece-life.stephaneflamand973.workers.dev"; // adresse du relais, sans / à la fin ; vide : la fonction n'apparaît pas
  const CLE = "hoop-performance-rappels", BOITE = "hoop-rappel";
  // actif : choix de l'utilisateur sur ce téléphone ; cle : clé publique du relais ; prevu : fin du repos connue du relais (0 = rien)
  // suivi : le relais envoie aussi le temps restant (app quittée ou iPhone verrouillé)
  let d = { actif: false, cle: "", prevu: 0, suivi: false }, voulu = null, abo = null, enCours = false, minuterie = 0, panne = false, surPanne = () => {};
  try { Object.assign(d, JSON.parse(localStorage.getItem(CLE))); } catch {}
  const ecrire = () => { try { localStorage.setItem(CLE, JSON.stringify(d)); } catch {} };
  const possible = () => isSecureContext && "serviceWorker" in navigator && "PushManager" in globalThis && "Notification" in globalThis;
  // claude : page ouverte dans Claude ; installer : Safari sans icône sur l'écran d'accueil ; bloque : refusé dans les réglages du téléphone
  const etat = () => !RELAIS ? "absent" : globalThis.claude?.use ? "claude" : !possible() ? "installer" : Notification.permission === "denied" ? "bloque" : d.actif && Notification.permission === "granted" ? "actif" : "eteint";

  const appeler = async (chemin, options) => { const r = await fetch(RELAIS + chemin, { credentials: "omit", ...options }); if (!r.ok) throw new Error("relais " + r.status); return r.json(); };
  // Gardé en mémoire : au verrouillage, iOS fige l'app tout de suite, la demande doit partir sans attendre.
  async function abonnement() {
    if (abo) return abo;
    const p = (await navigator.serviceWorker.ready).pushManager;
    return abo = (await p.getSubscription() || await p.subscribe({ userVisibleOnly: true, applicationServerKey: d.cle })).toJSON();
  }
  const desabonner = async () => { abo = null; await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe(); };
  // dans : durée en millisecondes, ou null pour annuler. keepalive : la demande part même si on verrouille aussitôt.
  const demander = async (type, fin, suivi = false) => { const a = await abonnement(); return appeler("/rappel", { method: "POST", keepalive: true, body: JSON.stringify({ type, dans: fin && Math.max(0, fin - Date.now()), suivi, abonnement: a }) }); };

  // Ce que sw.js affichera : gardé dans le cache, seul endroit commun à la page et à sw.js.
  const noter = async r => { try { await (await caches.open(BOITE)).put("rappel", new Response(JSON.stringify(r))); } catch {} };

  // Rapproche ce que le relais a prévu de ce que l'app veut. Un nouveau repos remplace l'ancien.
  async function rapprocher() {
    if (enCours || !d.actif) return;
    enCours = true;
    try {
      for (;;) {
        const t = Date.now(), fin = voulu && voulu.fin - t > 5000 ? voulu.fin : 0; // trop court : inutile
        const suivi = !!fin && document.visibilityState !== "visible" && fin - t > 40000;
        if (fin ? d.prevu === fin && d.suivi === suivi : d.prevu <= t) break;
        await demander("repos", fin || null, suivi); Object.assign(d, { prevu: fin, suivi }); ecrire(); panne = false;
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
      const { cle } = await appeler("/cle");
      if (d.cle !== cle) await desabonner();
      Object.assign(d, { cle, prevu: 0 }); await abonnement(); d.actif = true; ecrire(); return "actif";
    } catch { return "panne"; }
  }
  async function desactiver() {
    const reste = d.prevu > Date.now(); d.actif = false; d.prevu = 0; voulu = null; ecrire();
    try { if (reste) await demander("repos", null); } catch {}
    try { await desabonner(); } catch {}
  }
  const essayer = () => demander("essai", Date.now() + 10000).then(() => true, () => false);
  // Réponse du service de notification (Apple sur iPhone) à l'essai : { statut, raison }, ou null si rien n'est revenu.
  async function resultat() {
    for (let i = 0; i < 12; i++) {
      await new Promise(f => setTimeout(f, 2000)); // figé pendant le verrouillage, reprend au retour dans l'app
      try {
        const { resultat: r } = await appeler("/resultat", { method: "POST", body: JSON.stringify({ type: "essai", abonnement: await abonnement() }) });
        if (r && [403, 404, 410].includes(r.statut)) { await desabonner(); await abonnement(); } // abonnement périmé : on en prend un neuf
        if (r) return r;
      } catch {}
    }
    return null;
  }
  async function nettoyer() { if (d.actif) try { for (const n of await (await navigator.serviceWorker.ready).getNotifications()) n.close(); } catch {} }
  addEventListener("online", rapprocher);
  document.addEventListener("visibilitychange", rapprocher);
  if (RELAIS && d.actif && possible()) abonnement().catch(() => {});

  globalThis.HoopRappels = { etat, activer, desactiver, essayer, resultat, suivre, nettoyer, surPanne: f => { surPanne = f; } };
})();
