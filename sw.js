/* Hexed, kept on your phone. This holds a copy of every file the game needs, so it opens with no signal.
   Each file goes by the fingerprint of what is in it: a new version fetches only what changed, and nothing is swapped mid-game. */
const FILES = {
  "index.html": "3b6326da81",
  "style.css": "9e036d6e2a",
  "fonts.css": "07e68cd319",
  "engine.js": "9dcd672b44",
  "bot.js": "c3938b31e3",
  "art.js": "576c16dabe",
  "app.js": "6c92bc36af",
  "manifest.webmanifest": "8e41e79b41",
  "icons/icon-32.png": "4b905b8990",
  "icons/icon-180.png": "514c6f3689",
  "icons/icon-192.png": "9d89bc9523",
  "icons/icon-512.png": "9002259a71"
};
const SHELF = 'hexed-f869e4d1ce', at = f => new URL(f + '?v=' + FILES[f], self.registration.scope).href;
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
self.addEventListener('fetch', ev => {
  const u = new URL(ev.request.url), home = new URL(self.registration.scope);
  if (ev.request.method !== 'GET' || u.origin !== home.origin || !u.pathname.startsWith(home.pathname)) return;
  const f = u.pathname.slice(home.pathname.length) || 'index.html';
  if (FILES[f]) ev.respondWith(caches.match(ev.request).then(kept => kept || caches.match(at(f))).then(kept => kept || fetch(ev.request)));
  else if (ev.request.mode === 'navigate') ev.respondWith(fetch(ev.request).then(r => r.ok ? r : Response.redirect(home.href), () => Response.redirect(home.href)));   // a mistyped address finds its way home
});
