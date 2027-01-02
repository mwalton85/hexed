/* Build Your Coven — rules engine (Cities & Knights rules, coven names in the UI). */
(function (root) {
'use strict';
const RES = ['grain', 'ore', 'wool', 'lumber', 'brick'];
const COM = ['paper', 'cloth', 'coin'];
const ALL = RES.concat(COM);
const T_RES = { fields: 'grain', mountains: 'ore', pasture: 'wool', forest: 'lumber', hills: 'brick' };
const T_COM = { mountains: 'coin', pasture: 'cloth', forest: 'paper' };
const TRACKS = ['trade', 'politics', 'science'];
const TRACK_COM = { trade: 'cloth', politics: 'coin', science: 'paper' };
const COST = {
  road: { brick: 1, lumber: 1 }, settlement: { brick: 1, lumber: 1, wool: 1, grain: 1 },
  city: { ore: 3, grain: 2 }, wall: { brick: 2 }, knight: { ore: 1, wool: 1 },
  promote: { ore: 1, wool: 1 }, activate: { grain: 1 }, medicine: { ore: 2, grain: 1 }
};
const DECKS = {
  science: { alchemist: 2, inventor: 2, crane: 2, engineer: 1, irrigation: 2, medicine: 2, mining: 2, printer: 1, roadBuilding: 2, smith: 2 },
  trade: { merchant: 6, resourceMonopoly: 4, tradeMonopoly: 2, masterMerchant: 2, merchantFleet: 2, commercialHarbor: 2 },
  politics: { bishop: 2, constitution: 1, deserter: 2, diplomat: 2, intrigue: 2, saboteur: 2, spy: 3, warlord: 2, wedding: 2 }
};
const CARD_TRACK = {};
Object.keys(DECKS).forEach(t => Object.keys(DECKS[t]).forEach(c => { CARD_TRACK[c] = t; }));
const VP_CARDS = { printer: 1, constitution: 1 };
const WIN = 13;
const LIMIT = { settlement: 5, city: 4, road: 15, wall: 3, knight: 2 };
const MAX_PROG = 4;
const SKILLS = ['easy', 'hard'];                                         // a computer coven with neither plays in between
const COVEN_ORDER = [0, 1, 2, 3, 4, 5];

/* ---------- geometry (fixed 19-hex island) ---------- */
const G = (function () {
  const SQ = Math.sqrt(3);
  const hexes = [];
  for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) {
    if (Math.abs(q + r) <= 2) hexes.push({ q, r, x: SQ * (q + r / 2), y: 1.5 * r, v: [], e: [], nb: [] });
  }
  const verts = [], vmap = new Map(), edges = [], emap = new Map();
  const key = (x, y) => Math.round(x * 1000) + ',' + Math.round(y * 1000);
  hexes.forEach((h, hi) => {
    const ids = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 180 * (60 * i - 30);
      const x = h.x + Math.cos(a), y = h.y + Math.sin(a), k = key(x, y);
      let id = vmap.get(k);
      if (id === undefined) { id = verts.length; vmap.set(k, id); verts.push({ x, y, hexes: [], adj: [], edges: [] }); }
      verts[id].hexes.push(hi); ids.push(id);
    }
    h.v = ids;
    for (let i = 0; i < 6; i++) {
      const a = Math.min(ids[i], ids[(i + 1) % 6]), b = Math.max(ids[i], ids[(i + 1) % 6]);
      const k = a + '-' + b;
      let id = emap.get(k);
      if (id === undefined) {
        id = edges.length; emap.set(k, id); edges.push({ a, b, hexes: [] });
        verts[a].edges.push(id); verts[b].edges.push(id); verts[a].adj.push(b); verts[b].adj.push(a);
      }
      edges[id].hexes.push(hi); h.e.push(id);
    }
  });
  const dirs = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  hexes.forEach(h => dirs.forEach(([dq, dr]) => {
    const j = hexes.findIndex(o => o.q === h.q + dq && o.r === h.r + dr);
    if (j >= 0) h.nb.push(j);
  }));
  const mid = i => { const e = edges[i]; return [(verts[e.a].x + verts[e.b].x) / 2, (verts[e.a].y + verts[e.b].y) / 2]; };
  const coast = edges.map((e, i) => i).filter(i => edges[i].hexes.length === 1);
  coast.sort((i, j) => { const a = mid(i), b = mid(j); return Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]); });
  const slots = [0, 3, 6, 10, 13, 16, 20, 23, 26].map(k => coast[k]);
  return { hexes, verts, edges, coast, slots };
})();

/* ---------- helpers ---------- */
function err(m) { throw new Error(m); }
function clone(x) { return JSON.parse(JSON.stringify(x)); }
function shuffle(a, rand) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function emptyHand() { const h = {}; ALL.forEach(k => { h[k] = 0; }); return h; }
function cnt(h) { let n = h['?'] || 0; for (const k of ALL) n += h[k] || 0; return n; }      // '?' is how many cards someone holds, when you can't see which
function hasC(h, c) { for (const k in c) if ((h[k] || 0) < c[k]) return false; return true; }
function payC(h, c) { if (!hasC(h, c)) err('Not enough cards'); for (const k in c) h[k] -= c[k]; }
function addC(h, k, n) { h[k] = (h[k] || 0) + n; }
function P(s, p) { return s.players[p]; }
function log(s, t) { s.logged = (s.logged || s.log.length) + 1; s.log.push(t); if (s.log.length > 80) s.log.splice(0, s.log.length - 80); }
/* quieter than the Chronicle: what each coven built, for whoever was away */
function deed(s, t) { (s.deeds = s.deeds || []).push({ at: s.logged || s.log.length, t }); if (s.deeds.length > 60) s.deeds.splice(0, s.deeds.length - 60); }
function d6(rand) { return 1 + Math.floor(rand() * 6); }
function randCard(h, rand) {
  const n = cnt(h); if (!n) return null;
  let r = Math.floor(rand() * n);
  for (const k of ALL) { if (r < h[k]) return k; r -= h[k]; }
  return null;
}
function steal(s, from, to, rand) {
  const k = randCard(P(s, from).hand, rand); if (!k) return null;
  P(s, from).hand[k]--; P(s, to).hand[k]++; return k;
}
function knightAt(s, v) { for (const id in s.knights) if (s.knights[id].v === v) return id; return null; }
function occ(s, v) {
  const b = s.buildings[v]; if (b) return { t: 'b', o: b.o };
  const k = knightAt(s, v); if (k) return { t: 'k', o: s.knights[k].o, id: k };
  return null;
}
function countB(s, p, t) { let n = 0; for (const v in s.buildings) { const b = s.buildings[v]; if (b.o === p && b.t === t) n++; } return n; }
function countRoads(s, p) { let n = 0; for (const e in s.roads) if (s.roads[e] === p) n++; return n; }
function countWalls(s, p) { let n = 0; for (const v in s.buildings) { const b = s.buildings[v]; if (b.o === p && b.w) n++; } return n; }
function countKnights(s, p, l) { let n = 0; for (const id in s.knights) { const k = s.knights[id]; if (k.o === p && k.l === l) n++; } return n; }
function handLimit(s, p) { return 7 + 2 * countWalls(s, p); }
function touchesOwnRoad(s, p, v) { return G.verts[v].edges.some(e => s.roads[e] === p); }
function playersAtHex(s, h) {
  const set = new Set();
  G.hexes[h].v.forEach(v => { const b = s.buildings[v]; if (b) set.add(b.o); });
  return Array.from(set);
}
function ownBuildingAtHex(s, p, h) { return G.hexes[h].v.some(v => s.buildings[v] && s.buildings[v].o === p); }

/* ---------- scores ---------- */
function vp(s, p) {
  let n = 0;
  for (const v in s.buildings) { const b = s.buildings[v]; if (b.o !== p) continue; n += b.t === 's' ? 1 : 2; if (b.m) n += 2; }
  if (s.longest === p) n += 2;
  if (s.merchant && s.merchant.o === p) n += 1;
  const x = P(s, p).vp; n += x.defender + x.printer + x.constitution;
  return n;
}
function barbStrength(s) { let n = 0; for (const v in s.buildings) if (s.buildings[v].t === 'c') n++; return n; }
function knightPower(s, p) { let n = 0; for (const id in s.knights) { const k = s.knights[id]; if (k.o === p && k.a && k.v !== null) n += k.l; } return n; }
function roadLen(s, p) {
  let best = 0;
  const blocked = v => { const o = occ(s, v); return o && o.o !== p; };
  const dfs = (v, used, len) => {
    if (len > best) best = len;
    if (len > 0 && blocked(v)) return;
    for (const e of G.verts[v].edges) {
      if (s.roads[e] !== p || used.has(e)) continue;
      used.add(e); const ed = G.edges[e]; dfs(ed.a === v ? ed.b : ed.a, used, len + 1); used.delete(e);
    }
  };
  const starts = new Set();
  for (const e in s.roads) if (s.roads[e] === p) { starts.add(G.edges[e].a); starts.add(G.edges[e].b); }
  starts.forEach(v => dfs(v, new Set(), 0));
  return best;
}
function updateLongest(s) {
  const lens = s.players.map((_, p) => roadLen(s, p));
  const max = Math.max(0, ...lens), cur = s.longest;
  if (cur !== null && lens[cur] >= 5 && lens[cur] === max) return;
  const leaders = lens.map((l, i) => l === max ? i : -1).filter(i => i >= 0);
  const next = max >= 5 && leaders.length === 1 ? leaders[0] : null;
  if (next !== cur) { s.longest = next; if (next !== null) log(s, '@' + next + ' takes the Longest Crooked Path'); }
}

/* ---------- options (shared with UI) ---------- */
function isV(v) { return Number.isInteger(v) && v >= 0 && v < G.verts.length; }
function isE(e) { return Number.isInteger(e) && e >= 0 && e < G.edges.length; }
function canSettle(s, p, v, setup) {
  if (!isV(v) || occ(s, v)) return false;
  for (const w of G.verts[v].adj) if (s.buildings[w]) return false;
  return setup ? true : touchesOwnRoad(s, p, v);
}
function canRoad(s, p, e) {
  if (!isE(e) || s.roads[e] !== undefined) return false;
  const ed = G.edges[e];
  for (const v of [ed.a, ed.b]) {
    const o = occ(s, v);
    if (o && o.t === 'b' && o.o === p) return true;
    if (o && o.o !== p) continue;
    if (G.verts[v].edges.some(x => x !== e && s.roads[x] === p)) return true;
  }
  return false;
}
function roadOptions(s, p) {
  if (s.phase === 'setup') { const v = s.setup.last; return G.verts[v].edges.filter(e => s.roads[e] === undefined); }
  return G.edges.map((e, i) => i).filter(i => canRoad(s, p, i));
}
function settleOptions(s, p) { const setup = s.phase === 'setup'; return G.verts.map((v, i) => i).filter(i => canSettle(s, p, i, setup)); }
function cityOptions(s, p) { return Object.keys(s.buildings).map(Number).filter(v => s.buildings[v].o === p && s.buildings[v].t === 's'); }
function wallOptions(s, p) { return Object.keys(s.buildings).map(Number).filter(v => { const b = s.buildings[v]; return b.o === p && b.t === 'c' && !b.w; }); }
function knightPlaceOptions(s, p) { return G.verts.map((v, i) => i).filter(i => !occ(s, i) && touchesOwnRoad(s, p, i)); }
function reach(s, p, from, exclude) {
  const seen = new Set([from]), q = [from], out = [];
  while (q.length) {
    const v = q.shift();
    for (const e of G.verts[v].edges) {
      if (s.roads[e] !== p) continue;
      const ed = G.edges[e], w = ed.a === v ? ed.b : ed.a;
      if (seen.has(w)) continue; seen.add(w);
      const o = occ(s, w);
      if (!o) { if (w !== exclude) out.push(w); q.push(w); }
      else if (o.o === p) q.push(w);
      else if (o.t === 'k') out.push(w);
    }
  }
  return out;
}
function knightMoves(s, kid) {
  const k = s.knights[kid];
  return reach(s, k.o, k.v).filter(w => { const o = occ(s, w); return !o || (o.t === 'k' && s.knights[o.id].l < k.l); });
}
function relocateOptions(s, p, from) { return reach(s, p, from, from).filter(w => !occ(s, w)); }
function canKnightAct(s, kid) { const k = s.knights[kid]; return k && k.a && k.v !== null && s.turn.activated.indexOf(kid) < 0; }
function rate(s, p, k) {
  let r = 4;
  const own = e => { const ed = G.edges[e]; return [ed.a, ed.b].some(v => s.buildings[v] && s.buildings[v].o === p); };
  for (const h of s.board.harbours) {
    if (!own(h.e)) continue;
    if (h.t === 'any') r = Math.min(r, 3);
    else if (h.t === k) r = Math.min(r, 2);
  }
  if (COM.indexOf(k) >= 0 && P(s, p).impr.trade >= 3) r = Math.min(r, 2);
  if (RES.indexOf(k) >= 0 && s.merchant && s.merchant.o === p && T_RES[s.board.hexes[s.merchant.h].t] === k) r = Math.min(r, 2);
  if (s.turn && s.turn.fleet === k && s.turn.p === p) r = Math.min(r, 2);
  return r;
}
function improveCost(s, p, track) { const l = P(s, p).impr[track] + 1; return Math.max(0, l - (s.turn.crane ? 1 : 0)); }
function metroCities(s, p) { return Object.keys(s.buildings).map(Number).filter(v => { const b = s.buildings[v]; return b.o === p && b.t === 'c' && !b.m; }); }
function activePending(s) { if (!s.pending.length) return []; const g = s.pending[0].g; return s.pending.filter(x => x.g === g); }

/* ---------- creation ---------- */
function newBoard(rand) {
  const terr = shuffle(['forest', 'forest', 'forest', 'forest', 'pasture', 'pasture', 'pasture', 'pasture', 'fields', 'fields', 'fields', 'fields', 'hills', 'hills', 'hills', 'mountains', 'mountains', 'mountains', 'desert'], rand);
  const tokens = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
  let hexes;
  for (let tries = 0; tries < 2000; tries++) {
    const t = shuffle(tokens.slice(), rand); let i = 0;
    hexes = terr.map(x => ({ t: x, n: x === 'desert' ? null : t[i++] }));
    const bad = hexes.some((h, hi) => (h.n === 6 || h.n === 8) && G.hexes[hi].nb.some(j => hexes[j].n === 6 || hexes[j].n === 8));
    if (!bad) break;
  }
  const types = shuffle(['any', 'any', 'any', 'any', 'grain', 'ore', 'wool', 'lumber', 'brick'], rand);
  const harbours = G.slots.map((e, i) => ({ e, t: types[i] }));
  return { hexes, harbours, robber: terr.indexOf('desert') };
}
function newGame(opts) {
  opts = opts || {}; const rand = opts.rand || Math.random;
  const mon = Number.isInteger(opts.month) ? opts.month : new Date().getMonth();
  const decks = {};
  TRACKS.forEach(t => { const d = []; for (const c in DECKS[t]) for (let i = 0; i < DECKS[t][c]; i++) d.push(c); decks[t] = shuffle(d, rand); });
  return {
    v: 1, phase: 'lobby', owner: opts.owner || null, players: [], board: newBoard(rand),
    buildings: {}, roads: {}, knights: {}, kseq: 0, barb: { pos: 0, attacked: false, attacks: 0 },
    metro: { trade: null, politics: null, science: null }, decks, defenderLeft: 6, longest: null, merchant: null,
    turn: null, setup: null, pending: [], gseq: 0, pseq: 0, offer: null, log: [], winner: null, lastRoll: null,
    cycle: { trade: [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][mon], politics: mon, science: 0 }
  };
}
function newPlayer(uid) {
  return { uid, hand: emptyHand(), prog: [], vp: { defender: 0, printer: 0, constitution: 0 }, impr: { trade: 0, politics: 0, science: 0 } };
}
function newTurn(p, n) { return { p, n, rolled: false, crane: false, fleet: null, freeRoads: 0, smith: 0, promoted: [], activated: [] }; }

/* ---------- pending queue ---------- */
function group(s) { return ++s.gseq; }
function pend(s, g, o) { o.id = ++s.pseq; o.g = g; s.pending.push(o); s.pending.sort((a, b) => a.g - b.g || a.id - b.id); return o; }
function advance(s, rand) {
  while (s.pending.length && s.pending[0].sys) { const e = s.pending.shift(); runSys(s, e, rand); }
}
function runSys(s, e, rand) {
  if (e.kind === 'produce') produce(s, e.sum, rand);
}

/* ---------- dice & events ---------- */
function drawProg(s, p, track, quiet) {
  const d = s.decks[track]; if (!d.length) { log(s, 'No ' + track + ' tarot are left'); return; }
  const c = d.pop();
  if (VP_CARDS[c]) { P(s, p).vp[c]++; log(s, '@' + p + ' reveals {' + c + '} (+1 VP)'); return; }
  P(s, p).prog.push(c); if (!quiet) log(s, '@' + p + ' draws a ' + track + ' card');
  if (P(s, p).prog.length > MAX_PROG) pend(s, group(s), { kind: 'progDiscard', p });
}
/* Tarot that have been played or given up go back under their own deck, so the decks don't run dry. Any card that is in no
   deck, no hand and not on the table is one of those. Games begun before the cards came back are put right the same way */
function returnTarot(s, rand) {
  TRACKS.forEach(t => {
    const d = s.decks[t]; if (!Array.isArray(d)) return;                 // the decks are face down here, so there is nothing to put back
    const out = Object.assign({}, DECKS[t]), back = [];
    d.forEach(c => { out[c]--; });
    s.players.forEach(pl => { pl.prog.forEach(c => { if (out[c] !== undefined) out[c]--; }); for (const c in VP_CARDS) if (out[c] !== undefined) out[c] -= pl.vp[c] || 0; });
    for (const c in out) for (let i = 0; i < out[c]; i++) back.push(c);
    if (back.length) s.decks[t] = shuffle(back, rand || Math.random).concat(d);      // the next card is drawn from the end
  });
  return s;
}
function doRoll(s, red, yellow, rand) {
  const t = s.turn; t.rolled = true; s.gains = null;
  const ev = d6(rand), event = ev <= 3 ? 'ship' : ['trade', 'politics', 'science'][ev - 4];
  if (!s.cycle) s.cycle = { trade: 0, politics: 0, science: 0 };
  const head = '@' + t.p + ' rolls ' + (red + yellow) + ' (red ' + red + ') · ';
  if (event === 'ship') {
    s.barb.pos++;
    s.lastRoll = { red, yellow, event, p: t.p };
    log(s, head + '[wf:' + Math.min(7, s.barb.pos) + ']');
    if (s.barb.pos >= 7) attack(s, rand);
  } else {
    const ph = s.cycle[event]++, drawers = [];
    for (let i = 0; i < s.players.length; i++) {
      const p = (t.p + i) % s.players.length, l = P(s, p).impr[event];
      if (l >= 1 && red <= l + 1 && s.decks[event].length) drawers.push(p);
    }
    s.lastRoll = { red, yellow, event, p: t.p, ph };
    log(s, head + '[ev:' + event + ':' + ph + ':' + drawers.join('.') + ']');
    drawers.forEach(p => drawProg(s, p, event, true));
  }
  pend(s, group(s), { kind: 'produce', sys: true, sum: red + yellow, p: -1 });
  advance(s, rand);
}
function attack(s, rand) {
  const str = barbStrength(s);
  const pow = s.players.map((_, p) => knightPower(s, p)), def = pow.reduce((a, b) => a + b, 0);
  s.barb.pos = 0; s.barb.attacked = true; s.barb.attacks++;
  log(s, 'The Witch Finders arrive: strength ' + str + ' against the covens\' ' + def);
  if (def >= str) {
    const max = Math.max(...pow);
    const leaders = pow.map((x, i) => x === max ? i : -1).filter(i => i >= 0);
    if (max > 0 && leaders.length === 1) {
      if (s.defenderLeft > 0) { s.defenderLeft--; P(s, leaders[0]).vp.defender++; log(s, '@' + leaders[0] + ' is Keeper of the Seals (+1 VP)'); }
    } else if (max > 0) {
      const g = group(s); leaders.forEach(p => pend(s, g, { kind: 'defenderTie', p }));
      log(s, 'The strongest are level, so each chooses a tarot');
    }
  } else {
    const elig = s.players.map((_, p) => p).filter(p => metroCities(s, p).length > 0);
    if (elig.length) {
      const min = Math.min(...elig.map(p => pow[p]));
      const g = group(s);
      elig.filter(p => pow[p] === min).forEach(p => {
        const cs = metroCities(s, p);
        if (cs.length === 1) pillage(s, p, cs[0]); else pend(s, g, { kind: 'pillage', p });
      });
    }
  }
  for (const id in s.knights) s.knights[id].a = false;
}
function pillage(s, p, v) { const b = s.buildings[v]; b.t = 's'; b.w = false; log(s, 'The Witch Finders burn a tower of @' + p); }
function produce(s, sum, rand) {
  if (sum === 7) {
    const g = group(s);
    s.players.forEach((pl, p) => { const n = cnt(pl.hand); if (n > handLimit(s, p)) pend(s, g, { kind: 'discard', p, n: Math.floor(n / 2) }); });
    if (s.barb.attacked) pend(s, group(s), { kind: 'robber', p: s.turn.p });
    else log(s, 'The Warlock waits until the Witch Finders first arrive');
    return;
  }
  const got = s.players.map(() => false), gains = s.players.map(() => ({}));
  G.hexes.forEach((gh, hi) => {
    const h = s.board.hexes[hi];
    if (h.n !== sum || hi === s.board.robber) return;
    gh.v.forEach(v => {
      const b = s.buildings[v]; if (!b) return;
      const hand = P(s, b.o).hand, r = T_RES[h.t];
      const give = (k, n) => { addC(hand, k, n); addC(gains[b.o], k, n); };
      if (b.t === 's') give(r, 1);
      else if (T_COM[h.t]) { give(r, 1); give(T_COM[h.t], 1); }
      else give(r, 2);
      got[b.o] = true;
    });
  });
  s.gains = gains;                                                        // everyone sees what the land gave
  const g = group(s);
  s.players.forEach((pl, p) => { if (!got[p] && pl.impr.science >= 3) pend(s, g, { kind: 'aqueduct', p }); });
}

/* ---------- main dispatcher ---------- */
function act(state, seat, a, rand) {
  rand = rand || Math.random;
  const s = clone(state);
  if (s.phase === 'over') err('The game is over');
  if (a.type === 'join') return join(s, a);
  if (a.type === 'leave') { if (s.phase !== 'lobby') err('Game started'); s.players.splice(seat, 1); return s; }
  if (a.type === 'start') return start(s, rand);
  if (a.type === 'coven') {
    if (s.phase !== 'lobby') err('The game has started');
    const c = a.c | 0; if (c < 0 || c >= 6 || !s.players[seat]) err('Unknown coven');
    if (s.players.some((q, i) => i !== seat && q.c === c)) err('Another player has that coven');
    s.players[seat].c = c; return s;
  }
  if (a.type === 'skill') {
    if (s.phase !== 'lobby') err('The game has started');
    const q = s.players[seat]; if (!q || !q.bot) err('Choose a computer coven');
    if (SKILLS.indexOf(a.skill) >= 0) q.skill = a.skill; else delete q.skill; return s;
  }
  if (s.phase === 'lobby') err('Not started');
  if (s.phase === 'setup') return setupAct(s, seat, a, rand);
  if (a.type === 'resolve') { resolve(s, seat, a, rand); advance(s, rand); after(s, rand); return s; }
  if (a.offer !== undefined && (!s.offer || s.offer.id !== a.offer)) err('That offer has gone');
  if (a.type === 'acceptOffer') { acceptOffer(s, seat); return s; }
  if (a.type === 'declineOffer') { declineOffer(s, seat); return s; }
  if (a.type === 'counterOffer') { counterOffer(s, seat, a.want); return s; }
  const t = s.turn;
  if (seat !== t.p) err('Not your turn');
  if (s.pending.length) err('Waiting for others to choose');
  switch (a.type) {
    case 'roll': if (t.rolled) err('Already rolled'); doRoll(s, d6(rand), d6(rand), rand); break;
    case 'endTurn': endTurn(s); return s;
    case 'play': play(s, seat, a, rand); break;
    default:
      if (!t.rolled) err('Roll first');
      main(s, seat, a, rand);
  }
  advance(s, rand); after(s, rand);
  return s;
}
function after(s, rand) {
  returnTarot(s, rand);
  updateLongest(s);
  if (s.phase === 'play' && vp(s, s.turn.p) >= WIN) { s.phase = 'over'; s.winner = s.turn.p; log(s, '@' + s.turn.p + ' has raised the coven and wins!'); }
}
function join(s, a) {
  if (s.phase !== 'lobby') err('Game already started');
  if (s.players.length >= 4) err('All four seats are taken');
  const pl = newPlayer(a.uid); if (a.bot) { pl.bot = true; if (SKILLS.indexOf(a.skill) >= 0) pl.skill = a.skill; }
  const taken = s.players.map(q => q.c);
  pl.c = COVEN_ORDER.find(c => taken.indexOf(c) < 0);
  s.players.push(pl); return s;
}
function start(s, rand) {
  if (s.phase !== 'lobby') err('Already started');
  if (s.players.length < 2) err('Need at least two players');
  const n = s.players.length, first = Math.floor(rand() * n), order = [];
  for (let i = 0; i < n; i++) order.push((first + i) % n);
  s.setup = { order: order.concat(order.slice().reverse()), i: 0, step: 'build', last: null };
  s.phase = 'setup'; log(s, 'The covens gather. @' + first + ' builds first');
  return s;
}
function setupAct(s, seat, a, rand) {
  const su = s.setup, p = su.order[su.i];
  if (seat !== p) err('Not your turn');
  const second = su.i >= s.players.length;
  if (su.step === 'build') {
    if (a.type !== 'build' || a.what !== (second ? 'city' : 'settlement')) err('Place your ' + (second ? 'tower' : 'cottage'));
    if (!canSettle(s, p, a.v, true)) err('You cannot build there');
    s.buildings[a.v] = { o: p, t: second ? 'c' : 's', w: false, m: null }; deed(s, '@' + p + (second ? ' builds a Witch’s Tower' : ' builds a cottage'));
    if (second) G.verts[a.v].hexes.forEach(h => { const r = T_RES[s.board.hexes[h].t]; if (r) addC(P(s, p).hand, r, 1); });
    su.last = a.v; su.step = 'road';
  } else {
    if (a.type !== 'build' || a.what !== 'road') err('Place a path');
    const ed = isE(a.e) ? G.edges[a.e] : null;
    if (!ed || s.roads[a.e] !== undefined || (ed.a !== su.last && ed.b !== su.last)) err('The path must touch your new building');
    s.roads[a.e] = p; su.i++; su.step = 'build'; su.last = null;
    if (su.i >= su.order.length) {
      s.phase = 'play'; s.turn = newTurn(su.order[0], 1); s.setup = null;
      log(s, 'Every coven has a home. @' + s.turn.p + ' begins');
    }
  }
  updateLongest(s);
  return s;
}
function endTurn(s) {
  const t = s.turn;
  if (!t.rolled) err('Roll first');
  s.offer = null;
  (s.ended = s.ended || {})[t.p] = s.logged || s.log.length; P(s, t.p).was = clone(P(s, t.p).hand);       // so they can be told what they missed
  const n = (t.p + 1) % s.players.length;
  s.turn = newTurn(n, t.n + 1);
  log(s, '@' + n + '\'s turn');
  if (vp(s, n) >= WIN) { s.phase = 'over'; s.winner = n; log(s, '@' + n + ' has raised the coven and wins!'); }
}

function placeKnight(s, p, v, l, active) {
  const id = 'k' + (++s.kseq); s.knights[id] = { o: p, l, a: !!active, v }; return id;
}
function displace(s, kid) {
  const k = s.knights[kid], from = k.v; k.v = null;
  const opts = relocateOptions(s, k.o, from);
  if (!opts.length) { delete s.knights[kid]; log(s, 'A witch of @' + k.o + ' is driven off the island'); return; }
  pend(s, group(s), { kind: 'relocate', p: k.o, kid, from });
}
function moveRobber(s, p, hex, victim, rand) {
  if (!(hex >= 0 && hex < 19) || hex === s.board.robber) err('Move the Warlock to a different land');
  s.board.robber = hex;
  const cands = playersAtHex(s, hex).filter(q => q !== p && cnt(P(s, q).hand) > 0);
  log(s, '@' + p + ' moves the Warlock');
  if (!cands.length) return;
  if (cands.indexOf(victim) < 0) { if (cands.length === 1) victim = cands[0]; else err('Choose who to steal from'); }
  steal(s, victim, p, rand); log(s, '@' + p + ' steals a card from @' + victim);
}

function main(s, p, a, rand) {
  const pl = P(s, p), t = s.turn;
  switch (a.type) {
    case 'build': {
      if (a.what === 'road') {
        if (!canRoad(s, p, a.e)) err('You cannot build a path there');
        if (countRoads(s, p) >= LIMIT.road) err('No paths left');
        if (t.freeRoads > 0) t.freeRoads--; else payC(pl.hand, COST.road);
        s.roads[a.e] = p; deed(s, '@' + p + ' lays a crooked path');
      } else if (a.what === 'settlement') {
        if (!canSettle(s, p, a.v, false)) err('You cannot build a cottage there');
        if (countB(s, p, 's') >= LIMIT.settlement) err('No cottages left');
        payC(pl.hand, COST.settlement); s.buildings[a.v] = { o: p, t: 's', w: false, m: null }; deed(s, '@' + p + ' builds a cottage');
      } else if (a.what === 'city') {
        const b = s.buildings[a.v];
        if (!b || b.o !== p || b.t !== 's') err('Build a tower on one of your cottages');
        if (countB(s, p, 'c') >= LIMIT.city) err('No towers left');
        payC(pl.hand, COST.city); b.t = 'c'; deed(s, '@' + p + ' raises a Witch’s Tower');
      } else if (a.what === 'wall') {
        const b = s.buildings[a.v];
        if (!b || b.o !== p || b.t !== 'c' || b.w) err('Wards go under your towers');
        if (countWalls(s, p) >= LIMIT.wall) err('No wards left');
        payC(pl.hand, COST.wall); b.w = true; deed(s, '@' + p + ' wards a tower');
      } else if (a.what === 'knight') {
        if (knightPlaceOptions(s, p).indexOf(a.v) < 0) err('A witch must stand on an empty point by your path');
        if (countKnights(s, p, 1) >= LIMIT.knight) err('No maidens left');
        payC(pl.hand, COST.knight); placeKnight(s, p, a.v, 1, false); deed(s, '@' + p + ' gains a maiden');
      } else err('Unknown build');
      break;
    }
    case 'promote': {
      const k = s.knights[a.kid];
      if (!k || k.o !== p || k.v === null) err('Not your witch');
      if (k.l >= 3) err('A crone cannot rise further');
      if (t.promoted.indexOf(a.kid) >= 0) err('That witch already rose this turn');
      if (k.l === 2 && pl.impr.politics < 3) err('Crones need the Crone\'s Circle (Hexes level 3)');
      if (countKnights(s, p, k.l + 1) >= LIMIT.knight) err('No ' + (k.l === 1 ? 'mothers' : 'crones') + ' left');
      if (t.smith > 0) t.smith--; else payC(pl.hand, COST.promote);
      k.l++; t.promoted.push(a.kid); break;
    }
    case 'activate': {
      const k = s.knights[a.kid];
      if (!k || k.o !== p || k.v === null) err('Not your witch');
      if (k.a) err('Already awake');
      payC(pl.hand, COST.activate); k.a = true; t.activated.push(a.kid); break;
    }
    case 'knightMove': {
      const k = s.knights[a.kid];
      if (!k || k.o !== p) err('Not your witch');
      if (!canKnightAct(s, a.kid)) err('That witch must be awake, and not woken this turn');
      if (knightMoves(s, a.kid).indexOf(a.v) < 0) err('She cannot reach there');
      const o = occ(s, a.v);
      k.v = a.v; k.a = false;
      if (o) { log(s, '@' + p + '\'s witch drives off a witch of @' + o.o); displace(s, o.id); }
      break;
    }
    case 'chase': {
      const k = s.knights[a.kid];
      if (!k || k.o !== p) err('Not your witch');
      if (!s.barb.attacked) err('The Warlock cannot be moved until the Witch Finders first arrive');
      if (!canKnightAct(s, a.kid)) err('That witch must be awake, and not woken this turn');
      if (G.hexes[s.board.robber].v.indexOf(k.v) < 0) err('She must stand beside the Warlock');
      k.a = false; moveRobber(s, p, a.h, a.victim, rand); break;
    }
    case 'improve': {
      const tr = a.track; if (TRACKS.indexOf(tr) < 0) err('Unknown Art');
      const l = pl.impr[tr] + 1; if (l > 5) err('Already at the top');
      const hasCity = Object.keys(s.buildings).some(v => s.buildings[v].o === p && s.buildings[v].t === 'c');
      if (!hasCity) err('You need a tower to raise your Arts');
      const m = s.metro[tr];
      const willGet = (l === 4 && !m) || (l === 5 && m && m.o !== p && P(s, m.o).impr[tr] < 5);
      let v = a.v;
      if (willGet) {
        const cs = metroCities(s, p);
        if (!cs.length) err('You need a tower without a Coven Seat');
        if (cs.indexOf(v) < 0) { if (cs.length === 1) v = cs[0]; else err('Choose a tower for the Coven Seat'); }
      }
      const c = {}; c[TRACK_COM[tr]] = improveCost(s, p, tr);
      payC(pl.hand, c); if (t.crane) t.crane = false;
      pl.impr[tr] = l;
      log(s, '@' + p + ' raises ' + tr + ' to level ' + l);
      if (willGet) {
        if (m) s.buildings[m.v].m = null;
        s.buildings[v].m = tr; s.metro[tr] = { o: p, v };
        log(s, '@' + p + ' claims the ' + tr + ' Coven Seat');
      }
      break;
    }
    case 'bank': {
      if (ALL.indexOf(a.give) < 0 || ALL.indexOf(a.get) < 0 || a.give === a.get) err('Pick two different cards');
      const r = rate(s, p, a.give), c = {}; c[a.give] = r;
      payC(pl.hand, c); addC(pl.hand, a.get, 1); t.bankTrades = (t.bankTrades || 0) + 1; log(s, '@' + p + ' turns ' + r + ' {' + a.give + '} into 1 {' + a.get + '}'); break;
    }
    case 'offer': {
      const g = cleanC(a.give), w = cleanC(a.get);
      if (!cnt(w)) err('Ask for something');
      if (!hasC(pl.hand, g)) err('You do not have those cards');
      const to = a.to === undefined || a.to === null ? -1 : a.to;
      if (to !== -1 && (to === p || !s.players[to])) err('Choose another coven');
      t.offers = (t.offers || 0) + 1;
      s.offer = { id: ++s.pseq, from: p, give: g, get: w, to, open: !cnt(g), resp: {} };
      log(s, '@' + p + (cnt(g) ? ' offers a trade' : ' asks what the covens want for ' + descC(w)) + (to >= 0 ? ' to @' + to : ''));
      break;
    }
    case 'cancelOffer': if (s.offer) log(s, '@' + p + ' withdraws the offer'); s.offer = null; break;
    case 'acceptCounter': {
      const o = s.offer; if (!o) err('No offer open');
      const r = o.resp[a.q]; if (!r || r.st !== 'counter') err('They have not made an offer');
      if (a.want) { const w = cleanC(a.want); if (ALL.some(k => (w[k] || 0) !== (r.want[k] || 0))) err('They’ve changed their price'); }
      const A = P(s, p).hand, Bh = P(s, a.q).hand;
      if (!hasC(A, r.want)) err('You do not have what they want');
      if (!hasC(Bh, o.get)) err('They no longer have those cards');
      payC(A, r.want); payC(Bh, o.get);
      for (const k in r.want) addC(Bh, k, r.want[k]);
      for (const k in o.get) addC(A, k, o.get[k]);
      log(s, '@' + p + ' and @' + a.q + ' trade'); s.offer = null; break;
    }
    default: err('Unknown action');
  }
}
function cleanC(c) {                                                     // only cards that exist, in whole numbers above nought
  const o = {}; c = c && typeof c === 'object' ? c : {};
  for (const k of ALL) { const n = Object.prototype.hasOwnProperty.call(c, k) ? c[k] : 0; if (!n) continue; if (!Number.isInteger(n) || n < 0 || n > 999) err('Choose whole cards'); o[k] = n; }
  return o;
}
function descC(c) { return Object.keys(c).map(k => c[k] + ' {' + k + '}').join(', '); }
function offerFor(s, q) {
  const o = s.offer; if (!o) err('No offer open');
  if (q === o.from || (o.to >= 0 && o.to !== q)) err('This offer is not for you');
  return o;
}
function eligible(s) { const o = s.offer; return s.players.map((_, i) => i).filter(i => i !== o.from && (o.to < 0 || o.to === i)); }
function closeIfAllDeclined(s) {
  const o = s.offer, el = eligible(s);
  if (el.every(i => o.resp[i] && o.resp[i].st === 'declined')) { log(s, el.length === 1 ? '@' + el[0] + ' turns down the offer' : 'No one takes the offer'); s.offer = null; }
}
function declineOffer(s, q) {
  const o = offerFor(s, q); o.resp[q] = { st: 'declined' };
  closeIfAllDeclined(s);
  if (s.offer) log(s, '@' + q + ' declines');
}
function counterOffer(s, q, want) {
  const o = offerFor(s, q), w = cleanC(want);
  if (!cnt(w)) err('Ask for something in return');
  if (!hasC(P(s, q).hand, o.get)) err('You do not have what they ask for');
  o.resp[q] = { st: 'counter', want: w };
  log(s, '@' + q + ' would give ' + descC(o.get) + ' for ' + descC(w));
}
function acceptOffer(s, q) {
  const o = offerFor(s, q);
  if (o.open) err('They want you to name your price');
  if (s.pending.length) err('Waiting for others');
  const a = P(s, o.from).hand, b = P(s, q).hand;
  if (!hasC(a, o.give)) err('They no longer have those cards');
  if (!hasC(b, o.get)) err('You do not have what they ask for');
  payC(a, o.give); payC(b, o.get);
  for (const k in o.give) addC(b, k, o.give[k]);
  for (const k in o.get) addC(a, k, o.get[k]);
  log(s, '@' + o.from + ' and @' + q + ' trade'); s.offer = null;
}

/* ---------- tarot (progress cards) ---------- */
function play(s, p, a, rand) {
  const pl = P(s, p), t = s.turn, c = a.card, i = pl.prog.indexOf(c);
  if (i < 0) err('You do not hold that card');
  if (c === 'alchemist') { if (t.rolled) err('Play this before rolling'); }
  else if (!t.rolled) err('Roll first');
  const opp = s.players.map((_, q) => q).filter(q => q !== p);
  const myVp = vp(s, p);
  const done = () => { pl.prog.splice(pl.prog.indexOf(c), 1); log(s, '@' + p + ' plays {' + c + '}'); };
  switch (c) {
    case 'alchemist': {
      const r = a.red | 0, y = a.yellow | 0;
      if (r < 1 || r > 6 || y < 1 || y > 6) err('Pick dice from 1 to 6');
      done(); doRoll(s, r, y, rand); return;
    }
    case 'inventor': {
      const h1 = s.board.hexes[a.h1], h2 = s.board.hexes[a.h2];
      const ok = h => h && h.n && [2, 12, 6, 8].indexOf(h.n) < 0;
      if (a.h1 === a.h2 || !ok(h1) || !ok(h2)) err('Choose two lands without 2, 6, 8 or 12');
      done(); const n = h1.n; h1.n = h2.n; h2.n = n; return;
    }
    case 'crane': done(); t.crane = true; return;
    case 'engineer': {
      const b = s.buildings[a.v];
      if (!b || b.o !== p || b.t !== 'c' || b.w) err('Choose one of your towers without a ward');
      if (countWalls(s, p) >= LIMIT.wall) err('No wards left');
      done(); b.w = true; return;
    }
    case 'irrigation': case 'mining': {
      const terr = c === 'irrigation' ? 'fields' : 'mountains', res = c === 'irrigation' ? 'grain' : 'ore';
      let n = 0; s.board.hexes.forEach((h, hi) => { if (h.t === terr && ownBuildingAtHex(s, p, hi)) n += 2; });
      done(); addC(pl.hand, res, n); log(s, '@' + p + ' gains ' + n + ' {' + res + '}'); return;
    }
    case 'medicine': {
      const b = s.buildings[a.v];
      if (!b || b.o !== p || b.t !== 's') err('Choose one of your cottages');
      if (countB(s, p, 'c') >= LIMIT.city) err('No towers left');
      payC(pl.hand, COST.medicine); done(); b.t = 'c'; deed(s, '@' + p + ' raises a Witch’s Tower'); return;
    }
    case 'roadBuilding': done(); t.freeRoads += 2; return;
    case 'smith': done(); t.smith += 2; return;
    case 'merchant': {
      const h = s.board.hexes[a.h];
      if (!h || h.t === 'desert' || !ownBuildingAtHex(s, p, a.h)) err('Choose a land beside your building');
      done(); s.merchant = { h: a.h, o: p }; return;
    }
    case 'merchantFleet': if (ALL.indexOf(a.res) < 0) err('Choose a card'); done(); t.fleet = a.res; return;
    case 'resourceMonopoly': case 'tradeMonopoly': {
      const list = c === 'resourceMonopoly' ? RES : COM, n = c === 'resourceMonopoly' ? 2 : 1;
      if (list.indexOf(a.res) < 0) err('Choose a kind of card');
      done(); let tot = 0;
      opp.forEach(q => { const h = P(s, q).hand, m = Math.min(n, h[a.res]); h[a.res] -= m; tot += m; });
      addC(pl.hand, a.res, tot); log(s, '@' + p + ' collects ' + tot + ' {' + a.res + '}'); return;
    }
    case 'masterMerchant': {
      const q = a.target; if (opp.indexOf(q) < 0 || vp(s, q) <= myVp) err('Choose a coven with more points');
      const h = P(s, q).hand, take = cleanC(a.take), need = Math.min(2, cnt(h));
      if (a.look) { if (!need) err('Their hand is empty'); done(); pend(s, group(s), { kind: 'take', p, from: q, n: need }); return; }
      if (cnt(take) !== need || !hasC(h, take)) err('Take ' + need + ' cards they hold');
      done(); payC(h, take); for (const k in take) addC(pl.hand, k, take[k]); log(s, '@' + p + ' takes ' + need + (need === 1 ? ' card' : ' cards') + ' from @' + q); return;
    }
    case 'commercialHarbor': {
      const offers = a.offers || {}, need = {};
      for (const q in offers) {
        if (opp.indexOf(+q) < 0 || RES.indexOf(offers[q]) < 0) err('Bad offer');
        if (cnt(comOnly(P(s, +q).hand))) addC(need, offers[q], 1);
      }
      if (!hasC(pl.hand, need)) err('You do not have those elements');
      done(); const g = group(s);
      for (const q in offers) {
        if (!cnt(comOnly(P(s, +q).hand))) continue;
        pl.hand[offers[q]]--; addC(P(s, +q).hand, offers[q], 1);
        pend(s, g, { kind: 'harbour', p: +q, to: p });
      }
      return;
    }
    case 'bishop': {
      if (!s.barb.attacked) err('The Warlock cannot be moved until the Witch Finders first arrive');
      if (!(a.h >= 0 && a.h < 19) || a.h === s.board.robber) err('Move the Warlock to a different land');
      done(); s.board.robber = a.h;
      playersAtHex(s, a.h).filter(q => q !== p).forEach(q => { if (steal(s, q, p, rand)) log(s, '@' + p + ' takes a card from @' + q); });
      return;
    }
    case 'deserter': {
      const q = a.target;
      const ks = Object.keys(s.knights).filter(id => s.knights[id].o === q && s.knights[id].v !== null);
      if (opp.indexOf(q) < 0 || !ks.length) err('Choose a coven with a witch on the island');
      done();
      if (ks.length === 1) deserterRemove(s, q, p, ks[0]);
      else pend(s, group(s), { kind: 'deserter', p: q, to: p });
      return;
    }
    case 'diplomat': {
      const e = a.e, o = isE(e) ? s.roads[e] : undefined;
      if (o === undefined || !isOpenRoad(s, e)) err('Choose an open path (one loose end)');
      done(); delete s.roads[e];
      if (o === p) { t.freeRoads++; log(s, '@' + p + ' may lay that path again for free'); }
      else log(s, '@' + p + ' removes a path of @' + o);
      return;
    }
    case 'intrigue': {
      const k = s.knights[a.kid];
      if (!k || k.o === p || k.v === null || !touchesOwnRoad(s, p, k.v)) err('Choose a rival witch on your path');
      done(); displace(s, a.kid); return;
    }
    case 'saboteur': {
      done(); const g = group(s);
      opp.forEach(q => { const n = Math.floor(cnt(P(s, q).hand) / 2); if (vp(s, q) >= myVp && n > 0) pend(s, g, { kind: 'discard', p: q, n, by: p }); });
      return;
    }
    case 'spy': {
      const q = a.target, cards = q >= 0 && q < s.players.length ? P(s, q).prog : [];
      if (a.look && opp.indexOf(q) >= 0 && cards.length) { done(); pend(s, group(s), { kind: 'takeCard', p, from: q }); return; }
      if (opp.indexOf(q) < 0 || cards.indexOf(a.take) < 0) err('Choose a card they hold');
      done(); cards.splice(cards.indexOf(a.take), 1); pl.prog.push(a.take); log(s, '@' + p + ' takes a tarot from @' + q);
      if (pl.prog.length > MAX_PROG) pend(s, group(s), { kind: 'progDiscard', p });
      return;
    }
    case 'warlord': {
      done(); for (const id in s.knights) { const k = s.knights[id]; if (k.o === p && k.v !== null && !k.a) { k.a = true; t.activated.push(id); } }
      return;
    }
    case 'wedding': {
      done(); const g = group(s);
      opp.forEach(q => {
        const h = P(s, q).hand; if (vp(s, q) <= myVp || !cnt(h)) return;
        if (cnt(h) <= 2) { for (const k of ALL) { addC(pl.hand, k, h[k]); h[k] = 0; } log(s, '@' + q + ' gives @' + p + ' their cards'); }
        else pend(s, g, { kind: 'wedding', p: q, to: p });
      });
      return;
    }
    default: err('Unknown card');
  }
}
function comOnly(h) { const o = {}; COM.forEach(k => { o[k] = h[k] || 0; }); return o; }
function isOpenRoad(s, e) {
  const o = s.roads[e], ed = G.edges[e];
  return [ed.a, ed.b].some(v => {
    const b = s.buildings[v]; if (b && b.o === o) return false;
    const k = knightAt(s, v); if (k && s.knights[k].o === o) return false;
    return !G.verts[v].edges.some(x => x !== e && s.roads[x] === o);
  });
}
function openRoads(s) { return Object.keys(s.roads).map(Number).filter(e => isOpenRoad(s, e)); }
function deserterRemove(s, q, p, kid) {
  const l = s.knights[kid].l; delete s.knights[kid];
  log(s, 'A witch of @' + q + ' deserts to @' + p);
  let lvl = l; while (lvl > 0 && countKnights(s, p, lvl) >= LIMIT.knight) lvl--;
  if (lvl > 0 && knightPlaceOptions(s, p).length) pend(s, group(s), { kind: 'deserterPlace', p, l: lvl });
}

/* ---------- resolving pending choices ---------- */
function resolve(s, seat, a, rand) {
  const e = activePending(s).find(x => x.id === a.id);
  if (!e) err('That choice is no longer open');
  if (e.p !== seat) err('That choice is not yours');
  const pl = P(s, seat);
  switch (e.kind) {
    case 'discard': {
      const c = cleanC(a.cards); if (cnt(c) !== e.n || !hasC(pl.hand, c)) err('Give up exactly ' + e.n + ' cards');
      payC(pl.hand, c); log(s, '@' + seat + ' gives up ' + e.n + (e.n === 1 ? ' card' : ' cards')); break;
    }
    case 'progDiscard': {
      const i = pl.prog.indexOf(a.card); if (i < 0) err('Choose a card you hold');
      pl.prog.splice(i, 1); break;
    }
    case 'robber': moveRobber(s, seat, a.h, a.victim, rand); break;
    case 'aqueduct': if (RES.indexOf(a.res) < 0) err('Choose an element'); addC(pl.hand, a.res, 1); log(s, '@' + seat + ' draws from the Wellspring'); break;
    case 'defenderTie': if (TRACKS.indexOf(a.track) < 0) err('Choose an Art'); s.pending = s.pending.filter(x => x !== e); drawProg(s, seat, a.track); return;
    case 'pillage': if (metroCities(s, seat).indexOf(a.v) < 0) err('Choose one of your towers'); pillage(s, seat, a.v); break;
    case 'relocate': {
      const opts = relocateOptions(s, seat, e.from);
      if (opts.indexOf(a.v) < 0) err('Choose a free point on your paths');
      s.knights[e.kid].v = a.v; break;
    }
    case 'harbour': {
      if (COM.indexOf(a.com) < 0 || !pl.hand[a.com]) err('Give a talisman you hold');
      pl.hand[a.com]--; addC(P(s, e.to).hand, a.com, 1); log(s, '@' + seat + ' gives @' + e.to + ' a talisman'); break;
    }
    case 'wedding': {
      const c = cleanC(a.cards); if (cnt(c) !== 2 || !hasC(pl.hand, c)) err('Give exactly 2 cards');
      payC(pl.hand, c); for (const k in c) addC(P(s, e.to).hand, k, c[k]); log(s, '@' + seat + ' gives @' + e.to + ' 2 cards'); break;
    }
    case 'deserter': {
      const k = s.knights[a.kid]; if (!k || k.o !== seat || k.v === null) err('Choose one of your witches');
      s.pending = s.pending.filter(x => x !== e); deserterRemove(s, seat, e.to, a.kid); return;
    }
    case 'take': {
      const c = cleanC(a.cards), h = P(s, e.from).hand; if (cnt(c) !== e.n || !hasC(h, c)) err('Take ' + e.n + ' cards they hold');
      payC(h, c); for (const k in c) addC(pl.hand, k, c[k]); log(s, '@' + seat + ' takes ' + e.n + (e.n === 1 ? ' card' : ' cards') + ' from @' + e.from); break;
    }
    case 'takeCard': {
      const cards = P(s, e.from).prog, i = cards.indexOf(a.card); if (i < 0) err('Choose a card they hold');
      cards.splice(i, 1); pl.prog.push(a.card); s.pending = s.pending.filter(x => x !== e); log(s, '@' + seat + ' takes a tarot from @' + e.from);
      if (pl.prog.length > MAX_PROG) pend(s, group(s), { kind: 'progDiscard', p: seat });
      return;
    }
    case 'deserterPlace': {
      if (a.v === null || a.v === undefined) break;
      if (knightPlaceOptions(s, seat).indexOf(a.v) < 0) err('Choose an empty point by your path');
      placeKnight(s, seat, a.v, e.l, false); break;
    }
    default: err('Unknown choice');
  }
  s.pending = s.pending.filter(x => x !== e);
}

const api = {
  RES, COM, ALL, T_RES, T_COM, TRACKS, TRACK_COM, COST, DECKS, CARD_TRACK, VP_CARDS, WIN, LIMIT, G,
  newGame, act, returnTarot, vp, canSettle, hasC, pips: n => n ? 6 - Math.abs(7 - n) : 0, cnt, rate, handLimit, barbStrength, knightPower, roadLen, activePending,
  roadOptions, settleOptions, cityOptions, wallOptions, knightPlaceOptions, knightMoves, canKnightAct,
  relocateOptions, metroCities, improveCost, openRoads, playersAtHex, ownBuildingAtHex, countKnights, countWalls, countB, countRoads, occ
};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Coven = api;
})(this);
