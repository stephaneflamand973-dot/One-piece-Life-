// Web Push sans bibliothèque : chiffrement (RFC 8291) et signature VAPID (RFC 8292), avec WebCrypto seulement.
const C = crypto.subtle, octets = t => new TextEncoder().encode(t), P256 = { name: "ECDH", namedCurve: "P-256" }, ECDSA = { name: "ECDSA", namedCurve: "P-256" };
export const versB64 = o => btoa(String.fromCharCode(...new Uint8Array(o))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
export const deB64 = t => Uint8Array.from(atob(t.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
const coller = (...l) => { const r = new Uint8Array(l.reduce((n, x) => n + x.byteLength, 0)); let i = 0; for (const x of l) { r.set(new Uint8Array(x), i); i += x.byteLength; } return r; };
const hkdf = async (sel, secret, info, n) => new Uint8Array(await C.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sel, info }, await C.importKey("raw", secret, "HKDF", false, ["deriveBits"]), n * 8));

// paire et sel : tirés au hasard à chaque envoi, fixés seulement par le test qui suit l'exemple officiel
export async function chiffrer(texte, { p256dh, auth }, paire, sel = crypto.getRandomValues(new Uint8Array(16))) {
  paire ||= await C.generateKey(P256, true, ["deriveBits"]);
  const telephone = deB64(p256dh), ici = new Uint8Array(await C.exportKey("raw", paire.publicKey));
  const commun = await C.deriveBits({ name: "ECDH", public: await C.importKey("raw", telephone, P256, false, []) }, paire.privateKey, 256);
  const secret = await hkdf(deB64(auth), commun, coller(octets("WebPush: info\0"), telephone, ici), 32);
  const cle = await C.importKey("raw", await hkdf(sel, secret, octets("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const corps = await C.encrypt({ name: "AES-GCM", iv: await hkdf(sel, secret, octets("Content-Encoding: nonce\0"), 12) }, cle, coller(octets(texte), new Uint8Array([2])));
  return coller(sel, new Uint8Array([0, 0, 16, 0, ici.length]), ici, corps);
}
export async function creerCles() {
  const { publicKey, privateKey } = await C.generateKey(ECDSA, true, ["sign", "verify"]);
  return { publique: versB64(await C.exportKey("raw", publicKey)), privee: await C.exportKey("jwk", privateKey) };
}
export async function signature(adresse, cles, site, t = Date.now()) {
  const corps = [{ typ: "JWT", alg: "ES256" }, { aud: new URL(adresse).origin, exp: Math.floor(t / 1000) + 12 * 3600, sub: site }].map(o => versB64(octets(JSON.stringify(o)))).join(".");
  const s = await C.sign({ name: "ECDSA", hash: "SHA-256" }, await C.importKey("jwk", cles.privee, ECDSA, false, ["sign"]), octets(corps));
  return `vapid t=${corps}.${versB64(s)}, k=${cles.publique}`;
}
// Seulement les services de notification des navigateurs : le relais ne doit pas pouvoir appeler n'importe quelle adresse.
export function adresseValide(a) {
  try { const u = new URL(a); return u.protocol === "https:" && !u.port && /^(web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(u.hostname); } catch { return false; }
}
