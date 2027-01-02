import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { adresseValide, chiffrer, creerCles, deB64, signature, versB64 } from "../relais-rappels/src/webpush.js";

test("relais : le chiffrement donne exactement l'exemple de la RFC 8291", async () => {
  const pub = deB64("BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8"), jwk = { kty: "EC", crv: "P-256", x: versB64(pub.slice(1, 33)), y: versB64(pub.slice(33)) }, P = { name: "ECDH", namedCurve: "P-256" };
  const paire = { publicKey: await crypto.subtle.importKey("jwk", jwk, P, true, []), privateKey: await crypto.subtle.importKey("jwk", { ...jwk, d: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw" }, P, false, ["deriveBits"]) };
  const r = await chiffrer("When I grow up, I want to be a watermelon", { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" }, paire, deB64("DGv6ra1nlYgDCS1FRnbzlw"));
  assert.equal(versB64(r), "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN"); // résultat de la section 5
});
test("relais : signature VAPID valide, pour Apple, pendant moins de 24 h", async () => {
  const cles = JSON.parse(JSON.stringify(await creerCles())), t = 1_800_000_000_000, [, jeton, k] = (await signature("https://web.push.apple.com/abc", cles, "https://site.test", t)).match(/^vapid t=([^,]+), k=(.+)$/);
  const [a, b, s] = jeton.split("."), corps = JSON.parse(Buffer.from(b, "base64url")); assert.deepEqual(corps, { aud: "https://web.push.apple.com", exp: 1_800_000_000 + 43200, sub: "https://site.test" });
  const cle = await crypto.subtle.importKey("raw", deB64(k), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]); assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, cle, deB64(s), new TextEncoder().encode(a + "." + b)));
});
test("relais : n'appelle que les services de notification, et sert le bon site", () => {
  for (const a of ["https://web.push.apple.com/Q1", "https://fcm.googleapis.com/fcm/send/x", "https://updates.push.services.mozilla.com/wpush/v2/x"]) assert.ok(adresseValide(a), a);
  for (const a of ["http://web.push.apple.com/x", "https://web.push.apple.com.pirate.test/", "https://pirate.test/?web.push.apple.com", "https://web.push.apple.com:8443/", "https://x@pirate.test/", "https://localhost/", "", null]) assert.ok(!adresseValide(a), String(a));
  assert.doesNotMatch(readFileSync("relais-rappels/src/index.js", "utf8"), /topic:/i, "Apple refuse les Topic dont la longueur n'est pas un multiple de 4");
  assert.match(readFileSync("wrangler.jsonc", "utf8"), /"SITE": "https:\/\/[a-z0-9-]+\.github\.io"/);
});
