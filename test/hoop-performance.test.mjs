import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import "../hoop-performance/donnees.js";
import "../hoop-performance/logique.js";
const L = globalThis.HoopLogique, D = globalThis.HoopDonnees;

const squat = { id: "x", nom: "Squat", series: 3, cible: 5, unite: "reps", cote: "", charge: 70, pas: 2.5, repos: 180 };
const log = (sets, effort = null) => ({ id: "x", effort, unite: "reps", sets: sets.map(([charge, reps, fait = true]) => ({ charge, reps, fait })) });
const essai = (sets, opt, exo = squat, effort) => { const p = L.proposer(exo, log(sets, effort), opt); return p && [p.champ, p.a, p.auto]; };

test("charge augmentée et réussie : la prochaine séance augmente automatiquement", () => {
  assert.deepEqual(essai([[75, 5], [75, 5], [75, 5]]), ["charge", 75, true]);
  assert.deepEqual(essai([[70, 5], [75, 5], [75, 5]]), ["charge", 75, true]);
  assert.deepEqual(essai([[70, 5], [72.5, 5], [75, 5]]), ["charge", 72.5, true]);
});
test("une seule série plus lourde : un seul cran", () => {
  assert.deepEqual(essai([[70, 5], [70, 5], [80, 5]]), ["charge", 72.5, true]);
  assert.deepEqual(essai([[70, 5], [70, 5], [71, 5]]), ["charge", 71, true]);
});
test("plus lourd mais répétitions manquées : proposition non cochée", () => {
  assert.deepEqual(essai([[70, 5], [75, 3], [75, 2]]), ["charge", 72.5, false]);
});
test("séries non validées ignorées", () => {
  assert.equal(essai([[90, 5, false], [90, 5, false], [90, 5, false]]), null);
  assert.equal(essai([[70, 5], [70, 5], [90, 5, false]]), null);
});
test("séance conforme : rien ne change ; facile ou +2 reps : proposition", () => {
  assert.equal(essai([[70, 5], [70, 5], [70, 5]]), null);
  assert.deepEqual(essai([[70, 5], [70, 5], [70, 5]], {}, squat, "facile"), ["charge", 72.5, false]);
  assert.deepEqual(essai([[70, 7], [70, 7], [70, 8]]), ["charge", 72.5, false]);
});
test("deux séances réussies de suite : un cran proposé, sauf si c'était dur ou douloureux", () => {
  const ok = [[70, 5], [70, 5], [70, 5]];
  assert.deepEqual(essai(ok, { precedent: log(ok) }), ["charge", 72.5, false]);
  assert.equal(essai(ok, { precedent: log(ok) }, squat, "dur"), null);
  assert.equal(essai(ok, { precedent: log(ok) }, squat, "douleur"), null);
  assert.equal(essai(ok, { precedent: log([[67.5, 5], [67.5, 5], [67.5, 5]]) }), null);
});
test("douleur signalée : jamais de hausse automatique", () => {
  assert.deepEqual(essai([[75, 5], [75, 5], [75, 5]], {}, squat, "douleur"), ["charge", 75, false]);
  assert.deepEqual(essai([[null, 15], [null, 15], [null, 15]], {}, { ...squat, charge: null, cible: 12 }, "douleur"), ["cible", 15, false]);
});
test("séance courte, remplacement et montée en charge", () => {
  const e = D.etat(), s = L.creer(e, "A", { courte: true });
  assert.deepEqual(s.exos.map(x => x.id), ["a-sauts", "a-squat", "a-presse", "a-legcurl"]);
  const hack = D.bibliotheque.find(x => x.nom === "Hack squat"), r = L.remplacer(e, s.exos[2], hack);
  assert.equal(r.sets.length, 2); assert.equal(r.origine.id, "a-presse");
  r.sets.forEach(x => Object.assign(x, { charge: 100, fait: true })); s.exos[2] = r;
  assert.ok(!L.bilan(e, s).propositions.some(p => p.id === r.id), "le programme ne bouge pas");
  e.seances = [{ ...s, maj: 1 }];
  assert.equal(L.remplacer(e, s.exos[2], hack).sets[0].charge, 100, "la charge de la dernière fois revient");
  assert.deepEqual(L.autresExos(e).map(x => x.nom), ["Hack squat"]);
  assert.deepEqual(L.montee(70), [[20, 8], [35, 5], [52.5, 3]]); assert.deepEqual(L.montee(35), []); assert.deepEqual(L.montee(40), [[20, 8], [30, 3]]);
});
test("bibliothèque : tous les groupes du programme ont des remplaçants valides", () => {
  for (const l of ["A", "B"]) for (const e of D.programme()[l].exos) assert.ok(D.bibliotheque.some(b => b.groupe === D.groupes[e.id]), e.nom);
  assert.equal(new Set(D.bibliotheque.map(b => b.nom)).size, D.bibliotheque.length);
});
test("club le soir même : heure limite pour commencer", () => {
  const e = D.etat(), c = L.avantClub(e, 55, J(2026, 12, 23, 12)); // mercredi, club à 19 h 30
  assert.equal(L.heure(c.limite), "18 h 05"); assert.equal(c.passe, false);
  assert.equal(L.avantClub(e, 55, J(2026, 12, 22)), null);
  assert.match(L.conseil(e, J(2026, 12, 23, 12)).texte, /avant 18 h 05/);
  assert.match(L.conseil(e, J(2026, 12, 23, 19)).texte, /Trop juste/);
});
test("rappel de copie toutes les 4 séances, sauf si synchronisé", () => {
  const e = D.etat(); e.seances = [1, 3, 5, 7].map(j => faite("A", J(2026, 12, j)));
  assert.equal(L.copieARefaire(e), 4); assert.equal(L.copieARefaire({ ...e, synchro: true }), 0);
  assert.equal(L.copieARefaire({ ...e, copie: { date: +J(2026, 12, 4) } }), 0);
});
test("échec deux fois de suite : baisse proposée, jamais imposée", () => {
  const rate = [[70, 4], [70, 3], [70, 3]];
  assert.equal(essai(rate), null);
  assert.deepEqual(essai(rate, { precedent: log(rate) }), ["charge", 62.5, false]);
});
test("séance allégée : ne baisse jamais le programme, mais peut l'augmenter", () => {
  assert.equal(essai([[62.5, 5], [62.5, 5]], { allegee: true }), null);
  assert.deepEqual(essai([[75, 5], [75, 5]], { allegee: true }), ["charge", 75, true]);
});
test("poids du corps : première charge, ou répétitions et secondes en plus", () => {
  const pdc = { ...squat, charge: null, cible: 12 };
  assert.deepEqual(essai([[null, 15], [null, 14], [null, 14]], {}, pdc), ["cible", 14, true]);
  assert.equal(essai([[null, 15], [null, 14]], {}, pdc), null);
  assert.deepEqual(essai([[20, 12], [25, 12], [25, 12]], {}, pdc), ["charge", 20, true]);
  assert.deepEqual(essai([[null, 50], [null, 45], [null, 45]], {}, { ...pdc, unite: "s", cible: 40 }), ["cible", 45, true]);
});
test("bilan puis application : la séance suivante démarre à la nouvelle charge", () => {
  const etat = D.etat(), s = L.creer(etat, "A"), e = s.exos.find(x => x.id === "a-squat");
  e.sets.forEach(x => Object.assign(x, { charge: 75, fait: true }));
  const b = L.bilan(etat, s);
  assert.equal(b.propositions.length, 1); assert.equal(b.propositions[0].ok, true);
  assert.equal(b.records[0].charge, 75);
  const r = L.appliquer(etat.programme, "A", b.propositions);
  assert.deepEqual(r.faites.map(f => [f.id, f.de, f.a]), [["a-squat", 70, 75]]);
  assert.equal(etat.programme.A.exos[1].charge, 70, "l'original n'est pas modifié");
  assert.equal(L.creer({ ...etat, programme: r.programme }, "A").exos[1].sets[0].charge, 75);
  etat.reglages.auto = false;
  assert.equal(L.bilan(etat, s).propositions[0].ok, false);
});
test("version allégée : jambes seulement", () => {
  const s = L.creer(D.etat(), "B", { allegee: true });
  const v = id => { const e = s.exos.find(x => x.id === id); return [e.sets.length, e.sets[0].charge]; };
  assert.deepEqual(v("b-couche"), [3, 65]);
  assert.deepEqual(v("b-rdl"), [2, 32.5]);
  assert.deepEqual(v("b-copenhagen"), [1, null]);
});

const J = (a, m, j, h = 12) => new Date(a, m - 1, j, h);
const faite = (lettre, d) => ({ id: "s" + +d, maj: 1, lettre, debut: +d, exos: [] });
test("conseil du jour", () => {
  const e = D.etat(); // club lundi, mercredi, vendredi ; 22/12/2026 = mardi
  assert.equal(L.conseil(e, J(2026, 12, 22)).type, "go");
  assert.equal(L.conseil(e, J(2026, 12, 22)).lettre, "A");
  assert.equal(L.conseil(e, J(2026, 12, 23)).type, "club");
  e.seances = [faite("A", J(2026, 12, 22))];
  assert.equal(L.conseil(e, J(2026, 12, 22, 20)).type, "fait");
  assert.equal(L.conseil(e, J(2026, 12, 23, 1)).type, "repos");
  assert.equal(L.conseil(e, J(2026, 12, 24)).lettre, "B");
  e.matchs = [{ id: "m", date: "2026-12-26", heure: "20:00" }];
  assert.equal(L.conseil(e, J(2026, 12, 24)).type, "allege");
  assert.equal(L.conseil(e, J(2026, 12, 26)).type, "match");
  assert.equal(L.conseil(e, J(2026, 12, 29)).type, "go", "un match passé ne compte plus");
});
test("semaines réussies d'affilée, y compris au changement d'heure", () => {
  const e = D.etat();
  e.seances = [J(2026, 10, 20), J(2026, 10, 22), J(2026, 10, 27), J(2026, 10, 29)].map((d, i) => faite("AB"[i % 2], d));
  assert.deepEqual(L.semaines(e, J(2026, 11, 3)), { cette: 0, suite: 2 });
  assert.equal(L.ecartJours(J(2026, 10, 24, 23), J(2026, 10, 25, 1)), 1);
});
test("saisie et disques", () => {
  assert.equal(L.nombre("72,5"), 72.5); assert.equal(L.nombre("abc"), null); assert.equal(L.nombre("-5"), null); assert.equal(L.nombre(""), null);
  assert.deepEqual(L.disques(70), [20, 5]); assert.deepEqual(L.disques(20), []); assert.equal(L.disques(71), null);
});
test("synchronisation : un téléphone neuf n'écrase jamais les données existantes", () => {
  const distant = D.etat(); distant.maj = 100; distant.programme.A.exos[1].charge = 90; distant.seances = [faite("A", J(2026, 12, 1))];
  const neuf = D.etat(); neuf.maj = 999;
  const r = L.fusionner(neuf, distant);
  assert.equal(r.programme.A.exos[1].charge, 90); assert.equal(r.seances.length, 1);
  const local = { ...L.copie(r), maj: 200, supprimees: { [r.seances[0].id]: 150 }, seances: [] };
  assert.equal(L.fusionner(local, distant).seances.length, 0, "une séance supprimée ne revient pas");
});
test("sauvegarde importée : vérifiée", () => {
  const e = D.etat(); assert.ok(L.verifier(L.copie(e)));
  const v1 = L.copie(e); delete v1.mesures; delete v1.copie; assert.deepEqual(L.verifier(v1).mesures, [], "les sauvegardes de la première version restent lisibles");
  assert.equal(L.verifier({ ...L.copie(e), mesures: [{ id: "1", type: "detente", date: "2026-12-01", valeur: 60 }, { type: "x" }] }).mesures.length, 1);
  assert.equal(L.verifier({}), null); assert.equal(L.verifier(null), null);
  const casse = L.copie(e); casse.programme.A.exos[0].series = "3"; assert.equal(L.verifier(casse), null);
});
test("hors ligne : tous les fichiers de la page sont mis en cache", () => {
  const sw = readFileSync("hoop-performance/sw.js", "utf8"), page = readFileSync("hoop-performance/index.html", "utf8") + readFileSync("hoop-performance/style.css", "utf8");
  const liste = [...sw.matchAll(/"\.\/([^"]+)"/g)].map(m => m[1]);
  for (const f of liste) assert.ok(existsSync("hoop-performance/" + f), f);
  for (const m of page.matchAll(/(?:src|href)="(?!data:|#)([^"]+)"|url\("([^"]+)"\)/g)) assert.ok(liste.includes((m[1] || m[2]).replace("./", "")), m[0]);
});
test("notification de repos : annonce la bonne série, à une heure que ntfy accepte", () => {
  const e = D.etat(); e.active = L.creer(e, "A", {}); assert.equal(L.rappelRepos(e), null, "rien sans repos");
  const a = e.active, squat = a.exos[1]; a.etape = 2; squat.sets[0].fait = true; a.minuteur = { type: "repos", debut: 1000, fin: 181000 };
  assert.deepEqual(L.rappelRepos(e), { debut: 1000, fin: 181000, texte: `${squat.nom}, série 2 sur ${squat.sets.length} : ${L.fr(squat.sets[1].charge)} kg × ${squat.sets[1].reps}` });
  squat.sets.forEach(s => { s.fait = true; }); assert.ok(L.rappelRepos(e).texte.startsWith(a.exos[2].nom + ", série 1"), "exercice suivant");
  a.exos.slice(2).forEach(x => x.sets.forEach(s => { s.fait = true; })); assert.ok(L.rappelRepos(e).texte.startsWith(a.exos[0].nom), "puis les exercices laissés de côté");
  a.minuteur.type = "effort"; assert.equal(L.rappelRepos(e), null); a.minuteur.type = "repos"; a.bilan = {}; assert.equal(L.rappelRepos(e), null);
  const t = 1_800_000_000_000;
  assert.equal(L.heureRappel(t + 90000, t), t / 1000 + 85); assert.equal(L.heureRappel(t + 11000, t), null);
  for (let r = 12000; r < 40000; r += 777) for (const d of [0, 1, 499, 999]) { const h = L.heureRappel(t + d + r, t + d); assert.ok(h - Math.floor((t + d + 900) / 1000) >= 10, "délai minimal de ntfy"); assert.ok(h * 1000 <= t + d + Math.max(r, 12001), "jamais après la fin"); }
});
