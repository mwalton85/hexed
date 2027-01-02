/* One shared table. It keeps the game, who sits where and the keys to their seats, deals out what each phone may see,
   plays the computer covens, and nudges whoever everyone is waiting for. When no one has touched it for a while, it clears itself away. */
import { DurableObject } from 'cloudflare:workers';
import E from '../../engine.js';
import Bot from '../../bot.js';
import { tidy, hide, door, waitingFor } from './rules.js';
import { nudge, goodSub, b64 } from './push.js';

const MIN = 6e4, DAY = 864e5;
const KEEP = { lobby: 7 * DAY, over: 14 * DAY, play: 45 * DAY };          // how long an untouched table stays
const PACE = 900, SETUP = 650, BREACH = 3500;                           // the computer covens take their time, so you can follow them
const NUDGE = 25e3, STAND = 3 * MIN, STALE = 75e3;                      // away this long: nudge them, let the computer stand in, think of them as gone
const ASKS = 3, KEYS = 6, PHONES = 3, SOCKETS = 24, NAMELEN = 14;
export const HOME = 'https://mwalton85.github.io/hexed/';
const SPEAKS = 1;                                                        // raise this if an older copy of the game could no longer follow

const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const rid = n => b64(crypto.getRandomValues(new Uint8Array(n)));
export const hash = async k => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(k).slice(0, 100))));
export async function newKey() { const k = rid(24); return { k, h: await hash(k) }; }
export function cleanName(s) {
  const t = String(s === undefined || s === null ? '' : s).normalize('NFC').replace(/[<>"\u0060]/g, '').replace(/[\p{C}\p{Z}\s]+/gu, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim();
  return [...t].slice(0, NAMELEN).join('').trim();
}
const about = ws => ws.deserializeAttachment() || {};
const note = (ws, more) => { const a = Object.assign(about(ws), more); ws.serializeAttachment(a); return a; };
const say = (ws, m) => { try { ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch (e) { /* it has just gone */ } };
const bye = (ws, code, why) => { try { ws.close(code, why); } catch (e) { try { ws.close(); } catch (e2) { /* it has gone already */ } } };
const no = m => { throw new Error(m); };
const andList = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];

/* ---------- places round the table ----------
   There are four, clockwise from whoever opened it, and a seat keeps its place. So a friend sits down where room was left for them,
   and play goes round the way everyone is sitting. */
const below = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
const placed = s => { const n = structuredClone(s); n.players.forEach((p, i) => { if (!below(p.at, 4)) p.at = i; }); return n; };
/* a coven for a seat. If a computer has it, the two change places. A person keeps theirs */
function dress(s, p, c) {
  if (!below(c, 6) || c === p.c) return true; const q = s.players.find(x => x.c === c);
  if (q && !q.bot) return false; if (q) q.c = p.c; p.c = c; return true;
}
/* someone new sits down, where they'd like and as the coven they'd like, if they can */
function join(s, who, m) {
  const n = E.act(placed(s), 0, Object.assign({ type: 'join' }, who)), p = n.players[n.players.length - 1], free = [0, 1, 2, 3].filter(k => !n.players.some(q => q.at === k));
  p.at = free.indexOf(m.at) >= 0 ? m.at : free[0]; dress(n, p, m.c); return n;
}
const bot = (s, m) => join(s, { uid: 'bot-' + rid(4), bot: true, skill: m.skill }, m);

export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.t = undefined; this.vapid = null; this.busy = new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async load() {
    if (this.t === undefined) { const t = (await this.ctx.storage.get('table')) || null; if (t && t.state.phase === 'play') E.returnTarot(t.state, rnd); this.t = t; }
    return this.t;
  }

  /* ---------- the door ---------- */
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if ((req.headers.get('upgrade') || '').toLowerCase() === 'websocket') {
      const all = this.sockets();
      if (all.length >= SOCKETS) { const old = all.find(ws => !about(ws).uid); if (!old) return new Response('This table is crowded', { status: 503 }); bye(old, 4010, 'making room'); }      // someone with a seat always gets in
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]); pair[1].serializeAttachment({ at: Date.now() });
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    const m = await req.json(); await this.load();
    if (path === '/open') {
      if (this.t) return Response.json({ taken: true });
      const uid = rid(6); let s = join(E.newGame({ rand: rnd }), { uid }, { c: m.c, at: 0 });
      for (const b of m.bots || []) if (b && typeof b === 'object') s = bot(s, b);      // the computers already at the table come along
      s.v = 1;
      this.t = { id: rid(6), code: m.code, slug: m.slug, host: uid, used: Date.now(), people: { [uid]: { name: m.n, keys: [m.h], subs: [] } }, asks: [], state: s, botAt: null, alarm: null };
      this.settle();
      return Response.json({ code: m.code, id: this.t.id, uid, v: this.view({ uid }) });
    }
    if (path === '/look') {
      if (!this.t || (m.id && m.id !== this.t.id)) return Response.json({ gone: true });
      return Response.json(this.view(this.known(m.h)));
    }
    return new Response('Not here', { status: 404 });
  }
  /* whose key is this? */
  known(h) {
    const t = this.t; if (!h) return {};
    for (const uid in t.people) if (t.people[uid].keys.indexOf(h) >= 0) return { uid };
    const ask = t.asks.find(x => x.h === h);
    return ask ? { ask: ask.id } : {};
  }

  /* ---------- who is where ---------- */
  sockets() { return this.ctx.getWebSockets().filter(ws => ws.readyState === 1); }
  here(uid) {
    const now = Date.now();
    return this.sockets().some(ws => { const a = about(ws); if (a.uid !== uid || a.away) return false; const p = this.ctx.getWebSocketAutoResponseTimestamp(ws); return now - Math.max(a.at || 0, p ? +p : 0) < STALE; });
  }
  seat(uid) { return this.t.state.players.findIndex(p => p.uid === uid); }
  view(a) {
    const t = this.t, s = t.state, i = a.uid ? this.seat(a.uid) : -1, names = {}, people = {};
    for (const uid in t.people) names[uid] = t.people[uid].name;
    const out = { t: 'table', id: t.id, code: t.code, host: t.host, used: t.used, now: Date.now(), names, you: i >= 0 ? a.uid : null, st: i >= 0 ? hide(s, i) : door(s) };
    if (i >= 0) {
      for (const uid in t.people) { const p = t.people[uid]; people[uid] = { here: this.here(uid), waits: p.w ? p.w.at : null, stand: !!p.stand }; }
      out.people = people; out.asks = t.asks.map(x => ({ id: x.id, uid: x.uid }));
    } else if (a.ask) { const k = t.asks.find(x => x.id === a.ask); if (k) out.asking = k.uid; }
    return out;
  }
  tell(only) { for (const ws of only ? [only] : this.sockets()) { const a = about(ws); if (a.in) say(ws, this.view(a)); } }

  /* ---------- after anything happens ---------- */
  settle() {
    const t = this.t, now = Date.now(), s = t.state, waits = {};
    for (const w of waitingFor(s)) { const p = s.players[w.p]; if (!p.bot && !t.people[p.uid].stand && !waits[p.uid]) waits[p.uid] = w; }
    const due = [Math.ceil((t.used + (KEEP[s.phase] || KEEP.play)) / DAY) * DAY];
    for (const uid in t.people) {
      const p = t.people[uid], w = waits[uid];
      if (!w) { delete p.w; continue; }
      if (!p.w || p.w.m !== w.m) p.w = { m: w.m, at: now, choose: !!w.choose };
      if (this.here(uid)) p.told = w.m;                                 // they can see for themselves
      else if (p.told !== w.m && p.subs.length) due.push(p.w.at + NUDGE);
    }
    if (!Bot.due(this.manned())) t.botAt = null; else if (!t.botAt) { const j = this.job(); t.botAt = now + (j && j.wait || (s.phase === 'setup' ? SETUP : PACE)); }      // an offer it made waits for an answer
    if (t.botAt) due.push(t.botAt);
    const next = Math.min(...due);
    if (next !== t.alarm) { t.alarm = next; this.ctx.storage.setAlarm(Math.max(next, now)); }
    this.ctx.storage.put('table', t);
  }
  /* what a computer coven does next, or the computer standing in for someone who has gone */
  job() { return Bot.next(this.manned()); }
  manned() {
    const t = this.t, s = t.state, stands = s.players.some(p => !p.bot && t.people[p.uid].stand);
    return stands ? Object.assign({}, s, { players: s.players.map(p => !p.bot && t.people[p.uid].stand ? Object.assign({}, p, { bot: true }) : p) }) : s;
  }
  move(seat, a) {
    const t = this.t, was = t.state, n = E.act(was, seat, a, rnd);
    n.v = (was.v || 0) + 1; t.state = n; t.botAt = null;
    if (n.barb.attacks > was.barb.attacks) t.botAt = Date.now() + BREACH;     // let the seventh seal burn first
  }
  botMove() {
    const t = this.t, j = this.job(); if (!j) return false;
    try { this.move(j.seat, j.action); return true; } catch (e) { /* then the plainest thing it can do */ }
    const u = t.state.turn;
    try { if (!u || u.p !== j.seat) return false; this.move(j.seat, { type: u.rolled ? 'endTurn' : 'roll' }); return true; } catch (e) { return false; }
  }
  async alarm() {
    if (!await this.load()) return;
    const t = this.t, now = Date.now(); t.alarm = null;
    if (now >= Math.ceil((t.used + (KEEP[t.state.phase] || KEEP.play)) / DAY) * DAY) { await this.clear(); return; }
    let moved = false;
    if (t.botAt && now >= t.botAt - 30) {
      let n = 0; do { if (!this.botMove()) { if (!n) t.stuck = (t.stuck || 0) + 1; break; } moved = true; t.stuck = 0; } while (++n < 400 && Bot.due(this.manned()) && !Object.keys(t.people).some(uid => this.here(uid)));   // no one watching: no need to wait
      if (t.stuck > 5) t.botAt = now + DAY; else if (!moved) t.botAt = now + 2000;
    }
    const send = [];
    for (const uid in t.people) {
      const p = t.people[uid]; if (!p.w || p.told === p.w.m || now < p.w.at + NUDGE - 30 || this.here(uid)) continue;
      p.told = p.w.m; const words = this.words(uid); p.subs.forEach(sub => send.push([uid, sub, words]));
    }
    this.settle(); if (moved) this.tell();
    if (send.length) await this.post(send);
  }
  async clear() {
    for (const ws of this.sockets()) { say(ws, { t: 'gone' }); bye(ws, 1000, 'cleared away'); }
    this.t = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll();
  }

  /* ---------- nudges ---------- */
  words(uid) {
    const t = this.t, s = t.state, i = this.seat(uid), p = t.people[uid], n = s.players.length, been = [];
    if (s.phase === 'play' && !p.w.choose) for (let k = Math.min(n - 1, s.turn.n - 1); k >= 1; k--) { const q = s.players[(i - k + n) % n]; if (!q.bot && !t.people[q.uid].stand) been.push(t.people[q.uid].name); }
    const body = s.phase === 'setup' ? 'Choose where your coven lives.' : p.w.choose ? 'The others can’t go on without you.' : been.length ? andList(been) + (been.length > 2 ? ' have all been' : been.length > 1 ? ' have both been' : ' has been') + '. The table’s waiting.' : 'The table’s waiting.';
    return { title: (p.w.choose ? 'Your choice, ' : 'Your turn, ') + p.name, body, table: t.slug };
  }
  async post(list) {
    try {
      if (!this.vapid) this.vapid = await (await this.env.KEEPER.get(this.env.KEEPER.idFromName('keys')).fetch('https://keeper/keys')).json();
      const home = this.env.HOME || HOME, done = await Promise.all(list.map(([, sub, words]) => nudge(sub, words, this.vapid, home, words.table)));
      if (!this.t || done.every(x => x !== false)) return;
      list.forEach(([uid, sub], i) => { const p = this.t.people[uid]; if (done[i] === false && p) p.subs = p.subs.filter(x => x.endpoint !== sub.endpoint); });      // that phone has said no more
      this.settle();
    } catch (e) { console.log('nudge', e && e.message); }
  }

  /* ---------- what the phones say ---------- */
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 4096) { bye(ws, 4009, 'too much'); return; }
    const now = Date.now(), b = this.busy.get(ws) || { n: 0, at: now }; if (now - b.at > 1e4) { b.n = 0; b.at = now; } b.n++; this.busy.set(ws, b);
    if (b.n > 60) { bye(ws, 4008, 'too fast'); return; }
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    const h = m.t === 'hi' && typeof m.k === 'string' && m.k ? await hash(m.k) : null, key = m.t === 'sit' || m.t === 'ask' ? await newKey() : null;
    if (!await this.load()) { say(ws, { t: 'gone' }); bye(ws, 1000, 'no such table'); return; }
    /* from here to the end there is no waiting, so nothing can slip in between */
    const fine = [];                                                      // "that's done" goes out after the table it changed
    try { this.hear(ws, note(ws, { at: now }), m, h, key, more => fine.push(Object.assign({ t: 'ok', n: m.n }, more))); }
    catch (e) { say(ws, { t: 'no', n: m.n, m: e && e.name === 'Error' ? e.message : 'That didn’t work' }); }
    fine.forEach(x => say(ws, x));
  }
  hear(ws, a, m, h, key, ok) {
    const t = this.t, s = t.state, i = a.uid ? this.seat(a.uid) : -1, mine = i >= 0 ? t.people[a.uid] : null, host = i >= 0 && a.uid === t.host, now = Date.now();
    const lobby = () => { if (s.phase !== 'lobby') no('The game has begun'); }, seated = () => { if (i < 0) no('You’re not at this table'); };
    if (m.t === 'hi') {
      if (m.id && m.id !== t.id) { say(ws, { t: 'gone' }); return; }          // the name belongs to a newer table now
      if (m.p !== undefined && m.p < SPEAKS) { say(ws, { t: 'old' }); return; }
      const who = this.known(h); note(ws, { uid: who.uid || null, ask: who.ask || null, in: 1, away: m.away ? 1 : 0 });
      if (who.uid) { if (!m.away) this.back(t.people[who.uid]); this.settle(); this.tell(); } else this.tell(ws);
      return;
    }
    if (!a.in) return;
    switch (m.t) {
      case 'away': case 'here': {
        note(ws, { away: m.t === 'away' ? 1 : 0 }); if (!mine) { if (m.t === 'here') this.tell(ws); return; }
        if (m.t === 'here') this.back(mine);
        this.settle(); this.tell(); return;
      }
      case 'sit': {
        lobby(); if (i >= 0) no('You already have a seat'); if (s.players.length >= 4) no('All four seats are taken');
        const name = cleanName(m.name); if (!name) no('Type a name first');
        this.unique(name);
        const uid = rid(6), n = join(s, { uid }, m); n.v = (s.v || 0) + 1; t.state = n; t.people[uid] = { name, keys: [key.h], subs: [] }; note(ws, { uid, ask: null });
        say(ws, { t: 'key', n: m.n, uid, k: key.k }); break;
      }
      case 'me': {
        seated(); lobby(); const name = cleanName(m.name); if (!name) no('Type a name first');
        this.unique(name, a.uid); const n = placed(s); if (!below(m.c, 6)) no('Unknown coven'); if (!dress(n, n.players[i], m.c)) no('Another player has that coven');
        n.v = (s.v || 0) + 1; t.state = n; mine.name = name; ok(); break;
      }
      case 'out': {
        seated(); lobby(); const j = this.seat(m.uid); if (j < 0) { ok(); return; }
        if (m.uid !== a.uid && !host) no('Only whoever opened the table can do that');
        const n = E.act(s, j, { type: 'leave' }); n.v = (s.v || 0) + 1; t.state = n; delete t.people[m.uid];
        for (const w of this.sockets()) if (about(w).uid === m.uid) { note(w, { uid: null }); if (w !== ws) say(w, { t: 'out' }); }
        if (t.host === m.uid) { const next = n.players.find(p => !p.bot); if (!next) { t.used = 0; ok(); this.settle(); this.tell(); return; } t.host = next.uid; }          // the last to leave: it clears itself at once
        ok(); break;
      }
      case 'bot': {
        seated(); lobby(); if (!host) no('Only whoever opened the table can do that');
        const n = bot(s, m); n.v = (s.v || 0) + 1; t.state = n; ok(); break;
      }
      case 'skill': {
        seated(); lobby(); if (!host) no('Only whoever opened the table can do that');
        const j = this.seat(m.uid); if (j < 0) { ok(); return; }
        const n = E.act(placed(s), j, { type: 'skill', skill: m.skill }); if (!dress(n, n.players[j], m.c)) no('Another player has that coven'); n.v = (s.v || 0) + 1; t.state = n; ok(); break;
      }
      case 'start': {
        seated(); if (!host) no('Only whoever opened the table can begin'); lobby();
        const o = placed(s); o.players.sort((p, q) => p.at - q.at); const n = E.act(o, 0, { type: 'start' }, rnd); n.v = (s.v || 0) + 1; t.state = n; t.botAt = null; ok(); break;
      }
      case 'do': {
        seated(); this.back(mine); this.move(i, tidy(m.a)); ok(); break;
      }
      case 'again': {
        seated(); if (s.phase !== 'over') no('This game isn’t over yet');
        let n = E.newGame({ rand: rnd }); s.players.forEach((p, j) => { n = E.act(n, 0, { type: 'join', uid: p.uid, bot: p.bot, skill: p.skill }); n.players[j].c = p.c; n.players[j].at = p.at; });
        n.v = (s.v || 0) + 1; t.state = n; t.host = a.uid; t.botAt = null; for (const uid in t.people) { const p = t.people[uid]; delete p.stand; delete p.told; delete p.w; }
        ok(); break;
      }
      /* the game has begun, and someone on a new phone says one of the seats is theirs. Whoever is at the table decides */
      case 'ask': {
        if (i >= 0) no('You already have a seat'); if (s.phase === 'lobby') no('The game hasn’t begun yet. Take a seat');
        if (!t.people[m.uid]) no('That seat isn’t anyone’s'); if (a.ask) t.asks = t.asks.filter(x => x.id !== a.ask);
        t.asks = t.asks.filter(x => now - x.at < DAY);
        if (t.asks.length >= ASKS) { const old = t.asks.find(x => !this.sockets().some(w => about(w).ask === x.id)); if (!old) no('Others are asking too. Try again in a while'); t.asks = t.asks.filter(x => x !== old); }
        const id = rid(6); t.asks.push({ id, uid: m.uid, h: key.h, at: now }); note(ws, { ask: id });
        say(ws, { t: 'key', n: m.n, uid: m.uid, k: key.k, ask: 1 }); break;
      }
      case 'unask': t.asks = t.asks.filter(x => x.id !== a.ask); note(ws, { ask: null }); break;
      case 'let': {
        seated(); const k = t.asks.find(x => x.id === m.id); if (!k) { ok(); this.tell(ws); return; }
        t.asks = t.asks.filter(x => x !== k); const p = t.people[k.uid];
        if (m.yes && p) { p.keys = p.keys.concat(k.h).slice(-KEYS); this.back(p); }
        for (const w of this.sockets()) if (about(w).ask === k.id) { note(w, m.yes ? { uid: k.uid, ask: null } : { ask: null }); if (!m.yes) say(w, { t: 'refused' }); }
        ok(); break;
      }
      /* the table has waited a good while for someone who isn't here: let the computer play for them until they're back */
      case 'stand': {
        seated(); const p = t.people[m.uid]; if (!p || m.uid === a.uid) no('Choose someone else at the table');
        if (this.here(m.uid)) no(p.name + ' is here'); if (!p.w || now - p.w.at < STAND - 1500) no('Give ' + p.name + ' a little longer');
        p.stand = 1; t.botAt = null; ok(); break;
      }
      case 'nudges': {
        seated(); const sub = goodSub(m.sub); if (!sub) no('Your phone’s nudges didn’t work');
        mine.subs = mine.subs.filter(x => x.endpoint !== sub.endpoint).concat(sub).slice(-PHONES); ok(); this.settle(); return;
      }
      case 'nonudges': { seated(); mine.subs = mine.subs.filter(x => x.endpoint !== m.endpoint); ok(); this.settle(); return; }
      default: return;
    }
    if (i >= 0 || m.t === 'sit') t.used = now;
    this.settle(); this.tell();
  }
  back(p) { if (p.stand) { delete p.stand; this.t.botAt = null; } }          // they're here again, so the computer gives them their seat
  unique(name, but) {
    const low = name.toLocaleLowerCase('en');
    for (const uid in this.t.people) if (uid !== but && this.t.people[uid].name.toLocaleLowerCase('en') === low) no('There’s a ' + name + ' here already. Add a letter, so you can be told apart');
  }
  async webSocketClose(ws) { bye(ws, 1000); await this.left(ws); }
  async webSocketError(ws) { await this.left(ws); }
  async left(ws) {
    const a = about(ws); try { note(ws, { away: 1 }); } catch (e) { /* it has closed */ }
    if (!a.uid || !await this.load() || !this.t.people[a.uid]) return;
    this.settle(); this.tell();
  }
}
