/* Build Your Coven — computer covens. Picks one legal action at a time. */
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
        if (!COM.some(k => s.players[q].hand[k] > 0)) return;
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
    case 'defenderTie': return [R({ track: TRACKS.slice().sort(byDesc(t => pl.impr[t]))[0] })];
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
function counterWant(s, q) {
  const o = s.offer, h = s.players[q].hand, oh = s.players[o.from].hand;
  if (E.vp(s, o.from) >= E.WIN - 3 || !E.hasC(h, o.get)) return null;
  const g = goal(s, q);
  for (const k in o.get) if (h[k] - o.get[k] < (g[k] || 0)) return null;
  const n = E.cnt(o.get), want = {}, d = deficit(h, g);
  const order = ALL.filter(k => !o.get[k] && (oh[k] || 0) > 0).sort(byDesc(k => (d[k] || 0) * 3 + (oh[k] || 0) * 0.1 + (COM.indexOf(k) >= 0 ? 0.5 : 0)));
  let got = 0;
  for (const k of order) { while (got < n && (want[k] || 0) < oh[k]) { want[k] = (want[k] || 0) + 1; got++; } if (got >= n) break; }
  return got === n ? want : null;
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

/* the next thing any computer coven must do, or null */
function next(s) {
  if (!s || s.phase === 'lobby' || s.phase === 'over') return null;
  const bot = i => s.players[i] && s.players[i].bot;
  if (s.phase === 'setup') { const p = s.setup.order[s.setup.i]; return bot(p) ? { seat: p, action: setupAction(s, p) } : null; }
  const ap = E.activePending(s).filter(x => !x.sys && bot(x.p));
  if (ap.length) {
    const e = ap[0], a = first(s, e.p, resolveFor(s, e)) || fallbackResolve(s, e);
    return a ? { seat: e.p, action: a } : null;
  }
  if (E.activePending(s).length) return null;
  if (s.offer && !bot(s.turn.p)) {
    const o = s.offer;
    for (let q = 0; q < s.players.length; q++) {
      if (!bot(q) || q === o.from || (o.to >= 0 && o.to !== q) || (o.resp && o.resp[q])) continue;
      if (o.open) { const w = counterWant(s, q); if (w && valid(s, q, { type: 'counterOffer', want: w })) return { seat: q, action: { type: 'counterOffer', want: w } }; }
      else if (acceptOffer(s, q) && valid(s, q, { type: 'acceptOffer' })) return { seat: q, action: { type: 'acceptOffer' } };
      return { seat: q, action: { type: 'declineOffer' } };
    }
  }
  const p = s.turn.p;
  if (!bot(p)) return null;
  return { seat: p, action: first(s, p, turnActions(s, p)) || { type: s.turn.rolled ? 'endTurn' : 'roll' } };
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

const api = { next, goal, acceptOffer };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CovenBot = api;
})(this);
