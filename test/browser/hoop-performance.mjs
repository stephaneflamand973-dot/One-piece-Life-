// Parcours complet dans un vrai navigateur : node test/browser/hoop-performance.mjs [dossier de captures]
import http from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", png: "image/png", woff2: "font/woff2", webmanifest: "application/manifest+json" };
const serveur = http.createServer(async (q, r) => {
  const f = new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html");
  try { const c = await readFile("hoop-performance" + f); r.writeHead(200, { "content-type": TYPES[f.split(".").pop()] || "text/plain" }); r.end(c); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const url = `http://localhost:${serveur.address().port}/`, dossier = process.argv[2];
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, locale: "fr-FR", timezoneId: "Europe/Paris" });
ctx.setDefaultTimeout(15000); const p = await ctx.newPage(), erreurs = [];
p.on("pageerror", e => erreurs.push(e.message)); p.on("console", m => m.type() === "error" && erreurs.push(m.text()));
await p.clock.install({ time: new Date("2026-12-22T18:00:00+01:00") });
const photo = async (n, plein = false) => {
  const large = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(large <= 0, `${n} : défilement horizontal de ${large} px`);
  if (dossier) await p.screenshot({ path: `${dossier}/${n}.png`, fullPage: plein });
};
const clic = (nom, exact = false) => p.getByRole("button", { name: nom, exact }).first().click();
const etat = () => p.evaluate(() => JSON.parse(localStorage.getItem("hoop-performance")));
const texte = async t => assert.ok((await p.locator("body").innerText()).includes(t), "absent : " + t);

await p.goto(url); await p.waitForSelector(".heros"); await photo("01-accueil", true);
await clic("Commencer", true); await photo("02-preparation"); await clic("C'est parti");
await p.locator(".cases label").first().click(); await photo("03-echauffement"); await clic("Commencer les exercices");
// Sauts : repos lancé tout seul après la série
await clic("Valider la série 1"); await texte("Repos"); await p.clock.runFor(5000); assert.match(await p.innerText("#m-t"), /^1:2[3-6]$/);
await clic("Passer", true); await clic("Valider la série 2"); await clic("Valider la série 3"); await clic("Suivant");
// Squat : 75 kg au lieu de 70, la charge se reporte sur les séries suivantes
await clic("Plus 2,5"); await clic("Plus 2,5"); await texte("20 + 5 + 2,5"); await clic("Valider la série 1"); await photo("04-serie"); await clic("Valider la série 2"); await clic("Valider la série 3");
await texte("Comment c'était ?"); await clic("Bien"); await photo("05-exercice-fini", true);
// Presse : saisie au clavier avec virgule, puis valeur absurde refusée
await clic("Suivant"); await p.fill("#s-charge", "162,5"); await p.keyboard.press("Enter"); assert.equal(await p.inputValue("#s-charge"), "162,5");
await p.fill("#s-charge", "abc"); await p.keyboard.press("Enter"); assert.equal(await p.inputValue("#s-charge"), "162,5");
await clic("Valider la série 1"); await clic("Valider la série 2");
// Fermeture brutale : on reprend au même endroit
await p.reload(); await p.waitForSelector(".etapes"); await texte("Presse à cuisses");
// Gainage au chrono
await clic("Gainage face"); await clic("Lancer le chrono"); await p.clock.runFor(1000); await texte("Prépare-toi"); await p.clock.runFor(10000); await texte("Tiens"); await photo("06-chrono");
await p.clock.runFor(35000); assert.equal((await etat()).active.exos[5].sets[0].fait, true);
await clic("Options"); await clic("Terminer et faire le bilan"); await texte("Squat libre"); await photo("07-bilan", true);
await p.fill("#note", "Genou <b>ok</b>"); await clic("Normal", true); await clic("Enregistrer"); await p.waitForSelector(".heros"); await photo("08-apres", true);
let e = await etat();
assert.equal(e.programme.A.exos[1].charge, 75); assert.equal(e.programme.A.exos[2].charge, 162.5); assert.equal(e.seances.length, 1); assert.equal(e.active, null);
// La prochaine séance A démarre bien à 75
await clic("Séance A"); await clic("Commencer quand même"); await clic("C'est parti"); await clic("Squat libre"); assert.equal(await p.inputValue("#s-charge"), "75"); await texte("Dernière fois");
await clic("Options"); await clic("Abandonner la séance"); await clic("Abandonner", true); assert.equal((await etat()).active, null);
await clic("Annuler"); assert.ok((await etat()).active, "abandon annulable"); await clic("Reprendre ma séance"); await clic("Options"); await clic("Abandonner la séance"); await clic("Abandonner", true);
// Programme
await clic("Séances", true); await photo("09-programme", true); await clic("Séance B"); await p.getByRole("button", { name: /Développé couché/ }).click(); await photo("10-personnaliser");
await p.fill("#x-charge", "67,5"); await p.keyboard.press("Enter"); assert.equal((await etat()).programme.B.exos[1].charge, 67.5);
await clic("Supprimer"); assert.equal((await etat()).programme.B.exos.length, 8); await clic("Annuler"); assert.equal((await etat()).programme.B.exos.length, 9);
// Match et version allégée
await clic("Réglages"); await clic("Ajouter un match"); await p.fill("#m-date", "2026-12-24"); await p.fill("#m-heure", "20:30"); await p.fill("#m-adv", "Les Aigles"); await photo("11-match"); await clic("Enregistrer"); await photo("12-reglages", true);
await p.clock.setSystemTime(new Date("2026-12-23T18:00:00+01:00")); await clic("Accueil"); await texte("allégée"); 
// Historique fictif pour les courbes, par la restauration d'une copie
await clic("Réglages"); await clic("Faire une copie"); const copie = JSON.parse(await p.inputValue("#copie")); await clic("Fermer");
const base = copie.seances[0]; copie.seances = [70, 72.5, 72.5, 75, 77.5].map((c, i) => { const s = structuredClone(base); s.id = "t" + i; s.debut -= (5 - i) * 5 * 864e5; s.fin -= (5 - i) * 5 * 864e5; s.exos[1].sets.forEach(x => { x.charge = c; }); return s; });
await clic("Restaurer une copie"); await p.fill("#colle", "{}"); await clic("Restaurer", true); await texte("Rien n'a été modifié"); await p.fill("#colle", JSON.stringify(copie)); await clic("Restaurer", true);
await clic("Progrès"); await photo("13-progres", true); await p.locator(".rang").first().click(); await texte("Genou <b>ok</b>"); await photo("14-detail"); await clic("Supprimer cette séance"); assert.equal((await etat()).seances.length, 4); await clic("Annuler"); assert.equal((await etat()).seances.length, 5);
for (const w of [320, 740]) { await p.setViewportSize({ width: w, height: 800 }); for (const o of ["Accueil", "Séances", "Progrès", "Réglages"]) { await clic(o, true); await photo(`large-${w}-${o}`); } }
// Hors ligne
await p.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((_, non) => { const c = new MessageChannel(); let n = 0; c.port1.onmessage = () => ++n > 2e5 ? non(new Error("hors ligne indisponible")) : c.port2.postMessage(0); c.port2.postMessage(0); })]));
await Promise.all([synchro(), nouveautes()]);
serveur.close(); serveur.closeAllConnections(); await p.reload(); await p.waitForSelector(".heros"); assert.ok(await p.evaluate(() => document.fonts.ready.then(() => document.fonts.check("700 20px 'Barlow Condensed'"))));
assert.deepEqual(erreurs, []); console.log("Parcours réussi"); await b.close();

// Synchronisation avec une fausse base : un second appareil retrouve tout, une panne ne perd rien
async function synchro() {
  const base = new Map(); let panne = false;
  const appareil = async () => {
    const c = await b.newContext({ viewport: { width: 393, height: 852 }, locale: "fr-FR" }), q = await c.newPage(); q.on("pageerror", e => erreurs.push(e.message));
    await q.exposeFunction("fausseBase", (op, k, v) => { if (panne) throw new Error("panne"); if (op === "set") base.set(k, v); if (op === "delete") base.delete(k); if (op === "get") return base.get(k) ?? null; if (op === "liste") return [...base].filter(([x]) => x.startsWith(k + "/")).map(([, x]) => x); });
    await q.addInitScript(() => { const f = (...a) => globalThis.fausseBase(...a), snap = v => ({ exists: v != null, data: () => Object.freeze(v), metadata: { fromCache: false } });
      globalThis.claude = { use: async () => ({ doc: k => ({ get: async () => snap(await f("get", k)), set: v => f("set", k, v), delete: () => f("delete", k) }), collection: k => ({ get: async () => ({ docs: (await f("liste", k)).map(snap), metadata: { fromCache: false } }) }) }) }; });
    await q.goto(url); await q.waitForSelector(".heros"); return q;
  };
  const attendre = async (f, quoi) => { for (let i = 0; i < 50; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 100)); } assert.fail(quoi); };
  const c = (q, nom, exact = false) => q.getByRole("button", { name: nom, exact }).first().click();
  const un = await appareil();
  await c(un, "Commencer", true); await c(un, "C'est parti"); await c(un, "Squat libre"); await c(un, "Plus 2,5"); for (const n of [1, 2, 3]) await c(un, "Valider la série " + n);
  await c(un, "Options"); await c(un, "Terminer et faire le bilan"); await c(un, "Enregistrer");
  await attendre(() => [...base.keys()].some(k => k.startsWith("seances/")) && base.get("etat/principal")?.programme.A.exos[1].charge === 72.5, "envoi");
  const deux = await appareil(); await deux.getByText("72,5 kg").or(deux.getByText("Séance faite")).first().waitFor();
  const lu = await deux.evaluate(() => JSON.parse(localStorage.getItem("hoop-performance"))); assert.equal(lu.programme.A.exos[1].charge, 72.5); assert.equal(lu.seances.length, 1);
  await c(deux, "Progrès"); await deux.locator(".rang").first().click(); await c(deux, "Supprimer cette séance"); await attendre(() => ![...base.keys()].some(k => k.startsWith("seances/")), "suppression");
  await un.reload(); await un.waitForSelector(".heros"); await attendre(async () => (await un.evaluate(() => JSON.parse(localStorage.getItem("hoop-performance")).seances.length)) === 0, "suppression reçue");
  panne = true; await c(un, "Réglages"); await c(un, "Mardi"); await attendre(async () => (await un.innerText("#statut")).includes("reprendra"), "panne signalée");
  panne = false; await c(un, "Jeudi"); await attendre(() => base.get("etat/principal").club.jours.includes(2) && base.get("etat/principal").club.jours.includes(4), "reprise après panne");
}

// Fin de repos, remplacement, version courte, douleur, mesures et copie dans un fichier
async function nouveautes() {
  const c = await b.newContext({ viewport: { width: 393, height: 852 }, locale: "fr-FR", timezoneId: "Europe/Paris", acceptDownloads: true }); c.setDefaultTimeout(8000); const q = await c.newPage(); q.on("pageerror", e => erreurs.push(e.message));
  await q.clock.install({ time: new Date("2026-12-23T17:30:00+01:00") }); await q.goto(url); await q.waitForSelector(".heros");
  const k = (nom, exact = false) => q.getByRole("button", { name: nom, exact }).first().click(), lu = () => q.evaluate(() => JSON.parse(localStorage.getItem("hoop-performance"))), vu = async t => assert.ok((await q.locator("body").innerText()).includes(t), "absent : " + t);
  const image = async (n, plein = false) => { assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n); if (dossier) await q.screenshot({ path: `${dossier}/${n}.png`, fullPage: plein }); };
  await vu("commence avant 18 h 05"); await k("Commencer", true); await k("Courte"); await vu("fin vers"); await image("20-versions"); await k("C'est parti");
  assert.equal((await lu()).active.exos.length, 4);
  await k("Squat libre"); await vu("Avant la série 1"); await k("Valider la série 1");
  await q.locator("#s-charge").fill("8"); await q.clock.runFor(181000); assert.equal(await q.inputValue("#s-charge"), "8", "la fin du repos n'efface pas la saisie"); await q.locator("#s-charge").fill("75"); await q.keyboard.press("Enter");
  await k("Valider la série 2"); await k("Accueil"); await q.evaluate(() => { globalThis.messages = []; new MutationObserver(() => messages.push(document.querySelector("#toast").innerText)).observe(document.querySelector("#toast"), { childList: true }); });
  await q.clock.runFor(181000); assert.ok((await q.evaluate(() => messages)).some(m => m.includes("Repos terminé")), "fin de repos signalée depuis l'accueil"); await k("Reprendre ma séance");
  await k("Valider la série 3"); await k("Douleur"); await vu("ne montera pas toute seule"); await image("21-exercice", true);
  await k("Presse à cuisses"); await k("Machine prise"); await image("22-machine"); await k("Hack squat"); await vu("Hack squat"); await k("Plus 5"); await k("Plus 5"); await k("Valider la série 1");
  await k("Leg curl"); await k("Machine prise"); assert.equal(await q.getByRole("button", { name: "Le faire à la fin" }).count(), 0); await k("Annuler");
  await k("Options"); await k("Terminer et faire le bilan"); await vu("Douleur signalée"); assert.ok(!(await q.locator(".inter").first().isChecked())); await k("Enregistrer");
  let e = await lu(); assert.equal(e.programme.A.exos[1].charge, 70); assert.equal(e.programme.A.exos[2].nom, "Presse à cuisses"); assert.equal(e.seances[0].exos.at(-1).nom, "Hack squat"); assert.equal(e.seances[0].exos.at(-1).origine, undefined);
  await k("Progrès"); await vu("douleur signalée"); await q.selectOption("#exoProgres", "m:detente"); await k("Ajouter une mesure"); await q.fill("#me-valeur", "abc"); await k("Enregistrer", true); await vu("Entre un nombre"); await q.fill("#me-valeur", "62"); await q.fill("#me-date", "2026-12-01"); await k("Enregistrer", true);
  await k("Ajouter une mesure"); await q.fill("#me-valeur", "64,5"); await k("Enregistrer", true); await vu("+2,5"); await image("23-detente", true); await q.selectOption("#exoProgres", "r-hack-squat"); await vu("10 kg");
  await k("Séances", true); await k("Séance B"); await k("Ajouter un exercice"); await image("24-bibliotheque"); await k("Équilibre sur une jambe"); assert.equal((await lu()).programme.B.exos.at(-1).nom, "Équilibre sur une jambe");
  await k("Réglages"); await k("Faire une copie"); const [d] = await Promise.all([q.waitForEvent("download"), k("Enregistrer un fichier")]); const chemin = await d.path(); assert.ok((await lu()).copie.date); await k("Fermer");
  await k("Tout effacer"); await q.locator("dialog").getByRole("button", { name: "Tout effacer" }).click();
  assert.equal((await lu()).seances.length, 0); await k("Restaurer une copie"); await q.setInputFiles("#fichierCopie", chemin); await q.waitForFunction(() => document.querySelector("#colle").value.length > 100); await k("Restaurer", true);
  e = await lu(); assert.equal(e.seances.length, 1); assert.equal(e.mesures.length, 2); await c.close();
}
