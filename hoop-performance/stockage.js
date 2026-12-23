// Sauvegarde : toujours sur l'appareil, et en plus dans la base privée quand la page est ouverte dans Claude.
(() => {
  const CLE = "hoop-performance", SECOURS = CLE + "-secours", L = globalThis.HoopLogique;
  let db = null, envoyes = {}, majEnvoyee = 0, enCours = false, aRefaire = false, minuterie = 0, etatCourant = null, prevenir = () => {};
  let statut = "local"; // local | chargement | ok | attente
  const dire = s => { if (s !== statut) { statut = s; prevenir(s); } };

  function lire() {
    for (const c of [CLE, SECOURS]) try { const e = L.verifier(JSON.parse(localStorage.getItem(c))); if (e) return e; } catch {}
    return null;
  }
  function ecrire(etat) {
    etatCourant = etat;
    let ok = true;
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { ok = false; }
    if (db) { clearTimeout(minuterie); minuterie = setTimeout(pousser, 700); }
    return ok;
  }
  // Copie de secours : prise à chaque ouverture réussie.
  const secourir = etat => { try { localStorage.setItem(SECOURS, JSON.stringify(etat)); } catch {} };

  async function telecharger() {
    const [p, s] = await Promise.all([db.doc("etat/principal").get(), db.collection("seances").get()]);
    if (!p.exists && (p.metadata?.fromCache || s.metadata?.fromCache)) throw new Error("lecture incomplète");
    envoyes = {};
    const seances = s.docs.map(d => L.copie(d.data()));
    for (const x of seances) envoyes[x.id] = x.maj || 0;
    if (!p.exists) return null;
    const principal = L.copie(p.data()); majEnvoyee = principal.maj || 0;
    return L.verifier({ ...principal, seances });
  }
  // Renvoie l'état fusionné, ou null si la base n'est pas disponible (l'app continue sur l'appareil).
  async function connecter(lireLocal) {
    if (!globalThis.claude?.use) return null;
    dire("chargement");
    try {
      db ||= await claude.use("db");
      if (!db) { dire("local"); return null; }
      const distant = await telecharger(), local = lireLocal();
      const etat = distant ? L.fusionner(local, distant) : { ...L.copie(local), synchro: true };
      ecrire(etat); dire("ok");
      return etat;
    } catch (e) { console.warn("Synchronisation impossible", e); dire("attente"); return null; }
  }
  async function pousser() {
    if (enCours) { aRefaire = true; return; }
    if (!db || !etatCourant?.synchro) return;
    enCours = true;
    try {
      do {
        aRefaire = false;
        const { seances, ...principal } = L.copie(etatCourant);
        for (const s of seances) if (envoyes[s.id] !== s.maj) { await db.doc("seances/" + s.id).set(s); envoyes[s.id] = s.maj; }
        if (principal.maj !== majEnvoyee) { await db.doc("etat/principal").set(principal); majEnvoyee = principal.maj; }
        for (const id in envoyes) if (principal.supprimees[id] && !seances.some(s => s.id === id)) { await db.doc("seances/" + id).delete(); delete envoyes[id]; }
      } while (aRefaire);
      dire("ok");
    } catch (e) { console.warn("Envoi impossible", e); dire("attente"); }
    enCours = false;
  }
  globalThis.HoopStockage = { lire, ecrire, secourir, connecter, pousser, statut: () => statut, surStatut: f => { prevenir = f; } };
})();
