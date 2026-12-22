/* A nudge to a phone with Hexed closed, by the phone's own push service (Google's, Apple's or Mozilla's).
   The words are sealed so that only that phone can read them: RFC 8291, with RFC 8292 to say who is asking. */
const enc = new TextEncoder();
export const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const EC = { name: 'ECDH', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', namedCurve: 'P-256' };

async function hkdf(salt, secret, info, size) {
  const k = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, size * 8));
}
/* salt and mine are only passed in by the test, which checks this against the example in the standard */
export async function seal(words, sub, salt, mine) {
  const theirs = unb64(sub.p256dh), auth = unb64(sub.auth);
  salt = salt || crypto.getRandomValues(new Uint8Array(16)); mine = mine || await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const me = new Uint8Array(await crypto.subtle.exportKey('raw', mine.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, EC, false, []) }, mine.privateKey, 256));
  const ikm = await hkdf(auth, shared, join(enc.encode('WebPush: info\0'), theirs, me), 32);
  const key = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']), join(enc.encode(words), new Uint8Array([2])));
  const size = new Uint8Array(4); new DataView(size.buffer).setUint32(0, 4096);
  return join(salt, size, new Uint8Array([me.length]), me, new Uint8Array(body));
}
export async function newKeys() {
  const k = await crypto.subtle.generateKey(SIGN, true, ['sign', 'verify']);
  return { pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) };
}
async function pass(origin, keys, home) {
  const part = x => b64(enc.encode(JSON.stringify(x))), text = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: home });
  const k = await crypto.subtle.importKey('jwk', keys.jwk, SIGN, false, ['sign']);
  return 'vapid t=' + text + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(text))) + ', k=' + keys.pub;
}
/* a phone tells us where its nudges go, so check that's a real push service and nowhere else */
export function goodSub(s) {
  try {
    if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1024) return null;
    const u = new URL(s.endpoint), h = u.hostname, k = s.keys || {};
    if (u.protocol !== 'https:' || u.port || u.username) return null;
    if (!(h === 'fcm.googleapis.com' || h === 'updates.push.services.mozilla.com' || h.endsWith('.push.services.mozilla.com') || h === 'web.push.apple.com' || h.endsWith('.push.apple.com') || h.endsWith('.notify.windows.com') || (h.endsWith('.google.com') && u.pathname.startsWith('/fcm/')))) return null;
    if (typeof k.p256dh !== 'string' || typeof k.auth !== 'string' || unb64(k.p256dh).length !== 65 || unb64(k.auth).length !== 16) return null;
    return { endpoint: u.href, p256dh: k.p256dh, auth: k.auth };
  } catch (e) { return null; }
}
/* true if it went, false if this phone no longer wants them, null if it's worth trying another day */
export async function nudge(sub, words, keys, home, topic) {
  try {
    const r = await fetch(sub.endpoint, { method: 'POST', body: await seal(JSON.stringify(words), sub), headers: { authorization: await pass(new URL(sub.endpoint).origin, keys, home), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency: 'high', topic } });
    if (r.body) await r.body.cancel();
    return r.ok ? true : r.status === 404 || r.status === 410 ? false : null;
  } catch (e) { return null; }
}
