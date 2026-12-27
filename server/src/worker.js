/* Hexed's shared tables. The game is a page that lives on your phone; this is the little it needs from the internet to share a table.
   There are no accounts. A table keeps the names people typed, the game itself, and where to send a nudge if someone asked for them.
   An untouched table clears itself away. */
import { newName, slugOf } from './names.js';
import { cleanName, newKey, hash, HOME } from './table.js';
export { Table } from './table.js';
export { Keeper } from './keeper.js';

const seen = new Map();                                                  // how often each address has called in the last few minutes; never written down
function often(ip, what, most, ms) {
  const now = Date.now(), k = what + ip, x = seen.get(k);
  if (seen.size > 5000) for (const [j, y] of seen) if (now > y.till) seen.delete(j);
  if (!x || now > x.till) { seen.set(k, { n: 1, till: now + ms }); return false; }
  return ++x.n > most;
}
async function body(req) {
  if (+req.headers.get('content-length') > 4096) return null; const text = await req.text(); if (text.length > 4096) return null;
  try { const m = JSON.parse(text); return m && typeof m === 'object' ? m : null; } catch (e) { return null; }
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url), homes = (env.HOMES || new URL(HOME).origin).split(/\s+/), from = req.headers.get('origin') || '';
    if (u.pathname === '/' && !from) return new Response('Hexed keeps its shared tables here. Play at ' + HOME + '\n');
    if (homes.indexOf(from) < 0) return new Response('Not from here', { status: 403 });
    const head = { 'access-control-allow-origin': from, vary: 'origin', 'cache-control': 'no-store' }, ip = req.headers.get('cf-connecting-ip') || '';
    const give = (x, status) => Response.json(x, { status: status || 200, headers: head }), table = s => env.TABLES.get(env.TABLES.idFromName(s));
    const ask = async (s, path, m) => (await table(s).fetch('https://table' + path, { method: 'POST', body: JSON.stringify(m) })).json();
    try {
      if (req.method === 'GET' && u.pathname === '/key') return give({ key: (await (await env.KEEPER.get(env.KEEPER.idFromName('keys')).fetch('https://keeper/keys')).json()).pub });
      if (often(ip, 'any', 240, 6e4)) return give({ m: 'Slow down a little, then try again' }, 429);

      /* a phone joins a table, and stays on the line */
      const at = /^\/t\/([a-z0-9-]{4,20})$/.exec(u.pathname), slug = at && slugOf(at[1]);
      if (at && (req.headers.get('upgrade') || '').toLowerCase() === 'websocket') return slug ? table(slug).fetch(req) : give({ gone: true }, 404);

      if (req.method === 'POST' && u.pathname === '/open') {
        if (often(ip, 'open', 12, 6e5)) return give({ m: 'That’s a lot of tables. Try again in ten minutes' }, 429);
        const m = await body(req), name = m && cleanName(m.name); if (!name) return give({ m: 'Type a name first' }, 400);
        const key = await newKey();
        for (let i = 0; i < 12; i++) {
          const code = newName(), s = slugOf(code), r = await ask(s, '/open', { code, slug: s, n: name, c: m.c, bots: Array.isArray(m.bots) ? m.bots.slice(0, 3) : [], h: key.h });
          if (!r.taken) return give({ code: r.code, id: r.id, uid: r.uid, k: key.k, v: r.v });
        }
        return give({ m: 'No table was free. Try again' }, 503);
      }
      /* how are my tables getting on? */
      if (req.method === 'POST' && u.pathname === '/look') {
        const m = await body(req), list = m && Array.isArray(m.tables) ? m.tables.slice(0, 12) : [];
        return give({ tables: await Promise.all(list.map(async x => { const s = slugOf(x && x.s); return s ? ask(s, '/look', { id: x.id, h: x.k ? await hash(x.k) : null }) : { gone: true }; })) });
      }
      return give({ m: 'Not here' }, 404);
    } catch (e) { console.log(u.pathname, e && e.message); return give({ m: 'The tables can’t be reached just now' }, 500); }
  }
};
