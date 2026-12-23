// Règles de l'application, sans affichage : tout est testé dans test/hoop-performance.test.mjs.
(() => {
  const JOUR = 86400000;
  const arrondi = n => Math.round(n * 100) / 100;
  const auPas = (n, pas) => arrondi(Math.round(n / pas) * pas);
  const copie = o => JSON.parse(JSON.stringify(o));

  // --- Dates (toujours en heure locale) ---
  const cleJour = d => { d = new Date(d); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const deCle = c => { const [a, m, j] = c.split("-").map(Number); return new Date(a, m - 1, j); };
  const ajoute = (d, n) => { d = new Date(d); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
  const ecartJours = (de, a) => Math.round((deCle(cleJour(a)) - deCle(cleJour(de))) / JOUR);
  const lundi = d => ajoute(d, -((new Date(d).getDay() + 6) % 7));

  // --- Saisie : accepte la virgule française ; null si vide ou invalide ---
  const nombre = (t, max = 1000) => {
    const s = String(t ?? "").trim().replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    const n = arrondi(Number(s));
    return n <= max ? n : null;
  };

  const faits = e => e.sets.filter(s => s.fait);
  const nbSeries = s => s.exos.reduce((n, e) => n + faits(e).length, 0);
  const volume = s => Math.round(s.exos.reduce((n, e) => n + (e.unite === "s" ? 0 : faits(e).reduce((v, x) => v + (x.charge || 0) * x.reps * (e.cote ? 2 : 1), 0)), 0));
  const chargeMax = e => faits(e).reduce((m, s) => Math.max(m, s.charge || 0), 0);
  // Force estimée (formule d'Epley), utile seulement jusqu'à 12 répétitions.
  const force = e => e.unite === "s" ? 0 : faits(e).reduce((m, s) => s.charge && s.reps && s.reps <= 12 ? Math.max(m, s.reps === 1 ? s.charge : s.charge * (1 + s.reps / 30)) : m, 0);

  // --- Création d'une séance ---
  function alleger(exo) {
    if (!exo.jambes) return exo;
    return { ...exo, series: Math.max(1, exo.series - 1), charge: exo.charge == null ? null : Math.max(exo.pas, auPas(exo.charge * 0.9, exo.pas)) };
  }
  function creer(etat, lettre, { allegee = false, forme = "normal" } = {}, maintenant = Date.now()) {
    const p = etat.programme[lettre];
    return {
      id: "s" + maintenant.toString(36) + Math.random().toString(36).slice(2, 6),
      lettre, nom: p.nom, debut: maintenant, allegee, forme, etape: 0, serie: 0, minuteur: null, bilan: null,
      echauffement: p.echauffement.map(t => ({ t, ok: false })),
      retour: p.retour.map(t => ({ t, ok: false })),
      exos: p.exos.map(e => {
        const x = allegee ? alleger(e) : e;
        return { ...copie(x), effort: null, sets: Array.from({ length: x.series }, () => ({ charge: x.charge, reps: x.cible, fait: false })) };
      }),
    };
  }

  /* --- Progression automatique ---
     auto: true  → appliqué d'office à la prochaine même séance (l'augmentation a été réussie).
     auto: false → simple proposition, à cocher.
     La référence est toujours le programme, jamais la charge allégée du jour. */
  function proposer(exo, log, { allegee = false, precedent = null } = {}) {
    const f = faits(log);
    if (!f.length) return null;
    const pas = exo.pas || 2.5, ref = exo.charge, unite = exo.unite === "s" ? "s" : "reps";
    const majorite = Math.floor(exo.series / 2) + 1;
    const reussi = s => s.reps >= exo.cible;
    const leste = f.some(s => s.charge > 0);

    if (ref == null && !leste) { // poids du corps : on progresse en répétitions ou en secondes
      const min = Math.min(...f.map(s => s.reps));
      if (f.length >= exo.series && min > exo.cible)
        return { champ: "cible", de: exo.cible, a: min, auto: true, raison: `Au moins ${min} ${unite} à chaque série.` };
      return null;
    }
    if (ref == null) { // première charge notée sur un exercice « à définir »
      const c = f.filter(s => s.charge > 0 && reussi(s)).map(s => s.charge);
      return c.length ? { champ: "charge", de: null, a: Math.min(...c), auto: true, raison: "Première charge notée." } : null;
    }
    const plusLourd = f.filter(s => s.charge > ref);
    const reussis = plusLourd.filter(reussi).map(s => s.charge).sort((a, b) => b - a);
    if (reussis.length >= majorite)
      return { champ: "charge", de: ref, a: reussis[majorite - 1], auto: true, raison: `${reussis.length} séries réussies au-dessus de ${fr(ref)} kg.` };
    if (reussis.length)
      return { champ: "charge", de: ref, a: Math.min(reussis[0], arrondi(ref + pas)), auto: true,
        raison: reussis[0] > ref + pas ? `Une seule série réussie à ${fr(reussis[0])} kg : on monte d'un cran.` : `Série réussie à ${fr(reussis[0])} kg.` };
    if (plusLourd.length)
      return { champ: "charge", de: ref, a: arrondi(ref + pas), auto: false, raison: `Charge plus lourde essayée, mais sous ${exo.cible} ${unite}.` };
    if (allegee) return null;

    if (f.every(s => s.charge < ref)) {
      const a = Math.max(...f.map(s => s.charge || 0));
      return a > 0 ? { champ: "charge", de: ref, a, auto: false, raison: "Tu as travaillé plus léger que prévu." } : null;
    }
    const auPrevu = f.filter(s => s.charge === ref);
    if (f.length >= exo.series && f.every(s => s.charge === ref && reussi(s))) {
      if (log.effort === "facile") return { champ: "charge", de: ref, a: arrondi(ref + pas), auto: false, raison: "Tout réussi, et noté facile." };
      if (unite === "reps" && f.every(s => s.reps >= exo.cible + 2)) return { champ: "charge", de: ref, a: arrondi(ref + pas), auto: false, raison: "Au moins 2 répétitions de plus que prévu." };
      return null;
    }
    const rate = (l, c) => l && l.sets.filter(s => s.fait && s.charge === c && s.reps < exo.cible).length >= majorite;
    if (auPrevu.length && rate(log, ref) && rate(precedent, ref)) {
      const a = Math.min(auPas(ref * 0.9, pas), arrondi(ref - pas));
      if (a > 0) return { champ: "charge", de: ref, a, auto: false, raison: "Répétitions manquées deux séances de suite." };
    }
    return null;
  }
  const fr = n => String(n).replace(".", ",");

  function dernierLog(seances, exoId, avant = Infinity) {
    let r = null;
    for (const s of seances) if (s.debut < avant && (!r || s.debut > r.date)) {
      const e = s.exos.find(x => x.id === exoId);
      if (e && faits(e).length) r = { ...e, date: s.debut, allegee: s.allegee };
    }
    return r;
  }

  // Bilan complet d'une séance : une proposition par exercice concerné, et les records battus.
  function bilan(etat, active) {
    const propositions = [], records = [];
    for (const log of active.exos) {
      const exo = etat.programme[active.lettre].exos.find(e => e.id === log.id);
      const avant = etat.seances.filter(s => s.id !== active.id).map(s => s.exos.find(e => e.id === log.id)).filter(Boolean);
      const max = chargeMax(log), reference = Math.max(exo?.charge || 0, ...avant.map(chargeMax));
      if (max && reference && max > reference) records.push({ id: log.id, nom: log.nom, charge: max, avant: reference });
      if (!exo) continue;
      const pleines = etat.seances.filter(s => !s.allegee && s.id !== active.id);
      const p = proposer(exo, log, { allegee: active.allegee, precedent: dernierLog(pleines, log.id, active.debut) });
      if (p) propositions.push({ id: log.id, nom: exo.nom, unite: exo.unite, pas: p.champ === "charge" ? exo.pas : exo.unite === "s" ? 5 : 1, ...p, ok: p.auto && etat.reglages.auto });
    }
    return { propositions, records };
  }
  function appliquer(programme, lettre, propositions) {
    const p = copie(programme), faites = [];
    for (const c of propositions) {
      const e = c.ok && p[lettre].exos.find(x => x.id === c.id);
      if (!e || !(c.a > 0) || e[c.champ] === c.a) continue;
      faites.push({ id: c.id, nom: e.nom, unite: e.unite, champ: c.champ, de: e[c.champ], a: c.a });
      e[c.champ] = c.a;
    }
    return { programme: p, faites };
  }

  // --- Calendrier ---
  const prochainMatch = (matchs, d = new Date()) => matchs.filter(m => m.date >= cleJour(d)).sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure))[0] || null;
  const derniere = seances => seances.reduce((r, s) => !r || s.debut > r.debut ? s : r, null);
  const prochaine = seances => derniere(seances)?.lettre === "A" ? "B" : "A";
  const infosJour = (etat, d) => ({
    cle: cleJour(d),
    club: etat.club.jours.includes(new Date(d).getDay()),
    match: etat.matchs.find(m => m.date === cleJour(d)) || null,
    seances: etat.seances.filter(s => cleJour(s.debut) === cleJour(d)),
  });

  // Note chaque jour : plus elle est haute, plus le jour convient à une séance de musculation.
  function noteJour(etat, d) {
    const j = infosJour(etat, d);
    if (j.match) return -10;
    let n = 0;
    for (const m of etat.matchs) { const e = ecartJours(d, deCle(m.date)); if (e === 1) n -= 6; else if (e === 2) n -= 4; else if (e === -1) n -= 2; }
    for (const s of etat.seances) { const e = ecartJours(s.debut, d); if (e === 0) n -= 8; else if (e === 1) n -= 3; }
    if (j.club) n -= 1;
    return n;
  }
  function meilleurJour(etat, maintenant = new Date(), horizon = 5) {
    let r = null;
    for (let i = 0; i < horizon; i++) { const d = ajoute(maintenant, i), note = noteJour(etat, d); if (!r || note > r.note) r = { date: d, dans: i, note }; }
    return r;
  }
  function conseil(etat, maintenant = new Date()) {
    const lettre = prochaine(etat.seances), j = infosJour(etat, maintenant), m = prochainMatch(etat.matchs, maintenant);
    const dansMatch = m ? ecartJours(maintenant, deCle(m.date)) : null, meilleur = meilleurJour(etat, maintenant);
    const faiteHier = etat.seances.some(s => ecartJours(s.debut, maintenant) === 1);
    const base = { lettre, meilleur, dansMatch, allegee: false };
    if (dansMatch === 0) return { ...base, type: "match", allegee: true, titre: "Jour de match", texte: "Garde ton énergie pour le terrain. La musculation attendra." };
    if (j.seances.length) return { ...base, type: "fait", titre: "Séance faite", texte: "C'est bon pour aujourd'hui. Place à la récupération." };
    if (dansMatch === 1 || dansMatch === 2) return { ...base, type: "allege", allegee: true, titre: `Séance ${lettre} allégée`, texte: `Match ${dansMatch === 1 ? "demain" : "après-demain"} : une série de moins et 10 % de charge en moins sur les jambes.` };
    if (faiteHier) return { ...base, type: "repos", titre: "Récupération conseillée", texte: "Tu t'es entraîné hier. Laisse passer au moins un jour entre deux séances." };
    if (j.club && meilleur.dans > 0) return { ...base, type: "club", titre: `Séance ${lettre}`, texte: `Club ce soir à ${etat.club.debut.replace(":", " h ")}. Fais-la avant si tu es frais, sinon attends un jour sans club.` };
    return { ...base, type: "go", titre: `Séance ${lettre}`, texte: "Bon jour pour t'entraîner." };
  }

  // --- Suivi ---
  function semaines(etat, maintenant = new Date()) {
    const parSemaine = new Map();
    for (const s of etat.seances) { const k = cleJour(lundi(s.debut)); parSemaine.set(k, (parSemaine.get(k) || 0) + 1); }
    const cette = parSemaine.get(cleJour(lundi(maintenant))) || 0;
    let suite = cette >= etat.reglages.objectif ? 1 : 0;
    for (let d = ajoute(lundi(maintenant), -7); (parSemaine.get(cleJour(d)) || 0) >= etat.reglages.objectif; d = ajoute(d, -7)) suite++;
    return { cette, suite };
  }
  const historique = (seances, exoId) => seances.map(s => ({ s, e: s.exos.find(e => e.id === exoId) })).filter(x => x.e && faits(x.e).length)
    .sort((a, b) => a.s.debut - b.s.debut)
    .map(({ s, e }) => ({ id: s.id, date: s.debut, allegee: s.allegee, charge: chargeMax(e), reps: Math.max(...faits(e).map(x => x.reps)), force: arrondi(force(e)), sets: faits(e), unite: e.unite }));

  // Disques à mettre de chaque côté d'une barre de 20 kg.
  function disques(charge, barre = 20) {
    if (!(charge > barre)) return charge === barre ? [] : null;
    let reste = arrondi((charge - barre) / 2); const r = [];
    for (const d of [20, 15, 10, 5, 2.5, 1.25]) while (reste >= d) { r.push(d); reste = arrondi(reste - d); }
    return reste ? null : r;
  }

  // --- Synchronisation : la version la plus récente gagne, séance par séance ---
  function fusionner(local, distant) {
    const base = !local.synchro || distant.maj > local.maj ? distant : local, autre = base === local ? distant : local;
    const supprimees = { ...autre.supprimees, ...base.supprimees };
    for (const k in autre.supprimees) supprimees[k] = Math.max(supprimees[k], autre.supprimees[k]);
    const m = new Map();
    for (const s of [...distant.seances, ...local.seances]) { const v = m.get(s.id); if (!v || (s.maj || 0) > (v.maj || 0)) m.set(s.id, s); }
    const seances = [...m.values()].filter(s => !(supprimees[s.id] >= (s.maj || 0))).sort((a, b) => a.debut - b.debut);
    let active = base.active;
    if (!active && !local.synchro && local.active) active = local.active;
    if (active && seances.some(s => s.id === active.id)) active = null;
    return { ...copie(base), supprimees, seances, active, synchro: true };
  }

  // Vérifie une sauvegarde importée ; renvoie null si elle n'est pas utilisable.
  function verifier(o) {
    const nb = x => typeof x === "number" && isFinite(x), txt = x => typeof x === "string";
    const setOk = s => s && nb(s.reps) && (s.charge === null || nb(s.charge)) && typeof s.fait === "boolean";
    const exoOk = e => e && txt(e.id) && txt(e.nom) && nb(e.series) && nb(e.cible) && nb(e.repos) && nb(e.pas) && e.pas > 0 && (e.charge === null || nb(e.charge)) && ["reps", "s"].includes(e.unite);
    const seanceOk = s => s && txt(s.id) && nb(s.debut) && ["A", "B"].includes(s.lettre) && Array.isArray(s.exos) && s.exos.every(e => exoOk(e) && Array.isArray(e.sets) && e.sets.every(setOk));
    const listeOk = l => Array.isArray(l) && l.every(txt);
    if (!o || o.version !== 1 || !["A", "B"].every(l => { const p = o.programme?.[l]; return p && txt(p.nom) && listeOk(p.echauffement) && listeOk(p.retour) && Array.isArray(p.exos) && p.exos.every(exoOk); })) return null;
    if (!Array.isArray(o.seances) || !o.seances.every(seanceOk) || (o.active && !(seanceOk(o.active) && Array.isArray(o.active.echauffement) && Array.isArray(o.active.retour)))) return null;
    const d = globalThis.HoopDonnees.etat();
    const jours = Array.isArray(o.club?.jours) ? o.club.jours.filter(j => Number.isInteger(j) && j >= 0 && j < 7) : d.club.jours;
    const matchs = (Array.isArray(o.matchs) ? o.matchs : []).filter(m => m && /^\d{4}-\d\d-\d\d$/.test(m.date))
      .map(m => ({ id: String(m.id), date: m.date, heure: String(m.heure || ""), adversaire: String(m.adversaire || ""), lieu: String(m.lieu || "") }));
    return copie({ ...d, maj: nb(o.maj) ? o.maj : 0, programme: o.programme, matchs, seances: o.seances, active: o.active || null,
      supprimees: o.supprimees && typeof o.supprimees === "object" ? o.supprimees : {},
      club: { jours, debut: String(o.club?.debut || "19:30"), fin: String(o.club?.fin || "21:30") },
      reglages: { ...d.reglages, ...o.reglages }, reprise: { seances: nb(o.reprise?.seances) ? o.reprise.seances : 0, series: nb(o.reprise?.series) ? o.reprise.series : 0 },
      ...(o.synchro ? { synchro: true } : {}) });
  }

  globalThis.HoopLogique = { copie, arrondi, cleJour, deCle, ajoute, ecartJours, lundi, nombre, fr, faits, nbSeries, volume, chargeMax, force, alleger, creer, proposer, dernierLog, bilan, appliquer,
    prochainMatch, derniere, prochaine, infosJour, meilleurJour, conseil, semaines, historique, disques, fusionner, verifier };
})();
