/* Build Your Coven — computer covens, at three levels of skill. Picks one legal action at a time. */
(function (root) {
'use strict';
const E = root.Coven || (typeof require !== 'undefined' ? require('./engine.js') : null);
const { G, RES, COM, ALL, COST, TRACKS, TRACK_COM, T_RES, T_COM } = E;
const pips = E.pips;
const W = { grain: 1.15, ore: 1.2, wool: 0.95, lumber: 1, brick: 1 };

function valid(s, seat, a) { try { E.act(s, seat, a, () => 0.42); return true; } catch (e) { return false; } }
function first(s, seat, list) { for (const a of list) if (a && valid(s, seat, a)) return a; return null; }
const own = (s, p) => Object.keys(s.buildings).map(Number).filter(v => s.buildings[v].o === p);
const myKnights = (s, p) => Object.keys(s.knights).filter(id => s.knights[id].o === p && s.knights[id].v !== null);
const opps = (s, p) => s.players.map((_, i) => i).filter(i => i !== p);
const byDesc = f => (a, b) => f(b) - f(a);

function vval(s, v) {
  let sc = 0; const kinds = new Set();
  G.verts[v].hexes.forEach(h => {
    const hx = s.board.hexes[h], r = T_RES[hx.t]; if (!r) return;
    sc += pips(hx.n) * W[r] * (h === s.board.robber ? 0.5 : 1) * (T_COM[hx.t] ? 1.08 : 1); kinds.add(r);
  });
  sc += kinds.size * 0.7;
  s.board.harbours.forEach(hb => { const ed = G.edges[hb.e]; if (ed.a === v || ed.b === v) sc += hb.t === 'any' ? 1 : 0.8; });
  return sc;
}
function freeSpot(s, v) { return !E.occ(s, v) && !G.verts[v].adj.some(w => s.buildings[w]); }
function roadScore(s, p, e) {
  const ed = G.edges[e]; let best = 0;
  [ed.a, ed.b].forEach(u => {
    if (freeSpot(s, u)) best = Math.max(best, vval(s, u));
    G.verts[u].adj.forEach(w => { if (freeSpot(s, w)) best = Math.max(best, vval(s, w) * 0.6); });
  });
  return best;
}
function income(s, p, sum) {
  let n = 0;
  s.board.hexes.forEach((h, i) => {
    if (h.n !== sum || i === s.board.robber) return;
    G.hexes[i].v.forEach(v => { const b = s.buildings[v]; if (b && b.o === p) n += b.t === 'c' ? 2 : 1; });
  });
  return n;
}

/* what the coven is saving for */
function goal(s, p) {
  const pl = s.players[p], h = pl.hand, hasCity = own(s, p).some(v => s.buildings[v].t === 'c');
  const cands = [];
  if (E.cityOptions(s, p).length && E.countB(s, p, 'c') < 4) cands.push([COST.city, 0]);
  if (E.settleOptions(s, p).length && E.countB(s, p, 's') < 5) cands.push([COST.settlement, 0.3]);
  if (hasCity) TRACKS.forEach(t => { const l = pl.impr[t]; if (l < 5) { const c = {}; c[TRACK_COM[t]] = l + 1; cands.push([c, 0.4 + l * 0.3]); } });
  if (!E.settleOptions(s, p).length && E.countRoads(s, p) < 15) cands.push([COST.road, 0.8]);
  if (E.countKnights(s, p, 1) < 2) cands.push([COST.knight, 1.2]);
  let best = null, bs = 1e9;
  cands.forEach(([c, pr]) => { let d = 0; for (const k in c) d += Math.max(0, c[k] - (h[k] || 0)); const sc = d + pr; if (sc < bs) { bs = sc; best = c; } });
  return best || {};
}
function deficit(h, g) { const d = {}; for (const k in g) if ((h[k] || 0) < g[k]) d[k] = g[k] - (h[k] || 0); return d; }
function surplusOf(h, g, k) { return (h[k] || 0) - (g[k] || 0); }

function robberHex(s, p) {
  let best = null, bs = -1e9;
  s.board.hexes.forEach((hx, i) => {
    if (i === s.board.robber) return;
    let sc = 0, mine = false;
    G.hexes[i].v.forEach(v => { const b = s.buildings[v]; if (!b) return; if (b.o === p) mine = true; else sc += (pips(hx.n) + 0.5) * (b.t === 'c' ? 2 : 1) * (1 + E.vp(s, b.o) / 6); });
    if (mine) sc -= 30;
    if (sc > bs) { bs = sc; best = i; }
  });
  return best;
}
function victimAt(s, p, h) {
  const v = E.playersAtHex(s, h).filter(q => q !== p && E.cnt(s.players[q].hand) > 0);
  v.sort(byDesc(q => E.vp(s, q) * 10 + E.cnt(s.players[q].hand)));
  return v.length ? v[0] : -1;
}
function pickCards(h, n, keep) {
  const c = {}, left = Object.assign({}, h);
  for (let i = 0; i < n; i++) {
    let bk = null, bs = -1e9;
    ALL.forEach(k => { if (!left[k]) return; const sc = left[k] - (keep[k] || 0) * 1.5 + (COM.indexOf(k) >= 0 ? -0.5 : 0); if (sc > bs) { bs = sc; bk = k; } });
    if (!bk) break; left[bk]--; c[bk] = (c[bk] || 0) + 1;
  }
  return c;
}
function needed(s, p) { const g = goal(s, p), d = deficit(s.players[p].hand, g); const ks = Object.keys(d); return ks.length ? ks[0] : 'ore'; }
function knightSpot(s, p) {
  const o = E.knightPlaceOptions(s, p);
  const rob = G.hexes[s.board.robber].v;
  return o.sort(byDesc(v => (rob.indexOf(v) >= 0 ? 6 : 0) + G.verts[v].hexes.reduce((n, h) => n + pips(s.board.hexes[h].n), 0)))[0];
}
function weakest(s, p) {
  const elig = s.players.map((_, i) => i).filter(i => E.metroCities(s, i).length);
  if (elig.indexOf(p) < 0) return false;
  const mine = E.knightPower(s, p);
  return elig.every(i => i === p || E.knightPower(s, i) >= mine);
}

/* tarot */
function cardPlay(s, p, c) {
  const pl = s.players[p], h = pl.hand, t = s.turn, my = E.vp(s, p);
  const O = opps(s, p), leader = O.slice().sort(byDesc(q => E.vp(s, q)))[0];
  const hasCity = own(s, p).some(v => s.buildings[v].t === 'c');
  const A = x => Object.assign({ type: 'play', card: c }, x || {});
  switch (c) {
    case 'crane': return hasCity && TRACKS.some(tr => pl.impr[tr] < 5 && h[TRACK_COM[tr]] >= pl.impr[tr] && pl.impr[tr] >= 1) ? A() : null;
    case 'roadBuilding': return E.roadOptions(s, p).length && E.countRoads(s, p) < 14 ? A() : null;
    case 'smith': return myKnights(s, p).some(id => s.knights[id].l < 2 || (s.knights[id].l < 3 && pl.impr.politics >= 3)) ? A() : null;
    case 'irrigation': case 'mining': {
      const terr = c === 'irrigation' ? 'fields' : 'mountains';
      return s.board.hexes.some((hx, i) => hx.t === terr && E.ownBuildingAtHex(s, p, i)) ? A() : null;
    }
    case 'engineer': { const v = E.wallOptions(s, p)[0]; return v !== undefined && E.countWalls(s, p) < 3 ? A({ v }) : null; }
    case 'medicine': { const v = E.cityOptions(s, p).sort(byDesc(x => vval(s, x)))[0]; return v !== undefined && E.hasC(h, COST.medicine) ? A({ v }) : null; }
    case 'merchant': {
      const hs = s.board.hexes.map((hx, i) => i).filter(i => s.board.hexes[i].t !== 'desert' && E.ownBuildingAtHex(s, p, i));
      if (!hs.length || (s.merchant && s.merchant.o === p)) return null;
      return A({ h: hs.sort(byDesc(i => pips(s.board.hexes[i].n)))[0] });
    }
    case 'resourceMonopoly': return A({ res: RES.indexOf(needed(s, p)) >= 0 ? needed(s, p) : 'ore' });
    case 'tradeMonopoly': { const tr = TRACKS.slice().sort(byDesc(x => pl.impr[x]))[0]; return hasCity ? A({ res: TRACK_COM[tr] }) : null; }
    case 'merchantFleet': {
      const g = goal(s, p), d = deficit(h, g); if (!Object.keys(d).length) return null;
      const k = ALL.slice().sort(byDesc(x => surplusOf(h, g, x)))[0];
      return surplusOf(h, g, k) >= 2 ? A({ res: k }) : null;
    }
    case 'masterMerchant': {
      const ts = O.filter(q => E.vp(s, q) > my && E.cnt(s.players[q].hand) > 0).sort(byDesc(q => E.cnt(s.players[q].hand)));
      if (!ts.length) return null;
      const th = s.players[ts[0]].hand, need = Math.min(2, E.cnt(th)), take = {};
      const order = ALL.slice().sort(byDesc(k => th[k] + (COM.indexOf(k) >= 0 ? 0.5 : 0)));
      let n = 0; for (const k of order) { while (th[k] - (take[k] || 0) > 0 && n < need) { take[k] = (take[k] || 0) + 1; n++; } }
      return A({ target: ts[0], take });
    }
    case 'commercialHarbor': {
      const g = goal(s, p), offers = {}, left = Object.assign({}, h);
      O.forEach(q => {
        if (!E.cnt(s.players[q].hand)) return;                             // whether they hold a talisman is theirs to know
        const k = RES.slice().sort(byDesc(x => surplusOf(left, g, x)))[0];
        if (left[k] > (g[k] || 0)) { offers[q] = k; left[k]--; }
      });
      return Object.keys(offers).length ? A({ offers }) : null;
    }
    case 'bishop': return s.barb.attacked ? A({ h: robberHex(s, p) }) : null;
    case 'deserter': {
      const ts = O.filter(q => myKnights(s, q).length).sort(byDesc(q => Math.max(...myKnights(s, q).map(id => s.knights[id].l))));
      return ts.length && E.knightPlaceOptions(s, p).length ? A({ target: ts[0] }) : null;
    }
    case 'diplomat': { const e = E.openRoads(s).find(x => s.roads[x] === leader); return e !== undefined ? A({ e }) : null; }
    case 'intrigue': {
      const id = Object.keys(s.knights).find(k => { const kn = s.knights[k]; return kn.o !== p && kn.v !== null && G.verts[kn.v].edges.some(x => s.roads[x] === p); });
      return id ? A({ kid: id }) : null;
    }
    case 'saboteur': return O.some(q => E.vp(s, q) >= my && E.cnt(s.players[q].hand) >= 6) ? A() : null;
    case 'spy': { const ts = O.filter(q => s.players[q].prog.length).sort(byDesc(q => s.players[q].prog.length)); return ts.length ? A({ target: ts[0], take: s.players[ts[0]].prog[0] }) : null; }
    case 'warlord': return s.barb.pos >= 4 && myKnights(s, p).filter(id => !s.knights[id].a).length >= 2 ? A() : null;
    case 'wedding': return O.some(q => E.vp(s, q) > my && E.cnt(s.players[q].hand) > 0) ? A() : null;
  }
  return null;
}
function bestAlchemy(s, p) {
  let best = null, bi = 1;
  for (let sum = 2; sum <= 12; sum++) { if (sum === 7) continue; const n = income(s, p, sum); if (n > bi) { bi = n; best = sum; } }
  if (best === null || bi < 2) return null;
  const r = Math.max(1, best - 6); return { red: r, yellow: best - r };
}

/* a whole turn, one action at a time */
function turnActions(s, p) {
  const t = s.turn, pl = s.players[p], h = pl.hand, C = [];
  if (!t.rolled) {
    if (pl.prog.indexOf('alchemist') >= 0) { const b = bestAlchemy(s, p); if (b) C.push({ type: 'play', card: 'alchemist', red: b.red, yellow: b.yellow }); }
    C.push({ type: 'roll' }); return C;
  }
  const ks = myKnights(s, p), danger = s.barb.pos >= 4;
  if (t.freeRoads) E.roadOptions(s, p).sort(byDesc(e => roadScore(s, p, e))).slice(0, 1).forEach(e => C.push({ type: 'build', what: 'road', e }));
  // the Warlock on our land: chase him
  if (s.barb.attacked && E.ownBuildingAtHex(s, p, s.board.robber)) {
    ks.filter(id => E.canKnightAct(s, id) && G.hexes[s.board.robber].v.indexOf(s.knights[id].v) >= 0).forEach(id => {
      const hx = robberHex(s, p); C.push({ type: 'chase', kid: id, h: hx, victim: victimAt(s, p, hx) });
    });
  }
  // defence when the Witch Finders are close
  if (s.barb.pos >= 3) ks.filter(id => !s.knights[id].a).forEach(id => { if (h.grain >= 1) C.push({ type: 'activate', kid: id }); });
  if (danger && weakest(s, p)) { const v = knightSpot(s, p); if (v !== undefined) C.push({ type: 'build', what: 'knight', v }); }
  pl.prog.forEach(c => C.push(cardPlay(s, p, c)));
  E.cityOptions(s, p).sort(byDesc(v => vval(s, v))).slice(0, 1).forEach(v => C.push({ type: 'build', what: 'city', v }));
  const hasCity = own(s, p).some(v => s.buildings[v].t === 'c');
  if (hasCity) {
    const tracks = TRACKS.slice().sort(byDesc(tr => (s.metro[tr] ? 0 : 2) + pl.impr[tr] + (tr === 'politics' ? 0.5 : 0)));
    tracks.forEach(tr => { const v = E.metroCities(s, p).sort(byDesc(x => vval(s, x)))[0]; C.push({ type: 'improve', track: tr, v }); });
  }
  E.settleOptions(s, p).sort(byDesc(v => vval(s, v))).slice(0, 1).forEach(v => C.push({ type: 'build', what: 'settlement', v }));
  const cities = E.countB(s, p, 'c');
  if (ks.length < Math.max(1, cities) && !E.hasC(h, COST.city)) { const v = knightSpot(s, p); if (v !== undefined) C.push({ type: 'build', what: 'knight', v }); }
  if (danger || pl.impr.politics >= 3) ks.slice().sort((a, b) => s.knights[a].l - s.knights[b].l).forEach(id => { if (E.cnt(h) >= 6) C.push({ type: 'promote', kid: id }); });
  if (E.cnt(h) > E.handLimit(s, p) - 1 && h.brick >= 2) E.wallOptions(s, p).forEach(v => C.push({ type: 'build', what: 'wall', v }));
  const spare = h.brick >= 2 && h.lumber >= 2;
  if (E.settleOptions(s, p).length <= (spare ? 1 : 0) && E.countB(s, p, 's') + E.countB(s, p, 'c') < 9) E.roadOptions(s, p).sort(byDesc(e => roadScore(s, p, e))).slice(0, 1).forEach(e => { if (roadScore(s, p, e) > 0) C.push({ type: 'build', what: 'road', e }); });
  if (E.cnt(h) > E.handLimit(s, p) && h.grain >= 1) ks.filter(id => !s.knights[id].a).forEach(id => C.push({ type: 'activate', kid: id }));
  // trade with the bank towards the goal
  if ((t.bankTrades || 0) < 4) {
    const g = goal(s, p), d = deficit(h, g);
    Object.keys(d).forEach(want => {
      ALL.filter(k => k !== want).sort(byDesc(k => surplusOf(h, g, k) - E.rate(s, p, k))).forEach(k => {
        if (surplusOf(h, g, k) >= E.rate(s, p, k)) C.push({ type: 'bank', give: k, get: want });
      });
    });
  }
  C.push({ type: 'endTurn' });
  return C;
}

function resolveFor(s, e) {
  const p = e.p, pl = s.players[p], h = pl.hand, g = goal(s, p);
  const base = { type: 'resolve', id: e.id };
  const R = x => Object.assign({}, base, x);
  switch (e.kind) {
    case 'discard': return [R({ cards: pickCards(h, e.n, g) })];
    case 'wedding': return [R({ cards: pickCards(h, 2, g) })];
    case 'progDiscard': { const rank = ['inventor', 'diplomat', 'spy', 'saboteur', 'tradeMonopoly', 'merchantFleet', 'commercialHarbor', 'crane', 'intrigue', 'deserter', 'wedding', 'bishop', 'warlord', 'engineer']; const c = pl.prog.slice().sort((a, b) => (rank.indexOf(a) < 0 ? 99 : rank.indexOf(a)) - (rank.indexOf(b) < 0 ? 99 : rank.indexOf(b)))[0]; return [R({ card: c })]; }
    case 'robber': { const hx = robberHex(s, p); return [R({ h: hx, victim: victimAt(s, p, hx) })]; }
    case 'aqueduct': { const k = needed(s, p); return [R({ res: RES.indexOf(k) >= 0 ? k : 'ore' })]; }
    case 'defenderTie': return [R({ track: TRACKS.slice().sort(byDesc(t => (s.decks[t].length ? 10 : 0) + pl.impr[t]))[0] })];
    case 'pillage': return [R({ v: E.metroCities(s, p).sort((a, b) => vval(s, a) - vval(s, b))[0] })];
    case 'relocate': return [R({ v: E.relocateOptions(s, p, e.from).sort(byDesc(v => vval(s, v)))[0] })];
    case 'harbour': return [R({ com: COM.slice().sort(byDesc(k => h[k]))[0] })];
    case 'deserter': return [R({ kid: myKnights(s, p).sort((a, b) => s.knights[a].l - s.knights[b].l)[0] })];
    case 'deserterPlace': return [R({ v: knightSpot(s, p) }), R({ v: null })];
    case 'take': return [R({ cards: pickCards(s.players[e.from].hand, e.n, {}) })];
    case 'takeCard': return s.players[e.from].prog.map(card => R({ card }));
  }
  return [];
}
function acceptOffer(s, q) {
  const o = s.offer; if (!o || o.from === q || (o.to >= 0 && o.to !== q)) return false;
  const h = s.players[q].hand; if (!E.hasC(h, o.get)) return false;
  if (E.vp(s, o.from) >= E.WIN - 3) return false;
  if (E.cnt(o.give) < E.cnt(o.get)) return false;
  const g = goal(s, q);
  for (const k in o.get) if (h[k] - o.get[k] < (g[k] || 0)) return false;
  return Object.keys(o.give).some(k => o.give[k] > 0 && (g[k] || 0) > (h[k] || 0));
}
/* asked to name a price: what it's short of first, then whatever their land gives most. What they hold is theirs to know */
function counterWant(s, q) {
  const o = s.offer, h = s.players[q].hand, n = E.cnt(o.get);
  if (E.vp(s, o.from) >= E.WIN - 3 || !E.hasC(h, o.get) || E.cnt(s.players[o.from].hand) < n) return null;
  const g = goal(s, q);
  for (const k in o.get) if (h[k] - o.get[k] < (g[k] || 0)) return null;
  const want = {}, d = deficit(h, g), y = yields(s, o.from);
  const order = ALL.filter(k => !o.get[k]).sort(byDesc(k => (d[k] || 0) * 30 + y[k]));
  let left = n;
  for (const k of order) { const x = Math.min(left, d[k] || 0); if (x) { want[k] = x; left -= x; } }
  if (left) want[order[0]] = (want[order[0]] || 0) + left;
  return want;
}
function setupAction(s, p) {
  const su = s.setup, second = su.i >= s.players.length;
  if (su.step === 'build') {
    const v = E.settleOptions(s, p).sort(byDesc(x => vval(s, x) + (second ? G.verts[x].hexes.reduce((n, hh) => n + (['mountains', 'fields'].indexOf(s.board.hexes[hh].t) >= 0 ? 1 : 0), 0) : 0)))[0];
    return { type: 'build', what: second ? 'city' : 'settlement', v };
  }
  const e = E.roadOptions(s, p).sort(byDesc(x => roadScore(s, p, x)))[0];
  return { type: 'build', what: 'road', e };
}

/* ---------- the three skills ----------
   Each computer coven has its own, kept as players[i].skill: 'easy', 'hard', or nothing for the middle one, which is how
   games from before there were skills carry on as they were. What they're called on the page is up to app.js. */
const easy = (s, p) => s.players[p].skill === 'easy', hard = (s, p) => s.players[p].skill === 'hard';
/* a number from 0 to 1 that stays the same however often it is asked for, so a coven doesn't change its mind while you watch */
function whim(s, p, salt) {
  let x = 2166136261 ^ (s.turn ? s.turn.n : 0) * 7919 ^ p * 104729 ^ salt * 1299709;
  s.board.hexes.forEach(h => { x = Math.imul(x ^ (h.n || 1), 16777619); });
  x = Math.imul(x ^ x >>> 15, 2246822519); x = Math.imul(x ^ x >>> 13, 3266489917);
  return ((x ^ x >>> 16) >>> 0) / 4294967296;
}

/* ---------- easy: the same craft, with its mind elsewhere. It builds well enough, but misses chances ---------- */
function easyTurn(s, p) {
  const all = turnActions(s, p).filter(Boolean), kind = { chase: .6, promote: .6, bank: .25, improve: .25, activate: .2 };
  if (!s.turn.rolled) return all.filter(a => a.type === 'roll');
  return all.filter(a => {
    if (a.type === 'play') return whim(s, p, 20 + a.card.length) > .45;
    if (a.type === 'build') return s.turn.freeRoads && a.what === 'road' || whim(s, p, 40 + a.what.length) > ({ city: .2, settlement: .12, road: .15, knight: .35, wall: .6 })[a.what];
    if (a.type === 'bank' && (s.turn.bankTrades || 0) >= 1) return false;
    return !kind[a.type] || whim(s, p, 60 + a.type.length) > kind[a.type];
  });
}
function easyRobber(s, p) {
  const ok = s.board.hexes.map((h, i) => i).filter(i => i !== s.board.robber && s.board.hexes[i].n && !E.ownBuildingAtHex(s, p, i) && E.playersAtHex(s, i).length);
  return ok.length ? ok[Math.floor(whim(s, p, 3) * ok.length)] : robberHex(s, p);
}
function easyResolve(s, e) {
  if (e.kind === 'robber') {
    const h = easyRobber(s, e.p), v = E.playersAtHex(s, h).filter(q => q !== e.p && E.cnt(s.players[q].hand) > 0);
    return [{ type: 'resolve', id: e.id, h, victim: v.length ? v[Math.floor(whim(s, e.p, 4) * v.length)] : -1 }];
  }
  if (e.kind === 'discard') return [{ type: 'resolve', id: e.id, cards: pickCards(s.players[e.p].hand, e.n, {}) }];
  return resolveFor(s, e);
}
function easySetup(s, p) {
  if (s.setup.step !== 'build') { const o = E.roadOptions(s, p); return { type: 'build', what: 'road', e: o[Math.floor(whim(s, p, 6) * o.length)] }; }
  const a = setupAction(s, p), o = E.settleOptions(s, p).sort(byDesc(v => vval(s, v)));      // a fair spot, not one of the best
  a.v = o[Math.min(o.length - 1, Math.floor(o.length * (.1 + .15 * whim(s, p, 5 + s.setup.i))))];
  return a;
}

/* ---------- hard: it tries out whole turns in its head, and plays the one that leaves it best placed ----------
   It only knows what a person in its seat would: how many cards the others hold, never which. */
const T = {                                                               // what things are worth, against 10 for a point
  land: 1.9, bend: .72, comm: 1.25, robbed: .55, card: .75, best: .5, next: .22, far: .8, site: .45, site2: .1, near: .5,
  witch: 1.1, awake: 1, burn: 1, keep: .8, path: .5, tarot: 3.2, rival: .5, lead: .3, risk: .9, spell: 3, arts: [0, 3.5, 7, 12.5, 15, 17]
};
const NEED = { grain: 1.05, ore: 1.15, wool: .85, lumber: .8, brick: .85, paper: 1, cloth: 1, coin: 1 };
const some = n => { const h = {}; ALL.forEach(k => { h[k] = n; }); return h; };
/* what the land brings a coven, in pips, and more for a new element than for more of the same */
function yieldOf(s, p, v, t, into) {
  G.verts[v].hexes.forEach(i => {
    const hx = s.board.hexes[i], r = T_RES[hx.t]; if (!r) return;
    const n = pips(hx.n) * (i === s.board.robber ? T.robbed : 1), c = T_COM[hx.t];
    into[r] += n * (t === 'c' && !c ? 2 : 1); if (t === 'c' && c) into[c] += n;
  });
  return into;
}
function yields(s, p) { const y = some(0); for (const v in s.buildings) if (s.buildings[v].o === p) yieldOf(s, p, +v, s.buildings[v].t, y); return y; }
function worth(y) { let n = 0; ALL.forEach(k => { if (y[k]) n += NEED[k] * (COM.indexOf(k) >= 0 ? T.comm : 1) * Math.pow(y[k], T.bend); }); return n * T.land; }
/* the game as this seat knows it. Other hands are filled with a guess from what their land gives; other tarot are face down */
function veil(s, p) {
  const v = Object.assign({}, s, { log: [], deeds: [], ended: null, gains: null, decks: { trade: { length: 0 }, politics: { length: 0 }, science: { length: 0 } } });
  v.players = s.players.map((pl, i) => {
    const q = Object.assign({}, pl, { was: undefined }); if (i === p) return q;
    const n = E.cnt(pl.hand), y = yields(s, i), sum = ALL.reduce((a, k) => a + y[k] + .3, 0); q.hand = some(0); q.prog = pl.prog.map(() => '?');
    for (let j = 0; j < n; j++) { const k = ALL.slice().sort(byDesc(x => (y[x] + .3) / sum * n - q.hand[x]))[0]; q.hand[k]++; }
    return q;
  });
  return v;
}
/* places a coven could build a cottage: beside its paths now, and one path further on */
function sites(s, p) {
  const at = new Set(), next = new Set();
  for (const e in s.roads) if (s.roads[e] === p) { const ed = G.edges[e]; at.add(ed.a); at.add(ed.b); }
  at.forEach(v => { const o = E.occ(s, v); if (o && o.o !== p) return; G.verts[v].edges.forEach(e => { if (s.roads[e] === undefined) { const ed = G.edges[e]; next.add(ed.a === v ? ed.b : ed.a); } }); });
  return { at: [...at].filter(v => freeSpot(s, v)), next: [...next].filter(v => !at.has(v) && freeSpot(s, v)) };
}
const gain = (s, p, y, v, from, to) => { const a = Object.assign({}, y); if (from) { const b = yieldOf(s, p, v, from, some(0)); ALL.forEach(k => { a[k] -= b[k]; }); } yieldOf(s, p, v, to, a); return worth(a) - worth(y); };
const seatOpen = (s, p, t, l) => { const m = s.metro[t]; return l <= 4 && !m || l <= 5 && m && m.o !== p && s.players[m.o].impr[t] < 5; };
/* the things worth saving for, and how much each would add */
function wishes(s, p, y, st) {
  const pl = s.players[p], out = [], late = 1 - .6 * Math.max(...s.players.map((q, i) => E.vp(s, i))) / E.WIN;
  const cot = E.cityOptions(s, p), nc = E.countB(s, p, 'c');
  if (st.at.length && cot.length < 5) out.push([COST.settlement, 10 + late * Math.max(...st.at.map(v => gain(s, p, y, v, null, 's')))]);
  if (cot.length && nc < 4) out.push([COST.city, 10 + late * Math.max(...cot.map(v => gain(s, p, y, v, 's', 'c')))]);
  if (nc) TRACKS.forEach(t => {
    const l = pl.impr[t] + 1; if (l > 5) return; const c = {}; c[TRACK_COM[t]] = Math.max(0, l - (s.turn && s.turn.crane ? 1 : 0));
    out.push([c, T.arts[l] - T.arts[l - 1] + (seatOpen(s, p, t, l) && E.metroCities(s, p).length ? (l === 4 || l === 5 && s.metro[t] ? 20 : l === 3 ? 4 : 1) : 0)]);
  });
  if (E.countKnights(s, p, 1) < 2) out.push([COST.knight, 3 + s.barb.pos * .5]);
  if (!st.at.length && st.next.length) out.push([COST.road, 3.5]);
  return out;
}
function handWorth(h, w, y, rates) {
  let a = 0, b = 0;
  w.forEach(([c, v]) => {
    let miss = 0, spare = 0;
    ALL.forEach(k => { const d = (c[k] || 0) - h[k]; if (d > 0) miss += d * Math.min(1.5, 5 / (y[k] + 2)); else spare += Math.floor(-d / rates[k]); });
    const x = v * Math.pow(T.far, Math.max(0, miss - spare * .8)); if (x > a) { b = a; a = x; } else if (x > b) b = x;
  });
  return a * T.best + b * T.next + T.card * Math.min(12, E.cnt(h));
}
const ratesOf = (s, p) => { const r = {}; ALL.forEach(k => { r[k] = E.rate(s, p, k); }); return r; };
const SOON = [.12, .16, .24, .36, .55, .78, 1, 1];
/* how good the game looks from this seat */
function outlook(s, p) {
  const n = s.players.length, pts = s.players.map((_, i) => E.vp(s, i)), pl = s.players[p], my = pts[p];
  if (my >= E.WIN) return 1e4;
  const ys = s.players.map((_, i) => yields(s, i)), y = ys[p], top = Math.max(...pts), late = 1 - .6 * top / E.WIN;
  let sc = my * 10 + worth(y) * late;
  const st = sites(s, p), left = 5 - E.countB(s, p, 's'), sv = st.at.map(v => vval(s, v)).sort((a, b) => b - a);
  if (left > 0) sc += late * (sv.slice(0, 1).concat(st.next.map(v => vval(s, v) * T.near)).reduce((a, b) => Math.max(a, b), 0) * T.site + (sv[1] || 0) * T.site2);
  sc += handWorth(pl.hand, wishes(s, p, y, st), y, ratesOf(s, p));
  const over = E.cnt(pl.hand) - E.handLimit(s, p); if (over > 0) sc -= (1 - Math.pow(5 / 6, n)) * Math.floor(E.cnt(pl.hand) / 2) * 2 * T.risk;
  TRACKS.forEach(t => { sc += T.arts[pl.impr[t]] * (.5 + .5 * late); });
  /* the Witch Finders */
  const pow = s.players.map((_, i) => E.knightPower(s, i)), all = pow.reduce((a, b) => a + b, 0), str = E.barbStrength(s), soon = SOON[Math.min(7, s.barb.pos)];
  for (const id in s.knights) { const k = s.knights[id]; if (k.o === p) sc += T.witch * k.l * (k.v === null ? .5 : 1) + (k.a ? T.awake : 0); else sc -= k.l * .25; }
  const open = pow.map((_, i) => E.metroCities(s, i).length > 0);
  if (all < str) { if (open[p] && pow[p] <= Math.min(...pow.filter((_, i) => open[i]))) sc -= soon * T.burn * (12 + worth(y) * .15); }
  else if (pow[p] > 0) { const best = Math.max(...pow.filter((_, i) => i !== p)); if (pow[p] > best) sc += soon * T.keep * (s.defenderLeft > 0 ? 10 : 2); else if (pow[p] === best) sc += soon * 3; }
  /* the Longest Crooked Path */
  const len = s.players.map((_, i) => E.roadLen(s, i)), rest = Math.max(...len.filter((_, i) => i !== p));
  if (s.longest === p) sc += Math.min(3, len[p] - rest) * T.path * 2; else if (len[p] >= 3) sc += Math.max(0, 5 - (Math.max(5, rest + 1) - len[p])) * T.path;
  pl.prog.forEach((c, i) => { sc += i < 4 ? T.tarot : -1; });
  if (s.turn && s.turn.p === p) sc += (s.turn.freeRoads || 0) * 1.2 + (s.turn.smith || 0) * .8 + (s.turn.crane ? 1 : 0);
  s.players.forEach((_, i) => { if (i !== p) sc -= (T.rival * (pts[i] === top ? 1 : .5) + (pts[i] >= E.WIN - 3 ? T.lead : 0)) * (pts[i] * 10 + worth(ys[i]) * late) + E.cnt(s.players[i].hand) * .2; });
  return sc;
}
/* swaps with the bank that would make something affordable, spending what is least needed */
function swaps(h, c, rates) {
  const left = Object.assign({}, h), out = [];
  for (const k in c) while (left[k] < c[k]) {
    let g = null, bs = 0; ALL.forEach(x => { if (x === k) return; const sp = left[x] - (c[x] || 0) - rates[x]; if (sp < 0) return; const v = (sp + 1) / rates[x] * (COM.indexOf(x) >= 0 ? .7 : 1); if (v > bs) { bs = v; g = x; } });
    if (!g || out.length > 3) return null; left[g] -= rates[g]; left[k]++; out.push({ type: 'bank', give: g, get: k });
  }
  return out;
}
const HELD = { saboteur: 1, wedding: 1, commercialHarbor: 1, deserter: 1, spy: 1, masterMerchant: 1, bishop: 1, warlord: 1, merchantFleet: 1 };      // tarot whose worth shows only once the others have answered
function ideas(s, p) {
  const pl = s.players[p], h = pl.hand, t = s.turn, C = [], rates = ratesOf(s, p), room = 6 - (t.bankTrades || 0);
  const buy = (cost, a) => { const w = swaps(h, cost, rates); if (w && w.length <= room) C.push(w.concat(a)); };
  const y = yields(s, p), top = (l, f, n) => l.map(x => [f(x), x]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
  if (E.countB(s, p, 'c') < 4) top(E.cityOptions(s, p), v => gain(s, p, y, v, 's', 'c'), 2).forEach(v => { buy(COST.city, { type: 'build', what: 'city', v }); if (pl.prog.indexOf('medicine') >= 0) buy(COST.medicine, { type: 'play', card: 'medicine', v }); });
  if (E.countB(s, p, 's') < 5) top(E.settleOptions(s, p), v => vval(s, v), 2).forEach(v => buy(COST.settlement, { type: 'build', what: 'settlement', v }));
  if (E.countRoads(s, p) < 15) {
    const free = t.freeRoads > 0 ? {} : COST.road, o = E.roadOptions(s, p);
    if (swaps(h, free, rates)) { const long = top(o, e => { s.roads[e] = p; const n = E.roadLen(s, p); delete s.roads[e]; return n + roadScore(s, p, e) * .01; }, 2); new Set(top(o, e => roadScore(s, p, e), 2).concat(long)).forEach(e => buy(free, { type: 'build', what: 'road', e })); }
  }
  if (Object.keys(s.buildings).some(v => s.buildings[v].o === p && s.buildings[v].t === 'c')) TRACKS.forEach(tr => {
    if (pl.impr[tr] >= 5) return; const c = {}; c[TRACK_COM[tr]] = E.improveCost(s, p, tr); buy(c, { type: 'improve', track: tr, v: top(E.metroCities(s, p), v => vval(s, v), 1)[0] });
  });
  const mine = myKnights(s, p);
  if (E.countKnights(s, p, 1) < 2) { const v = knightSpot(s, p); if (v !== undefined) buy(COST.knight, { type: 'build', what: 'knight', v }); }
  mine.forEach(id => {
    const k = s.knights[id];
    if (!k.a) buy(COST.activate, { type: 'activate', kid: id });
    if (k.l < 3 && t.promoted.indexOf(id) < 0) buy(t.smith > 0 ? {} : COST.promote, { type: 'promote', kid: id });
    if (!E.canKnightAct(s, id)) return;
    if (s.barb.attacked && G.hexes[s.board.robber].v.indexOf(k.v) >= 0) { const hx = robberHex(s, p); C.push([{ type: 'chase', kid: id, h: hx, victim: victimAt(s, p, hx) }]); }
    const rob = s.barb.attacked && E.ownBuildingAtHex(s, p, s.board.robber) ? G.hexes[s.board.robber].v : [];
    E.knightMoves(s, id).filter(v => E.occ(s, v) || rob.indexOf(v) >= 0 || G.verts[v].edges.filter(e => s.roads[e] !== undefined && s.roads[e] !== p).length > 1).slice(0, 5).forEach(v => C.push([{ type: 'knightMove', kid: id, v }]));
  });
  if (E.countWalls(s, p) < 3) { const v = E.wallOptions(s, p)[0]; if (v !== undefined) { if (E.cnt(h) >= 7) buy(COST.wall, { type: 'build', what: 'wall', v }); } }
  new Set(pl.prog).forEach(c => {
    const A = x => C.push([Object.assign({ type: 'play', card: c }, x || {})]);
    if (c === 'merchant') top(s.board.hexes.map((x, i) => i).filter(i => s.board.hexes[i].n && E.ownBuildingAtHex(s, p, i)), i => pips(s.board.hexes[i].n), 2).forEach(i => A({ h: i }));
    else if (c === 'resourceMonopoly') RES.forEach(res => A({ res }));
    else if (c === 'tradeMonopoly') COM.forEach(res => A({ res }));
    else if (c === 'diplomat') E.openRoads(s).filter(e => s.roads[e] !== p).forEach(e => A({ e }));
    else if (c === 'intrigue') Object.keys(s.knights).filter(k => s.knights[k].o !== p && s.knights[k].v !== null && G.verts[s.knights[k].v].edges.some(x => s.roads[x] === p)).forEach(kid => A({ kid }));
    else if (c === 'engineer' || c === 'crane' || c === 'smith' || c === 'roadBuilding' || c === 'irrigation' || c === 'mining') { const a = cardPlay(s, p, c); if (a) C.push([a]); }
    else if (c === 'inventor') { const a = bestSwap(s, p); if (a) C.push([a]); }
  });
  /* too many to hold safely: turn the biggest pile into something */
  if (E.cnt(h) > E.handLimit(s, p) && room > 0) { const k = top(ALL, x => h[x] / rates[x], 1)[0]; if (h[k] >= rates[k]) top(ALL.filter(x => x !== k), x => NEED[x] / (1 + h[x]), 3).forEach(x => C.push([{ type: 'bank', give: k, get: x }])); }
  return C;
}
/* The Magician: the two numbers that would do it the most good to change over */
function bestSwap(s, p) {
  const B = s.board.hexes, on = B.map((h, i) => i).filter(i => T_RES[B[i].t] && B[i].n && [2, 12, 6, 8].indexOf(B[i].n) < 0), w = s.players.map((_, i) => i === p ? 1 : -.35);
  const pull = B.map((h, i) => { let n = 0; G.hexes[i].v.forEach(v => { const b = s.buildings[v]; if (b) n += w[b.o] * (b.t === 'c' ? 2 : 1); }); return n; });
  let best = null, bs = 2.5;
  on.forEach(i => on.forEach(j => { if (j <= i) return; const d = (pips(B[j].n) - pips(B[i].n)) * (pull[i] - pull[j]); if (d > bs) { bs = d; best = { type: 'play', card: 'inventor', h1: i, h2: j }; } }));
  return best;
}
const still = () => .42;
function ponder(s0, p) {
  const s = veil(s0, p), root = outlook(s, p), seen = new Set(); let best = { sc: root + .05, a: null }, line = [{ s, a: null }];
  for (let deep = 0; deep < 4 && line.length; deep++) {
    const next = [];
    line.forEach(x => ideas(x.s, p).forEach(seq => {
      let n = x.s; try { seq.forEach(a => { n = E.act(n, p, a, still); }); } catch (e) { return; }
      const pl = n.players[p], key = ALL.map(k => pl.hand[k]).join() + Object.keys(n.roads) + Object.keys(n.buildings).map(v => v + n.buildings[v].t + n.buildings[v].w) + Object.values(n.knights).map(k => k.v + '.' + k.l + k.a) + TRACKS.map(t => pl.impr[t]) + pl.prog.length;
      if (seen.has(key)) return; seen.add(key);
      let sc = outlook(n, p); if (seq[seq.length - 1].card === 'inventor') sc -= .5;
      const node = { s: n, a: x.a || seq[0], sc }; if (sc > best.sc) best = node;
      if (!n.pending.length && n.phase === 'play') next.push(node);
    }));
    line = next.sort((a, b) => b.sc - a.sc).slice(0, 4);
  }
  return best;
}
function hardHeld(s, p, c) {
  const my = E.vp(s, p), O = opps(s, p), cards = q => E.cnt(s.players[q].hand);
  if (c === 'masterMerchant') { const t = O.filter(q => E.vp(s, q) > my && cards(q) > 1).sort(byDesc(q => E.vp(s, q) * 3 + cards(q)))[0]; return t === undefined ? null : { type: 'play', card: c, target: t, look: true }; }
  if (c === 'spy') { const t = O.filter(q => s.players[q].prog.length).sort(byDesc(q => s.players[q].prog.length * 3 + E.vp(s, q)))[0]; return t === undefined ? null : { type: 'play', card: c, target: t, look: true }; }
  if (c === 'saboteur') return O.reduce((n, q) => n + (E.vp(s, q) >= my ? Math.floor(cards(q) / 2) : 0), 0) >= 4 ? { type: 'play', card: c } : null;
  if (c === 'wedding') return O.reduce((n, q) => n + (E.vp(s, q) > my ? Math.min(2, cards(q)) : 0), 0) >= 2 ? { type: 'play', card: c } : null;
  return cardPlay(s, p, c);
}
/* one offer a turn at most, and only when one card would do it: a spare card or two for the one it's short of */
function offerFrom(s, p, base) {
  const t = s.turn, h = s.players[p].hand, n = s.players.length; if (t.offers || E.cnt(h) < 3) return null;
  const pts = s.players.map((_, i) => E.vp(s, i)), ok = opps(s, p).filter(q => pts[q] < E.WIN - 3 && E.cnt(s.players[q].hand) >= 2); if (!ok.length) return null;
  const to = ok.length === n - 1 ? -1 : ok[0], w = wishes(s, p, yields(s, p), sites(s, p)).sort((a, b) => b[1] - a[1]);
  for (const [c, v] of w) {
    const d = deficit(h, c), want = Object.keys(d); if (v < 5 || want.length !== 1 || d[want[0]] !== 1) continue;
    const give = ALL.filter(k => k !== want[0] && h[k] > (c[k] || 0)).sort(byDesc(k => h[k] - (c[k] || 0) - NEED[k]))[0]; if (!give) continue;
    const g = {}, k = want[0], x = {}; g[give] = h[give] - (c[give] || 0) >= 3 ? 2 : 1; x[k] = 1;
    const after = veil(s, p), hh = after.players[p].hand = Object.assign({}, h); hh[give] -= g[give]; hh[k]++;
    if (outlook(after, p) > base + .5) return { type: 'offer', give: g, get: x, to };
  }
  return null;
}
function hardTurn(s, p) {
  const pl = s.players[p];
  if (!s.turn.rolled) return turnActions(s, p);
  const seen = veil(s, p), best = ponder(s, p), C = [];
  if (best.sc < 5e3) new Set(pl.prog).forEach(c => { if (HELD[c]) C.push(hardHeld(c === 'commercialHarbor' ? seen : s, p, c)); });
  if (best.a) C.push(best.a);
  else { const o = offerFrom(seen, p, outlook(seen, p)); if (o) C.push(o); }
  C.push({ type: 'endTurn' });
  return C;
}
/* would this seat rather have these cards than those? */
function likes(s, p, from, gets, gives, least) {
  const h = s.players[p].hand; if (!E.hasC(h, gives) || E.vp(s, from) >= E.WIN - 3) return false;
  const a = veil(s, p), was = outlook(a, p), hh = a.players[p].hand = Object.assign({}, h);
  for (const k in gives) hh[k] -= gives[k]; for (const k in gets) hh[k] = (hh[k] || 0) + gets[k];
  return outlook(a, p) > was + least;
}
function giveUp(s, p, n) {
  const w = wishes(s, p, yields(s, p), sites(s, p)), y = yields(s, p), r = ratesOf(s, p), left = Object.assign({}, s.players[p].hand), c = {};
  for (let i = 0; i < n; i++) {
    let bk = null, bs = -1e9; ALL.forEach(k => { if (!left[k]) return; left[k]--; const x = handWorth(left, w, y, r) + left[k] * .01; left[k]++; if (x > bs) { bs = x; bk = k; } });
    if (!bk) break; left[bk]--; c[bk] = (c[bk] || 0) + 1;
  }
  return c;
}
function hardResolve(s, e) {
  const p = e.p, R = x => Object.assign({ type: 'resolve', id: e.id }, x), pl = s.players[p];
  const bestOf = l => { const v = veil(s, p); return l.map(a => { try { return [outlook(E.act(v, p, a, still), p), a]; } catch (x) { return [-1e9, a]; } }).sort((a, b) => b[0] - a[0]).map(x => x[1]); };
  switch (e.kind) {
    case 'discard': case 'wedding': return [R({ cards: giveUp(s, p, e.n || 2) })];
    case 'aqueduct': return bestOf(RES.map(res => R({ res })));
    case 'take': {
      const v = veil(s, p), th = Object.assign({}, s.players[e.from].hand), h = v.players[p].hand = Object.assign({}, pl.hand), cards = {};
      for (let i = 0; i < e.n; i++) { const k = ALL.filter(x => th[x] > 0).map(x => { h[x]++; const sc = outlook(v, p); h[x]--; return [sc, x]; }).sort((a, b) => b[0] - a[0])[0]; if (!k) break; th[k[1]]--; h[k[1]]++; cards[k[1]] = (cards[k[1]] || 0) + 1; }
      return [R({ cards })];
    }
    case 'takeCard': { const rank = ['medicine', 'roadBuilding', 'merchant', 'alchemist', 'crane', 'resourceMonopoly', 'mining', 'irrigation', 'warlord', 'masterMerchant', 'smith', 'deserter', 'wedding', 'bishop']; const r = c => rank.indexOf(c) < 0 ? 99 : rank.indexOf(c); return s.players[e.from].prog.slice().sort((a, b) => r(a) - r(b)).map(card => R({ card })); }
    case 'pillage': return bestOf(E.metroCities(s, p).map(v => R({ v })));
  }
  return resolveFor(s, e);
}
function hardSetup(s, p) {
  const su = s.setup, second = su.i >= s.players.length;
  if (su.step !== 'build') return setupAction(s, p);
  const y = yields(s, p), hb = v => { const o = s.board.harbours.find(x => { const ed = G.edges[x.e]; return ed.a === v || ed.b === v; }); return o ? 1 : 0; };
  const f = v => gain(s, p, y, v, null, second ? 'c' : 's') + hb(v) + (second ? 0 : G.verts[v].hexes.reduce((n, i) => n + (T_COM[s.board.hexes[i].t] ? .1 * pips(s.board.hexes[i].n) : 0), 0));
  return { type: 'build', what: second ? 'city' : 'settlement', v: E.settleOptions(s, p).sort(byDesc(f))[0] };
}
/* asked to name a price: whatever suits it best, whether or not they turn out to have it */
function price(s, q) {
  const o = s.offer, n = E.cnt(o.get); if (n > E.cnt(s.players[o.from].hand)) return null;
  const list = ALL.filter(k => !o.get[k]).map(k => { const w = {}; w[k] = n; return w; }).filter(w => likes(s, q, o.from, w, o.get, 1.5));
  const y = yields(s, o.from); return list.sort(byDesc(w => y[Object.keys(w)[0]]))[0] || null;
}
/* its own offer is on the table: take the best price anyone names, and wait a while for whoever hasn't answered */
const PATIENCE = 4e4;
function minding(s, waiting) {
  const o = s.offer, p = o.from, said = Object.keys(o.resp || {}).map(Number).filter(q => o.resp[q].st === 'counter' && E.hasC(s.players[p].hand, o.resp[q].want) && likes(s, p, q, o.get, o.resp[q].want, .5));
  for (const q of said) { const a = { type: 'acceptCounter', q }; if (valid(s, p, a)) return { seat: p, action: a }; }
  const j = { seat: p, action: { type: 'cancelOffer' } }; if (waiting) j.wait = PATIENCE; return j;
}

/* the next thing any computer coven must do, or null */
function next(s) {
  if (!s || s.phase === 'lobby' || s.phase === 'over') return null;
  const bot = i => s.players[i] && s.players[i].bot;
  if (s.phase === 'setup') { const p = s.setup.order[s.setup.i]; return bot(p) ? { seat: p, action: (hard(s, p) ? hardSetup : easy(s, p) ? easySetup : setupAction)(s, p) } : null; }
  const ap = E.activePending(s).filter(x => !x.sys && bot(x.p));
  if (ap.length) {
    const e = ap[0], a = first(s, e.p, (hard(s, e.p) ? hardResolve : easy(s, e.p) ? easyResolve : resolveFor)(s, e)) || fallbackResolve(s, e);
    return a ? { seat: e.p, action: a } : null;
  }
  if (E.activePending(s).length) return null;
  if (s.offer) {
    const o = s.offer; let waiting = false;
    for (let q = 0; q < s.players.length; q++) {
      if (q === o.from || (o.to >= 0 && o.to !== q) || (o.resp && o.resp[q])) continue;
      if (!bot(q)) { waiting = true; continue; }
      if (o.open) { const w = hard(s, q) ? price(s, q) : counterWant(s, q); if (w && valid(s, q, { type: 'counterOffer', want: w })) return { seat: q, action: { type: 'counterOffer', want: w } }; }
      else if ((hard(s, q) ? likes(s, q, o.from, o.give, o.get, 1.5) : acceptOffer(s, q)) && valid(s, q, { type: 'acceptOffer' })) return { seat: q, action: { type: 'acceptOffer' } };
      return { seat: q, action: { type: 'declineOffer' } };
    }
    if (bot(o.from)) return minding(s, waiting);
  }
  const p = s.turn.p;
  if (!bot(p)) return null;
  return { seat: p, action: first(s, p, (hard(s, p) ? hardTurn : easy(s, p) ? easyTurn : turnActions)(s, p)) || { type: s.turn.rolled ? 'endTurn' : 'roll' } };
}
function fallbackResolve(s, e) {
  const p = e.p, h = s.players[p].hand, base = { type: 'resolve', id: e.id }, R = x => Object.assign({}, base, x);
  const tries = [];
  if (e.kind === 'robber') s.board.hexes.forEach((x, i) => { if (i !== s.board.robber) tries.push(R({ h: i, victim: victimAt(s, p, i) })); });
  if (e.kind === 'relocate') E.relocateOptions(s, p, e.from).forEach(v => tries.push(R({ v })));
  if (e.kind === 'pillage') E.metroCities(s, p).forEach(v => tries.push(R({ v })));
  if (e.kind === 'harbour') COM.forEach(k => { if (h[k]) tries.push(R({ com: k })); });
  if (e.kind === 'deserterPlace') tries.push(R({ v: null }));
  return first(s, p, tries);
}

/* is any computer coven waiting to do something? The same answer as next, without the thinking */
function due(s) {
  if (!s || s.phase === 'lobby' || s.phase === 'over') return false;
  const bot = i => !!(s.players[i] && s.players[i].bot);
  if (s.phase === 'setup') return bot(s.setup.order[s.setup.i]);
  const ap = E.activePending(s); if (ap.length) return ap.some(x => !x.sys && bot(x.p));
  const o = s.offer; return bot(s.turn.p) || !!o && s.players.some((_, q) => bot(q) && q !== o.from && (o.to < 0 || o.to === q) && !(o.resp && o.resp[q]));
}

const api = { next, due, goal, acceptOffer, T };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CovenBot = api;
})(this);
