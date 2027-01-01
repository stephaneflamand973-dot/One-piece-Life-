// Relais de Hoop Performance : garde un minuteur par téléphone et envoie la notification quand il sonne.
// Il ne reçoit que l'adresse de notification du téléphone et une durée, jamais l'exercice ni la charge.
import { DurableObject } from "cloudflare:workers";
import { adresseValide, chiffrer, creerCles, signature } from "./webpush.js";

const AVANCE = 1000; // le temps que la notification arrive au téléphone
const texte = (t, n) => typeof t === "string" && t.length > 0 && t.length <= n;

export default {
  async fetch(req, env) {
    const entetes = { "access-control-allow-origin": env.SITE, "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type", vary: "origin" };
    const rep = (status, o) => Response.json(o, { status, headers: entetes }), chemin = new URL(req.url).pathname;
    if (req.method === "GET" && chemin === "/") return new Response("Relais Hoop Performance : prêt. Copie l'adresse de cette page et envoie-la à Claude.", { headers: { "content-type": "text/plain; charset=utf-8" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: entetes });
    if (req.headers.get("origin") !== env.SITE) return rep(403, { erreur: "site non autorisé" });
    const objet = nom => env.RAPPELS.get(env.RAPPELS.idFromName(nom));
    if (req.method === "GET" && chemin === "/cle") return rep(200, { cle: (await objet("cles").cles()).publique });
    if (req.method !== "POST" || chemin !== "/rappel") return rep(404, { erreur: "inconnu" });
    let d; try { const t = await req.text(); if (t.length > 4000) throw 0; d = JSON.parse(t); } catch { return rep(400, { erreur: "illisible" }); }
    const { type, dans, abonnement: a } = d || {};
    if (!["repos", "essai"].includes(type) || !(dans === null || (Number.isFinite(dans) && dans >= 0 && dans <= 3600000)) || !adresseValide(a?.endpoint) || !texte(a.keys?.p256dh, 100) || !texte(a.keys?.auth, 40)) return rep(400, { erreur: "demande invalide" });
    await objet(type + " " + a.endpoint).prevoir(dans === null ? null : { type, heure: Date.now() + dans, abonnement: { endpoint: a.endpoint, keys: { p256dh: a.keys.p256dh, auth: a.keys.auth } } });
    return rep(200, { ok: true });
  },
};

export class Rappel extends DurableObject {
  // Clé de signature : créée une seule fois, par l'objet « cles », et jamais sortie du relais.
  cles() { return this.ctx.blockConcurrencyWhile(async () => { let c = await this.ctx.storage.get("cles"); if (!c) await this.ctx.storage.put("cles", c = await creerCles()); return c; }); }
  // Un nouveau rappel remplace l'ancien ; null l'annule.
  async prevoir(r) {
    if (!r) { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.delete("rappel"); return; }
    await this.ctx.storage.put("rappel", r); await this.ctx.storage.setAlarm(Math.max(Date.now(), r.heure - AVANCE));
  }
  async alarm() {
    const r = await this.ctx.storage.get("rappel");
    if (r && Date.now() < r.heure + 60000) { // trop tard, mieux vaut ne rien envoyer
      const cles = await this.env.RAPPELS.get(this.env.RAPPELS.idFromName("cles")).cles();
      const x = await fetch(r.abonnement.endpoint, { method: "POST", body: await chiffrer(JSON.stringify({ type: r.type }), r.abonnement.keys),
        headers: { authorization: await signature(r.abonnement.endpoint, cles, this.env.SITE), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "60", urgency: "high", topic: r.type } });
      if (x.status === 429 || x.status >= 500) throw new Error("envoi " + x.status); // Cloudflare réessaie tout seul
      if (!x.ok) console.error("refusé", x.status, await x.text());
    }
    const suite = await this.ctx.storage.get("rappel"); // un nouveau repos a pu être prévu pendant l'envoi
    if (!suite || suite.heure === r?.heure) await this.ctx.storage.delete("rappel");
  }
}
