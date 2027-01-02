// Relais de Hoop Performance : garde un minuteur par téléphone et envoie la notification quand il sonne.
// Il ne reçoit que l'adresse de notification du téléphone et une durée, jamais l'exercice ni la charge.
import { DurableObject } from "cloudflare:workers";
import { adresseValide, chiffrer, creerCles, signature } from "./webpush.js";

const AVANCE = 1000; // le temps que la notification arrive au téléphone
const LEVER = 1500; // le temps que l'écran se verrouille : la montre ne reçoit que les notifications de l'iPhone verrouillé
const ECART = 35000; // iOS ne retire pas une notification de moins de 30 s : plus rapprochées, elles s'empileraient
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
    if (req.method !== "POST" || !["/rappel", "/resultat"].includes(chemin)) return rep(404, { erreur: "inconnu" });
    let d; try { const t = await req.text(); if (t.length > 4000) throw 0; d = JSON.parse(t); } catch { return rep(400, { erreur: "illisible" }); }
    const { type, dans = null, suivi, abonnement: a } = d || {};
    if (!["repos", "essai"].includes(type) || !(dans === null || (Number.isFinite(dans) && dans >= 0 && dans <= 3600000)) || !adresseValide(a?.endpoint) || !texte(a.keys?.p256dh, 100) || !texte(a.keys?.auth, 40)) return rep(400, { erreur: "demande invalide" });
    const rappel = objet(type + " " + a.endpoint);
    if (chemin === "/resultat") return rep(200, { resultat: await rappel.resultat() });
    await rappel.prevoir(dans === null ? null : { type, heure: Date.now() + dans, suivi: type === "repos" && suivi === true, abonnement: { endpoint: a.endpoint, keys: { p256dh: a.keys.p256dh, auth: a.keys.auth } } });
    return rep(200, { ok: true });
  },
};

export class Rappel extends DurableObject {
  // Clé de signature : créée une seule fois, par l'objet « cles », et jamais sortie du relais.
  cles() { return this.ctx.blockConcurrencyWhile(async () => { let c = await this.ctx.storage.get("cles"); if (!c) await this.ctx.storage.put("cles", c = await creerCles()); return c; }); }
  // Apple demande de garder le même jeton plus d'une heure.
  async entete(adresse) {
    const nom = "jeton " + new URL(adresse).origin, garde = await this.ctx.storage.get(nom); if (garde && Date.now() < garde.t + 6 * 3600000) return garde.v;
    const v = await signature(adresse, await this.cles(), this.env.SITE); await this.ctx.storage.put(nom, { v, t: Date.now() }); return v;
  }
  // Un nouveau rappel remplace l'ancien ; null l'annule.
  async prevoir(r) {
    if (!r) { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.delete(["rappel", "dernier"]); return; }
    await this.ctx.storage.put("rappel", r); await this.programmer(r, true);
  }
  // Fin du repos ; avec le suivi, aussi le temps restant : au début, puis à chaque minute pleine avant la fin.
  async programmer(r, debut) {
    const t = Date.now(), pret = Math.max(t, (await this.ctx.storage.get("dernier") || 0) + ECART), l = r.suivi ? [debut ? t + LEVER : 0, ...Array.from({ length: 60 }, (_, k) => r.heure - (k + 1) * 60000)] : [];
    await this.ctx.storage.setAlarm(Math.max(t, Math.min(r.heure - AVANCE, ...l.filter(x => x > t && x >= pret && x <= r.heure - ECART))));
  }
  async alarm() {
    const r = await this.ctx.storage.get("rappel"); if (!r) return;
    const t = Date.now(), fini = t >= r.heure - AVANCE - 200;
    if (t < r.heure + 60000) { // trop tard, mieux vaut ne rien envoyer
      const x = await fetch(r.abonnement.endpoint, { method: "POST", body: await chiffrer(JSON.stringify({ type: r.type }), r.abonnement.keys),
        headers: { authorization: await this.env.RAPPELS.get(this.env.RAPPELS.idFromName("cles")).entete(r.abonnement.endpoint), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "60", urgency: "high" } }); // pas d'en-tête Topic : Apple refuse ceux dont la longueur n'est pas un multiple de 4
      const texte = x.ok ? "" : await x.text(); let raison = texte.slice(0, 80); try { raison = String(JSON.parse(texte).reason).slice(0, 80); } catch {}
      if (r.type === "essai") await this.ctx.storage.put("resultat", { statut: x.status, raison }); // l'app l'affiche, pour savoir où ça coince
      if (x.status === 429 || x.status >= 500) throw new Error("envoi " + x.status); // Cloudflare réessaie tout seul
      if (!x.ok) console.error("refusé", x.status, raison);
      await this.ctx.storage.put("dernier", Date.now());
    }
    const suite = await this.ctx.storage.get("rappel"); if (!suite || suite.heure !== r.heure) return; // annulé ou remplacé pendant l'envoi
    if (fini) await this.ctx.storage.delete(["rappel", "dernier"]); else await this.programmer(r, false);
  }
  async resultat() { const r = await this.ctx.storage.get("resultat") || null; if (r) await this.ctx.storage.delete("resultat"); return r; }
}
