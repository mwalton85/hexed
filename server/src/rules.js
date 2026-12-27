/* What each phone may know, and what it may ask for. The rules themselves are the game's own, in engine.js. */
import E from '../../engine.js';

const CARDS = Object.keys(E.CARD_TRACK), KINDS = ['road', 'settlement', 'city', 'wall', 'knight'];
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi ? v : undefined;
const oneOf = (v, list) => list.indexOf(v) >= 0 ? v : undefined;
const witch = v => typeof v === 'string' && /^k\d{1,5}$/.test(v) ? v : undefined;
const cards = v => { const o = {}; if (v && typeof v === 'object') for (const k of E.ALL) if (Object.prototype.hasOwnProperty.call(v, k) && whole(v[k], 1, 99)) o[k] = v[k]; return o; };
const land = v => whole(v, 0, 18), point = v => whole(v, 0, E.G.verts.length - 1), edge = v => whole(v, 0, E.G.edges.length - 1), seat = v => whole(v, -1, 3);

/* A move, copied out field by field, so nothing gets to the rules that the game itself couldn't have sent */
export function tidy(a) {
  if (!a || typeof a !== 'object') throw new Error('Unknown action');
  const t = a.type;
  switch (t) {
    case 'roll': case 'endTurn': case 'cancelOffer': return { type: t };
    case 'build': return { type: t, what: oneOf(a.what, KINDS), v: point(a.v), e: edge(a.e) };
    case 'promote': case 'activate': return { type: t, kid: witch(a.kid) };
    case 'knightMove': return { type: t, kid: witch(a.kid), v: point(a.v) };
    case 'chase': return { type: t, kid: witch(a.kid), h: land(a.h), victim: seat(a.victim) };
    case 'improve': return { type: t, track: oneOf(a.track, E.TRACKS), v: point(a.v) };
    case 'bank': return { type: t, give: oneOf(a.give, E.ALL), get: oneOf(a.get, E.ALL) };
    case 'offer': return { type: t, give: cards(a.give), get: cards(a.get), to: seat(a.to) };
    case 'acceptOffer': case 'declineOffer': return { type: t, offer: whole(a.offer, 0, 1e9) };
    case 'counterOffer': return { type: t, offer: whole(a.offer, 0, 1e9), want: cards(a.want) };
    case 'acceptCounter': return { type: t, offer: whole(a.offer, 0, 1e9), q: whole(a.q, 0, 3), want: cards(a.want) };
    case 'resolve': return { type: t, id: whole(a.id, 0, 1e9), h: land(a.h), victim: seat(a.victim), v: a.v === null ? null : point(a.v), res: oneOf(a.res, E.RES), com: oneOf(a.com, E.COM), track: oneOf(a.track, E.TRACKS), card: oneOf(a.card, CARDS), kid: witch(a.kid), cards: cards(a.cards) };
    case 'play': {
      const o = { type: t, card: oneOf(a.card, CARDS), red: whole(a.red, 1, 6), yellow: whole(a.yellow, 1, 6), h: land(a.h), h1: land(a.h1), h2: land(a.h2), v: point(a.v), e: edge(a.e), kid: witch(a.kid), res: oneOf(a.res, E.ALL), target: whole(a.target, 0, 3) };
      if (o.card === 'commercialHarbor') { o.offers = {}; for (const q of [0, 1, 2, 3]) if (a.offers && oneOf(a.offers[q], E.RES)) o.offers[q] = a.offers[q]; }
      if (o.card === 'masterMerchant' || o.card === 'spy') o.look = true;                       // first you look, then you take
      return o;
    }
  }
  throw new Error('Unknown action');
}

/* The table as one seat sees it: other hands are only counted, other tarot and the decks are face down */
export function hide(s, me) {
  const looking = E.activePending(s).filter(e => e.p === me && (e.kind === 'take' || e.kind === 'takeCard'));
  const c = Object.assign({}, s);
  c.decks = {}; E.TRACKS.forEach(t => { c.decks[t] = { length: s.decks[t].length }; });
  c.players = s.players.map((p, i) => {
    if (i === me) return p;
    const q = Object.assign({}, p); delete q.was;
    if (!looking.some(e => e.kind === 'take' && e.from === i)) q.hand = { '?': E.cnt(p.hand) };
    if (!looking.some(e => e.kind === 'takeCard' && e.from === i)) q.prog = p.prog.map(() => '?');
    return q;
  });
  return c;
}
/* What a visitor sees through the door: who is sitting there, and the island before anyone built on it */
export function door(s) {
  return {
    v: s.v, phase: s.phase === 'lobby' ? 'lobby' : 'shut', players: s.players.map(p => ({ uid: p.uid, c: p.c, at: p.at, bot: p.bot, skill: p.skill, hand: {}, prog: [], vp: { defender: 0, printer: 0, constitution: 0 }, impr: { trade: 0, politics: 0, science: 0 } })),
    board: { hexes: s.board.hexes, harbours: s.board.harbours, robber: s.board.hexes.findIndex(h => h.t === 'desert') }, buildings: {}, roads: {}, knights: {},
    barb: { pos: 0, attacked: false, attacks: 0 }, metro: { trade: null, politics: null, science: null }, longest: null, merchant: null, turn: null, setup: null, pending: [], offer: null, log: [], winner: null, lastRoll: null
  };
}
/* Who the table is waiting for, and a mark for each thing it waits on, so no one is nudged twice about the same one */
export function waitingFor(s) {
  if (s.phase === 'setup') { const p = s.setup.order[s.setup.i]; return [{ p, m: 's' + s.setup.i }]; }
  if (s.phase !== 'play') return [];
  const ap = E.activePending(s).filter(e => !e.sys);
  if (ap.length) return ap.map(e => ({ p: e.p, m: 'c' + e.id, choose: e.p !== s.turn.p }));
  return [{ p: s.turn.p, m: 't' + s.turn.n }];
}
