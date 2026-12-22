/* Hexed, kept on your phone. This holds a copy of every file the game needs, so it opens with no signal.
   Each file goes by the fingerprint of what is in it: a new version fetches only what changed, and nothing is swapped mid-game. */
const FILES = {
  "index.html": "a91efdfa8e",
  "style.css": "73e2f2b49e",
  "fonts.css": "07e68cd319",
  "engine.js": "ce64f5079f",
  "bot.js": "a6d3382a32",
  "art.js": "90158ab4ce",
  "app.js": "27c241e374",
  "manifest.webmanifest": "f2d74b9589",
  "icons/icon-32.png": "dc3498ba5a",
  "icons/icon-180.png": "00b80966b4",
  "icons/icon-192.png": "c74dc49ff8",
  "icons/icon-512.png": "30741aef47",
  "icons/badge-96.png": "a511575fea"
};
const SHELF = 'hexed-261fb6509c', at = f => new URL(f + '?v=' + FILES[f], self.registration.scope).href;
const mark = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()))].slice(0, 5).map(b => b.toString(16).padStart(2, '0')).join('');
const right = async (f, r) => r.ok && await mark(r) === FILES[f];

self.addEventListener('install', ev => {
  ev.waitUntil((async () => {
    const shelf = await caches.open(SHELF);
    await Promise.all(Object.keys(FILES).map(async f => {
      const had = await caches.match(at(f)); if (had) return shelf.put(at(f), had);
      let got = await fetch(at(f)); if (!await right(f, got)) got = await fetch(at(f), { cache: 'reload' });
      if (!await right(f, got)) throw new Error('not the ' + f + ' this version needs');      // the site is halfway through an update: keep the old copy, and try again later
      return shelf.put(at(f), got);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', ev => {
  ev.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('hexed-') && k !== SHELF) await caches.delete(k);
    await self.clients.claim();
  })());
});
/* a nudge from a shared table: it's your turn, and Hexed isn't open */
self.addEventListener('push', ev => {
  let d = {}; try { d = ev.data.json(); } catch (e) { /* then say the least */ }
  const s = /^[a-z]{2,12}-\d\d$/.test(d.table || '') ? d.table : '';
  if (navigator.setAppBadge) navigator.setAppBadge().catch(() => { /* no badge, then */ });
  ev.waitUntil(self.registration.showNotification(String(d.title || 'Your turn in Hexed').slice(0, 80), { body: String(d.body || 'The table’s waiting.').slice(0, 160), tag: 'hexed-' + s, renotify: true, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', data: { table: s } }));
});
self.addEventListener('notificationclick', ev => {
  const s = (ev.notification.data || {}).table || ''; ev.notification.close();
  ev.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => c.url.startsWith(self.registration.scope));
    if (!open) return self.clients.openWindow(self.registration.scope + (s ? '#' + s : ''));
    if (s) open.postMessage({ table: s });
    return open.focus();
  })());
});
self.addEventListener('fetch', ev => {
  const u = new URL(ev.request.url), home = new URL(self.registration.scope);
  if (ev.request.method !== 'GET' || u.origin !== home.origin || !u.pathname.startsWith(home.pathname)) return;
  const f = u.pathname.slice(home.pathname.length) || 'index.html';
  if (FILES[f]) ev.respondWith(caches.match(ev.request).then(kept => kept || caches.match(at(f))).then(kept => kept || fetch(ev.request)));
  else if (ev.request.mode === 'navigate') ev.respondWith(fetch(ev.request).then(r => r.ok ? r : Response.redirect(home.href), () => Response.redirect(home.href)));   // a mistyped address finds its way home
});
