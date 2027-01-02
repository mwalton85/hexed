/* Hexed: what you see and touch. The rules live in engine.js, the computer covens in bot.js, the drawings in art.js. */
{
const E = window.Coven, G = E.G, Bot = window.CovenBot, A = window.HexedArt;
const { INK, BONE, GOLD, LEAF } = A;
/* index.html says which Hexed this is: the app that lives on your phone, or the page inside Claude */
const HOME = window.HEXED || {}, APP = !!HOME.app;
const $ = id => document.getElementById(id);
const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let STILL = false; try { STILL = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* assume movement is fine */ }

/* ---------- the words ---------- */
const NAME = { grain: 'Ether', ore: 'Earth', wool: 'Water', lumber: 'Air', brick: 'Fire', paper: 'Quills', cloth: 'Thread', coin: 'Crystals' };
const ONE = Object.assign({}, NAME, { paper: 'Quill', coin: 'Crystal' });
const CK = { lumber: 'wood', brick: 'brick', wool: 'sheep', grain: 'corn', ore: 'iron', cloth: 'cloth', coin: 'coin', paper: 'paper' };
const PAYS = {
  lumber: 'Pays for paths and cottages.', brick: 'Pays for paths, cottages and wards.', wool: 'Pays for cottages, maidens and raising a witch.', grain: 'Pays for cottages and towers, and wakes a witch.', ore: 'Pays for towers, maidens and raising a witch.',
  cloth: 'Raises your Charms.', coin: 'Raises your Hexes.', paper: 'Raises your Herbcraft.'
};
const FROM = { lumber: 'Comes from Air lands.', brick: 'Comes from Fire lands.', wool: 'Comes from Water lands.', grain: 'Comes from Ether lands.', ore: 'Comes from Earth lands.', cloth: 'Comes from towers beside Water.', coin: 'Comes from towers beside Earth.', paper: 'Comes from towers beside Air.' };
const TERR = { fields: 'grain', mountains: 'ore', pasture: 'wool', forest: 'lumber', hills: 'brick', desert: 'desert' };
/* the three Arts. The sign says when an Art is strongest: charms at the solstice, hexes at the full moon, herbs at harvest */
const TR = {
  trade: { n: 'Charms', ev: 'sun', does: 'Win people over: gifts, favours and easier alchemy.', l3n: 'Crucible', l3: 'Thread, Quills and Crystals transmute two for one' },
  politics: { n: 'Hexes', ev: 'moon', does: 'Work against your rivals: steal, sabotage, send the Warlock.', l3n: 'Crone’s Circle', l3: 'mothers may rise to crones' },
  science: { n: 'Herbcraft', ev: 'leaf', does: 'Grow what’s yours: richer lands, cheaper towers, free paths.', l3n: 'Wellspring', l3: 'take an element when a roll gives you nothing' }
};
/* c is the colour of the pieces, t the lighter one for words on the dark table */
const COVENS = [{ n: 'Moth', c: '#a05bb0', t: '#c792d4' }, { n: 'Blood', c: '#b8352c', t: '#e57a70' }, { n: 'Well', c: '#3d7fb8', t: '#80b7e4' }, { n: 'Bone', c: '#e9dfc9', t: '#e9dfc9' }, { n: 'Vine', c: '#6f9a4a', t: '#a6ca80' }, { n: 'Star', c: '#d3a63c', t: '#e2b64f' }];
const covenOf = i => { const p = S && S.players[i]; return p && Number.isInteger(p.c) && COVENS[p.c] ? p.c : (i % 6); };
/* at a shared table a seat goes by the name of whoever sits there */
const person = i => { const p = S && S.players[i]; return p && !p.bot && net.on ? names[p.uid] || '' : ''; };
const PC = new Proxy({}, { get: (t, k) => { const c = COVENS[covenOf(+k)], nm = person(+k); return nm ? Object.assign({}, c, { n: nm }) : c; } });
const theCoven = i => person(i) || 'the ' + PC[i].n + ' coven';
const KN = ['', 'Maiden', 'Mother', 'Crone'];
const PHASES = {
  politics: ['The Wolf Moon rises', 'The Hungry Moon rises', 'The Death Moon rises', 'The Seed Moon rises', 'The Hare Moon rises', 'The Mead Moon rises', 'The Thunder Moon rises', 'The Barley Moon rises', 'The Harvest Moon rises', 'The Blood Moon rises', 'The Moon Before Yule rises', 'The Long Night Moon rises'],
  trade: ['Winter solstice: the sun is reborn', 'Spring equinox: light and dark stand even', 'Summer solstice: the sun stands highest', 'Autumn equinox: the light begins to wane'],
  science: ['Seeds are sown', 'The earth breathes', 'Wild growth', 'Come reap']
};
const phaseLine = (ev, ph) => { const L = PHASES[ev]; return L ? L[((ph % L.length) + L.length) % L.length] : ev; };
const CARD = {
  alchemist: ['Wheel of Fortune', 'Before you roll, choose what the gold and black dice will show. The omen die still rolls.'],
  inventor: ['The Magician', 'Swap the numbers on two lands. Not a 2, 6, 8 or 12.'],
  crane: ['Strength', 'The next Art you raise this turn costs one talisman fewer.'],
  engineer: ['The World', 'Set a ward round one of your towers, for nothing.'],
  irrigation: ['The Star', 'Take 2 Ether for every Ether land beside your buildings.'],
  medicine: ['Temperance', 'Raise a cottage to a tower for only 2 Earth and 1 Ether.'],
  mining: ['The Hermit', 'Take 2 Earth for every Earth land beside your buildings.'],
  printer: ['The High Priestess', 'Worth 1 point. She stays on your table, so you never need to play her.'],
  roadBuilding: ['The Fool', 'Lay 2 crooked paths, for nothing.'],
  smith: ['Judgement', 'Raise 2 of your witches, for nothing.'],
  merchant: ['The Peddler', 'Set him on a land beside you. He takes its element two for one. Worth 1 point while he stays.'],
  resourceMonopoly: ['The Empress', 'Name an element. Every rival gives you up to 2 of it.'],
  tradeMonopoly: ['The Emperor', 'Name a talisman. Every rival gives you 1 of it.'],
  masterMerchant: ['The Devil', 'Look at the hand of a rival with more points than you, and take 2 cards.'],
  merchantFleet: ['Three of Wands', 'Name an element or a talisman. Alchemy takes only two of it for the rest of this turn.'],
  commercialHarbor: ['Six of Pentacles', 'Give each rival an element. Each gives you a talisman back, if they have one.'],
  bishop: ['The Hierophant', 'Move the Warlock, and take a card from every rival beside him.'],
  constitution: ['Justice', 'Worth 1 point. It stays on your table, so you never need to play it.'],
  deserter: ['The Hanged Man', 'A rival gives up a witch. You place one of yours, of the same rank, for nothing.'],
  diplomat: ['The Moon', 'Remove an open path. If it is yours, you may lay it again for nothing.'],
  intrigue: ['Death', 'Drive off a rival witch who stands on your path.'],
  saboteur: ['The Tower', 'Every rival with as many points as you, or more, gives up half their hand.'],
  spy: ['Seven of Swords', 'Look at a rival’s tarot, and take one.'],
  warlord: ['The Chariot', 'Wake all your witches at once, for nothing.'],
  wedding: ['The Lovers', 'Every rival with more points than you gives you 2 cards of their choice.']
};
const ORD = ['lumber', 'brick', 'wool', 'grain', 'ore', 'cloth', 'coin', 'paper'], RORD = ORD.slice(0, 5), CORD = ORD.slice(5);
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'], ORDN = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const word = n => NUM[n] || (n > 20 && n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + NUM[n % 10] : '') : n >= 100 && n < 1000 ? NUM[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + word(n % 100) : '') : String(n)), cap = t => t[0].toUpperCase() + t.slice(1), pts = n => n + (n === 1 ? ' point' : ' points');
const sortK = ks => ks.slice().sort((a, b) => ORD.indexOf(a) - ORD.indexOf(b));
const some = (k, n) => n + ' ' + (n === 1 ? ONE[k] : NAME[k]);                      // 1 Quill, 2 Quills
const someW = (k, n) => word(n) + ' ' + (n === 1 ? ONE[k] : NAME[k]);              // one Quill, two Quills: old figures look like letters in the old type
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const costTxt = c => andList(sortK(Object.keys(c)).map(k => some(k, c[k])));
const cardTrack = c => E.CARD_TRACK[c];
/* the plain names, beside ours: only if you ask for them in the grimoire */
const ckOn = () => ui.ck === 'on', ckHand = ckOn;
const nm = k => NAME[k] + (ckOn() ? ` <i class="ck">${CK[k]}</i>` : '');
const icon = A.icon, seal = (i, px, cls) => A.seal(covenOf(i), PC[i].c, px, cls), sealC = (c, px, cls) => A.seal(c, COVENS[c].c, px, cls);
const signSvg = (t, px, c) => `<svg class="sg" viewBox="-10 -10 20 20" width="${px}" height="${px}" aria-hidden="true">${A.sign(t, 0, 0, 9, c || LEAF)}</svg>`;
const goodsTxt = c => sortK(Object.keys(c).filter(k => c[k])).map(k => `<span class="cc">${icon(k, 20)}${c[k]} ${c[k] === 1 ? ONE[k] : NAME[k]}</span>`).join(' ');

/* how well a computer coven plays: what bot.js calls it, what we call it, and what to expect */
const SKILL = [['easy', 'Apprentice', 'Still learning, and misses a lot'], ['', 'Practitioner', 'Knows the craft, and plays it steadily'], ['hard', 'Priestess', 'Plans whole turns ahead, and strikes bargains']];
const skillOf = p => SKILL.find(x => x[0] === (p.skill || '')) || SKILL[1];

/* ---------- the state of the page ---------- */
let S = null, db = null, user = null, me = 'local', ref = null, unsub = null, games = [], names = {}, busy = false, listUnsub = null;
const ui = { pick: null, sheet: null, view: null, sel: {}, sig: '', seen: {}, events: [], reveals: [] };
const local = { on: false };
const net = { on: false, id: '', code: '', host: '', people: {}, asks: [], last: null, late: 0, desk: null };   // a table shared between phones; the desk is whoever keeps it
const TAB = Math.random().toString(36).slice(2, 10);

function toast(m, ms, glad) { const t = $('toast'); t.textContent = m; t.classList.toggle('glad', !!glad); t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), ms || 3200); }
const hush = () => { clearTimeout(toast.h); $('toast').classList.remove('show'); };
const mySeats = () => S ? S.players.map((p, i) => ((local.on && !p.bot) || (!p.bot && p.uid === me)) ? i : -1).filter(i => i >= 0) : [];
const soloSeat = i => { const m = mySeats(); return m.length === 1 && m[0] === i; };
function acting() {
  if (!S) return null;
  const mine = mySeats(), ap = E.activePending(S).filter(x => !x.sys);
  const pm = ap.find(x => mine.indexOf(x.p) >= 0);
  if (pm) return pm.p;
  if (ap.length) return null;
  if (S.phase === 'setup') { const p = S.setup.order[S.setup.i]; return mine.indexOf(p) >= 0 ? p : null; }
  if (S.phase === 'play' && mine.indexOf(S.turn.p) >= 0) return S.turn.p;
  return null;
}
/* whose hand is on show: whoever has something to do, or else whoever on this phone went last, since they're still holding it */
function viewSeat() {
  const a = acting(); if (a !== null) return a;
  const m = mySeats(); if (m.indexOf(ui.view) >= 0) return ui.view; if (m.length < 2) return m.length ? m[0] : null;
  const n = S.players.length, been = S.phase === 'setup' ? S.setup.order.slice(0, S.setup.i).reverse() : A.seq(n).map(k => (S.turn.p - k + n) % n), last = been.find(i => m.indexOf(i) >= 0);
  return last === undefined ? m[0] : last;
}
function plabel(i) {
  const p = S.players[i]; if (!p) return 'Someone';
  if (person(i)) return person(i) + ', ' + COVENS[covenOf(i)].n + ' coven';
  if (p.bot) return PC[i].n + ' coven · computer, ' + skillOf(p)[1];
  const same = S.players.filter(q => q.uid === p.uid).length > 1;
  const nmx = local.on ? '' : (names[p.uid] || '');
  return PC[i].n + ' coven' + (nmx ? ' · ' + nmx : '') + (same && !local.on ? ' (' + (i + 1) + ')' : '');
}
const pshort = i => `<b class="cn" style="--t:${PC[i].t}">${esc(PC[i].n)}</b>`;
const pwho = i => pshort(i) + (S.players[i] && !S.players[i].bot && !local.on && !net.on && names[S.players[i].uid] && !soloSeat(i) ? ` (${esc(names[S.players[i].uid])})` : '');
const pname = i => `<b class="cn" style="--t:${PC[i].t}">${esc(plabel(i))}</b>`;
/* the same line, told to the one playing: "You steal a card from Well" */
const VERB = { is: 'are', has: 'have', would: 'would', may: 'may', and: 'and' };
function toYou(t, i) {
  const at = '@' + i + '\\b', re = (x, f) => new RegExp(x, f);
  return t.replace(re('^' + at + "'s turn$"), '%Your% turn').replace(re('^' + at + "'s "), '%Your% ').replace(re('^' + at + ' (\\w+)'), (m, v) => '%You% ' + (VERB[v] || v.replace(/s$/, '')))
    .replace(re('\\. ' + at + ' (\\w+)'), (m, v) => '. %You% ' + v.replace(/s$/, '')).replace('%You% have raised the coven and wins', '%You% have raised the coven, and win').replace(re('\\bof ' + at, 'g'), 'of %yours%').replace(re(at, 'g'), '%you%');
}
/* lines the rules wrote before a name changed, in today's words */
const OLD = [['event: ship', 'a seal breaks'], ['has built the coven', 'has raised the coven'], ['takes Longest', 'takes the Longest'], ['Setup done.', 'Every coven has a home.'], ['The coven gathers.', 'The covens gather.'], ["against the coven's", "against the covens'"],
  ['Saviour of the Coven', 'Keeper of the Seals'], ['Tied saviours each choose a tarot card', 'The strongest are level, so each chooses a tarot'], ['driven off the board', 'driven off the island'], ['asks what the coven wants for', 'asks what the covens want for'],
  [/ (?:trades|turns) (\d) (\{\w+\}) (?:for|into) 1 /, ' transmutes $1 $2 into 1 '], [/ discards (\d+)$/, (m, n) => ' gives up ' + n + (n === '1' ? ' card' : ' cards')], [/^The (\w+) deck is empty$/, 'No $1 tarot are left']];
function fmt(t, short) {
  const pn = short ? pshort : pname, m = mySeats(), i0 = short && m.length === 1 ? m[0] : -1, you = x => `<b class="cn" style="--t:${PC[i0].t}">${x}</b>`;
  let r = OLD.reduce((x, [a, b]) => x.replace(a, b), String(t)); if (i0 >= 0) r = toYou(r, i0);
  return esc(r).replace(/ \(red (\d)\)/, short ? '' : ' (gold $1)').replace(/\(\+(\d) VP\)/g, (m, n) => '(+' + pts(+n) + ')')
    .replace(/\[wf:(\d)\]/g, (m, n) => +n >= 7 ? 'The seventh seal breaks!' : `The ${ORDN[+n]} seal breaks`)
    .replace(/\[ev:(\w+):(\d+):([\d.]*)\]/g, (m, ev, ph, ds) => {
      const who = ds ? ds.split('.').filter(x => x !== '' && S.players[+x]).map(x => +x).sort((a, b) => (b === i0) - (a === i0)) : [], one = who.length === 1 && who[0] !== i0;
      return `<i class="ev">${esc(phaseLine(ev, +ph))}</i>` + (who.length ? `: ${andList(who.map(x => x === i0 ? you('you') : pn(x)))} draw${one ? 's' : ''} ${TR[ev] ? TR[ev].n : ev} tarot` : '');
    }).replace(/event: (trade|politics|science)\b/, (m, k) => `<i class="ev">${phaseLine(k, 0)}</i>`).replace(/%(\w+)%/g, (m, x) => you(x)).replace(/@(\d)/g, (m, d) => S.players[+d] ? pn(+d) : 'Someone')
    .replace(/\b1 \{(\w+)\}/g, (m, k) => '1 ' + (ONE[k] || k)).replace(/\{(\w+)\}/g, (m, k) => NAME[k] || (CARD[k] ? CARD[k][0] : k))
    .replace(/draw(s?) a (trade|politics|science) card/g, (m, s, k) => 'draw' + s + ' ' + TR[k].n + ' tarot')
    .replace(/\b(trade|politics|science)\b(?= (to level|Coven Seat|card|tarot))/g, (m, k) => TR[k].n);
}

/* ---------- saved games against the computer (and pass-the-phone games) ---------- */
const SAVE_KEY = 'hexed-solo';
const saveDoc = () => db && me !== 'local' ? db.doc('data/users/' + me + '/solo') : null;
let saveTimer = null, saveBusy = false, saveAgain = false;
function loadSaved() {
  try { const r = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (r && r.state && r.state.players) ui.saved = r; } catch (e) { /* no local copy */ }
}
function saveLocal() {
  if (!local.on || !S || S.phase === 'lobby') return;
  ui.saved = { state: S, savedAt: Date.now() };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(ui.saved)); } catch (e) { /* storage may be unavailable */ }
  clearTimeout(saveTimer); saveTimer = setTimeout(pushSave, 2000);
}
function pushSave() {
  const d = saveDoc(); if (!d || !ui.saved) return;
  if (saveBusy) { saveAgain = true; return; }
  saveBusy = true;
  Promise.resolve().then(() => d.set(JSON.parse(JSON.stringify(ui.saved)))).catch(() => { /* the device copy remains */ }).then(() => { saveBusy = false; if (saveAgain) { saveAgain = false; clearTimeout(saveTimer); saveTimer = setTimeout(pushSave, 1500); } });
}
function dropSaved() {
  ui.saved = null; clearTimeout(saveTimer);
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* fine */ }
  const d = saveDoc(); if (d) Promise.resolve().then(() => d.delete()).catch(() => { /* fine */ });
}

/* ---------- sync ---------- */
async function send(a, seat, opt) {
  opt = opt || {};
  if (busy) return false; if (seat === null || seat === undefined) seat = acting();
  if (net.on) {                                                          // the table decides: this phone doesn't know enough to
    busy = true; const slow = setTimeout(() => $('app').classList.add('sending'), 300);
    try { return await net.desk.act(a); } finally { busy = false; clearTimeout(slow); $('app').classList.remove('sending'); }
  }
  try { E.act(S, seat, a); } catch (e) { if (!opt.quiet) toast(e.message); return false; }
  busy = true;
  try {
    if (local.on) { if (opt.expectV !== undefined && (S.v || 0) !== opt.expectV) return false; S = E.act(S, seat, a); S.v = (S.v || 0) + 1; onState(); }
    else {
      const holder = me + ':' + TAB;
      let got = false;
      for (let i = 0; i < 25 && !got; i++) {
        const r = await ref.acquire({ holder, ttlMs: 1500 });
        got = r.acquired; if (!got) await new Promise(res => setTimeout(res, 200 + Math.random() * 300));
      }
      if (!got) throw new Error('The table is busy; try again');
      const snap = await ref.get(); const body = snap.data();
      if (opt.expectV !== undefined && (body.state.v || 0) !== opt.expectV) return false;
      const n = E.act(body.state, seat, a); n.v = (body.state.v || 0) + 1;
      await ref.set({ created: body.created, owner: body.owner, state: n, updated: Date.now() });
      S = n; onState();
    }
    return true;
  } catch (e) { if (!opt.quiet) toast(e.message || 'That did not work'); return false; }
  finally { busy = false; }
}
/* computer covens: whoever is seated at the table runs them */
let botTimer = null, botFails = 0, botFailV = -1;
function scheduleBots() {
  clearTimeout(botTimer);
  if (net.on || !S || !Bot || S.phase === 'lobby' || S.phase === 'over') return;
  const humans = S.players.map((p, i) => p.bot ? -1 : i).filter(i => i >= 0), mine = mySeats();
  if (!mine.length) return;
  if (local.on && ui.reveals.length) return;                       // wait while you read the card you drew
  const job = botJob(); if (!job) return;
  const rank = local.on ? 0 : Math.max(0, humans.indexOf(mine[0]));
  const pace = S.phase === 'setup' ? 500 : ui.breach ? 3200 : 900;
  botTimer = setTimeout(runBot, (job.wait || pace) + rank * 1200);       // an offer it made you waits for your answer
}
/* the best of them think hard, so they needn't think the same thing twice */
const thought = { s: null, job: null };
function botJob() { if (thought.s !== S) { thought.job = Bot.next(S); thought.s = S; } return thought.job; }
async function runBot() {
  if (busy) { botTimer = setTimeout(runBot, 300); return; }
  if (!S) return;
  const v = S.v || 0, job = botJob(); if (!job) return;
  if (job.wait && ui.sheet && ui.sheet.t === 'counter') { botTimer = setTimeout(runBot, 5000); return; }      // you're still naming your price
  let ok = false;
  if (botFails >= 2 && botFailV === v) {
    const t = S.turn, f = S.phase === 'play' && t.p === job.seat && !E.activePending(S).length ? { type: t.rolled ? 'endTurn' : 'roll' } : null;
    if (f) ok = await send(f, job.seat, { expectV: v, quiet: true });
  } else ok = await send(job.action, job.seat, { expectV: v, quiet: true });
  if (!ok) { if (botFailV === v) botFails++; else { botFailV = v; botFails = 1; } botTimer = setTimeout(scheduleBots, 1500); }
  else botFails = 0;
}
/* sheets you read stay open while the others play; the rest close when the game moves on */
const READING = { menu: 1, recipes: 1, howto: 1, pinfo: 1, good: 1, wf: 1, card: 1, knight: 1, thin: 1 };
/* the phone may clear a page's saves when it runs short of room, unless the page asks it not to */
const keepSaves = () => { if (APP && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* it will do its best */ }); };
function onState() {
  const sig = S ? [S.phase, S.turn && S.turn.p, S.turn && S.turn.rolled, S.pending.map(x => x.id).join('.'), S.setup && S.setup.i + S.setup.step].join('|') : '';
  if (sig !== ui.sig) { ui.sig = sig; ui.pick = null; if (ui.sheet && !ui.sheet.keep && !READING[ui.sheet.t]) ui.sheet = null; }
  if (ui.pick && ui.pick.opts().length === 0) ui.pick = null;
  const vps = S && S.phase !== 'lobby' ? S.players.map((x, i) => E.vp(S, i)) : null;
  const same = ui.game2 === (ui.game || 'local');
  const gains = vps && ui.vps && ui.vps.length === vps.length && same ? vps.map((v, i) => v > ui.vps[i] ? i : -1).filter(i => i >= 0) : [];
  const towers = vps ? Object.keys(S.buildings).filter(v => S.buildings[v].t === 'c') : null;
  const burnt = towers && ui.towers && same && (S.v || 0) > (ui.lastV || 0) ? ui.towers.filter(v => S.buildings[v] && S.buildings[v].t === 's') : [];
  trackTable(same);
  if (local.on) saveLocal();
  ui.vps = vps; ui.towers = towers; ui.lastV = S ? S.v || 0 : 0; ui.game2 = ui.game || 'local';
  resolveNames(); render(); scheduleBots();
  try { document.title = net.on && document.hidden && acting() !== null ? 'Your turn · Hexed' : 'Hexed'; } catch (e) { /* no matter */ }
  if (gains.length && S.phase !== 'setup') celebrate(gains);
  if (burnt.length) inferno(burnt);
}
/* what changed since the last state: whose turn ended, what a roll gave, what was built, which tarot came to you */
const logged = () => S.logged || S.log.length;                           // lines so far; the Chronicle itself keeps only the last 80
function lastRollIdx() { const L = S.log; for (let i = L.length - 1; i >= 0; i--) if (/^@\d rolls /.test(L[i])) return logged() - L.length + i; return -1; }
function rollKey() { const r = S.lastRoll; return r ? [r.p, r.red, r.yellow, r.event, lastRollIdx()].join('-') : null; }
function trackTable(same) {
  if (!same) { ui.seen = {}; ui.events = []; ui.rollGains = null; ui.rollKey = undefined; ui.prevB = null; ui.sinceShut = null; ui.turnP = undefined; ui.mine = null; ui.attacks = undefined; ui.breach = false; ui.reveals = []; ui.flare = null; ui.overShut = false; }
  if (!S || S.phase === 'lobby' || S.phase === 'shut') { ui.prevB = null; ui.mine = null; ui.attacks = undefined; ui.rollKey = undefined; ui.turnP = undefined; ui.reveals = []; ui.overShut = false; ui.seen = {}; ui.events = []; return; }
  if (S.phase === 'play' || S.phase === 'over') {
    const tp = S.turn.p;
    if (ui.turnP !== undefined && ui.turnP !== tp && ui.logLen !== undefined) ui.seen[ui.turnP] = ui.logLen;
    if (ui.turnP !== tp) ui.view = null;
    ui.turnP = tp;
    const rk = rollKey();
    if (rk !== ui.rollKey) {
      if (ui.rollKey !== undefined) ui.flare = { n: S.lastRoll.red + S.lastRoll.yellow, odd: !(ui.flare && ui.flare.odd) };
      ui.rollKey = rk; ui.rollGains = null;
    }
    if (S.gains && !ui.rollGains) ui.rollGains = { key: rk, list: S.gains.map((g, i) => ({ p: i, g: ORD.filter(k => g[k]).map(k => [k, g[k]]) })).filter(x => x.g.length) };      // the land may give a little after the roll
  }
  if (ui.attacks !== undefined && S.barb.attacks > ui.attacks) {      // the seventh seal: let it burn before the circle mends
    ui.breach = true; clearTimeout(ui.breachT); ui.breachT = setTimeout(() => { ui.breach = false; if (S) render(); }, 4400);
  }
  ui.attacks = S.barb.attacks;
  const m = mySeats();
  if (m.length === 1) {
    const p = S.players[m[0]], now = { seat: m[0], prog: p.prog.slice(), pr: p.vp.printer, co: p.vp.constitution };
    if (ui.mine && ui.mine.seat === now.seat) {
      const had = ui.mine.prog.slice();
      now.prog.forEach(c => { const i = had.indexOf(c); if (i >= 0) had.splice(i, 1); else ui.reveals.push(c); });
      if (now.pr > ui.mine.pr) ui.reveals.push('printer');
      if (now.co > ui.mine.co) ui.reveals.push('constitution');
    }
    ui.mine = now;
  }
  if (ui.prevB && !S.deeds) {                                            // games from before the rules kept a note of these
    const add = t => ui.events.push({ at: logged(), t });
    const pb = ui.prevB, nowR = {};
    for (const v in S.buildings) {
      const b = S.buildings[v], o = pb.b[v];
      if (!o) add('@' + b.o + (b.t === 'c' ? ' builds a Witch’s Tower' : ' builds a cottage'));
      else if (o.t === 's' && b.t === 'c') add('@' + b.o + ' raises a Witch’s Tower');
      else if (o.w === false && b.w) add('@' + b.o + ' wards a tower');
    }
    for (const e in S.roads) if (pb.r[e] === undefined) nowR[S.roads[e]] = (nowR[S.roads[e]] || 0) + 1;
    Object.keys(nowR).forEach(q => add('@' + q + (nowR[q] > 1 ? ' lays ' + nowR[q] + ' crooked paths' : ' lays a crooked path')));
    for (const id in S.knights) if (!pb.k[id] && S.knights[id].v !== null) add('@' + S.knights[id].o + ' gains a maiden');
    if (ui.events.length > 80) ui.events = ui.events.slice(-80);
  }
  ui.prevB = { b: JSON.parse(JSON.stringify(S.buildings)), r: Object.assign({}, S.roads), k: Object.assign({}, S.knights) };
  ui.logLen = logged();
}
async function resolveNames() {
  if (!user || !S) return;
  const ids = Array.from(new Set(S.players.map(p => p.uid).filter(u => u && !(u in names))));
  if (!ids.length) return;
  ids.forEach(u => { names[u] = ''; });
  try { const ps = await user.profiles(ids); let ch = false; ids.forEach(u => { const n = ps && ps[u] && ps[u].name; if (n) { names[u] = n; ch = true; } }); if (ch) render(); } catch (e) { /* names are optional */ }
}
function openGame(id) {
  if (unsub) unsub(); ref = db.doc('games/' + id); ui.game = id; ui.zoom = null;
  const t = setTimeout(() => toast('The table cannot be reached yet'), 10000);
  unsub = ref.onSnapshot(snap => {
    if (!snap.metadata.fromCache) clearTimeout(t);
    if (!snap.exists) { S = null; ui.game = null; render(); return; }
    S = snap.data().state; onState();
  }, () => { clearTimeout(t); toast('Lost the connection to this table'); });
  try { location.hash = 'g' + id; } catch (e) { /* ignore */ }
}
/* a game on this phone. seats: who plays, in order round the table. s: a table that's already laid, if there is one */
function startLocal(seats, s) {
  if (net.desk) stopFinding();
  local.on = true; s = s || E.newGame({});
  seats.forEach((q, i) => { s = E.act(s, 0, { type: 'join', uid: (q.bot ? 'bot' : 'local') + i, bot: q.bot, skill: q.k }); });
  s.players.forEach((p, i) => { p.c = seats[i].c; });
  ui.game2 = null; ui.zoom = null; ui.sheet = null;
  S = E.act(s, 0, { type: 'start' }); S.v = 1; onState();
}

/* ---------- changing the page without rebuilding it ----------
   Each part of the screen is written out as text, compared with what is there, and only the differences are changed.
   So a witch glides to her new place, a new cottage rises, and nothing else so much as blinks. Things that come and go carry a data-k. */
const SVGNS = 'http://www.w3.org/2000/svg', TPL = document.createElement('template');
const keyOf = n => n.nodeType === 1 && n.dataset ? n.dataset.k : undefined;
function morph(el, html) {
  if (!el || el._h === html) return;
  const first = el._h === undefined; el._h = html;
  const svg = el.namespaceURI === SVGNS;
  TPL.innerHTML = svg ? `<svg>${html}</svg>` : html;
  children(el, svg ? TPL.content.firstChild : TPL.content, first);
}
function children(a, b, first) {
  const keyed = new Map();
  for (let c = a.firstChild; c; c = c.nextSibling) { const k = keyOf(c); if (k !== undefined && !c._out) keyed.set(k, c); }
  let cur = a.firstChild;
  const skip = () => { while (cur && cur._out) cur = cur.nextSibling; };
  for (let n = b.firstChild, next; n; n = next) {
    next = n.nextSibling; skip();
    const k = keyOf(n);
    let m = null;
    if (k !== undefined) { m = keyed.get(k) || null; if (m && m.nodeName !== n.nodeName) m = null; if (m) keyed.delete(k); }
    else if (cur && keyOf(cur) === undefined && cur.nodeType === n.nodeType && cur.nodeName === n.nodeName) m = cur;
    if (!m) {
      const fresh = document.importNode(n, true);
      if (k !== undefined && !first) { fresh.classList.add('new'); setTimeout(() => fresh.classList.remove('new'), 1500); }
      a.insertBefore(fresh, cur); continue;
    }
    if (m === cur) cur = cur.nextSibling; else a.insertBefore(m, cur);
    if (m.nodeType !== 1) { if (m.nodeValue !== n.nodeValue) m.nodeValue = n.nodeValue; continue; }
    if (m.isEqualNode(n)) continue;
    attributes(m, n); children(m, n, first);
  }
  while (cur) {
    const gone = cur; cur = cur.nextSibling; if (gone._out) continue;
    if (!STILL && gone.nodeType === 1 && gone.hasAttribute('data-out')) { gone._out = true; gone.classList.add('out'); gone.removeAttribute('data-a'); setTimeout(() => gone.remove(), 450); } else gone.remove();
  }
}
function attributes(a, b) {
  for (const { name, value } of Array.from(b.attributes)) {
    const v = name === 'class' && a.classList.contains('new') ? value + ' new' : value;
    if (a.getAttribute(name) !== v) a.setAttribute(name, v);
  }
  for (const { name } of Array.from(a.attributes)) if (!b.hasAttribute(name) && !(name === 'class' && a.classList.contains('new'))) a.removeAttribute(name);
  if (a.nodeName === 'INPUT') a.checked = b.checked;
}

/* ---------- the table: one drawing, from the front page to the last move ----------
   A circle of runes with the island inside it. On the front page the land is dark but for five tiles that spell the name;
   when a game begins those go out and the rest light up from the middle. */
const R = 44, R1 = 213.8, R2 = 230.8, MID = (R1 + R2) / 2, C30 = Math.cos(Math.PI / 6), n1 = A.n1;
const place = p => [R * (p.x * C30 - p.y * .5), R * (p.x * .5 + p.y * C30)];
const VP = G.verts.map(place), HP = G.hexes.map(place), HEX = A.hexPts(0, 0, R), HEXIN = A.hexPts(0, 0, R * .985);
const VX = v => VP[v][0], VY = v => VP[v][1];
const EP = G.edges.map(e => [(VX(e.a) + VX(e.b)) / 2, (VY(e.a) + VY(e.b)) / 2]);
const BASE = { x: -195, y: -240, w: 390, h: 474 };
const arc = (r, a0, a1) => { const [x0, y0] = A.polar(r, a0), [x1, y1] = A.polar(r, a1); return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${x1.toFixed(2)},${y1.toFixed(2)}`; };
const move = (x, y, d) => `style="transform:translate(${n1(x)}px,${n1(y)}px)${d === undefined ? '' : `;--d:${d.toFixed(2)}s`}"`;
/* each path takes its own fixed crooks, so it looks the same on every screen */
const CROOK = [[1, -.7, .9], [.8, .9, -.6], [-.6, .9, .7], [1, -.2, -.9], [-.9, .4, .8], [.5, -1, .4]];
function crook(e, f) {
  const ed = G.edges[e], x1 = VX(ed.a), y1 = VY(ed.a), dx = VX(ed.b) - x1, dy = VY(ed.b) - y1, L = Math.hypot(dx, dy), p = CROOK[e % 6], nx = -dy / L * 2.6, ny = dx / L * 2.6;
  const q = [f, .36, .5, .64, 1 - f].map((t, i) => { const o = [0, p[0], p[1], p[2], 0][i]; return [x1 + dx * t + nx * o, y1 + dy * t + ny * o]; });
  const at = (x, y) => n1(x) + ',' + n1(y);
  return `M${at(...q[0])} ` + [1, 2, 3].map(i => `Q${at(...q[i])} ${at((q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2)}`).join(' ') + ` L${at(...q[4])}`;
}
/* the five lit tiles of the title, and the land under them */
const TITLE = [['H', -3, 0, 'brick'], ['E', -1.5, -C30, 'lumber'], ['X', 0, 0, 'grain'], ['E', 1.5, -C30, 'wool'], ['D', 3, 0, 'ore']].map(([c, x, y, k]) => { const px = x * R, py = y * R; return { c, k, x: px, y: py, h: HP.findIndex(([a, b]) => Math.hypot(a - px, b - py) < 2) }; });
const UNDER = new Set(TITLE.map(t => t.h));
const QUIET = { phase: 'none', players: [], board: { hexes: ['hills', 'forest', 'mountains', 'pasture', 'fields', 'forest', 'mountains', 'pasture', 'hills', 'forest', 'desert', 'fields', 'pasture', 'forest', 'fields', 'mountains', 'hills', 'fields', 'pasture'].map(t => ({ t, n: null })), harbours: [], robber: -1 }, buildings: {}, roads: {}, knights: {}, merchant: null, barb: { pos: 0, attacked: false } };
let V = QUIET;                                                      // the table being drawn: the game in play, or the one you left
const layer = {};
function buildScene() {
  $('stage').innerHTML = `<svg id="board" role="group" aria-label="The table"><circle id="l-glow" r="430" fill="url(#ground)"/>${['ring', 'ports', 'land', 'tokens', 'rates', 'roads', 'pieces', 'spots', 'name'].map(l => `<g id="l-${l}"></g>`).join('')}</svg><div id="note" aria-live="polite"></div><div id="corner"></div>`;
  ['ring', 'ports', 'land', 'tokens', 'rates', 'roads', 'pieces', 'spots', 'name'].forEach(l => { layer[l] = $('l-' + l); });
  morph(layer.name, TITLE.map((t, i) => `<g class="nm" style="--d:${(i * .07).toFixed(2)}s" transform="translate(${n1(t.x)} ${n1(t.y)})"><polygon points="${HEX}" fill="${INK}"/><polygon points="${HEXIN}" fill="url(#q-${t.k})" opacity="${t.k === 'lumber' ? .72 : .95}"/>${A.cut(t.k, 0, 0, R)}<polygon points="${HEXIN}" fill="none" stroke="${GOLD}" stroke-width="1.3" stroke-linejoin="round"/></g>`).join('')
    + TITLE.map((t, i) => `<g class="nm" style="--d:${(i * .07).toFixed(2)}s" transform="translate(${n1(t.x)} ${n1(t.y)})">${A.letter(t.c)}</g>`).join(''));
  bindZoom();
}
/* seven seals hold the Witch Finders back. They break from the outside in, left then right; the seventh is at the crown */
const SEALS = [-54, 54, -36, 36, -18, 18, 0];
function ringHtml(n, say, warm, tap) {
  const gone = SEALS.slice(0, n), all = n >= 7;
  const L = gone.filter(a => a < 0).pop(), Q = gone.filter(a => a > 0).pop(), l = all ? 0 : L === undefined ? -54 : L, q = all ? 0 : Q === undefined ? 54 : Q;
  const half = say ? (say.length * (warm ? 8.7 : 13.4) / 2) / MID * 57.3 + 6 : 0;
  const burnt = [[R1, 1.8], [R2, 1.6]].map(([r, w]) => `<path class="burnt" pathLength="54" d="${arc(r, -54, 0)}" stroke-width="${w}" style="stroke-dashoffset:${-l}"/><path class="burnt" pathLength="54" d="${arc(r, 54, 0)}" stroke-width="${w}" style="stroke-dashoffset:${q}"/>`).join('');
  const runes = A.seq(60).map(i => { const a = (i - 30) * 6; if (a % 18 === 0 && Math.abs(a) <= 54) return ''; const [x, y] = A.polar(MID, a), b = (a > -54 && a < l) || (a < 54 && a > q); return `<path class="rn${b ? ' b' : ''}${Math.abs(a) > 180 - half ? ' hid' : ''}" transform="translate(${n1(x)} ${n1(y)}) rotate(${a}) scale(1.05)" d="${A.RUNES[(((i - 30) * 5) % 16 + 16) % 16]}"/>`; }).join('');
  const seals = SEALS.map((a, i) => {
    const [x, y] = A.polar(MID, a), r = a === 0 ? 14.2 : 11, lit = i < n && (all || a === L || a === Q);
    return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(a * .6)})"><g class="sl${lit ? ' lit' : i < n ? ' gone' : ''}"><circle r="${r + 2.2}" fill="${INK}"/><circle class="gl" r="${n1(r * 2.1)}" fill="url(#glow)"/><circle r="${r}" fill="${INK}" stroke="currentColor" stroke-width="1.4"/>${A.hexfoil(r * .72, a === 0 ? 1.2 : 1.05)}<path class="crack" d="M${n1(-r * .75)},${n1(-r * .5)} L${n1(-r * .1)},${n1(-r * .12)} L${n1(r * .12)},${n1(r * .3)} L${n1(r * .7)},${n1(r * .62)}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g></g>`;
  }).join('');
  const fire = (a, on, flip) => `<g class="fire${on ? ' on' : ''}" style="transform:rotate(${a}deg)"><g transform="translate(0 ${n1(-MID - 2)})"><g class="up" style="transform:rotate(${n1(-a * .86)}deg)"><g class="sway">${A.flame(1.2, flip)}</g></g></g></g>`;
  return `<circle r="${R1}" fill="none" stroke="${GOLD}" stroke-width="1" opacity=".62"/><circle r="${R2}" fill="none" stroke="${GOLD}" stroke-width=".8" opacity=".48"/>${burnt}${runes}`
    + (tap ? `<path class="tapring" d="${arc(MID, -66, 66)}" data-a="wf" role="button" tabindex="0" aria-label="Witch Finders: ${n} of 7 seals broken"/>` : '') + seals
    + fire(L === undefined ? -54 : L, L !== undefined, false) + fire(Q === undefined ? 54 : Q, Q !== undefined, true) + `<g transform="translate(0 ${n1(-MID - 4)})"><g class="fire top${all ? ' on' : ''}"><g class="sway">${A.flame(1.65)}</g></g></g>`
    + `<path id="lg" d="${arc(MID + 4.7, 270, 90)}" fill="none"/>` + (say ? `<text class="say ${warm ? 'warm' : ''}" data-k="say-${say.replace(/\W/g, '')}" data-out text-anchor="middle"><textPath href="#lg" startOffset="50%">${esc(say)}</textPath></text>` : '');
}
/* the circle's lettering has only plain small capitals */
const ringName = i => { const n = PC[i].n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return /^[a-z][a-z '’-]*$/.test(n) ? n : COVENS[covenOf(i)].n.toLowerCase(); };
function ringWords(mode) {
  if (mode === 'title') return [0, 'raise your coven', false];
  if (mode === 'gather') return [0, net.on ? (ui.door === 'back' ? 'the game has begun' : 'the covens gather') : local.on ? 'choose your rivals' : 'the covens are gathering', false];
  if (S.phase === 'over') return [ui.breach ? 7 : Math.min(7, S.barb.pos), ringName(S.winner) + ' has raised the coven', false];
  if (ui.breach) return [7, 'the seventh seal is broken', true];
  const n = Math.min(7, S.barb.pos);
  return [n, n === 5 ? 'two seals hold the witch finders back' : n >= 6 ? 'one seal holds the witch finders back' : '', true];
}
const lag = i => .15 + Math.hypot(HP[i][0], HP[i][1]) / 420;          // the land lights from the middle outwards
let shore = [];                                                       // the thin places, where they were last drawn
function drawScene(mode, pick) {
  const play = mode === 'play', b = V.board, rob = b.robber;
  frameIt();
  morph(layer.ring, ringHtml(...ringWords(mode), play));
  const ports = b.harbours.map((h, n) => {
    const ed = G.edges[h.e], [mx, my] = EP[h.e];
    let a = Math.atan2(VY(ed.b) - VY(ed.a), VX(ed.b) - VX(ed.a)) * 180 / Math.PI, nx = Math.sin(A.rad(a)), ny = -Math.cos(A.rad(a));
    if (nx * mx + ny * my < 0) { a += 180; nx = -nx; ny = -ny; }
    return { t: h.t === 'any' ? 'any' : h.t, n, a: a.toFixed(1), x: mx + nx * 1.6, y: my + ny * 1.6, tx: mx + nx * 9.4, ty: my + ny * 9.4 };
  });
  shore = ports;
  morph(layer.ports, ports.map(p => `<g class="up1" style="--d:${(.75 + p.n * .05).toFixed(2)}s"><title>A thin place, ${p.t === 'any' ? '3:1' : '2:1 for ' + NAME[p.t]}</title><g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.a})">${A.harbour(p.t, p.n, R)}</g></g>`).join(''));
  morph(layer.rates, ports.map(p => `<g class="up1" style="--d:${(.8 + p.n * .05).toFixed(2)}s"><g transform="translate(${n1(p.tx)} ${n1(p.ty)})">${A.harbourText(p.t)}</g></g>`).join(''));
  const f = play && ui.flare;
  morph(layer.land, b.hexes.map((h, i) => {
    const k = TERR[h.t], [x, y] = HP[i], at = `transform="translate(${n1(x)} ${n1(y)})"`, d = `--d:${lag(i).toFixed(2)}s`;
    if (k === 'desert') return `<g data-k="h${i}" ${at}><title>Blasted Heath</title><polygon points="${HEX}" fill="${INK}"/><g class="lit" style="${d}"><use href="#t-desert"/></g></g>`;
    const hot = f && h.n === f.n && i !== rob ? (f.odd ? ' hot1' : ' hot2') : '';
    return `<g class="tile${i === rob ? ' dead' : ''}${UNDER.has(i) ? ' under' : ''}${hot}" data-k="h${i}" ${at}><title>${NAME[k]}${h.n ? ', ' + h.n : ''}</title><polygon points="${HEX}" fill="${INK}"/><polygon class="lit" style="${d}" points="${HEXIN}" fill="url(#q-${k})"/><polygon class="ash" points="${HEXIN}" fill="url(#q-dead)"/><polygon class="fl" points="${HEXIN}"/>${A.cut(k, 0, 0, R)}</g>`;
  }).join(''));
  morph(layer.tokens, b.hexes.map((h, i) => h.n ? `<g class="up1" data-k="t${i}" style="--d:${(lag(i) + .25).toFixed(2)}s"><g class="tok${h.n === 6 || h.n === 8 ? ' hi' : ''}${i === rob ? ' dead' : ''}" transform="translate(${n1(HP[i][0])} ${n1(HP[i][1])})">${A.token(h.n)}</g></g>` : '').join(''));
  morph(layer.roads, Object.keys(V.roads).map(e => `<g class="up1 road" data-k="r${e}" data-out style="--d:.9s">${A.road(crook(+e, .2), PC[V.roads[e]].c)}</g>`).join(''));
  const items = Object.keys(V.buildings).map(v => { const p = V.buildings[v], c = PC[p.o].c; return { y: VY(v), o: 0, k: `b${v}${p.t}`, x: VX(v), dy: p.t === 's' ? 0 : -.5, svg: p.t === 's' ? A.cottage(c) : A.tower(c, p.w, p.m) }; })
    .concat(Object.keys(V.knights).filter(id => V.knights[id].v !== null).map(id => { const w = V.knights[id]; return { y: VY(w.v), o: 1, k: 'w' + id, x: VX(w.v), dy: -.5, svg: A.witch(w.l, PC[w.o].c, w.a) }; }));
  items.sort((p, q) => p.y - q.y || p.o - q.o);
  const pcs = items.map((p, i) => `<g class="up1 pc" data-k="${p.k}" data-out ${move(p.x, p.y + p.dy, 1 + i * .035)}><g class="in">${p.svg}</g></g>`);
  if (V.merchant) { const [x, y] = HP[V.merchant.h]; pcs.push(`<g class="up1 pc" data-k="peddler" data-out ${move(x + 28, y + 5, 1.6)}><g class="in"><title>The Peddler</title><g transform="scale(.86)">${A.peddler(PC[V.merchant.o].c)}</g></g></g>`); }
  if (rob >= 0) { const [x, y] = HP[rob]; pcs.push(`<g class="up1 pc slow" data-k="warlock" ${move(x - 23, y + 3, 1.7)}><g class="in${V.barb.attacked ? '' : ' waits'}"><title>${V.barb.attacked ? 'The Warlock' : 'The Warlock, waiting'}</title><g transform="scale(.9)">${A.warlock()}</g></g></g>`); }
  morph(layer.pieces, pcs.join(''));
  morph(layer.spots, spotsHtml(play, pick));
}
/* where you may tap: glowing places while you are choosing, and every witch when you are not */
function spotsHtml(play, pick) {
  if (!play) return '';
  if (!pick) return S.phase === 'over' ? '' : Object.keys(S.knights).filter(id => S.knights[id].v !== null).map(id => { const w = S.knights[id]; return `<circle class="hit" data-a="knight" data-id="${id}" role="button" tabindex="0" aria-label="${esc(PC[w.o].n)}’s ${KN[w.l].toLowerCase()}, ${w.a ? 'awake' : 'asleep'}" cx="${n1(VX(w.v))}" cy="${n1(VY(w.v) - 3)}" r="15"/>`; }).join('');
  return pick.opts().map(o => {
    const tag = `class="spot" data-k="${pick.kind}${o}" data-a="pick" data-id="${o}" role="button" tabindex="0" aria-label="Choose this ${pick.kind === 'h' ? 'land' : pick.kind === 'e' ? 'path' : 'place'}"`;
    if (pick.kind === 'h') return `<g ${tag} transform="translate(${n1(HP[o][0])} ${n1(HP[o][1])})"><polygon class="hit" points="${HEX}"/><polygon class="mark" points="${A.hexPts(0, 0, R * .93)}"/></g>`;
    if (pick.kind === 'e') { const ed = G.edges[o]; return `<g ${tag}><line class="hit wide" x1="${n1(VX(ed.a))}" y1="${n1(VY(ed.a))}" x2="${n1(VX(ed.b))}" y2="${n1(VY(ed.b))}"/><path class="under" d="${crook(o, .2)}"/><path class="mark dash" d="${crook(o, .2)}"/></g>`; }
    return `<g ${tag} transform="translate(${n1(VX(o))} ${n1(VY(o))})"><circle class="hit" r="17"/><circle class="under" r="7"/><circle class="mark" r="7"/><circle class="pip" r="2.1"/></g>`;
  }).join('');
}
/* a tap that just misses still counts: take the nearest glowing place, or the nearest witch */
function nearest(ev) {
  const svg = $('board'), ctm = svg.getScreenCTM(); if (!ctm) return null;
  const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(ctm.inverse()), pick = ui.cur;
  const far = (x, y) => Math.hypot(x - q.x, y - q.y);
  if (pick) {
    const pos = pick.kind === 'h' ? HP : pick.kind === 'e' ? EP : VP, best = pick.opts().map(o => [far(...pos[o]), o]).sort((a, b) => a[0] - b[0])[0];
    return best && best[0] < (pick.kind === 'h' ? 40 : 27) ? { pick: best[1] } : null;
  }
  if (!S || S.phase !== 'play') return null;
  const w = Object.keys(S.knights).filter(id => S.knights[id].v !== null).map(id => [far(VX(S.knights[id].v), VY(S.knights[id].v) - 3), id]).sort((a, b) => a[0] - b[0])[0], h = shore.map(p => [far(p.tx, p.ty), p.n]).sort((a, b) => a[0] - b[0])[0];
  if (h && h[0] < 15 && !(w && w[0] < h[0])) return { thin: h[1] };
  return w && w[0] < 20 ? { witch: w[1] } : null;
}

/* ---------- a closer look: pinch, drag, or hold Ctrl and scroll ---------- */
function viewBox() {
  const z = ui.zoom || { s: 1, x: 0, y: 0 }, w = BASE.w / z.s, h = BASE.h / z.s, X = BASE.x + BASE.w / 2, Y = BASE.y + BASE.h / 2;
  const cx = Math.min(Math.max(X + z.x, BASE.x + w / 2), BASE.x + BASE.w - w / 2), cy = Math.min(Math.max(Y + z.y, BASE.y + h / 2), BASE.y + BASE.h - h / 2);
  z.x = cx - X; z.y = cy - Y; ui.zoom = z;
  return [cx - w / 2, cy - h / 2, w, h].map(n => n.toFixed(1)).join(' ');
}
const zoomed = () => !!(ui.zoom && ui.zoom.s > 1.01);
function frameIt() { const b = $('board'); b.setAttribute('viewBox', viewBox()); b.classList.toggle('near', zoomed()); }
function cornerHtml(mode) {
  if (mode === 'gather' && (net.on || local.on)) return `<button class="x" data-k="out" data-a="leaveview" aria-label="Back to the start">${A.ui('back', 24)}</button>`;
  if (mode !== 'play') return '';
  return (zoomed() ? `<button class="cb" data-k="whole" data-a="zreset" aria-label="Show the whole island">${A.ui('whole', 20)}</button>` : '') + `<button class="cb mouse" data-a="zin" aria-label="Closer">${A.ui('zin', 20)}</button><button class="cb mouse" data-a="zout" aria-label="Further away">${A.ui('zout', 20)}</button>`;
}
function zoomBy(f, cx, cy) {
  const z = ui.zoom || { s: 1, x: 0, y: 0 }, ns = Math.min(3.2, Math.max(1, z.s * f)), X = BASE.x + BASE.w / 2, Y = BASE.y + BASE.h / 2;
  if (cx !== undefined) { z.x += (cx - (X + z.x)) * (1 - z.s / ns); z.y += (cy - (Y + z.y)) * (1 - z.s / ns); }
  z.s = ns; if (ns <= 1.01) { z.x = 0; z.y = 0; } ui.zoom = z;
  frameIt(); morph($('corner'), cornerHtml(shown));
}
/* glide to a new view, rather than jump */
function zoomTo(to) {
  const from = Object.assign({ s: 1, x: 0, y: 0 }, ui.zoom), t0 = performance.now(), T = STILL ? 0 : 320;
  const step = now => {
    const k = T ? Math.min(1, (now - t0) / T) : 1, e = 1 - Math.pow(1 - k, 3);
    ui.zoom = { s: from.s + (to.s - from.s) * e, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
    frameIt(); if (k < 1) requestAnimationFrame(step); else morph($('corner'), cornerHtml(shown));
  };
  requestAnimationFrame(step);
}
function bindZoom() {
  const svg = $('board'), pts = new Map(); let start = null;
  const toSvg = (x, y) => { const m = svg.getScreenCTM(), p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(m.inverse()); return [q.x, q.y]; };
  const unit = () => 1 / (svg.getScreenCTM().a || 1);
  svg.addEventListener('pointerdown', e => { if (shown !== 'play') return; pts.set(e.pointerId, [e.clientX, e.clientY]); start = { pts: new Map(pts), z: Object.assign({ s: 1, x: 0, y: 0 }, ui.zoom), moved: 0 }; });
  addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size >= 2 && start.pts.size >= 2) {
      const [a, b] = Array.from(pts.values()), [a0, b0] = Array.from(start.pts.values());
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]), d0 = Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) || 1;
      ui.zoom = Object.assign({}, start.z); frameIt();
      const mid = toSvg((a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2); zoomBy(d / d0, mid[0], mid[1]);
      const u = unit(); ui.zoom.x -= ((a[0] + b[0]) - (a0[0] + b0[0])) / 2 * u; ui.zoom.y -= ((a[1] + b[1]) - (a0[1] + b0[1])) / 2 * u; frameIt();
      start.moved = 99; e.preventDefault();
    } else if (pts.size === 1 && zoomed()) {
      const p0 = start.pts.get(e.pointerId); if (!p0) return;
      const dx = e.clientX - p0[0], dy = e.clientY - p0[1]; start.moved = Math.max(start.moved, Math.hypot(dx, dy));
      if (start.moved > 6) { const u = unit(); ui.zoom.x = start.z.x - dx * u; ui.zoom.y = start.z.y - dy * u; frameIt(); e.preventDefault(); }
    }
  }, { passive: false });
  const end = e => { if (!pts.delete(e.pointerId)) return; if (start && start.moved > 6) { ui.dragged = true; setTimeout(() => { ui.dragged = false; }, 60); } if (!pts.size) start = null; else start = { pts: new Map(pts), z: Object.assign({}, ui.zoom), moved: 99 }; };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  svg.addEventListener('wheel', e => { if (shown !== 'play' || (!e.ctrlKey && !e.metaKey)) return; e.preventDefault(); const m = toSvg(e.clientX, e.clientY); zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, m[0], m[1]); }, { passive: false });
}

/* ---------- choosing on the board ---------- */
function setPick(kind, opts, title, onPick, extra) {
  if (!opts().length) { toast('There is nothing on the island you can choose for that'); ui.sheet = null; render(); return; }
  ui.pick = Object.assign({ kind, opts, title, onPick }, extra || {}); ui.sheet = null; render();
}
function autoPick() {
  const a = acting(); if (a === null) return null;
  if (S.phase === 'setup') {
    const su = S.setup, second = su.i >= S.players.length;
    if (su.step === 'build') return { kind: 'v', opts: () => E.settleOptions(S, a), title: second ? 'Place your Witch’s Tower' : 'Place your first cottage', onPick: v => send({ type: 'build', what: second ? 'city' : 'settlement', v }) };
    return { kind: 'e', opts: () => E.roadOptions(S, a), title: 'Lay a crooked path from it', onPick: e => send({ type: 'build', what: 'road', e }) };
  }
  const e = E.activePending(S).find(x => x.p === a); if (!e) return null;
  switch (e.kind) {
    case 'robber': return { kind: 'h', opts: () => G.hexes.map((h, i) => i).filter(i => i !== S.board.robber), title: 'A seven. Send the Warlock to a land', onPick: h => robberThen(h, (hh, vic) => send({ type: 'resolve', id: e.id, h: hh, victim: vic })) };
    case 'pillage': return { kind: 'v', opts: () => E.metroCities(S, a), title: 'The Witch Finders burn one of your towers. Choose which', onPick: v => send({ type: 'resolve', id: e.id, v }) };
    case 'relocate': return { kind: 'v', opts: () => E.relocateOptions(S, a, e.from), title: 'Your witch was driven off. Choose where she flees', onPick: v => send({ type: 'resolve', id: e.id, v }) };
    case 'deserterPlace': return { kind: 'v', opts: () => E.knightPlaceOptions(S, a), title: 'Place your new ' + KN[e.l].toLowerCase() + ' beside your path', onPick: v => send({ type: 'resolve', id: e.id, v }), skip: () => send({ type: 'resolve', id: e.id, v: null }) };
    case 'deserter': return { kind: 'v', opts: () => Object.values(S.knights).filter(k => k.o === a && k.v !== null).map(k => k.v), title: 'Choose which of your witches leaves', onPick: v => send({ type: 'resolve', id: e.id, kid: E.occ(S, v).id }) };
  }
  return null;
}
function robberThen(h, done) {
  const me2 = acting();
  const vics = E.playersAtHex(S, h).filter(q => q !== me2 && E.cnt(S.players[q].hand) > 0);
  if (vics.length <= 1) return done(h, vics.length ? vics[0] : -1);
  ui.pick = null; ui.sheet = { t: 'victim', h, vics, done }; render();
}
function boardCard(c, a) {
  const go = extra => send(Object.assign({ type: 'play', card: c }, extra));
  const lands = () => G.hexes.map((h, i) => i), cname = CARD[c][0];
  switch (c) {
    case 'inventor': {
      const ok = () => lands().filter(i => { const n = S.board.hexes[i].n; return n && [2, 12, 6, 8].indexOf(n) < 0; });
      return setPick('h', ok, cname + ': choose the first land', h1 => setPick('h', () => ok().filter(i => i !== h1), cname + ': now the land to swap it with', h2 => go({ h1, h2 })));
    }
    case 'engineer': return setPick('v', () => E.wallOptions(S, a), cname + ': choose a tower to ward', v => go({ v }));
    case 'medicine': return setPick('v', () => E.cityOptions(S, a), cname + ': choose a cottage to raise', v => go({ v }));
    case 'merchant': return setPick('h', () => lands().filter(i => S.board.hexes[i].t !== 'desert' && E.ownBuildingAtHex(S, a, i)), 'Choose a land beside you for the Peddler', h => go({ h }));
    case 'bishop': return setPick('h', () => S.barb.attacked ? lands().filter(i => i !== S.board.robber) : [], cname + ': send the Warlock to a land', h => go({ h }));
    case 'diplomat': return setPick('e', () => E.openRoads(S), cname + ': choose an open path to remove', e => go({ e }));
    case 'intrigue': return setPick('v', () => Object.values(S.knights).filter(k => k.o !== a && k.v !== null && G.verts[k.v].edges.some(x => S.roads[x] === a)).map(k => k.v), cname + ': choose a rival witch on your path', v => go({ kid: E.occ(S, v).id }));
  }
  return null;
}

/* ---------- what is going on ---------- */
function statusHtml() {
  if (S.phase === 'over') return soloSeat(S.winner) ? 'You have raised your coven, and win' : `${pwho(S.winner)} has raised the coven, and wins`;
  const a = acting(), ap = E.activePending(S).filter(x => !x.sys);
  if (S.phase === 'setup') { const p = S.setup.order[S.setup.i]; return a !== null ? esc(autoPick().title) : `${pwho(p)} is choosing a home`; }
  if (ap.length && a === null) return 'Waiting for ' + andList(Array.from(new Set(ap.map(x => x.p))).map(pwho)) + ' to choose';
  if (ap.length) return 'Your choice: ' + esc(pendTitle(ap.find(x => x.p === a)));
  const t = S.turn;
  if (a !== null) return t.rolled ? 'Build, trade, play tarot, or end your turn' : 'Your turn. Roll the dice';
  return `${pwho(t.p)}’s turn` + (standIn(t.p) ? ', played by the computer' : awayNow(t.p) ? ', but they’re away just now' : t.rolled ? '' : ', about to roll');
}
function pendTitle(e) {
  return { discard: 'give up ' + e.n + ' cards', progDiscard: 'you hold five tarot, so give one up', robber: 'send the Warlock to a land', aqueduct: 'the Wellspring gives you an element', defenderTie: 'you share the glory, so draw a tarot', pillage: 'choose a tower to lose', relocate: 'move your witch', harbour: 'give a talisman back', take: 'take ' + word(e.n || 2) + ' from ' + theCoven(e.from === undefined ? 0 : e.from), takeCard: 'take a tarot from ' + theCoven(e.from === undefined ? 0 : e.from), wedding: 'give 2 cards to ' + theCoven(e.to === undefined ? 0 : e.to), deserter: 'choose a witch to lose', deserterPlace: 'place your new witch' }[e.kind] || e.kind;
}
const nowPlaying = () => S.phase === 'setup' ? S.setup.order[S.setup.i] : S.phase === 'over' ? S.winner : S.turn.p;
/* the covens, along the top: a wax seal, the score, cards in hand, tarot held */
function covsHtml() {
  const n = S.players.length, cur = nowPlaying();
  return S.players.map((p, i) => {
    const hand = E.cnt(p.hand), vp = E.vp(S, i), over = hand > E.handLimit(S, i), you = soloSeat(i);
    return `<button class="cov${cur === i ? ' on' : ''}${awayNow(i) ? ' away' : ''}" data-a="pinfo" data-id="${i}" aria-label="${esc(plabel(i))}${awayNow(i) ? ', away just now' : ''}: ${pts(vp)}, ${hand} cards, ${p.prog.length} tarot"><span class="cs">${seal(i, 26)}${S.longest === i ? `<span class="lp" data-k="lp" data-out>${A.ui('path', 13, 2.6)}</span>` : ''}</span><span class="cr"><b class="cv n"><span data-k="v${vp}">${vp}</span></b><span class="ct1 n${over ? ' over' : ''}"><i></i>${hand}</span></span><span class="cr"><span class="cnm">${you ? 'You' : esc(PC[i].n)}</span><span class="ct1 tar n"><i></i>${p.prog.length}</span></span></button>`;
  }).join('') + `<button class="menu" data-a="menu" aria-label="Menu">${A.ui('menu', 26)}</button><i class="turn" style="--i:${cur};--n:${n}"></i>`;
}
function diceHtml() {
  if (S.phase === 'setup') return '';
  const lr = S.lastRoll, stale = S.phase === 'play' && !S.turn.rolled;
  if (!lr) return '<div class="dice stale" data-k="d0" aria-hidden="true"><span class="die g"></span><span class="die b"></span><span class="die e"></span></div>';
  const what = lr.event === 'ship' ? 'a flame' : 'the ' + TR[lr.event].ev;
  return `<div class="dice${stale ? ' stale' : ''}" data-k="d${rollKey()}" role="img" aria-label="Last roll: gold ${lr.red}, black ${lr.yellow}, and ${what}"><span class="die g n">${lr.red}</span><span class="die b n">${lr.yellow}</span><span class="die e">${lr.event === 'ship' ? `<svg viewBox="-10 -12 20 20" width="19" height="19">${A.flame(.82)}</svg>` : signSvg(lr.event, 19, GOLD)}</span></div>`;
}
function saidHtml(a, ap) {
  let main;
  if (lost()) return `<p class="two">${line.wall ? 'This network blocks shared tables. Try mobile data' : 'Trying to reach the table again. Your seat’s safe'}</p>`;
  if (S.phase !== 'play' || ap.length || (!S.turn.rolled && (awayNow(S.turn.p) || standIn(S.turn.p)))) main = statusHtml();
  else main = S.log.length && (a === null || S.turn.rolled) ? fmt(S.log[S.log.length - 1], true) : statusHtml();
  const g = ui.rollGains; let extra = '';
  if (S.phase === 'play' && g && g.key === rollKey() && S.turn.rolled) extra = g.list.length ? g.list.map(x => `<span class="gn1"><b class="cn" style="--t:${PC[x.p].t}">${soloSeat(x.p) ? 'You' : esc(PC[x.p].n)}</b>${x.g.map(([k, n]) => `<span class="gi">${n > 1 ? `<span class="n">${n}</span>` : ''}${icon(k, 17)}</span>`).join('')}</span>`).join('') : (S.lastRoll.red + S.lastRoll.yellow === 7 ? '' : '<span class="gn1 mute">The land gives nothing</span>');
  const t = S.turn;
  if (S.phase === 'play' && a !== null && a === t.p && t.rolled) {
    const h = [];
    if (t.freeRoads) h.push(t.freeRoads + ' free path' + (t.freeRoads > 1 ? 's' : ''));
    if (t.smith) h.push(t.smith + ' free raise' + (t.smith > 1 ? 's' : ''));
    if (t.crane) h.push('next Art costs 1 less');
    if (t.fleet) h.push('alchemy takes only 2 ' + NAME[t.fleet]);
    if (h.length) extra = `<span class="gn1 perk">${esc(cap(h.join(', ')))}</span>`;
  }
  return `<p class="${extra ? 'one' : 'two'}">${main}</p>${extra ? `<p class="gains">${extra}</p>` : ''}`;
}
function bandHtml(a, ap, pick) {
  if (pick && !lost()) return `${diceHtml()}<div class="said ask"><p class="two">${esc(pick.title)}</p>${pick.skip ? '<button class="frame small" data-a="pickskip">Skip</button>' : ''}${ui.pick ? '<button class="frame small" data-a="pickcancel">Cancel</button>' : ''}</div>`;
  return `${diceHtml()}<div class="said" aria-live="polite">${saidHtml(a, ap)}</div>`;
}
/* a note slid on to the table: what happened while you waited, or an offer to answer. The lines that touch you come first, then what changed the island */
function matters(t, a) {
  const you = '@' + a, at = new RegExp(you + '\\b');
  if (/\[ev:/.test(t)) return (/\[ev:\w+:\d+:([\d.]*)\]/.exec(t)[1].split('.').indexOf(String(a)) >= 0) ? 5 : 0;
  if (/ rolls /.test(t)) return /\[wf:7\]/.test(t) ? 3 : 0;
  if (at.test(t) && !/ (offers|asks|declines|withdraws|turns down)/.test(t)) return /^@/.test(t) && t.indexOf(you + ' ') === 0 && !/ (and|gives) @/.test(t) ? 3 : 5;
  if (/Witch Finders|Keeper of|Coven Seat|Longest|reveals/.test(t)) return 4;
  if (/raises a Witch|builds|plays \{|to level/.test(t)) return 3;
  if (/moves the Warlock| trade$|gains a maiden|wards|steals|takes \w+ (card|cards|tarot)|gives @|collects|drives off|driven off|deserts|removes/.test(t)) return 2;
  if (/crooked path/.test(t)) return 1.5;
  return / turns \d/.test(t) ? 1 : -1;
}
function sinceItems(a) {
  const L = S.log, gone = logged() - L.length, kept = S.ended && S.ended[a] !== undefined, from = kept ? S.ended[a] : ui.seen[a], first = from === undefined ? gone + Math.max(0, L.length - 6) : from;
  const items = L.map((t, i) => ({ pos: gone + i, t })).filter(x => x.pos >= first && !/'s turn$|^Setup done|^Every coven has a home|^The covens? gathers?/.test(x.t));
  (S.deeds || (from === undefined ? [] : ui.events)).forEach(e => { if (e.at > first) items.push({ pos: e.at - .5, t: e.t }); });
  const paths = {};
  items.sort((x, y) => x.pos - y.pos).forEach(x => { const m = /^@(\d) lays a crooked path$/.exec(x.t); if (!m) return; const had = paths[m[1]]; if (had) { had.n++; had.t = '@' + m[1] + ' lays ' + word(had.n) + ' crooked paths'; x.t = ''; } else { x.n = 1; paths[m[1]] = x; } });
  return { from, items: items.filter(x => x.t).map((x, i) => Object.assign(x, { i, w: matters(x.t, a) })).filter(x => x.w >= 0) };
}
function sinceHtml(a, ap) {
  if (S.phase !== 'play' || a === null || a !== S.turn.p || S.turn.rolled || ap.length) return '';
  const { from, items } = sinceItems(a), key = a + ':' + (from === undefined ? 'x' : from);
  if (ui.sinceShut === key) return '';
  const was = S.players[a].was, hand = S.players[a].hand, up = {}, down = {};
  if (was) ORD.forEach(k => { const d = (hand[k] || 0) - (was[k] || 0); if (d > 0) up[k] = d; else if (d < 0) down[k] = -d; });
  const few = c => ORD.filter(k => c[k]).map(k => `<span class="gi" role="img" aria-label="${c[k]} ${c[k] === 1 ? ONE[k] : NAME[k]}">${c[k] > 1 ? `<span class="n">${c[k]}</span>` : ''}${icon(k, 18)}</span>`).join('');
  const tell = [Object.keys(up).length ? 'gained ' + few(up) : '', Object.keys(down).length ? 'lost ' + few(down) : ''].filter(Boolean).join(' and '), room = tell ? 3 : 4;
  const show = items.slice().sort((x, y) => y.w - x.w || y.pos - x.pos).slice(0, room).sort((x, y) => x.i - y.i);
  if (!show.length && !tell) return '';
  return `<div class="slip" data-k="since${key}" data-out><header><h3>${from === undefined ? 'Lately' : 'Since your last turn'}</h3><button class="x" data-a="sinceclose" data-id="${esc(key)}" aria-label="Put this away">${A.ui('close', 18)}</button></header>${tell ? `<p class="mine">You ${tell}</p>` : ''}${show.map(x => `<p>${fmt(x.t, true)}</p>`).join('')}</div>`;
}
function offerHtml() {
  const o = S.offer; if (!o || S.phase !== 'play') return '';
  const mine = mySeats(), resp = o.resp || {}, many = mine.length > 1, as = q => many ? ' as ' + esc(PC[q].n) : '';
  const el = S.players.map((x, i) => i).filter(i => i !== o.from && (o.to < 0 || o.to === i));
  const yours = mine.indexOf(o.from) >= 0, who = yours && !many ? 'You' : pwho(o.from), s = yours && !many ? '' : 's';
  const head = o.open ? `${who} want${s} ${goodsTxt(o.get)}. What would you take for it?` : `${who} offer${s} ${goodsTxt(o.give)} for ${goodsTxt(o.get)}`;
  const rows = [];
  if (yours) el.forEach(q => {
    const r = resp[q];
    rows.push(`<div class="ans">${seal(q, 22)}<span>${!r ? '<span class="mute">Thinking it over</span>' : r.st === 'declined' ? '<span class="mute">Not interested</span>' : `Wants ${goodsTxt(r.want)} for it`}</span>${r && r.st === 'counter' ? `<button class="plate small" data-a="acceptcounter" data-id="${q}" ${E.hasC(S.players[o.from].hand, r.want) ? '' : 'disabled'}>Agree</button>` : ''}</div>`);
  });
  mine.filter(q => el.indexOf(q) >= 0).forEach(q => {
    const r = resp[q];
    if (r && r.st === 'declined') { rows.push(`<p class="mute">You said no${as(q)}.</p>`); return; }
    if (r && r.st === 'counter') { rows.push(`<p class="mute">You asked for ${goodsTxt(r.want)}${as(q)}. Waiting for them.</p>`); return; }
    const has = E.hasC(S.players[q].hand, o.get);
    rows.push((has ? '' : `<p class="mute">You don’t have ${goodsTxt(o.get)}.</p>`) + `<div class="btns">${o.open ? '' : `<button class="plate small" data-a="accept" data-id="${q}" ${has ? '' : 'disabled'}>Agree${as(q)}</button>`}<button class="${o.open ? 'plate' : 'frame'} small" data-a="counter" data-id="${q}" ${has ? '' : 'disabled'}>${o.open ? 'Name a price' : 'Haggle'}${as(q)}</button><button class="frame small" data-a="decline" data-id="${q}">No${as(q)}</button></div>`);
  });
  return `<div class="slip offer" data-k="offer${o.from}" data-out><p class="head">${head}${o.to >= 0 && !yours ? '' : o.to >= 0 ? ' from ' + pshort(o.to) : ''}</p>${rows.join('')}${yours ? '<div class="btns"><button class="frame small" data-a="canceloffer">Take it back</button></div>' : ''}</div>`;
}

/* ---------- your side of the table ---------- */
function ruleHtml(vs) {
  const m = mySeats(), p = vs === null ? null : S.players[vs], n = p ? E.cnt(p.hand) : 0, lim = p ? E.handLimit(S, vs) : 0;
  const words = m.length > 1 && vs !== null ? `<span class="tabs">${m.map(i => `<button data-a="view" data-id="${i}" class="${i === vs ? 'sel' : ''}" aria-label="Show ${esc(PC[i].n)}’s hand">${seal(i, 20)}</button>`).join('')}</span><span>${esc(PC[vs].n)}’s hand</span>` : vs === null ? '<span>You are watching this game</span>' : '';
  const over = p && n > lim ? `<span class="over">${cap(word(n))} cards, and only ${word(lim)} are safe</span>` : '';
  return `<i></i>${words}${over}<i></i>`;
}
function handHtml(vs) {
  const p = vs === null ? null : S.players[vs], o = S.offer, ask = p && o && o.from !== vs && (o.to < 0 || o.to === vs) && !(o.resp && o.resp[vs]) ? o.get : null;
  const g = ui.rollGains && ui.rollGains.key === rollKey() && p ? ui.rollGains.list.find(x => x.p === vs) : null, got = g ? Object.fromEntries(g.g) : {};
  return ORD.map(k => {
    const q = p ? p.hand[k] || 0 : 0;
    return `<button class="gc${q ? '' : ' none'}${q > 1 ? ' s2' : ''}${q > 2 ? ' s3' : ''}${ask && ask[k] ? ' want' : ''}" data-a="good" data-id="${k}" aria-label="${some(k, q)}">${icon(k, 32, q || A.LAND[k])}<span class="gn">${ONE[k]}</span>${ckHand() ? `<i class="gk">${CK[k]}</i>` : ''}<b class="gq n${q > 1 ? ' many' : ''}"><span data-k="q${q}">${q || ''}</span></b>${got[k] ? `<span class="plus n" data-k="p${rollKey()}">+${got[k]}</span>` : ''}</button>`;
  }).join('');
}
/* a tarot card, small: a print on its Art's ground, the Art's sign, the name */
const twoLines = s => s.length < 14 ? esc(s) : esc(s).replace(/ (\S+)$/, '<br>$1');           // The Hanged / Man
const tarotFace = c => `<span class="tp" style="background:${A.SUIT[cardTrack(c)]}">${A.pic(c)}</span><span class="ts">${signSvg(cardTrack(c), 12)}</span><span class="tn${CARD[c][0].length < 14 ? '' : ' two'}"><span>${twoLines(CARD[c][0])}</span></span>`;
function tarotHtml(vs, a, ap) {
  if (vs === null) return '';
  const p = S.players[vs], canWheel = a === vs && S.phase === 'play' && a === S.turn.p && !S.turn.rolled && !ap.length;
  const wait = ui.reveals.slice(), up = ui.sheet && ui.sheet.t === 'card' ? ui.sheet.idx : -1, away = p.prog.map(() => false), seen = {};
  for (let j = p.prog.length - 1; j >= 0; j--) { const w = wait.indexOf(p.prog[j]); if (w >= 0) { away[j] = true; wait.splice(w, 1); } }
  const cards = p.prog.map((c, j) => { seen[c] = (seen[c] || 0) + 1; return `<button class="tc${c === 'alchemist' && canWheel ? ' glow' : ''}${away[j] || up === j ? ' away' : ''}" data-k="${c}${seen[c]}" data-a="card" data-id="${j}" aria-label="${esc(CARD[c][0])}, ${TR[cardTrack(c)].n} tarot. Read it">${tarotFace(c)}</button>`; });
  for (let j = p.prog.length; j < 4; j++) cards.push(`<span class="slot" data-k="slot${j}"></span>`);
  return cards.join('');
}
function actsHtml(a, ap) {
  const t = S.turn || {}, my = S.phase === 'play' && a !== null && a === t.p && !ap.length, can = my && t.rolled && !ui.pick && !lost();
  const off = lost();
  const sec = ['build', 'arts', 'trade'].map(k => `<button class="act" data-a="${k}" ${can ? '' : 'disabled'}>${A.ui(k, 27)}<span>${cap(k)}</span></button>`).join('');
  let pri;
  if (off) pri = waitPlate(line.wall ? 'Blocked' : 'No signal');
  else if (S.phase === 'over') pri = `<button class="plate long" data-a="leaveview">${local.on || !db ? 'Back to the start' : 'All games'}</button>`;
  else if (my && !t.rolled) pri = '<button class="plate" data-a="roll">Roll the dice</button>';
  else if (my) pri = `<button class="plate" data-a="end" ${ui.pick ? 'disabled' : ''}>End turn</button>`;
  else {
    let who = S.phase === 'setup' ? S.setup.order[S.setup.i] : t.p, label;
    const mineP = ap.find(x => mySeats().indexOf(x.p) >= 0);
    if (mineP) { who = mineP.p; label = 'Your choice'; }
    else if (ap.length) { who = ap[0].p; label = PC[who].n + ' is choosing'; }
    else if (S.phase === 'setup') label = a !== null ? 'Your turn' : PC[who].n + '’s turn';
    else label = PC[who].n + '’s turn';
    pri = `<div class="plate wait" role="status">${seal(who, 24)}<span style="--n:${label.length}">${esc(label)}</span></div>`;
  }
  return sec + pri;
}
const logHtml = () => S.log.slice(-60).reverse().map(l => `<p>${fmt(l, true)}</p>`).join('');
function sideHtml(mode) {                                                // the quiet column on a wide screen
  if (mode === 'play') return `<h3>Chronicle</h3><div class="log">${logHtml()}</div>`;
  const c = mode === 'title' ? covenLists() : null;
  return c && c.any ? listsHtml(c) : '';
}

/* ---------- drawing it all ---------- */
let shown = null;
/* between the front page and the table, the big button glides to its new place and what's under it fades in */
function glide(was) {
  for (const el of $('front').children) {
    if (!el.classList.contains('plate')) { el.animate({ opacity: [0, 1] }, { duration: 500, delay: 100, fill: 'backwards', easing: 'ease' }); continue; }
    const now = el.getBoundingClientRect(); if (!now.width) continue;
    el.animate({ transformOrigin: ['0 0', '0 0'], transform: [`translate(${was.left - now.left}px,${was.top - now.top}px) scale(${was.width / now.width},${was.height / now.height})`, 'none'] }, { duration: 480, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
}
function render() {
  const app = $('app'), mode = !S ? 'title' : S.phase === 'lobby' || S.phase === 'shut' || ui.door ? 'gather' : 'play';
  const big = !STILL && shown && shown !== mode && shown !== 'play' && mode !== 'play' && $('front').querySelector('.plate'), was = big && big.animate ? big.getBoundingClientRect() : null;
  if (mode === 'play') { V = S; ui.last = S; } else if (mode === 'gather') V = Object.assign({}, QUIET, { board: S.board });
  else V = ui.last || (ui.saved && ui.saved.state && ui.saved.state.board ? ui.saved.state : QUIET);
  if (mode === 'play' && ui.sheet && !(ui.sheet.t === 'card' ? cardHtml(ui.sheet) : sheetBody(ui.sheet))) ui.sheet = null;
  const pick = mode === 'play' && !ui.reveals.length ? (ui.pick || autoPick()) : null; ui.cur = pick;
  drawScene(mode, pick);
  morph($('corner'), cornerHtml(mode));
  if (mode === 'play') {
    const a = acting(), vs = viewSeat(), ap = E.activePending(S).filter(x => !x.sys);
    morph($('covs'), covsHtml());
    morph($('note'), pick ? '' : (askNote() || offerHtml() || nudgeNote() || sinceHtml(a, ap)));
    morph($('band'), bandHtml(a, ap, pick));
    morph($('rule'), ruleHtml(vs));
    morph($('hand'), handHtml(vs));
    morph($('tarot'), tarotHtml(vs, a, ap));
    morph($('acts'), actsHtml(a, ap));
    const ps = ap.find(x => x.p === a);
    if (ps && (!ui.sheet || READING[ui.sheet.t]) && !pick && !ui.reveals.length && ['discard', 'progDiscard', 'aqueduct', 'defenderTie', 'harbour', 'wedding', 'take', 'takeCard'].indexOf(ps.kind) >= 0) { ui.sheet = { t: 'pend', id: ps.id, keep: false }; ui.sel = {}; }
  } else { morph($('note'), ''); morph($('front'), mode === 'title' ? frontHtml() : gatherHtml()); }
  morph($('seats'), mode === 'gather' ? seatsHtml() : '');
  morph($('side'), sideHtml(mode));
  app.classList.toggle('shared', net.on); if (mode === 'gather') app.classList.toggle('seated', net.on || local.on); app.classList.toggle('choosing', !!ui.sheet && ui.sheet.t === 'place'); document.body.classList.toggle('sharing', net.on);
  renderSheet(); renderLift();
  if (shown !== mode) { if (mode !== 'title') { app.classList.add('arriving'); setTimeout(() => app.classList.remove('arriving'), 1700); } void app.offsetWidth; shown = mode; app.dataset.mode = mode; if (was) glide(was); }
  app.classList.toggle('picking', !!pick); app.classList.toggle('names', ckHand()); app.classList.toggle('mine', mode === 'play' && acting() !== null);
}

/* ---------- the front page ---------- */
const SHARE_URL = HOME.link || location.href.split('#')[0];
const covC = (st, i) => { const p = st.players[i]; return p && Number.isInteger(p.c) && COVENS[p.c] ? p.c : i % 6; };
function ago(t) {
  if (!t) return '';
  const m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
  const d = Math.round(h / 24); if (d === 1) return 'yesterday'; if (d < 7) return d + ' days ago';
  return new Date(t).toLocaleDateString();
}
const seatName = (st, i) => { const p = st.players[i]; return (net.desk && p && !p.bot && names[p.uid]) || COVENS[covC(st, i)].n; };
function gameInfo(st, mine) {
  if (st.phase === 'lobby') return { line: 'Gathering, ' + st.players.length + ' of 4 seats taken', myTurn: false };
  if (st.phase === 'over') { const w = st.winner; return { line: w !== null && w !== undefined && st.players[w] ? seatName(st, w) + ' won' : 'Finished', myTurn: false, over: true }; }
  const ap = E.activePending(st).filter(x => !x.sys);
  if (ap.length) { if (ap.some(x => mine(st.players[x.p]))) return { line: 'Your choice', myTurn: true }; return { line: seatName(st, ap[0].p) + ' is choosing', myTurn: false }; }
  const who = st.phase === 'setup' ? st.setup.order[st.setup.i] : st.turn.p, myTurn = !!mine(st.players[who]);
  return { line: myTurn ? 'Your turn' : seatName(st, who) + '’s turn', myTurn };
}
/* "Five of thirteen, and your turn" */
function whereAt(st, mine) {
  const i = st.players.findIndex(mine), inf = gameInfo(st, mine), one = st.players.filter(p => !p.bot).length === 1 || !local.on;
  if (st.phase === 'lobby') return inf.line;
  if (st.phase === 'setup' || i < 0 || (!one && st.players.filter(mine).length > 1)) return inf.line;
  return cap(word(E.vp(st, i))) + ' of thirteen, and ' + (inf.myTurn ? 'your turn' : inf.line);
}
function soloLabel(st) {
  const bots = st.players.filter(p => p.bot).length, people = st.players.length - bots;
  const them = bots === 1 ? 'a computer coven' : word(bots) + ' computer covens';
  return people <= 1 ? 'Against ' + (bots === 1 ? 'one computer coven' : them) : bots ? cap(word(people)) + ' of you, and ' + them : 'Passing the phone, ' + word(people) + ' players';
}
function covenLists() {
  const sv = ui.saved && ui.saved.state && ui.saved.state.players ? ui.saved : null, me1 = p => p && !p.bot, meAt = g => { const my = g.me || me; return p => p && !p.bot && p.uid === my; };
  const svInf = sv ? gameInfo(sv.state, me1) : null, when = x => x.g.updated || x.g.created || 0;
  const online = games.filter(g => g.state && Array.isArray(g.state.players)).map(g => ({ g, st: g.state, seated: g.state.players.some(meAt(g)), inf: gameInfo(g.state, meAt(g)) }));
  online.sort((a, b) => (b.inf.myTurn - a.inf.myTurn) || ((a.inf.over ? 1 : 0) - (b.inf.over ? 1 : 0)) || (when(b) - when(a)));
  const mineG = online.filter(x => x.seated || x.g.owner === me), others = online.filter(x => !(x.seated || x.g.owner === me));
  let cont = null;
  const myTurnG = mineG.find(x => x.inf.myTurn), liveG = mineG.find(x => !x.inf.over);
  if (myTurnG) cont = { a: 'open', id: myTurnG.g.id, sub: net.desk ? myTurnG.inf.line + ', with ' + friendsAt(myTurnG.st, myTurnG.g.me) : 'Online: ' + whereAt(myTurnG.st, meAt(myTurnG.g)).toLowerCase() };
  else if (sv && !svInf.over) cont = { a: 'contlocal', sub: whereAt(sv.state, me1) };
  else if (liveG) cont = { a: 'open', id: liveG.g.id, sub: net.desk ? (liveG.st.phase === 'lobby' ? 'Your table is gathering' : liveG.inf.line + ', with ' + friendsAt(liveG.st, liveG.g.me)) : 'Online: ' + whereAt(liveG.st, meAt(liveG.g)).replace(/^[A-Z]/, m => m.toLowerCase()) };
  const gath = others.find(x => x.st.phase === 'lobby' && x.st.players.length < 4 && Date.now() - when(x) < 2 * 864e5);
  return { sv, svInf, mineG, others, cont, gath, when, any: !!(sv || online.length), more: (sv ? 1 : 0) + online.length - (cont ? 1 : 0) };
}
function frontHtml() {
  if (ui.finding) return `<div class="plate big wait" role="status"><span>${line.wall ? WALL : line.slow === -1 ? 'No signal. Still looking' : 'Finding ' + esc(codeOf(ui.finding))}</span></div>${wallTell()}<nav class="links"><button data-a="nofind">Never mind</button></nav>`;
  const c = covenLists(), join = c.gath && !c.cont;
  const main = c.cont ? `<button class="plate big" data-a="${c.cont.a}"${c.cont.id ? ` data-id="${esc(c.cont.id)}"` : ''}>Continue<small>${esc(c.cont.sub)}</small></button>`
    : join ? `<button class="plate big" data-a="open" data-id="${esc(c.gath.g.id)}">Take a seat<small>Covens are gathering, ${word(c.gath.st.players.length)} of four</small></button>` : '<button class="plate big" data-a="begin">Begin</button>';
  return `${main}<nav class="links">${c.cont || join ? '<button data-a="begin">New game</button>' : ''}<button data-a="howto">How to play</button>${c.more > 0 || c.others.length ? '<button class="narrow" data-a="covens">Games</button>' : ''}</nav>`
    + (c.cont && c.gath ? `<button class="whisper" data-a="open" data-id="${esc(c.gath.g.id)}">Covens are gathering. Take a seat</button>` : appWhisper());
}
function listsHtml(c) {
  const dots = st => `<span class="dots">${st.players.map((p, i) => sealC(covC(st, i), 24)).join('')}</span>`;
  const row = (st, a, id, title, inf, t, act, extra) => `<div class="game${inf.myTurn ? ' mine' : ''}"><button class="gmain" data-a="${a}"${id ? ` data-id="${esc(id)}"` : ''}>${dots(st)}<b>${esc(title)}</b><small>${inf.myTurn ? '<em>Your turn</em>' : esc(inf.line)}, ${esc(ago(t))}</small></button><span class="gact"><button class="frame small" data-a="${a}"${id ? ` data-id="${esc(id)}"` : ''}>${act}</button>${extra || ''}</span></div>`;
  const mine = (c.sv ? [row(c.sv.state, 'contlocal', '', soloLabel(c.sv.state), c.svInf, c.sv.savedAt, c.svInf.over ? 'Look' : 'Continue', `<button class="quiet" data-a="discard">${c.svInf.over ? 'Clear' : 'Discard'}</button>`)] : [])
    .concat(c.mineG.map(x => row(x.st, 'open', x.g.id, net.desk ? tableWith(x.st, x.g.me) : 'Online game', x.inf, c.when(x), x.inf.over ? 'Look' : 'Open', net.desk ? `<button class="quiet" data-a="forget" data-id="${esc(x.g.id)}">${x.inf.over ? 'Clear' : 'Forget'}</button>` : x.g.owner === me ? `<button class="quiet" data-a="delgame" data-id="${esc(x.g.id)}">Delete</button>` : '')));
  const rest = c.others.map(x => row(x.st, 'open', x.g.id, cap(word(x.st.players.length)) + (x.st.players.length === 1 ? ' coven' : ' covens'), x.inf, c.when(x), x.st.phase === 'lobby' && x.st.players.length < 4 ? 'Join' : 'Watch'));
  return (mine.length ? `<section><h3>Your games</h3>${mine.join('')}</section>` : '') + (rest.length ? `<section><h3>Other games</h3>${rest.join('')}</section>` : '');
}

/* ---------- gathering friends ---------- */
function seatsHtml() {
  if (net.on || local.on) return tableHtml();
  const mine = mySeats(), n = S.players.length;
  return [0, 1, 2, 3].map(i => {
    const p = S.players[i];
    if (!p) return `<div class="seat empty" data-k="e${i}"><i></i><b>Empty</b>${i === n && mine.length ? '<button class="quiet" data-a="join">Take this seat too</button>' : `<small>${i === n ? 'Waiting for a friend' : ''}</small>`}</div>`;
    const who = p.bot ? 'Computer, ' + skillOf(p)[1] : (names[p.uid] || (p.uid === me ? 'You' : 'A friend')) + (!p.bot && p.uid === me && names[p.uid] ? ' (you)' : '');
    const mark = mine.length > 1 && mine.indexOf(i) >= 0;
    return `<div class="seat${mark && pickSeat() === i ? ' sel' : ''}" data-k="s${i}${covenOf(i)}">${mark ? `<button class="bare" data-a="pickseat" data-id="${i}" aria-label="Choose the coven for this seat">${seal(i, 58)}</button>` : seal(i, 58)}<b>${esc(PC[i].n)}</b><small>${esc(who)}</small>${p.uid === me || (p.bot && mine.length) ? `<button class="quiet" data-a="leaveseat" data-id="${i}">${p.bot ? 'Remove' : 'Leave'}</button>` : ''}</div>`;
  }).join('');
}
const pickSeat = () => { const m = mySeats(); return m.indexOf(ui.pickSeat) >= 0 ? ui.pickSeat : m[0]; };
const sigils = (sel, a, attr, off, tag) => `<div class="sigils">${COVENS.map((c, i) => `<button class="sig${sel === i ? ' sel' : ''}" data-a="${a}" data-id="${i}" ${attr || ''} ${off && off(i) ? 'disabled' : ''} aria-label="The ${c.n} coven"><span>${sealC(i, 40)}</span>${tag && tag(i) || c.n}</button>`).join('')}</div>`;
function gatherHtml() {
  if (net.on) return netGatherHtml(); if (local.on) return laidHtml();
  const mine = mySeats(), n = S.players.length;
  const q = pickSeat(), pickers = mine.length ? sigils(covenOf(q), 'pickcoven', `data-q="${q}"`, i => S.players.some((p, j) => j !== q && covenOf(j) === i)) : '';
  const main = !mine.length ? (n < 4 ? '<button class="plate" data-a="join">Take a seat</button>' : '') : n >= 2 ? '<button class="plate" data-a="start">Begin</button>' : '<button class="plate" data-a="invite">Invite friends</button>';
  return `${pickers}${main}<nav class="links">${mine.length && n >= 2 && n < 4 ? '<button data-a="invite">Invite friends</button>' : ''}${mine.length && n < 4 ? '<button data-a="addbot">Add a computer</button>' : ''}<button data-a="leaveview">All games</button></nav>`;
}
function inviteText() { return 'Raise a coven against mine in Hexed! Open ' + SHARE_URL + (ui.game ? '#g' + ui.game : '') + ' and tap Take a seat, or find the game that’s gathering and tap Join.'; }
const HOWTO = [
  { t: 'Gather the elements', p: 'When a land’s number is rolled, each cottage beside it takes one of its element. A tower takes two, or one and a talisman: Thread, Crystals or Quills.', ill: () => RORD.map(k => icon(k, 46, 1)).join('') },
  { t: 'Raise your coven', p: 'Spend elements on crooked paths, cottages (1\u00a0point) and Witch’s Towers (2\u00a0points). Build shows what each one costs, and what you can afford right now.', ill: () => `<svg viewBox="-66 -34 132 50" width="236" height="90" aria-hidden="true"><path d="M-60,9 Q-40,2 -22,8 T16,7 T60,8" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M-60,9 Q-40,2 -22,8 T16,7 T60,8" fill="none" stroke="${COVENS[0].c}" stroke-width="3.6" stroke-linecap="round"/><g transform="translate(-30 2) scale(1.5)">${A.cottage(COVENS[0].c)}</g><g transform="translate(24 3) scale(1.4)">${A.tower(COVENS[0].c, 1)}</g></svg>` },
  { t: 'Trade, or use alchemy', p: 'Short of something? Make the other covens an offer, or transmute four of one thing into one of anything by alchemy. Build beside a thin place on the shore, and it takes fewer.', ill: () => `<span class="turnto">${A.seq(4).map(() => icon('wool', 34, 1)).join('')}${A.ui('back', 22)}${icon('brick', 46, 1)}</span>` },
  { t: 'Master the Arts', p: 'Pay Thread to raise your Charms, Crystals for Hexes, Quills for Herbcraft. When the omen die shows an Art’s sign, a low gold die draws you its tarot. The first to level four takes its Coven Seat (2\u00a0points).', ill: () => E.TRACKS.map(t => `<span class="round">${signSvg(t, 40)}</span>`).join('') },
  { t: 'Hold the seven seals', p: 'Every flame on the omen die breaks a seal on the circle. When the seventh breaks, the Witch Finders arrive. Your awake witches must match the towers on the table, or the weakest coven loses one.', ill: () => `<svg viewBox="-60 -26 120 52" width="220" height="95" aria-hidden="true">${[-38, 0, 38].map((x, i) => `<g transform="translate(${x} 4)" style="color:${i ? GOLD : '#f0a35e'}"><circle r="17" fill="${INK}" stroke="currentColor" stroke-width="2"/>${A.hexfoil(12, 1.6)}</g>`).join('')}<g transform="translate(-38 0)">${A.flame(1.7)}</g></svg>` },
  { t: 'First to thirteen', p: 'Points come from cottages, towers, Coven Seats, the Longest Crooked Path (2\u00a0points), the Peddler, keeping the seals, and two of the tarot. The first coven to thirteen wins.', ill: () => '<span class="n h13">13</span>' }
];

/* ---------- sheets: they rise from your side of the table ---------- */
function sheetWrap(title, body, opt) {
  const o = opt || {};
  return `<div class="sheetbox${o.cls ? ' ' + o.cls : ''}" role="dialog" aria-modal="${!o.beside}" aria-label="${esc(title)}" tabindex="-1"><header>${o.back ? `<button class="x back" data-a="${o.back}" aria-label="Back">${A.ui('back', 22)}</button>` : '<span></span>'}<h2>${esc(title)}</h2>${o.stay ? '<span></span>' : `<button class="x" data-a="close" aria-label="Close">${A.ui('close', 20)}</button>`}</header><div class="sb">${body}</div></div>`;
}
let sheetGone = null, lastFocus = null;
function renderSheet() {
  const el = $('sheet'), sh = ui.sheet, on = !!sh && sh.t !== 'card' && !ui.reveals.length;
  const html = on ? sheetBody(sh) : '';
  clearTimeout(sheetGone);
  if (!html) {
    if (el.classList.contains('open')) { el.classList.remove('open'); if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); lastFocus = null; }
    sheetGone = setTimeout(() => { if (!el.classList.contains('open')) { el.innerHTML = ''; el._h = undefined; el._t = undefined; } }, STILL ? 0 : 380); return;
  }
  const fresh = !el.classList.contains('open'), seat = sh.t === 'place', kind = sh.t + (seat && (sh.who || !seating()[sh.p]) ? '?' : ''), turned = !fresh && el._t !== kind, tall = turned && seat ? el.firstElementChild.offsetHeight : 0;
  el.classList.toggle('beside', seat);
  if (fresh || turned) { el.innerHTML = ''; el._h = undefined; el._t = kind; }
  morph(el, html);
  if (turned) {
    const b = el.firstElementChild, time = { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' }; b.focus({ preventScroll: true });
    if (tall && !STILL && b.animate) { b.animate({ height: [tall + 'px', b.offsetHeight + 'px'] }, time); b.lastElementChild.animate({ opacity: [0, 1], overflow: ['hidden', 'hidden'] }, time); }      // the pop-up turns to its next page
  }
  if (fresh) { lastFocus = document.activeElement; void el.offsetWidth; el.classList.add('open'); const b = el.querySelector('.sheetbox'); if (b) b.focus({ preventScroll: true }); }
}
const selN = b => Object.values(b || ui.sel).reduce((a, x) => a + x, 0);
/* moving cards: tap one below to put it in, tap it above to take it back. src is [kind, how many there are, null for no limit, or false for not this one] */
function pool(sel, src, empty, box, full) {
  const b = box ? ` data-box="${box}"` : '';
  const chosen = sortK(Object.keys(sel).filter(k => sel[k])).map(k => A.seq(sel[k]).map(i => `<button class="chip" data-k="${k}${i}" data-a="dec" data-id="${k}"${b} aria-label="Take back 1 ${ONE[k]}">${icon(k, 30)}</button>`).join('')).join('');
  return `<div class="put${chosen ? '' : ' bare'}">${chosen || `<span>${esc(empty)}</span>`}</div><div class="src">${src.map(([k, have]) => { const left = have === null || have === false ? null : have - (sel[k] || 0); return `<button class="sc" data-a="inc" data-id="${k}"${b} ${left === 0 || have === false || full ? 'disabled' : ''} aria-label="Add 1 ${ONE[k]}">${icon(k, 30)}<span>${ONE[k]}</span>${left === null ? '' : `<b class="n">${left}</b>`}</button>`; }).join('')}</div>`;
}
/* one of a row of goods */
const oneOf = (list, a, sel, extra) => `<div class="src${list.length < 8 ? ' few' : ''}">${list.map(k => { const x = extra ? extra(k) : {}; return `<button class="sc${sel === k ? ' sel' : ''}" data-a="${a}" data-id="${k}" ${x.off ? 'disabled' : ''} aria-label="${NAME[k]}"${sel === k ? ' aria-pressed="true"' : ''}>${icon(k, 32)}<span>${ONE[k]}</span>${ckOn() && !extra ? `<i class="ck">${CK[k]}</i>` : ''}${x.sub ? `<b class="n">${x.sub}</b>` : ''}</button>`; }).join('')}</div>`;
const tabs = on => `<div class="tabs2"><button class="${on === 'trade' ? 'sel' : ''}" data-a="trade">With the covens</button><button class="${on === 'bank' ? 'sel' : ''}" data-a="banksheet">By alchemy</button></div>`;
const levels = (l, big) => `<span class="lv${big ? ' big' : ''}" aria-label="Level ${l} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`;
const costIcons = (c, hand) => sortK(Object.keys(c)).map(k => A.seq(c[k]).map(i => `<span class="${hand && (hand[k] || 0) <= i ? 'lack' : ''}">${icon(k, 24)}</span>`).join('')).join('');
const PIECE = {
  road: c => `<path d="M-15,5 Q-8,-5 -1,1 T15,-5" fill="none" stroke="${INK}" stroke-width="7.6" stroke-linecap="round"/><path d="M-15,5 Q-8,-5 -1,1 T15,-5" fill="none" stroke="${BONE}" stroke-width="4.8" stroke-linecap="round"/><path d="M-15,5 Q-8,-5 -1,1 T15,-5" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>`,
  settlement: c => A.cottage(c), city: c => `<g transform="translate(0 5)">${A.tower(c)}</g>`, wall: () => `<g transform="translate(0 -4) scale(1.15)">${A.wardSvg()}</g>`,
  knight: c => `<g transform="translate(0 3)">${A.witch(1, c, 1)}</g>`, raise: c => `<g transform="translate(-1 4)">${A.witch(3, c, 1)}</g>`, wake: c => `<g transform="translate(0 3)">${A.witch(2, c, 1)}</g>`
};
const pieceIcon = (w, c) => `<svg class="pi" viewBox="-19 -19 38 38" width="44" height="44" aria-hidden="true">${PIECE[w](c)}</svg>`;
function buildItems(a) {
  const t = S.turn, rk = raiseKids(a), wk = wakeKids(a), any = Object.keys(S.knights).some(id => S.knights[id].o === a && S.knights[id].v !== null);
  return [
    ['road', 'Crooked path', E.COST.road, () => E.countRoads(S, a) >= E.LIMIT.road ? [] : E.roadOptions(S, a), t.freeRoads > 0, E.countRoads(S, a) >= E.LIMIT.road ? 'None left' : 'Nowhere to lay it'],
    ['settlement', 'Cottage', E.COST.settlement, () => E.countB(S, a, 's') >= E.LIMIT.settlement ? [] : E.settleOptions(S, a), false, E.countB(S, a, 's') >= E.LIMIT.settlement ? 'None left' : 'Nowhere to build', '1 point'],
    ['city', 'Witch’s Tower', E.COST.city, () => E.countB(S, a, 'c') >= E.LIMIT.city ? [] : E.cityOptions(S, a), false, E.countB(S, a, 'c') >= E.LIMIT.city ? 'None left' : 'Needs a cottage', '2 points'],
    ['wall', 'Ward', E.COST.wall, () => E.countWalls(S, a) >= E.LIMIT.wall ? [] : E.wallOptions(S, a), false, E.countWalls(S, a) >= E.LIMIT.wall ? 'None left' : 'Needs a tower', 'Keeps 2 more cards safe'],
    ['knight', 'Maiden', E.COST.knight, () => E.countKnights(S, a, 1) >= E.LIMIT.knight ? [] : E.knightPlaceOptions(S, a), false, E.countKnights(S, a, 1) >= E.LIMIT.knight ? 'None left' : 'No room by your paths', 'A new witch, asleep'],
    ['raise', 'Raise a witch', E.COST.promote, () => rk, t.smith > 0, any ? 'None can rise' : 'No witches yet', 'Maiden, mother, crone'],
    ['wake', 'Wake a witch', E.COST.activate, () => wk, false, any ? 'All awake' : 'No witches yet', 'So she can guard and act']
  ];
}
const TITLES = { recipes: 'Costs and rules' };
function sheetBody(sh) {
  const a = acting(), p = a !== null ? S && S.players[a] : null;
  switch (sh.t) {
    case 'build': {
      if (!p) return '';
      const h = p.hand, c = PC[a].c;
      return sheetWrap('Build', `<div class="rows">${buildItems(a).map(([w, n, cost, f, free, none, what]) => {
        const spots = f().length, miss = free ? [] : sortK(Object.keys(cost)).filter(k => (h[k] || 0) < cost[k]), ok = spots > 0 && !miss.length;
        const note = ok ? (free ? 'Free this turn' : 'Ready') : spots ? 'Needs ' + andList(miss.map(k => (cost[k] - (h[k] || 0)) + ' ' + ONE[k])) : none;
        return `<button class="row${ok ? ' ok' : ''}" data-a="dobuild" data-id="${w}" ${ok ? '' : 'disabled'}>${pieceIcon(w, c)}<span class="rt"><b>${n}</b><small>${esc(note)}${what && ok ? `<i>${esc(what)}</i>` : ''}</small></span><span class="ri">${free ? '' : costIcons(cost, h)}</span></button>`;
      }).join('')}</div>`);
    }
    case 'arts': {
      if (!p) return '';
      const tower = Object.values(S.buildings).some(b => b.o === a && b.t === 'c'), spare = E.metroCities(S, a).length > 0;
      return sheetWrap('Arts', E.TRACKS.map(t => {
        const l = p.impr[t], com = E.TRACK_COM[t], cost = l < 5 ? E.improveCost(S, a, t) : 0, m = S.metro[t], lack = cost - (p.hand[com] || 0);
        const seat = (l === 3 && !m) || (l === 4 && m && m.o !== a && S.players[m.o].impr[t] < 5);
        const why = l >= 5 ? 'Mastered' : !tower ? 'Needs a tower first' : lack > 0 ? 'Needs ' + word(lack) + ' more ' + (lack === 1 ? ONE[com] : NAME[com]) : seat && !spare ? 'Needs a tower without a seat' : '';
        const own = m && m.o === a, taken = m && !own;
        const next = [`Level one lets you draw its tarot.`, `Level two draws it more often, on a gold 3 or less.`, `Level three gives you the <b>${TR[t].l3n}</b>: ${TR[t].l3}.`,
          taken ? `Level four draws on a gold 5 or less. ${esc(PC[m.o].n)} holds the Coven Seat${S.players[m.o].impr[t] < 5 ? ', but level five would take it' : ''}.` : 'Level four takes its <b>Coven Seat</b>, worth 2 points.',
          'Level five draws it on any gold die' + (seat && m ? ', and takes the <b>Coven Seat</b> from ' + esc(PC[m.o].n) : '') + '.', own ? 'You have mastered it, and hold its Coven Seat.' : 'You have mastered it.'][l];
        const draws = l ? `<p class="draws"><span class="die e">${signSvg(t, 17)}</span>with<span class="die g n">${Math.min(6, l + 1)}</span>${l >= 5 ? 'or any other draws its tarot' : 'or less draws its tarot'}</p>` : '';
        return `<article class="art"><span class="af" style="background:${A.SUIT[t]}">${A.ground(t)}<span class="round">${signSvg(t, 35)}</span></span><div class="ab"><header><h3>${TR[t].n}</h3>${levels(l)}</header><p>${esc(TR[t].does)}</p>${draws}<p class="next">${next}</p>${l >= 5 ? '' : why ? `<span class="why">${esc(why)}</span>` : `<button class="ink" data-a="improve" data-id="${t}">Raise it for ${cost ? someW(com, cost) : 'nothing'}</button>`}</div></article>`;
      }).join(''), { cls: 'tall' });
    }
    case 'trade': {
      if (!p) return '';
      if (S.offer) return sheetWrap('Trade', tabs('trade') + '<p class="say2">You already have an offer on the table. Take it back first to make a new one.</p>');
      const want = sh.want || (sh.want = {}), nw = selN(want), ng = selN(), to = sh.to === undefined ? -1 : sh.to;
      const rivals = S.players.map((x, i) => i).filter(i => i !== a);
      return sheetWrap('Trade', tabs('trade') + `<h4>You want</h4>${pool(want, ORD.map(k => [k, ui.sel[k] ? false : null]), 'Tap what you’d like', 'want')}<h4>You’ll give</h4>${pool(ui.sel, ORD.map(k => [k, want[k] ? 0 : p.hand[k] || 0]), 'Tap what you’ll part with, or leave this empty and ask', 'give')}
        <div class="who"><button class="${to < 0 ? 'sel' : ''}" data-a="offerTo" data-id="-1">Anyone</button>${rivals.map(q => `<button class="${to === q ? 'sel' : ''}" data-a="offerTo" data-id="${q}" aria-label="${esc(plabel(q))}">${seal(q, 26)}${esc(PC[q].n)}</button>`).join('')}</div>
        <button class="plate" data-a="${ng ? 'offerSend' : 'offerAsk'}" ${nw ? '' : 'disabled'}>${!nw ? 'Choose what you want' : ng ? 'Make the offer' : 'Ask what they’d take'}</button>`);
    }
    case 'bank': {
      if (!p) return '';
      const g = sh.give, w = sh.get, r = g ? E.rate(S, a, g) : 0, ok = g && w && g !== w && p.hand[g] >= r;
      return sheetWrap('Trade', tabs('bank') + `<h4>You’ll give</h4>${oneOf(ORD, 'tgive', g, k => ({ sub: E.rate(S, a, k) + ':1', off: (p.hand[k] || 0) < E.rate(S, a, k) }))}<p class="hold">You hold ${ORD.filter(k => p.hand[k]).map(k => `<span class="gi"><span class="n">${p.hand[k]}</span>${icon(k, 18)}</span>`).join('') || 'nothing yet'}</p><h4>It becomes</h4>${oneOf(ORD, 'tget', w, k => ({ off: k === g }))}
        <button class="plate big" data-a="dobank" ${ok ? '' : 'disabled'}>Transmute<small>${g && w ? `${cap(someW(g, r))} into one ${ONE[w]}` : g ? 'Choose what it becomes' : 'Choose what you’ll give'}</small></button>`);
    }
    case 'counter': {
      const o = S.offer; if (!o) return '';
      const their = net.on ? null : S.players[o.from].hand;                    // at a shared table, what they hold is theirs to know
      return sheetWrap(o.open ? 'Name your price' : 'Haggle', `<p class="say2">You give ${pshort(o.from)} ${goodsTxt(o.get)}. What do you want for it?</p>${pool(ui.sel, ORD.map(k => [k, o.get[k] ? (their ? 0 : false) : their ? their[k] || 0 : null]), 'Tap what you’d take')}<p class="dim mid">${their ? 'The numbers are what they hold.' : 'They may not have it, but you can ask.'}</p><button class="plate" data-a="countersend" ${selN() ? '' : 'disabled'}>Ask for this</button>`);
    }
    case 'good': {
      const k = sh.k, vs = viewSeat(), q = vs === null ? 0 : S.players[vs].hand[k] || 0, can = a !== null && a === vs && S.phase === 'play' && a === S.turn.p && S.turn.rolled && !E.activePending(S).length, r = vs !== null && S.turn ? E.rate(S, vs, k) : 4;
      return sheetWrap(NAME[k], `<div class="good">${icon(k, 84)}<div><p>${FROM[k]} ${PAYS[k]}</p>${ckOn() ? `<p class="dim">Also called ${CK[k]}.</p>` : ''}<p class="dim">You hold ${word(q)}. By alchemy, ${word(r)} make one of anything else.</p></div></div>${can && q >= r ? `<button class="plate" data-a="bankof" data-id="${k}">Transmute ${word(r)} of them</button>` : ''}`);
    }
    case 'thin': {
      const h = S.board.harbours[sh.n], ed = G.edges[h.e], b = S.buildings[ed.a] || S.buildings[ed.b];
      return sheetWrap('A thin place', `<div class="good"><svg viewBox="-26 -23 52 29" width="104" height="58" aria-hidden="true">${A.harbour(h.t, 'x', 44)}<g transform="translate(0 -8)">${A.harbourText(h.t)}</g></svg><div><p>The veil wears thin along the shore. Build beside this one, and alchemy takes only ${h.t === 'any' ? 'three of a kind' : 'two ' + NAME[h.t]}, not four.</p><p class="dim">${b ? (soloSeat(b.o) ? 'You have built here.' : esc(cap(theCoven(b.o))) + ' has built here.') : 'No one has built here yet.'}</p></div></div>`);
    }
    case 'victim': return sheetWrap('Steal from whom?', `<div class="picks">${sh.vics.map(q => `<button data-a="victim" data-id="${q}">${seal(q, 44)}<b style="--n:${PC[q].n.length}">${esc(PC[q].n)}</b><small>${E.cnt(S.players[q].hand)} cards</small></button>`).join('')}</div>`, { stay: true });
    case 'knight': return knightSheet(sh, a);
    case 'pinfo': return playerSheet(sh.i);
    case 'pend': return pendSheet(sh, a, p);
    case 'wf': return wfSheet();
    case 'menu': return menuSheet();
    case 'recipes': return rulesSheet(sh);
    case 'covens': { const c = covenLists(); return c.any ? sheetWrap('Games', `<div class="lists">${listsHtml(c)}</div>`) : ''; }
    case 'howto': return sheetWrap('How to play', `<div class="howto">${HOWTO.map((h, i) => `<article class="hc"><div class="hi">${h.ill()}</div><h3>${esc(h.t)}</h3><p>${esc(h.p)}</p></article>`).join('')}</div><div class="hnav"><button class="x" data-a="hprev" aria-label="Previous">${A.ui('back', 22)}</button><span class="hdots">${HOWTO.map((h, i) => `<i class="${i === (sh.at || 0) ? 'on' : ''}"></i>`).join('')}</span><button class="x flip" data-a="hnext" aria-label="Next">${A.ui('back', 22)}</button></div><nav class="links"><button data-a="recipes">Costs and rules</button>${APP ? '<button data-a="tell">Send Hexed to a friend</button>' : ''}</nav>`, { back: sh.from });
    case 'sit': return sitSheet(sh);
    case 'join': return joinSheet(sh);
    case 'place': return placeSheet(sh);
    case 'invite2': return netInviteSheet();
    case 'getapp': return getAppSheet(sh);
    case 'inapp': return inAppSheet();
    case 'invite': {
      const txt = inviteText();
      return sheetWrap('Invite friends', `<p class="say2">Send this to your friends. They open Hexed and take a seat. They’ll need to be signed in to Claude.</p><textarea class="invtext" readonly id="invtext" aria-label="Invitation message">${esc(txt)}</textarea>
        <button class="plate" data-a="copyinv">Copy the message</button><nav class="links"><a href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Send by WhatsApp</a></nav>`);
    }
  }
  return '';
}
const replaces = () => ui.saved && ui.saved.state && ui.saved.state.phase !== 'over' ? '<p class="dim mid">This replaces the game you’ve saved.</p>' : '';

/* ---------- witches ---------- */
function raiseKids(a) {
  const p = S.players[a], t = S.turn;
  return Object.keys(S.knights).filter(id => { const k = S.knights[id]; return k.o === a && k.v !== null && k.l < 3 && (k.l < 2 || p.impr.politics >= 3) && E.countKnights(S, a, k.l + 1) < E.LIMIT.knight && t.promoted.indexOf(id) < 0; }).map(id => S.knights[id].v);
}
function wakeKids(a) { return Object.keys(S.knights).filter(id => { const k = S.knights[id]; return k.o === a && k.v !== null && !k.a; }).map(id => S.knights[id].v); }
function hasC(h, c) { for (const k in c) if ((h[k] || 0) < c[k]) return false; return true; }
function knightSheet(sh, a) {
  const k = S.knights[sh.kid]; if (!k) return '';
  const mineTurn = a !== null && a === S.turn.p && S.turn.rolled && k.o === a && !E.activePending(S).length && S.phase === 'play', fresh = k.a && S.turn && S.turn.activated.indexOf(sh.kid) >= 0;
  const head = `<div class="good"><svg viewBox="-13 -18 26 27" width="92" height="96" aria-hidden="true">${A.witch(k.l, PC[k.o].c, k.a)}</svg><div><p>She stands with ${soloSeat(k.o) ? 'you' : esc(theCoven(k.o))}, with a strength of ${word(k.l)}.</p><p class="dim">${k.a ? (fresh ? 'She was woken this turn, so she can act from your next.' : 'She is awake.') : 'She is asleep. Only witches who are awake hold off the Witch Finders.'}</p></div></div>`;
  if (!mineTurn) return sheetWrap(KN[k.l], head);
  const p = S.players[a], can = E.canKnightAct(S, sh.kid), up = KN[k.l + 1];
  const nextOk = k.l < 3 && (k.l < 2 || p.impr.politics >= 3) && E.countKnights(S, a, k.l + 1) < 2 && S.turn.promoted.indexOf(sh.kid) < 0 && (S.turn.smith > 0 || hasC(p.hand, E.COST.promote));
  const near = G.hexes[S.board.robber].v.indexOf(k.v) >= 0, moves = can ? E.knightMoves(S, sh.kid).length : 0;
  const row = (act, on, name, note, cost) => `<button class="row${on ? ' ok' : ''}" data-a="${act}" ${on ? '' : 'disabled'}><span class="rt"><b>${name}</b><small>${note}</small></span><span class="ri">${cost ? costIcons(cost, p.hand) : ''}</span></button>`;
  return sheetWrap(KN[k.l], head + `<div class="rows">${k.a ? '' : row('kwake', !!p.hand.grain, 'Wake her', 'She can act from your next turn', E.COST.activate)}
    ${k.l < 3 ? row('kraise', nextOk, 'Raise her to a ' + up.toLowerCase(), S.turn.smith ? 'Free this turn' : k.l === 2 && p.impr.politics < 3 ? 'Needs your Hexes at level three' : S.turn.promoted.indexOf(sh.kid) >= 0 ? 'She already rose this turn' : 'A strength of ' + word(k.l + 1), S.turn.smith ? null : E.COST.promote) : ''}
    ${row('kmove', moves > 0, 'Move her, or drive off a rival', can ? (moves ? 'Along your paths' : 'Nowhere to go') : 'She must be awake, and not woken this turn')}
    ${row('kchase', can && near && S.barb.attacked, 'Chase the Warlock', !S.barb.attacked ? 'He waits until the Witch Finders first arrive' : near ? 'She stands beside him' : 'She must stand beside him')}</div>`);
}

/* ---------- looking things up ---------- */
function playerSheet(i) {
  const p = S.players[i], got = [], own = t => E.countB(S, i, t), seats = E.TRACKS.filter(t => S.metro[t] && S.metro[t].o === i);
  const add = (n, txt) => { if (n) got.push([n, txt]); };
  add(own('s'), own('s') === 1 ? 'One cottage' : cap(word(own('s'))) + ' cottages'); add(own('c') * 2, own('c') === 1 ? 'One tower' : cap(word(own('c'))) + ' towers');
  seats.forEach(t => add(2, TR[t].n + ' Coven Seat')); if (S.longest === i) add(2, 'Longest Crooked Path');
  if (S.merchant && S.merchant.o === i) add(1, 'The Peddler'); add(p.vp.defender, 'Keeper of the Seals'); add(p.vp.printer, 'High Priestess, a tarot'); add(p.vp.constitution, 'Justice, a tarot');
  const ks = Object.values(S.knights).filter(k => k.o === i && k.v !== null).sort((x, y) => y.l - x.l), who = person(i) ? COVENS[covenOf(i)].n + ' coven' : soloSeat(i) ? 'You' : plabel(i).replace(PC[i].n + ' coven', '').replace(/^ · /, '');
  return sheetWrap(person(i) || PC[i].n + ' coven', `<div class="ph">${seal(i, 74)}<div><span class="n big">${E.vp(S, i)}</span><p>of thirteen${who ? `<br><span class="mute">${esc(cap(who))}</span>` : ''}</p></div></div>
    <table class="tally">${got.map(([n, x]) => `<tr><td>${esc(x)}</td><td class="n">${n}</td></tr>`).join('') || '<tr><td class="mute">No points yet</td><td></td></tr>'}</table>
    <div class="trio">${E.TRACKS.map(t => `<div><span class="round">${signSvg(t, 24)}</span><b>${TR[t].n}</b>${levels(p.impr[t])}</div>`).join('')}</div>
    <p class="holds">${E.cnt(p.hand)} cards in hand, ${p.prog.length} tarot, and a path ${word(E.roadLen(S, i))} long</p>
    ${standRow(i)}${ks.length ? `<div class="wits">${ks.map(k => `<span><svg viewBox="-13 -18 26 27" width="44" height="46" aria-hidden="true">${A.witch(k.l, PC[i].c, k.a)}</svg><small>${KN[k.l]}${k.a ? '' : ', asleep'}</small></span>`).join('')}</div>` : '<p class="dim mid">No witches yet</p>'}`);
}
function pathHtml() {
  const lens = S.players.map((x, i) => E.roadLen(S, i)), top = Math.max(7, ...lens) + 1, h = S.longest;
  return `<div class="paths">${lens.map((l, i) => `<div>${seal(i, 22)}<span class="bar"><i style="width:${(l / top * 100).toFixed(1)}%;background:${PC[i].c}"></i><u style="left:${(5 / top * 100).toFixed(1)}%"></u></span><b class="n">${l}</b></div>`).join('')}</div><p class="dim mid">${h !== null && h !== undefined ? (soloSeat(h) ? 'You hold it' : esc(PC[h].n) + ' holds it') + ', for 2 points.' : 'No one holds it yet. It takes five in a row.'}</p>`;
}
function wfSheet() {
  const n = Math.min(7, S.barb.pos), str = E.barbStrength(S), pow = S.players.map((p, i) => E.knightPower(S, i)), def = pow.reduce((a, b) => a + b, 0), ok = def >= str;
  const row = A.seq(7).map(i => `<svg viewBox="-17 -17 34 34" width="38" height="38" class="${i < n ? 'gone' : ''}" aria-hidden="true"><circle r="13" fill="${INK}" stroke="currentColor" stroke-width="1.6"/>${A.hexfoil(9.4, 1.2)}${i < n ? `<path d="M-10,-6.6 L-1.2,-1.6 L1.6,4 L9.4,8.2" fill="none" stroke="#16120f" stroke-width="3"/>` : ''}</svg>`).join('');
  return sheetWrap('The Witch Finders', `<div class="seven">${row}</div><p class="say2">${n ? cap(word(n)) + (n === 1 ? ' seal is' : ' seals are') + ' broken, and ' + word(7 - n) + (7 - n === 1 ? ' still holds.' : ' still hold.') : 'All seven seals hold.'} Each flame on the omen die breaks another.</p>
    <div class="scale"><div><b class="n">${str}</b><span>${str === 1 ? 'tower' : 'towers'} on the table</span></div><i>against</i><div><b class="n">${def}</b><span>strength of witches awake</span></div></div>
    <p class="say2 ${ok ? 'good2' : 'bad'}">${!str ? 'There are no towers to burn yet.' : ok ? 'If they came now, the covens would hold.' : 'If they came now, the weakest coven would lose a tower.'}</p>
    <div class="who show">${S.players.map((p, i) => `<span>${seal(i, 26)}<b class="n">${pow[i]}</b></span>`).join('')}</div><p class="dim mid">${S.barb.attacked ? 'The Warlock is loose, and moves on every seven.' : 'The Warlock waits until they first arrive.'}</p>`);
}
function menuSheet() {
  return sheetWrap('Grimoire', `<div class="rows plain"><button class="row ok" data-a="howto"><span class="rt"><b>How to play</b></span></button><button class="row ok" data-a="recipes"><span class="rt"><b>Costs and rules</b></span></button><button class="row ok" data-a="wf"><span class="rt"><b>The Witch Finders</b><small>${cap(word(7 - Math.min(7, S.barb.pos)))} ${S.barb.pos === 6 ? 'seal holds' : 'seals hold'}</small></span></button></div>
    <h4>Longest Crooked Path</h4>${pathHtml()}
    <h4>Chronicle</h4><div class="log">${logHtml()}</div>
    <label class="tog"><input type="checkbox" data-a="cktoggle" ${ckHand() ? 'checked' : ''}><i></i><span>Show plain names too, like wood and sheep</span></label>${nudgeRow()}
    <nav class="links"><button data-a="leaveview">${local.on || !db ? (net.on ? 'Back to the start' : 'Leave the table') : 'All games'}</button></nav>${local.on ? '<p class="dim mid">Your game is saved as you play.</p>' : net.on ? '<p class="dim mid">You can leave and come back. Your seat’s kept.</p>' : ''}${HOME.v ? `<p class="dim mid">This version is from ${esc(HOME.v)}${Phone.ready ? ', and it’s saved on this phone' : ''}.</p>` : ''}`);
}
function rulesSheet(sh) {
  const cost = (n, c, note) => `<div class="cost"><span><b>${n}</b>${note ? `<small>${note}</small>` : ''}</span><span class="ri">${costIcons(c)}</span></div>`;
  const say = (t, p) => `<h4>${t}</h4><p>${p}</p>`;
  return sheetWrap('Costs and rules', `<div class="costs">${cost('Crooked path', E.COST.road)}${cost('Cottage', E.COST.settlement, '1 point')}${cost('Witch’s Tower', E.COST.city, 'On a cottage, 2 points')}${cost('Ward', E.COST.wall, 'Round a tower, keeps 2 more cards safe')}${cost('Maiden', E.COST.knight, 'A new witch')}${cost('Raise a witch', E.COST.promote, 'To a mother, then a crone')}${cost('Wake a witch', E.COST.activate)}</div>
    <div class="key">${ORD.map(k => `<span>${icon(k, 28)}<b>${NAME[k]}</b>${ckOn() ? `<i class="ck">${CK[k]}</i>` : ''}</span>`).join('')}</div>
    <div class="rules">${say('What the land gives', 'A cottage takes one element from each land beside it when its number is rolled. A tower takes two from Fire and Ether. From the others it takes one, and a talisman with it: Thread from Water, Crystals from Earth, Quills from Air.')}
    ${say('Trade and alchemy', 'On your turn, offer the other covens anything you like. Or use alchemy, and transmute four of one thing into one of anything else. The half-lands along the shore are thin places. Build beside a pale one and alchemy takes only three of a kind. Build beside a coloured one and it takes only two of that element.')}
    ${say('The three Arts', 'Once you have a tower, Thread raises your Charms, Crystals your Hexes and Quills your Herbcraft. The first level costs one, the second two, and so on to five. When the omen die shows an Art’s sign, and the gold die is no more than one above your level, you draw its tarot. You can hold four. The first to reach level four takes the Art’s Coven Seat, and only someone who reaches level five first can take it from them.')}
    ${say('Your witches', 'Maidens have a strength of one, mothers two and crones three. Only a coven with its Hexes at level three can raise a crone. A witch who was awake before your turn may move along your paths, drive off a weaker rival, or chase the Warlock from beside him. Then she sleeps.')}
    ${say('The Witch Finders', 'Each flame on the omen die breaks a seal. When the seventh breaks they arrive, as strong as all the towers on the table. If the witches who are awake can match them, the coven that gave the most becomes Keeper of the Seals and gains a point. If not, the coven that gave the least loses a tower. Afterwards every witch sleeps.')}
    ${say('The Warlock', 'He waits until the Witch Finders first arrive. From then on, whoever rolls a seven sends him to a land and takes a card from a coven beside it. A land gives nothing while he stands there. On any seven, a coven with too many cards loses half. Seven are safe, and two more for each ward.')}
    ${say('Thirteen points', 'A cottage is worth one point and a tower two. Coven Seats and the Longest Crooked Path are worth two each. The Peddler, keeping the seals, the High Priestess and Justice are worth one.')}</div>`, { back: sh.from, cls: 'tall' });
}
function pendSheet(sh, a, p) {
  const e = S.pending.find(x => x.id === sh.id); if (!e || e.p !== a) return '';
  switch (e.kind) {
    case 'discard': case 'wedding': {
      const n = e.n || 2, left = n - selN();
      const tower = e.kind === 'discard' && e.by !== undefined;
      return sheetWrap(tower ? 'The Tower' : e.kind === 'discard' ? 'Too many cards' : 'The Lovers', `<p class="say2">${tower ? `${pshort(e.by)} played it, so you must give up half your hand. That’s ${word(n)}.` : e.kind === 'discard' ? `A seven was rolled, and your hand is over its limit. Give up ${word(n)}.` : `Give ${word(n)} cards of your choice to ${pshort(e.to)}.`}</p>${pool(ui.sel, ORD.filter(k => p.hand[k]).map(k => [k, p.hand[k]]), 'Tap the ones you can spare', '', left <= 0)}<button class="plate" data-a="pendcards" ${left === 0 ? '' : 'disabled'}>${left > 0 ? cap(word(left)) + ' more to choose' : e.kind === 'discard' ? 'Give them up' : 'Hand them over'}</button>`, { stay: true });
    }
    case 'progDiscard': return sheetWrap('Five tarot', `<p class="say2">You can hold only four. Choose one to give up.</p><div class="fan">${p.prog.map((c, j) => `<button class="tc${sh.pick === j ? ' sel' : ''}" data-a="pdpick" data-id="${j}" aria-label="${esc(CARD[c][0])}">${tarotFace(c)}</button>`).join('')}</div>${sh.pick === undefined ? '' : `<p class="dim mid">${esc(CARD[p.prog[sh.pick]][1])}</p>`}<button class="plate" data-a="pendcard" ${sh.pick === undefined ? 'disabled' : ''}>${sh.pick === undefined ? 'Choose a card' : 'Give up ' + esc(CARD[p.prog[sh.pick]][0])}</button>`, { stay: true });
    case 'take': {
      const h = S.players[e.from].hand, left = e.n - selN();
      return sheetWrap(CARD.masterMerchant[0], `<p class="say2">This is what ${pshort(e.from)} holds. Take ${word(e.n)}.</p>${pool(ui.sel, ORD.filter(k => h[k]).map(k => [k, h[k]]), 'Tap what you want', '', left <= 0)}<button class="plate" data-a="pendcards" ${left === 0 ? '' : 'disabled'}>${left > 0 ? cap(word(left)) + (left < e.n ? ' more' : '') + ' to choose' : 'Take ' + (e.n === 1 ? 'it' : 'them')}</button>`, { stay: true });
    }
    case 'takeCard': return sheetWrap(CARD.spy[0], `<p class="say2">These are ${pshort(e.from)}’s. Take one.</p><div class="fan">${S.players[e.from].prog.map((c, j) => `<button class="tc${sh.pick === j ? ' sel' : ''}" data-a="pdpick" data-id="${j}" aria-label="${CARD[c] ? esc(CARD[c][0]) : ''}">${CARD[c] ? tarotFace(c) : ''}</button>`).join('')}</div>${sh.pick === undefined || !CARD[S.players[e.from].prog[sh.pick]] ? '' : `<p class="dim mid">${esc(CARD[S.players[e.from].prog[sh.pick]][1])}</p>`}<button class="plate" data-a="pendcard" ${sh.pick === undefined ? 'disabled' : ''}>${sh.pick === undefined ? 'Choose a card' : 'Take ' + esc(CARD[S.players[e.from].prog[sh.pick]][0])}</button>`, { stay: true });
    case 'aqueduct': return sheetWrap('The Wellspring', `<p class="say2">The roll gave you nothing, so take one element.</p>${oneOf(RORD, 'pendres')}`, { stay: true });
    case 'harbour': return sheetWrap('Six of Pentacles', `<p class="say2">${pshort(e.to)} gave you an element. Give a talisman back.</p>${oneOf(CORD.filter(k => p.hand[k]), 'pendcom', null, k => ({ sub: p.hand[k] }))}`, { stay: true });
    case 'defenderTie': if (!E.TRACKS.some(t => S.decks[t].length)) return sheetWrap('You held them off', `<p class="say2">You share the glory with another coven, but there are no tarot left to draw.</p><button class="plate" data-a="pendtrack" data-id="trade">Carry on</button>`, { stay: true });
      return sheetWrap('You held them off', `<p class="say2">You share the glory with another coven. Choose which Art’s tarot to draw.</p><div class="picks">${E.TRACKS.map(t => `<button data-a="pendtrack" data-id="${t}" ${S.decks[t].length ? '' : 'disabled'}><span class="round">${signSvg(t, 34)}</span><b>${TR[t].n}</b><small>${S.decks[t].length} left</small></button>`).join('')}</div>`, { stay: true });
  }
  return '';
}

/* ---------- a card lifted from the table to read ---------- */
const bigFace = c => { const t = cardTrack(c); return `<span class="bp" style="background:${A.SUIT[t]}">${A.pic(c)}</span><span class="bs">${signSvg(t, 28)}</span><span class="bn">${esc(CARD[c][0])}</span><span class="bt">${TR[t].n} tarot</span><span class="bx">${esc(CARD[c][1])}</span>`; };
const cardBack = () => `<svg viewBox="-66 -96 132 192" aria-hidden="true"><rect x="-61" y="-91" width="122" height="182" rx="3" fill="${INK}"/><rect x="-55" y="-85" width="110" height="170" rx="2" fill="none" stroke="${GOLD}" stroke-width="1.2"/><rect x="-51.5" y="-81.5" width="103" height="163" rx="1.5" fill="none" stroke="${GOLD}" stroke-width=".7" opacity=".7"/><g style="color:${GOLD}">${A.hexfoil(38, 1.4)}<g opacity=".8">${[[-32, -62], [32, -62], [-32, 62], [32, 62]].map(([x, y]) => `<g transform="translate(${x} ${y})">${A.hexfoil(12, 1)}</g>`).join('')}</g></g></svg>`;
/* what a card asks before you play it: its html, whether you have answered, and what the button says */
function cardAsks(c, sh, a) {
  const prm = sh.prm || (sh.prm = {}), opp = S.players.map((x, i) => i).filter(i => i !== a), myVp = E.vp(S, a);
  const who = (list, note) => `<div class="picks tight">${list.map(q => `<button class="${prm.target === q ? 'sel' : ''}" data-a="cset" data-k="target" data-id="${q}">${seal(q, 36)}<b style="--n:${PC[q].n.length}">${esc(PC[q].n)}</b><small>${note(q)}</small></button>`).join('')}</div>`;
  const kind = (list, ask) => ({ html: `<p class="ask2">${ask}</p>` + oneOf(list, 'cres', prm.res, () => ({})), ready: !!prm.res });
  switch (c) {
    case 'alchemist': return { html: [['red', 'g'], ['yellow', 'b']].map(([k, cls]) => `<div class="dies">${[1, 2, 3, 4, 5, 6].map(n => `<button class="die ${cls} n${prm[k] === n ? ' sel' : ''}" data-a="cset" data-k="${k}" data-id="${n}" aria-label="${k === 'red' ? 'Gold' : 'Black'} ${n}">${n}</button>`).join('')}</div>`).join(''), ready: !!(prm.red && prm.yellow), label: prm.red && prm.yellow ? 'Roll ' + word(prm.red + prm.yellow) : 'Choose both dice' };
    case 'merchantFleet': return kind(ORD, 'Name an element or a talisman');
    case 'resourceMonopoly': return kind(RORD, 'Name an element');
    case 'tradeMonopoly': return kind(CORD, 'Name a talisman');
    case 'masterMerchant': {
      const ts = opp.filter(q => E.vp(S, q) > myVp && E.cnt(S.players[q].hand)); if (!ts.length) return { none: 'No rival with more points than you has a card to take.' };
      return { html: '<p class="ask2">Whose hand will you look at?</p>' + who(ts, q => pts(E.vp(S, q))), ready: prm.target !== undefined };
    }
    case 'commercialHarbor': {
      const of = prm.offers || {}, mine = S.players[a].hand;
      return { html: opp.map(q => `<div class="gift">${seal(q, 28)}${RORD.map(k => `<button class="sc${of[q] === k ? ' sel' : ''}" data-a="choff" data-q="${q}" data-id="${of[q] === k ? 'none' : k}" ${mine[k] ? '' : 'disabled'} aria-label="Give ${esc(PC[q].n)} 1 ${ONE[k]}">${icon(k, 28)}</button>`).join('')}</div>`).join(''), ready: Object.keys(of).length > 0, label: Object.keys(of).length ? 'Give and take' : 'Choose what to give' };
    }
    case 'deserter': {
      const ts = opp.filter(q => Object.values(S.knights).some(k => k.o === q && k.v !== null)); if (!ts.length) return { none: 'No rival has a witch on the island.' };
      return { html: '<p class="ask2">Whose witch will come to you?</p>' + who(ts, q => { const n = Object.values(S.knights).filter(k => k.o === q && k.v !== null).length; return n + (n === 1 ? ' witch' : ' witches'); }), ready: prm.target !== undefined };
    }
    case 'spy': {
      const ts = opp.filter(q => S.players[q].prog.length); if (!ts.length) return { none: 'No rival holds any tarot.' };
      return { html: '<p class="ask2">Whose tarot will you look at?</p>' + who(ts, q => S.players[q].prog.length + ' tarot'), ready: prm.target !== undefined };
    }
    case 'bishop': return S.barb.attacked ? { html: '', ready: true } : { none: 'The Warlock waits until the Witch Finders first arrive.' };
  }
  return { html: '', ready: true };
}
function cardHtml(sh) {
  const a = acting(), vs = viewSeat(), pr = vs === null || (sh.seat !== undefined && sh.seat !== vs) ? [] : S.players[vs].prog;
  if (sh.c && pr[sh.idx] !== sh.c) sh.idx = pr.indexOf(sh.c);                // the hand may have changed while you were reading
  const c = pr[sh.idx]; if (!c) return '';
  const t = S.turn, my = a !== null && a === vs && S.phase === 'play' && a === t.p && !E.activePending(S).length, ok = my && (c === 'alchemist' ? !t.rolled : t.rolled);
  const q = ok ? cardAsks(c, sh, a) : { none: c === 'alchemist' ? (my ? 'It must be played before you roll.' : 'Play it on your turn, before you roll.') : (my ? 'Roll first, then you can play it.' : 'Play it on your turn, after you roll.') };
  const card = `<div class="bigc" data-k="big${c}">${bigFace(c)}</div>`;
  return `${card}<div class="asks">${q.none ? `<p class="ask2">${esc(q.none)}</p>` : q.html}</div>${q.none ? '' : `<button class="plate" data-a="playgo" ${q.ready ? '' : 'disabled'}>${esc(q.label || 'Play it')}</button>`}<button class="link" data-a="putback">Put it back</button>|${q.html ? 'some' : 'none'}`;
}
function overHtml() {
  const w = S.winner, rest = S.players.map((p, i) => i).filter(i => i !== w).sort((x, y) => E.vp(S, y) - E.vp(S, x));
  return `<div class="bigc endc" data-k="end">${seal(w, 104)}<span class="bn">${soloSeat(w) ? 'You have raised your coven' : person(w) ? esc(person(w)) + '’s coven is raised' : 'The ' + esc(PC[w].n) + ' coven is raised'}</span><span class="bt">${cap(word(E.vp(S, w)))} points, after ${word(S.turn.n)} turns</span><table class="tally">${rest.map(i => `<tr><td>${seal(i, 24)} ${soloSeat(i) ? 'You' : esc(PC[i].n)}</td><td class="n">${E.vp(S, i)}</td></tr>`).join('')}</table></div>${net.on || local.on ? '<button class="plate" data-a="again">Play again</button><button class="link" data-a="leaveview">Back to the start</button>' : `<button class="plate" data-a="leaveview">${db ? 'All games' : 'Back to the start'}</button>`}<button class="link" data-a="overshut">Look at the table</button>|none`;
}
let liftKey = null, liftGone = null;
const smallOf = (idx, c) => { const t = $('tarot'); return idx !== undefined ? t.querySelector(`.tc[data-id="${idx}"]`) : Array.from(t.querySelectorAll('.tc')).reverse().find(x => (x.dataset.k || '').replace(/\d+$/, '') === c); };
function fly(big, small, back) {
  if (STILL || !big || !small || !big.animate) return;
  const a = small.getBoundingClientRect(), b = big.getBoundingClientRect(); if (!a.width || !b.width) return;
  const k = [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` }, { transform: 'none' }];
  big.animate(back ? k.reverse() : k, { duration: back ? 330 : 460, easing: back ? 'cubic-bezier(.45,0,.55,1)' : 'cubic-bezier(.2,.85,.25,1)', fill: back ? 'forwards' : 'none' });
}
function renderLift() {
  const el = $('lift'), sh = ui.sheet, c = S && ui.reveals[0];
  let html = '', key = null;
  if (c) { key = 'new' + ui.reveals.length + c; html = `<p class="ask2 top">${E.VP_CARDS[c] ? 'You draw a tarot worth a point' : 'You draw a tarot'}</p><div class="bigc turn3" data-k="${key}"><span class="front3">${bigFace(c)}</span><span class="back3">${cardBack()}</span></div><button class="plate" data-a="keep">${E.VP_CARDS[c] ? 'Set it on the table' : 'Take it in hand'}</button>|none`; }
  else if (sh && sh.t === 'card') { html = cardHtml(sh); key = html ? 'card' + sh.idx : null; }
  else if (S && S.phase === 'over' && !ui.overShut && !ui.breach) { key = 'over'; html = overHtml(); }
  clearTimeout(liftGone);
  if (!html) {
    if (liftKey) {
      const big = el.querySelector('.bigc'), m = /^card(\d+)$/.exec(liftKey), how = ui.liftOut || 'back'; ui.liftOut = null;
      el.classList.remove('open');
      if (how === 'play') el.classList.add('played'); else if (m) fly(big, smallOf(+m[1]), true); else if (liftKey !== 'over' && ui.kept) fly(big, smallOf(undefined, ui.kept), true);
      liftKey = null;
    }
    liftGone = setTimeout(() => { if (!liftKey) { el.innerHTML = ''; el._h = undefined; el.classList.remove('played'); } }, STILL ? 0 : 420); return;
  }
  const cutAt = html.lastIndexOf('|'), body = `<div class="lifted" data-room="${html.slice(cutAt + 1)}">${html.slice(0, cutAt)}</div>`, fresh = key !== liftKey;
  if (fresh) { el.innerHTML = ''; el._h = undefined; el.classList.remove('played'); }
  morph(el, `<div class="veil" data-a="${key === 'over' ? 'overshut' : c ? 'keep' : 'putback'}"></div>` + body);
  if (!fresh) return;
  liftKey = key; void el.offsetWidth; el.classList.add('open');
  const big = el.querySelector('.bigc'), m = /^card(\d+)$/.exec(key);
  if (m) fly(big, smallOf(+m[1]));
  const go = el.querySelector('.plate:not([disabled])') || el.querySelector('button'); if (go) go.focus({ preventScroll: true });
}

/* ---------- sparks and flames: small lights drawn over the table ---------- */
const SKY = { parts: [], raf: 0, last: 0 };
function skyInit() {
  const c = $('fire'); if (!c) return;
  const size = () => { const r = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * r; c.height = innerHeight * r; };
  size(); addEventListener('resize', size);
  const drift = () => { if (!STILL && !document.hidden && shown !== 'play' && !ui.sheet && $('board')) { const b = $('board').getBoundingClientRect(), a = Math.random() * Math.PI * 2, q = Math.min(b.width, b.height) * (.2 + Math.random() * .3); spark(b.left + b.width / 2 + Math.cos(a) * q, b.top + b.height / 2 + Math.sin(a) * q, .7); } setTimeout(drift, 900 + Math.random() * 1900); };
  setTimeout(drift, 2600);
}
function spark(x, y, big, vx, vy, kind) {
  const f = !!kind;
  SKY.parts.push({ x, y, vx: vx || 0, vy: vy || 0, r: (f ? 2.6 + Math.random() * 3.4 : 2 + Math.random() * 3) * (big || 1), t: 0, life: f ? 700 + Math.random() * 700 : 1000 + Math.random() * 900, rot: Math.random() * Math.PI, kind: kind || 's' });
  if (!SKY.raf) { SKY.last = performance.now(); SKY.raf = requestAnimationFrame(skyTick); }
}
function burst(x, y) {
  for (let i = 0; i < (STILL ? 5 : 22); i++) { const a = Math.random() * Math.PI * 2, sp = STILL ? 0 : .03 + Math.random() * .16; spark(x + (STILL ? (Math.random() - .5) * 70 : 0), y + (STILL ? (Math.random() - .5) * 40 : 0), 1, Math.cos(a) * sp, Math.sin(a) * sp - .02); }
}
function flames(x, y) {
  const n = STILL ? 7 : 24;
  for (let i = 0; i < n; i++) spark(x + (Math.random() - .5) * (STILL ? 70 : 28), y + (Math.random() - .3) * (STILL ? 30 : 10), 1.1, STILL ? 0 : (Math.random() - .5) * .05, STILL ? 0 : -(.04 + Math.random() * .1), 'f');
  if (!STILL) for (let i = 0; i < 9; i++) spark(x + (Math.random() - .5) * 24, y, .5, (Math.random() - .5) * .09, -(.12 + Math.random() * .14), 'e');
}
function drawFire(g, q, k) {
  const a = k < .12 ? k / .12 : 1 - (k - .12) / .88;
  g.save(); g.translate(q.x, q.y); g.globalAlpha = Math.max(0, a);
  if (q.kind === 'e') { g.fillStyle = '#f0a35e'; g.beginPath(); g.arc(0, 0, q.r * 1.3, 0, Math.PI * 2); g.fill(); g.restore(); return; }
  const s = q.r * (1.15 - .55 * k); g.rotate(Math.sin(q.t / 85 + q.rot) * .2);
  const tear = m => { g.beginPath(); g.moveTo(0, -2.6 * s * m); g.bezierCurveTo(.6 * s * m, -1.5 * s * m, 1.2 * s * m, -.5 * s * m, s * m, .3 * s * m); g.bezierCurveTo(.85 * s * m, s * m, -.85 * s * m, s * m, -s * m, .3 * s * m); g.bezierCurveTo(-1.2 * s * m, -.5 * s * m, -.6 * s * m, -1.5 * s * m, 0, -2.6 * s * m); g.closePath(); g.fill(); };
  g.fillStyle = '#d9552f'; tear(1); g.fillStyle = '#f0a35e'; tear(.52); g.restore();
}
function skyTick(now) {
  const c = $('fire'), g = c && c.getContext('2d'); if (!g) { SKY.raf = 0; return; }
  const dt = Math.min(50, now - SKY.last); SKY.last = now;
  g.setTransform(c.width / innerWidth, 0, 0, c.height / innerHeight, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
  SKY.parts = SKY.parts.filter(q => (q.t += dt) < q.life);
  SKY.parts.forEach(q => {
    q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.kind !== 's') { q.vy -= .00004 * dt; q.vx *= .985; drawFire(g, q, q.t / q.life); return; }
    q.vy += .00005 * dt;
    const k = q.t / q.life, a = Math.sin(Math.PI * k), s = q.r * (.6 + .6 * a);
    g.save(); g.translate(q.x, q.y); g.rotate(q.rot + k * .6); g.globalAlpha = a; g.fillStyle = LEAF; g.beginPath();
    for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; g.lineTo(Math.cos(an) * s * 1.9, Math.sin(an) * s * 1.9); g.lineTo(Math.cos(an + Math.PI / 4) * s * .42, Math.sin(an + Math.PI / 4) * s * .42); }
    g.closePath(); g.fill(); g.restore();
  });
  SKY.raf = SKY.parts.length ? requestAnimationFrame(skyTick) : 0;
  if (!SKY.raf) g.clearRect(0, 0, innerWidth, innerHeight);
}
/* where a coven's seal, or a point on the island, is on the screen */
const sealAt = i => { const el = document.querySelector(`.cov[data-id="${i}"] .cs`), r = el ? el.getBoundingClientRect() : null; return r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : [innerWidth / 2, 60]; };
const onScreen = (x, y) => { const svg = $('board'), m = svg.getScreenCTM(), p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(m); return [q.x, q.y]; };
const celebrate = gains => gains.forEach((i, n) => setTimeout(() => burst(...sealAt(i)), 200 + n * 250));
const inferno = vs => vs.forEach((v, n) => setTimeout(() => { if (!S) return; flames(...onScreen(VX(+v), VY(+v))); const b = S.buildings[v]; if (b) flames(...sealAt(b.o)); }, 700 + n * 350));
/* ---------- a table shared between phones ----------
   People have a name and a seat, and nothing else. Every phone tells the desk what it wants to do, and the desk tells
   every phone what happened. The phone that takes a seat is given the key to it, so only that phone can play it. */
let mind = { name: '', c: null };                                       // what this phone remembers about whoever holds it
const NAMELEN = 14;
const amHost = () => net.on && net.host === me;
const hostName = () => names[net.host] || 'your friend';
const awayNow = i => { const p = S && S.players[i], k = p && !p.bot && net.on && net.people ? net.people[p.uid] : null; return !!k && !k.here && p.uid !== me; };
const standIn = i => { const p = S && S.players[i], k = p && !p.bot && net.on && net.people ? net.people[p.uid] : null; return !!k && k.stand; };
const homeLink = () => HOME.link || new URL('./', location.href).href;
const tableLink = () => homeLink() + '#' + slugOf(net.code);
/* "Sam, Priya and a computer" */
function tableWith(st, my) {
  const who = st.players.filter(p => !p.bot && p.uid !== my).map(p => names[p.uid] || 'a friend'), bots = st.players.filter(p => p.bot).length;
  if (bots) who.push(bots === 1 ? 'a computer' : word(bots) + ' computers');
  return who.length ? 'With ' + andList(who) : 'Just you, so far';
}
const friendsAt = (st, my) => { const l = st.players.filter(p => !p.bot && p.uid !== my).map(p => names[p.uid] || 'a friend'); return l.length ? andList(l) : 'the computer'; };
const inviteLines = () => [`${names[me] || 'A friend'} has a table ready in Hexed. Take a seat:`, tableLink(), `Got the app already? Open it, tap Join a friend’s table and type ${net.code}.`];
const inviteText2 = () => { const [a, b, c] = inviteLines(); return a + '\n' + b + '\n\n' + c; };

/* ---------- a name and a coven ---------- */
const nameBox = (id, label, value, hint, extra) => `<label class="nameit"><span>${label}</span><input id="${id}" type="text" maxlength="${NAMELEN}" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(hint)}" value="${esc(value || '')}" ${extra || ''}></label>`;
/* a computer gives up its coven to a person, but people keep theirs */
function freeCoven(sh) {
  const has = i => S.players.filter(p => p.uid !== me && (i || !p.bot)).map(p => p.c), taken = has(), want = Number.isInteger(sh.c) ? sh.c : Number.isInteger(mind.c) ? mind.c : 0;
  return { taken, c: taken.indexOf(want) < 0 ? want : [0, 1, 2, 3, 4, 5].find(i => has(1).indexOf(i) < 0) };
}
function sitSheet(sh) {
  const host = sh.as === 'host', edit = sh.as === 'edit', { taken, c } = host ? {} : freeCoven(sh);
  return sheetWrap(host ? 'Invite friends' : edit ? 'Your seat' : 'Take a seat', `${nameBox('nm', 'Your name', sh.name, 'What friends call you')}<p class="dim mid">It’s all the others see of you. There’s nothing to sign in to.</p>
    ${host ? '' : `<h4>Choose your coven</h4>${sigils(c, 'sitcov', '', i => taken.indexOf(i) >= 0)}`}
    <button class="plate" data-a="sitgo" ${sh.busy ? 'disabled' : ''}>${sh.busy ? 'One moment' : host ? 'Next' : edit ? 'Done' : 'Sit down'}</button>`);
}
function joinSheet(sh) {
  return sheetWrap('Join a friend’s table', `${nameBox('tn', 'The table’s name', sh.code, 'Like Rowan 42')}${wallTell() || '<p class="dim mid">It’s in the invite they sent you.</p>'}
    <button class="plate" data-a="findtable" ${ui.finding ? 'disabled' : ''}>${ui.finding ? (line.wall ? WALL : line.slow === -1 ? 'No signal. Still looking' : 'Looking for it') : 'Find the table'}</button>`);
}

/* ---------- the table, before the game ----------
   Every game begins here. The nearest seat is yours, and each of the others is for whoever you like: a computer coven, someone sharing
   this phone, or a friend on their own. It's laid on this phone alone, so it needs no signal. Inviting a friend turns it into a shared
   table, with everyone still in their places. The phone remembers the table as you last laid it. */
const myCoven = () => Number.isInteger(mind.c) && COVENS[mind.c] ? mind.c : 0;
/* the other three seats, clockwise from your left. Each is null, { c: which coven, k: how skilled } for a computer, or { c, p: 1 } for someone sharing the phone */
function rivals() {
  if (ui.rivals) return ui.rivals;
  const kept = recall('hexed-rivals', []), was = i => Array.isArray(kept) ? kept[i] : undefined; ui.learn = typeof was(0) !== 'object';
  const list = ui.rivals = [0, 1, 2].map(was).map(q => q === null ? null : q && typeof q === 'object' ? (q.p ? { c: q.c, p: 1 } : { c: q.c, k: q.k }) : { k: q });      // before you could choose who came, only their skill was kept
  list.forEach((q, i) => {
    if (!q) return;
    if (!COVENS[q.c] || q.c === myCoven() || list.some((r, j) => j < i && r && r.c === q.c)) q.c = anyOf(spare(list));
    if (!q.p && !SKILL.some(x => x[0] === q.k)) q.k = '';
  });
  return list;
}
/* the covens nobody at the table has */
const spare = list => COVENS.map((x, c) => c).filter(c => c !== myCoven() && !list.some(q => q && q.c === c));
const keepTable = () => { ui.learn = false; keepIt('hexed-rivals', rivals()); keepIt('hexed-me', mind); render(); };
const anyOf = l => l[Math.floor(Math.random() * l.length)];
/* the island you see on it is the one you'll play on */
function layTable() { if (net.desk) stopFinding(); local.on = true; Object.assign(ui, { rivals: null, sheet: null, game2: null, zoom: null, opening: false }); S = E.newGame({}); onState(); }
/* sit a coven at seat i, or yourself at -1. If it's already at the table, the two change places */
function seatCoven(i, c) {
  const list = rivals(), had = i < 0 ? myCoven() : list[i].c, other = list.findIndex(q => q && q.c === c);
  if (c === had) return;
  if (other >= 0) list[other].c = had; else if (c === myCoven()) mind.c = had;
  if (i < 0) mind.c = c; else list[i].c = c;
  keepTable();
}

/* where a seat is at a shared table, which place is nearest you, and who is in all four, clockwise from there */
const placeOf = i => Number.isInteger(S.players[i].at) ? S.players[i].at : i;
function nearest4() {
  if (!net.on) return 0; if (ui.door === 'back') return 2; const m = mySeats(); if (m.length) return placeOf(m[0]);
  const free = [0, 1, 2, 3].findIndex(k => !S.players.some((p, i) => placeOf(i) === k)); return Math.max(0, free);
}
function seating() {
  if (!net.on) return [{ c: myCoven(), you: 1 }].concat(rivals().map(q => q && { c: q.c, k: q.k, bot: !q.p }));
  const out = [null, null, null, null], near = nearest4();
  S.players.forEach((p, i) => { out[(placeOf(i) - near + 4) % 4] = { i, c: covenOf(i), k: p.skill || '', bot: !!p.bot, you: p.uid === me, nm: p.bot ? '' : names[p.uid] || 'A friend' }; });
  return out;
}
const lit = k => SKILL.findIndex(x => x[0] === (k || '')) + 1;             // one candle, two, or three
/* how the computers' candles read, all together. With only people to go by, there's no telling */
function omens() {
  const l = rivals().filter(Boolean), k = l.filter(q => !q.p).map(q => lit(q.k)), a = k.reduce((x, y) => x + y, 0) / k.length;
  return !l.length ? '' : !k.length ? 'anyone’s game' : a === 1 ? 'a gentle night' : a < 2 ? 'an easy night' : a === 2 ? 'a fair fight' : a < 3 ? 'a hard night' : 'a merciless night';
}
/* each coven's seal is the same one wherever it sits, so when two change places you see them cross the table */
function tableHtml() {
  const back = ui.door === 'back', mine = !net.on || mySeats().length > 0, near = nearest4(), open = ui.sheet && ui.sheet.t === 'place' ? ui.sheet.p : -1, say = net.on ? '' : omens();
  const seats = seating().map((q, p) => {
    if (!q) return back ? null : [6 + p, `<button class="seat empty p${p}${open === p ? ' sel' : ''}" data-k="e${(p + near) % 4}" data-out data-a="${!mine ? 'join' : net.on && !amHost() ? 'invite' : 'place'}" data-id="${p}" aria-label="An empty seat. ${mine ? 'Choose who sits here' : 'Sit here'}"><i>${A.ui('plus', 26, 1.5)}</i><b>${!mine && !p ? 'Sit here' : 'Empty'}</b></button>`];
    const cv = COVENS[q.c].n, nm = q.nm || (q.you ? 'You' : cv), asked = Number.isInteger(ui.asked), tap = back ? (q.bot || asked ? '' : 'askback') : !mine ? '' : net.on && q.you ? 'editseat' : 'place';
    const sub = q.bot ? `<span class="tapers">${A.seq(lit(q.k)).map(A.taper).join('')}</span>${skillOf({ skill: q.k })[1]}` : !net.on && !q.you ? 'On this phone' : cv + (net.on && q.you ? ' coven, you' : ' coven');
    return [q.c, `<button class="seat p${p}${open === p ? ' sel' : ''}${back && ui.asked === q.i ? ' asked' : ''}${back && (q.bot || (asked && ui.asked !== q.i)) ? ' off' : ''}" data-k="c${q.c}" data-out ${tap ? `data-a="${tap}" data-id="${tap === 'place' ? p : q.i}"` : 'disabled'}>${sealC(q.c, 62)}<b style="--n:${nm.length}">${esc(nm)}</b><small>${sub}</small></button>`];
  });
  const whose = amHost() ? 'Your table' : hostName() + '’s table', mid = net.on ? `<div class="tname" data-k="tn"><small style="--len:${whose.length}">${esc(whose)}</small><b style="--len:${net.code.length}">${esc(net.code)}</b></div>`
    : say ? `<div class="tname omens" data-k="om" data-out><small>The omens say</small><b data-k="${say}" style="--len:${say.length}">${say}</b></div>` : '';
  return mid + seats.filter(Boolean).sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
}
/* what you can do at a table that's still on this phone alone */
function laidHtml() {
  if (ui.opening) return waitPlate('One moment');
  const l = rivals().filter(Boolean), people = l.some(q => q.p), links = (net.desk && !people ? '<button data-a="beckon">Invite friends</button>' : '') + (l.length && l.every(q => q.p) ? '' : '<button data-a="surprise">Surprise me</button>');
  return `<button class="plate" ${l.length ? 'data-a="play">Begin' : 'data-a="place" data-id="2">Add a rival'}</button>${replaces()}${links ? `<nav class="links">${links}</nav>` : ''}${ui.learn ? '<p class="whisper" data-k="learn">Tap a seat to change who’s there</p>' : ''}`;
}

/* ---------- the pop-up beside the table, for one of its seats ---------- */
/* how skilled a computer coven is: a candle for each level, lit up to the one you choose */
const candles = now => `<div class="candles" role="group" aria-label="How skilled">${SKILL.map(([k, n], i) => `<button aria-pressed="${i === lit(now) - 1}" data-a="light" data-id="${k}">${A.candle(i, i < lit(now))}<b>${n}</b></button>`).join('')}</div><p class="say2" aria-live="polite">${SKILL[lit(now) - 1][2]}</p>`;
function placeSheet(sh) {
  if (S.phase !== 'lobby') return '';
  const all = seating(), q = all[sh.p], beside = { beside: 1, stay: 1 }; if (!q || sh.who) return whoSheet(sh, all, q);
  const done = '<button class="plate" data-a="close">Done</button>', else1 = '<button class="frame" data-a="whoelse">Someone else</button>', cv = COVENS[q.c].n + ' coven';
  /* the coven to sit there. One that's at the table already changes places, but a person on their own phone keeps theirs, and so do you */
  const held = c => !q.you && all.some(x => x && x !== q && x.c === c && (x.you || (net.on && !x.bot))), seals = () => sigils(q.c, 'dress', '', held, c => !q.you && c === all[0].c && 'You');
  if (q.you) return sheetWrap('Your coven', `${seals()}<div class="btns">${done}</div>`, beside);
  if (q.bot && (!net.on || amHost())) return sheetWrap(cv, `${seals()}${candles(q.k)}<div class="btns">${else1}${done}</div>`, beside);
  if (!net.on) return sheetWrap(cv, `${seals()}<p class="say2">They’ll play on this phone too. Pass it round as the turns go.</p><div class="btns">${else1}${done}</div>`, beside);
  const nm = q.nm || cv, how = q.bot ? skillOf({ skill: q.k })[1] : S.players[q.i].uid === net.host ? 'Opened this table' : awayNow(q.i) ? 'Away just now' : 'Here now';
  return sheetWrap(nm, `<div class="ph">${sealC(q.c, 74)}<div><p>${q.bot ? 'Played by the computer' : cv}<br><span class="mute">${how}</span></p></div></div>${q.bot ? '' : askDuck(nm)}<div class="btns">${amHost() ? `<button class="frame" data-a="unseat" data-id="${q.i}">Ask them to leave</button>` : ''}${done}</div>`, beside);
}
/* who sits here? Friends on their own phones and people sharing this one can't be at the same table: each phone holds one seat there, and one hand */
function whoSheet(sh, all, q) {
  const now = q ? (q.bot ? 'bot' : 'here') : '', people = !net.on && all.some((x, p) => x && p && p !== sh.p && !x.bot), c = all[0].c;
  const pick = (k, name, note, off) => `<button class="${now === k ? 'sel' : ''}" data-a="who" data-id="${k}" ${off ? 'disabled' : ''}>${A.guest(k, 66, c, COVENS[c].c)}<b>${name}</b><small>${note}</small></button>`;
  return sheetWrap('Who sits here?', `<div class="picks whom">${pick('bot', 'A computer', 'Choose its coven and skill')}${pick('here', 'Someone here', 'You pass this phone round', net.on)}${net.desk ? pick('friend', 'Invite a friend', 'They play on their own phone', people) : ''}</div>
    ${net.on ? '<p class="dim mid">At a friends’ table, everyone plays on their own phone.</p>' : people ? '<p class="dim mid">Friends can’t join from their own phones while you’re passing this one round.</p>' : ''}${q ? '<nav class="links"><button data-a="who" data-id="none">Leave it empty</button></nav>' : ''}`, { beside: 1, back: q ? 'whoback' : '' });
}
/* a new computer is as skilled as the others at the table */
const matched = () => (seating().find(q => q && q.bot) || { k: '' }).k;
/* the seat at p is for a computer, someone here, a friend, or no one */
function seatWho(p, k) {
  const q = seating()[p], list = rivals(), was = list[p - 1], sh = ui.sheet;
  if (k === 'friend') { beckon(p); return; }
  if (net.on) {
    if (k === 'none') { ui.sheet = null; render(); net.desk.unseat(q.i); }
    else if (q) { sh.who = 0; renderSheet(); }
    else send({ type: 'join', bot: true, at: (p + nearest4()) % 4, c: anyOf(COVENS.map((x, c) => c).filter(c => !S.players.some((x, i) => covenOf(i) === c))), skill: matched() }, 0);
    return;
  }
  list[p - 1] = k === 'none' ? null : Object.assign({ c: was ? was.c : anyOf(spare(list)) }, k === 'here' ? { p: 1 } : { k: was && !was.p ? was.k : matched() });
  if (k === 'none') ui.sheet = null; else sh.who = 0;
  keepTable();
}
/* A friend's invited to the seat at p, or to any. The first of them turns this into a shared table. If it's full, the computer on your right makes room */
async function beckon(p) {
  if (net.on) { const q = p && seating()[p]; openSheet({ t: 'invite2', keep: true }); if (q && q.bot) net.desk.unseat(q.i); return; }
  const list = rivals(), sh = ui.sheet && ui.sheet.t === 'sit' ? ui.sheet : null, room = p || (list.every(Boolean) ? 3 : 0);
  if (!mind.name) { openSheet({ t: 'sit', as: 'host', p, name: '', keep: true }); return; }
  ui.opening = true; if (sh) { sh.busy = true; renderSheet(); } else { ui.sheet = null; render(); }
  const ok = await net.desk.open(mind.name, myCoven(), list.map((q, i) => q && i + 1 !== room ? { c: q.c, skill: q.k, at: i + 1 } : null).filter(Boolean));
  ui.opening = false; if (ok) { if (net.on) openSheet({ t: 'invite2', keep: true }); return; }
  if (sh) sh.busy = false; if (S) render();
}
/* as the game begins, each coven's seal leaves the table for its place along the top. Call this first, and what it gives you once the game is drawn */
function sealsUp(seats) {
  const up = STILL ? [] : seats.map(q => document.querySelector(`.seat[data-k="c${q.c}"] .seal`)).filter(el => el && el.animate).map(el => { const a = el.getBoundingClientRect(), twin = el.cloneNode(true); el.style.visibility = 'hidden'; return [twin, a]; });
  return () => up.forEach(([el, a], i) => {
    const bar = $('covs'), to = bar.querySelector(`.cov[data-id="${i}"] .cs .seal`), b = to && to.getBoundingClientRect(), time = 950 + i * 70; if (!b || !b.width) return;
    const there = `translate(${b.left - a.left}px,${b.top - bar.getBoundingClientRect().top + bar.offsetTop - a.top}px) scale(${b.width / a.width})`;      // the bar is still on its way down
    el.setAttribute('class', 'rising'); Object.assign(el.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' }); document.body.append(el);
    el.animate({ transform: ['none', there] }, { duration: time, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = () => el.remove(); to.animate({ opacity: [0, 0] }, time);
  });
}
const waitPlate = text => `<div class="plate wait" role="status"><span style="--n:${text.length}">${text}</span></div>`;
const WALL = 'This network blocks it', wallTell = () => line.wall ? '<p class="tell" data-k="wall">Some Wi-Fi, often at work or in hotels, blocks shared tables. Try mobile data, or another Wi-Fi.</p>' : '';
function netGatherHtml() {
  const n = S.players.length, seat = mySeats()[0];
  if (lost()) return waitPlate(line.wall ? WALL : 'No signal. Trying again') + wallTell() + '<nav class="links"><button data-a="leaveview">Back to the start</button></nav>';
  if (ui.door === 'back') return Number.isInteger(ui.asked)
    ? `${waitPlate('Asking the others at the table')}<nav class="links"><button data-a="askno">That’s not my seat</button></nav>`
    : '<p class="tell" data-k="tellb">It’s begun, so no one new can sit down. Is one of these seats yours? Tap it.</p><nav class="links"><button data-a="leaveview">Back to the start</button></nav>';
  if (seat === undefined) return `${n < 4 ? '<button class="plate" data-a="join" data-id="0">Take a seat</button>' : waitPlate('All four seats are taken')}${atHome ? '' : '<button class="whisper" data-a="gotapp">Got the app? Use the table’s name instead</button>'}`;
  if (!amHost()) return `${waitPlate(`Waiting for ${esc(hostName())} to begin`)}<nav class="links"><button data-a="editseat" data-id="${seat}">Change name or coven</button><button data-a="unseat" data-id="${seat}">Leave</button></nav>`;
  const friends = S.players.some(p => !p.bot && p.uid !== me), sent = (Desk.of(line.slug) || {}).sent, links = l => { const t = l.filter(Boolean).map(([a, x]) => `<button data-a="${a}">${x}</button>`).join(''); return t ? `<nav class="links">${t}</nav>` : ''; };
  if (friends || n > 3) return `<button class="plate" data-k="go" data-a="start">Begin with ${word(n)}</button>${links([n < 4 ? ['invite', 'Invite another'] : ['howto', 'How to play']])}`;
  return (sent ? waitPlate('Waiting for your friends') : '<button class="plate" data-a="invite">Invite friends</button>') + links([sent && ['invite', 'Invite again'], n > 1 && ['start', 'Begin without them']]);      // once it's begun no one new can sit down, so that's never the plainest thing to tap
}
function netInviteSheet() {
  const [a, b, c] = inviteLines(), can = !!navigator.share;
  return sheetWrap('Invite friends', `<div class="tcode"><small>Your table’s name</small><b>${esc(net.code)}</b></div>
    <blockquote class="msg"><p>${esc(a)} <u>${esc(b.replace(/^https?:\/\//, ''))}</u></p><p>${esc(c).replace(esc(net.code), esc(net.code).replace(' ', '&nbsp;'))}</p></blockquote>
    <button class="plate" data-a="${can ? 'sendinv' : 'copyinv2'}">${can ? 'Send the invite' : 'Copy the invite'}</button>${can ? '<nav class="links"><button data-a="copyinv2">Copy it instead</button></nav>' : ''}`);
}
/* on an iPhone a link opens the browser, never the app, so the table's name has to carry you across */
function inAppSheet() {
  return sheetWrap('Play it in the app', `<div class="tcode"><small>This table’s name</small><b>${esc(net.code)}</b></div><ol class="steps">${['Open Hexed from your Home Screen.', 'Tap Join a friend’s table.', `Type ${esc(net.code)}, then take your seat.`].map((s, i) => `<li><b class="n">${i + 1}</b><span>${s}</span></li>`).join('')}</ol>`);
}
const askDuck = nm => `<p class="say2">${amHost() ? `Not sure it’s really ${esc(nm)}? Ask before you begin. Once the game starts, no one new can sit down.` : 'Names are whatever people type, so ask if you’re not sure.'}</p>`;

/* ---------- small notes, slid on to the table ---------- */
function askNote() {
  const k = net.on && S && net.asks && net.asks[0]; if (!k) return '';
  const i = S.players.findIndex(p => p.uid === k.uid); if (i < 0) return '';
  if (k.uid === me) return `<div class="slip" data-k="wantback${esc(k.id)}" data-out><p class="head">Is that you on another phone?</p><p>Someone there says this seat is theirs.</p><div class="btns"><button class="plate small" data-a="letback" data-id="${esc(k.id)}">Yes, it’s me</button><button class="frame small" data-a="notback" data-id="${esc(k.id)}">No, it isn’t</button></div></div>`;
  return `<div class="slip" data-k="wantback${esc(k.id)}" data-out><p class="head">Someone on a new phone says they’re ${pshort(i)}, and wants the seat back.</p><p>Check with them first if you’re not sure.</p><div class="btns"><button class="plate small" data-a="letback" data-id="${esc(k.id)}">Yes, it’s ${esc(PC[i].n)}</button><button class="frame small" data-a="notback" data-id="${esc(k.id)}">No, it isn’t</button></div></div>`;
}
/* asked once, the first time you're left waiting for a person. A computer won't be a moment */
function nudgeNote() {
  if (!net.on || !S || !mySeats().length || (S.phase !== 'play' && S.phase !== 'setup') || acting() !== null || lost() || ui.nudgeShut || nudgePref() !== null) return '';
  const ap = S.phase === 'play' ? E.activePending(S).filter(e => !e.sys).map(e => e.p) : []; if ((ap.length ? ap : [S.phase === 'setup' ? S.setup.order[S.setup.i] : S.turn.p]).every(i => S.players[i].bot)) return '';
  const can = nudgeCan(); if (!can) return '';
  if (can === 'home') return `<div class="slip" data-k="nudge" data-out><p class="head">Want a nudge when it’s your turn?</p><p>On an iPhone that needs Hexed on your Home Screen.</p><div class="btns"><button class="plate small" data-a="nudge" data-id="how">Show me how</button><button class="frame small" data-a="nudge" data-id="no">Not now</button></div></div>`;
  return `<div class="slip" data-k="nudge" data-out><p class="head">Want a nudge when it’s your turn?</p><p>It reaches you with Hexed closed. Your phone will check that’s all right.</p><div class="btns"><button class="plate small" data-a="nudge" data-id="yes">Yes please</button><button class="frame small" data-a="nudge" data-id="no">Not now</button></div></div>`;
}
/* the same choice, in the Grimoire, for anyone who changes their mind */
function nudgeRow() {
  if (!net.on || !mySeats().length) return ''; const can = nudgeCan(); if (!can) return '';
  if (can === 'home') return '<nav class="links"><button data-a="nudge" data-id="how">Get a nudge when it’s your turn</button></nav>';
  return `<label class="tog"><input type="checkbox" data-a="nudgetoggle" ${nudgePref() === 'yes' && Notification.permission === 'granted' ? 'checked' : ''}><i></i><span>Nudge me when it’s my turn</span></label>`;
}
/* someone has been gone a while, and everyone is waiting */
const STANDS = 3 * 6e4;
function standRow(i) {
  const p = S.players[i]; if (!net.on || !p || p.bot || p.uid === me || !mySeats().length) return '';
  const k = net.people[p.uid]; if (!k) return ''; const nm = esc(names[p.uid] || 'them');
  if (k.stand) return `<p class="say2">The computer is playing for ${nm} until they’re back.</p>`;
  if (k.here) return ''; const now = Date.now() + (net.late || 0);
  if (k.waits && now - k.waits > STANDS) return `<p class="say2">Everyone’s waiting for ${nm}, who’s away.</p><button class="frame full" data-a="stand" data-id="${i}">Let the computer play for ${nm}</button><p class="dim mid">They get their seat back the moment they return.</p>`;
  return `<p class="say2">${nm} is away just now.${k.waits ? ' If they’re gone a few minutes, the computer can play for them.' : ''}</p>`;
}

/* ---------- taps ---------- */
document.addEventListener('input', ev => { const sh = ui.sheet; if (!sh) return; if (ev.target.id === 'nm') sh.name = ev.target.value; else if (ev.target.id === 'tn') sh.code = ev.target.value; });
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('.nameit input')) { ev.preventDefault(); ev.target.blur(); } });
/* an invite has gone out from this table, so now you're waiting */
const invited = () => { const s = line.slug, e = Desk.of(s); if (e && !e.sent) { Desk.put(s, { sent: 1 }); render(); } };
const clean = s => String(s || '').replace(/[<>"`]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAMELEN);
function copyText(text, done) {
  const old = () => { const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* then by hand */ } t.remove(); toast(ok ? done : 'Press and hold the invite to copy it', 0, ok); };
  try { navigator.clipboard.writeText(text).then(() => toast(done, 0, 1), old); } catch (e) { old(); }
}
/* returns true when the tap was ours to deal with */
function netAct(el) {
  const a = el.dataset.a, id = el.dataset.id, sh = ui.sheet, D = net.desk;
  switch (a) {
    case 'sitcov': sh.c = +id; renderSheet(); return true;
    case 'sitgo': {
      const nm = clean(sh.name);
      if (sh.busy) return true; if (!nm) { toast('Type a name first'); return true; }
      hush(); mind.name = nm; if (sh.as === 'host') { keepIt('hexed-me', mind); beckon(sh.p); return true; }
      const c = mind.c = freeCoven(sh).c; keepIt('hexed-me', mind); sh.busy = true; renderSheet();
      (sh.as === 'edit' ? D.rename(nm, c) : D.sit(nm, c, sh.at)).then(ok => { sh.busy = false; if (ui.sheet !== sh) return; if (ok && sh.as === 'edit') { ui.sheet = null; render(); } else if (!ok) renderSheet(); });
      return true;
    }
    case 'joinsheet': openSheet({ t: 'join', code: '', keep: true }); return true;
    case 'findtable': if (!clean(sh.code)) toast('Type the table’s name first'); else { hush(); D.find(clean(sh.code)); renderSheet(); } return true;
    case 'nofind': stopFinding(); render(); return true;
    case 'gotapp': openSheet({ t: 'inapp', keep: true }); return true;
    case 'join': if (net.on) { openSheet({ t: 'sit', as: 'guest', name: mind.name, at: (+id + nearest4()) % 4, keep: true }); return true; } return false;
    case 'invite': if (net.on) { openSheet({ t: 'invite2', keep: true }); return true; } return false;
    case 'sendinv': navigator.share({ text: inviteText2() }).then(() => { invited(); if (ui.sheet && ui.sheet.t === 'invite2') shut(); }, e => { if (e && e.name !== 'AbortError') { copyText(inviteText2(), 'Invite copied'); invited(); } }); return true;
    case 'copyinv2': copyText(inviteText2(), 'Invite copied'); invited(); return true;
    case 'editseat': openSheet({ t: 'sit', as: 'edit', name: names[me], c: covenOf(+id), keep: true }); return true;
    case 'unseat': ui.sheet = null; render(); D.unseat(+id); return true;
    case 'askback': ui.asked = +id; render(); D.askBack(+id).then(r => { if (!r) { ui.asked = null; render(); } }); return true;
    case 'askno': ui.asked = null; render(); D.unask(); return true;
    case 'letback': case 'notback': {
      const k = net.asks.find(x => x.id === id), yes = a === 'letback', nm = k && names[k.uid]; if (!k) return true;
      net.asks = net.asks.filter(x => x !== k); render(); D.answer(id, yes).then(r => { if (r) toast(yes ? (k.uid === me ? 'Your other phone has the seat too' : `${nm} is back in their seat`) : 'Turned away. The seat stays as it was', 0, yes); }); return true;
    }
    case 'nudge': if (id === 'yes') { ui.nudgeShut = true; nudgeOn(); render(); } else { ui.nudgeShut = true; keepIt('hexed-nudge', 'no'); if (id === 'how') openSheet({ t: 'getapp', keep: true, table: 1 }); render(); } return true;
    case 'nudgetoggle': if (el.checked) nudgeOn(); else nudgeOff(); return true;
    case 'stand': ui.sheet = null; render(); D.stand(+id); return true;
    case 'again': if (net.on) { D.again(); return true; } return false;
    case 'open': ui.sheet = null; ui.last = null; D.enter(id); return true;
    case 'forget': if (el.dataset.sure) { D.forget(id); render(); } else { el.dataset.sure = '1'; el.textContent = 'Tap again'; } return true;
    case 'leaveview': if (!net.on) return false; leaveTable(); render(); return true;
  }
  return false;
}
const stopFinding = () => { if (!ui.finding) return; ui.finding = null; hangUp(); try { history.replaceState(history.state, '', location.pathname); } catch (e) { /* no address to change */ } };
/* ---------- the desk ----------
   A shared table lives on a small server, and every phone at it keeps a line open while Hexed is on the screen.
   This phone remembers which tables it sits at and the key to its seat at each. It has no other name for you, there or here. */
const DESK = APP && HOME.tables ? String(HOME.tables).replace(/\/$/, '') : '', SPEAKS = 1;
const keepIt = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* it lasts as long as the page does, then */ } };
const recall = (k, other) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? other : v; } catch (e) { return other; } };
/* "rowan42", "Rowan 42" and "#rowan-42" are all the same table */
const slugOf = s => { const m = /^#?\s*([a-z]{2,12})[^a-z0-9]{0,3}(\d\d)\s*$/i.exec(String(s || '')); return m ? m[1].toLowerCase() + '-' + m[2] : null; };
const codeOf = s => s[0].toUpperCase() + s.slice(1).replace('-', ' ');

const Desk = {
  mine: [],                                                              // [{ s: which table, id, k: the key, uid: the seat, v: how it stood when last seen, at }]
  of: s => Desk.mine.find(x => x.s === s),
  save() { clearTimeout(Desk.later); Desk.later = 0; keepIt('hexed-tables', Desk.mine); },
  soon() { if (!Desk.later) Desk.later = setTimeout(Desk.save, 900); },              // how a table stood can wait a moment; a key can't
  put(s, more) { let e = Desk.of(s); if (!e) { e = { s }; Desk.mine.unshift(e); } Object.assign(e, more, { at: Date.now() }); if (Desk.mine.length > 12) { const old = Desk.mine.slice().sort((a, b) => over(b) - over(a) || a.at - b.at)[0]; Desk.mine = Desk.mine.filter(x => x !== old); } Desk.save(); return e; },
  drop(s) { Desk.mine = Desk.mine.filter(x => x.s !== s); Desk.save(); listTables(); },
  async post(path, m) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000);
    try { const r = await fetch(DESK + path, { method: 'POST', body: JSON.stringify(m), signal: stop.signal }), x = await r.json(); return r.ok ? x : { m: x.m || 'That didn’t work' }; }
    catch (e) { return { m: 'No signal. Try again in a moment', off: 1 }; }
    finally { clearTimeout(t); }
  }
};
const over = e => e.v && e.v.st && e.v.st.phase === 'over' ? 1 : 0;
/* the tables this phone sits at, for the front page */
function listTables() {
  games = Desk.mine.filter(e => e.uid && e.v && e.v.st && !e.ask).map(e => { Object.assign(names, e.v.names); return { id: e.s, state: e.v.st, updated: e.v.used || e.at, owner: e.v.host, me: e.uid }; });
}
let asked4 = 0;
async function lookIn() {                                                // how are they getting on?
  if (!DESK || !Desk.mine.length || Date.now() - asked4 < 1500) return; asked4 = Date.now();
  const list = Desk.mine.slice(), r = await Desk.post('/look', { tables: list.map(e => ({ s: e.s, k: e.k, id: e.id })) });
  if (!r.tables) return;
  list.forEach((e, i) => { const v = r.tables[i]; if (!v || !Desk.mine.includes(e)) return; if (v.gone) Desk.mine = Desk.mine.filter(x => x !== e); else if (v.you) { e.v = v; e.uid = v.you; e.ask = 0; } else if (!v.asking) Desk.mine = Desk.mine.filter(x => x !== e); });
  Desk.save(); listTables(); if (!S) render();
}

/* ---------- the line to one table ---------- */
const line = { ws: null, slug: null, up: false, tries: 0, n: 0, wait: new Map(), again: 0, beat: 0, ping: 0, slow: 0, shut: 0, wall: false };
function dial() {
  hangUp(true); if (!line.slug) return;
  const e = Desk.of(line.slug); let ws;
  try { ws = new WebSocket(DESK.replace(/^http/, 'ws') + '/t/' + line.slug); } catch (x) { redial(); return; }
  line.ws = ws; const mine = () => line.ws === ws;
  const late = setTimeout(() => { if (mine() && !line.up) { try { ws.close(); } catch (x) { /* never opened */ } if (mine()) { line.ws = null; blocked(); redial(); } } }, 9000);
  let opened = false;
  ws.onopen = () => { opened = true; if (mine()) ws.send(JSON.stringify({ t: 'hi', p: SPEAKS, k: e && e.k, id: e && e.id, away: document.hidden ? 1 : 0 })); };
  ws.onmessage = ev => { if (!mine()) return; line.beat = Date.now(); clearTimeout(line.ping); line.ping = 0; if (ev.data === 'pong') return; let m; try { m = JSON.parse(ev.data); } catch (x) { return; } clearTimeout(late); hear(m); };
  ws.onclose = () => { clearTimeout(late); if (mine()) { line.ws = null; line.up = false; loose(); if (!opened) blocked(); redial(); } };
  if (!line.slow) line.slow = setTimeout(() => { line.slow = -1; stillWaiting(); }, 2600);      // say so only if it takes a while
}
/* what's wrong is written on the page underneath, so the tray you opened the table from has to go */
function stillWaiting() {
  if (ui.finding && ui.sheet && ui.sheet.t === 'sit') ui.sheet = null;
  if (net.on || ui.finding) render(); if (ui.sheet && ui.sheet.t === 'join') renderSheet();
}
/* some networks let a page through but not a line that stays open, so say that rather than blame the signal */
async function blocked() {
  if (++line.shut < 4 || line.wall || line.asking) return; line.asking = true;
  const s = line.slug, r = await Desk.post('/look', { tables: [] }); line.asking = false;
  if (r.tables && line.slug === s && !line.up) { line.wall = true; clearTimeout(line.slow); line.slow = -1; stillWaiting(); }
}
const loose = () => { for (const f of line.wait.values()) f(null); line.wait.clear(); };
function hangUp(keep) {
  const ws = line.ws; line.ws = null; line.up = false; clearTimeout(line.again); clearTimeout(line.ping); line.ping = 0; loose();
  if (ws) { ws.onclose = ws.onmessage = ws.onopen = null; try { ws.close(1000); } catch (e) { /* it was already gone */ } }
  if (!keep) { line.slug = null; line.tries = 0; clearTimeout(line.slow); line.slow = 0; line.shut = 0; line.wall = false; }
}
function redial(now) {
  clearTimeout(line.again); if (!line.slug) return;
  const ms = now ? 0 : [350, 900, 1800, 3500, 7000, 12000][Math.min(5, line.tries++)];
  line.again = setTimeout(dial, ms * (.8 + Math.random() * .4));
}
/* is anyone there? A phone that has been asleep often holds a line that only looks open */
function probe(ms) {
  const ws = line.ws; if (!line.slug) return; if (!ws || ws.readyState > 1) { if (!document.hidden) { line.tries = 0; redial(1); } return; }
  if (ws.readyState !== 1 || line.ping) return;
  try { ws.send('ping'); } catch (e) { /* the timer will notice */ }
  line.ping = setTimeout(() => { line.ping = 0; if (line.ws === ws) { line.tries = 0; dial(); } }, ms);
}
const lost = () => net.on && (!line.up && line.slow === -1);              // the signal has been gone long enough to mention
/* say something to the table, and wait to hear back */
function tellDesk(m) {
  return new Promise(res => {
    if (!line.up || !line.ws || line.ws.readyState !== 1) { toast(line.wall ? 'This network blocks shared tables. Try mobile data' : 'No signal. Trying again', line.wall ? 4200 : 0); probe(2500); res(null); return; }
    const n = ++line.n; line.wait.set(n, res); line.ws.send(JSON.stringify(Object.assign({ n }, m)));
    setTimeout(() => { if (line.wait.has(n)) { line.wait.delete(n); toast('That’s taking a while. Check your signal'); probe(2500); res(null); } }, 7000);
  });
}
async function ask(m, quiet) { const r = await tellDesk(m); if (r && r.t === 'no') { if (!quiet) toast(r.m, r.m.length > 44 ? 4400 : 0); return null; } return r; }

/* ---------- what the table says ---------- */
function hear(m) {
  const f = m.n !== undefined && line.wait.get(m.n);
  if (f) line.wait.delete(m.n);
  switch (m.t) {
    case 'table': seated(m); break;
    case 'key': { const e = Desk.put(line.slug, { k: m.k, uid: m.uid, id: net.id, ask: m.ask ? 1 : 0 }); if (net.last) e.v = net.last; break; }
    case 'gone': { const s = line.slug, had = Desk.of(s); hangUp(); if (had) Desk.drop(s); const was = net.on; if (was) leaveTable(); ui.finding = null; render(); toast(had ? 'That table has been cleared away' : 'There’s no table by that name. Check the invite', 4200); break; }
    case 'out': Desk.drop(line.slug); ui.sheet = null; toast(hostName() + ' has given your seat up', 4200); break;
    case 'refused': Desk.drop(line.slug); toast('They said that seat isn’t yours', 4200); break;
    case 'old': hangUp(); toast('There’s a newer Hexed. Close it and open it again', 6000); if (Phone.look) Phone.look(); break;
  }
  if (f) f(m);
}
function seated(v) {
  const s = line.slug, e = Desk.of(s), first = !net.on || ui.game !== s;
  line.up = true; line.tries = 0; clearTimeout(line.slow); line.slow = 0; line.shut = 0; line.wall = false;
  if (e) { if (v.you) { const known = e.uid === v.you && !e.ask; e.uid = v.you; e.id = v.id; e.ask = 0; e.v = v; if (known) Desk.soon(); else Desk.save(); } else if (!v.asking && e.k) Desk.drop(s); }
  if (ui.sheet && ui.sheet.t === 'join') ui.sheet = null;
  ui.finding = null; show(s, v, first); if (v.you) mayNudge();
}
/* put a table on the screen */
function show(s, v, first) {
  Object.assign(names, v.names);
  net.on = true; net.id = v.id; net.code = v.code; net.host = v.host; net.people = v.people || {}; net.asks = v.asks || []; net.last = v; net.late = (v.now || 0) - Date.now(); me = v.you || 'guest';
  if (first) { ui.game = s; ui.game2 = null; ui.zoom = null; ui.pick = null; ui.nudgeShut = false; try { history.replaceState(history.state, '', '#' + s); } catch (e) { /* no address to change */ } if (ui.sheet && ui.sheet.t !== 'getapp') ui.sheet = null; }
  if (ui.sheet && ((v.st.phase !== 'lobby' && ['sit', 'invite2'].indexOf(ui.sheet.t) >= 0) || (v.you && ui.sheet.as === 'guest'))) ui.sheet = null;
  const land = v.you && S && S.phase === 'lobby' && v.st.phase === 'setup' && shown === 'gather' ? sealsUp(v.st.players) : null;
  S = v.st; ui.door = !v.you && S.phase !== 'lobby' ? 'back' : null; ui.asked = v.asking ? S.players.findIndex(p => p.uid === v.asking) : null;
  onState(); if (land) land(); clearNote(s);
}
function leaveTable() {                                                  // back to the front page; the seat is kept
  hangUp(); net.on = false; net.last = null; net.asks = []; net.people = {}; me = 'local'; S = null; ref = null; local.on = false;
  Object.assign(ui, { door: null, asked: null, game: null, sheet: null, pick: null, reveals: [], overShut: false, zoom: null, finding: null }); clearTimeout(botTimer);
  try { history.replaceState(history.state, '', location.pathname); } catch (e) { /* no address to change */ }
  if (DESK) { listTables(); lookIn(); }
}

/* ---------- what the rest of the game asks of the desk ---------- */
if (DESK) net.desk = {
  /* sit back down at a table you know, or look through the door of one you don't */
  enter(s) {
    if (line.slug === s && net.on) return; const e = Desk.of(s);
    if (net.on || local.on) leaveTable(); else hangUp();
    ui.finding = s; line.slug = s; line.tries = 0;
    if (e && e.v && e.uid && !e.ask) show(s, e.v, true); else render();
    dial();
  },
  /* bots: the computers who come along, as { c, skill, at: which place } */
  async open(name, c, bots) {
    const r = await Desk.post('/open', { name, c, bots }), s = slugOf(r.code); if (!ui.opening) return false;      // you've left the table since
    if (!r.k) { toast(r.m, 4200); return false; }
    Desk.put(s, { k: r.k, uid: r.uid, id: r.id, v: r.v }); net.desk.enter(s); return true;
  },
  sit: async (name, c, at) => !!await ask({ t: 'sit', name, c, at }),
  rename: async (name, c) => !!await ask({ t: 'me', name, c }),
  async unseat(i) {
    const p = S.players[i], nm = names[p.uid], own = p.uid === me, s = line.slug;
    if (!await ask({ t: 'out', uid: p.uid })) return; if (own) Desk.drop(s); else if (!p.bot) toast(nm + ' has left the table');
  },
  async act(a) {
    const o = S.offer, m = a.type === 'start' ? { t: 'start' } : a.type === 'join' ? { t: 'bot', skill: a.skill, c: a.c, at: a.at } : a.type === 'skill' ? { t: 'skill', uid: a.uid, skill: a.skill, c: a.c } : { t: 'do', a };
    if (o && /^(accept|decline|counter)/.test(a.type)) { a = Object.assign({ offer: o.id }, a); if (a.type === 'acceptCounter' && o.resp[a.q]) a.want = o.resp[a.q].want; m.a = a; }
    return !!await ask(m);
  },
  find(code) { const s = slugOf(code); if (!s) { toast('Table names are a word and two numbers, like Rowan 42', 4400); return; } net.desk.enter(s); },
  askBack: i => ask({ t: 'ask', uid: S.players[i].uid }),
  async unask() { await ask({ t: 'unask' }); Desk.drop(line.slug); },
  answer: (id, yes) => ask({ t: 'let', id, yes: yes ? 1 : 0 }),
  stand: i => ask({ t: 'stand', uid: S.players[i].uid }),
  again: () => ask({ t: 'again' }),
  forget(s) { Desk.drop(s); }
};

/* ---------- nudges ---------- */
const nudgePref = () => recall('hexed-nudge', null);
/* 'ok' if this phone can be nudged, 'home' if it could from the Home Screen, or nothing */
function nudgeCan() {
  if (!DESK) return ''; if (APPLE && !atHome) return 'home';
  return Phone.ready && 'PushManager' in window && 'Notification' in window && Notification.permission !== 'denied' ? 'ok' : '';
}
async function subscribed() {
  const reg = await navigator.serviceWorker.ready, r = await fetch(DESK + '/key'), key = (await r.json()).key, raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options && sub.options.applicationServerKey) { const had = new Uint8Array(sub.options.applicationServerKey); if (had.length !== raw.length || had.some((x, i) => x !== raw[i])) { await sub.unsubscribe(); sub = null; } }
  return (sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw })).toJSON();
}
async function nudgeOn() {
  let ok = 'default'; try { ok = await Notification.requestPermission(); } catch (e) { /* then no */ }
  if (ok !== 'granted') { keepIt('hexed-nudge', 'no'); toast(ok === 'denied' ? 'Your phone said no. You can allow Hexed in its settings' : 'No nudges, then', 4200); render(); return; }
  keepIt('hexed-nudge', 'yes'); const good = await mayNudge(true); if (good) toast('Hexed will nudge you', 0, 1); else toast('Your phone’s nudges didn’t work. Try again later', 4200); render();
}
async function nudgeOff() {
  keepIt('hexed-nudge', 'no'); render();
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) { if (net.on) ask({ t: 'nonudges', endpoint: sub.endpoint }, true); await sub.unsubscribe(); } } catch (e) { /* none to stop */ }
  Desk.mine.forEach(e => { e.n = ''; }); Desk.save();
}
/* every table needs to know where to reach you, so tell each one the first time you're there */
let telling = false;
async function mayNudge(now) {
  if (telling || nudgePref() !== 'yes' || nudgeCan() !== 'ok' || Notification.permission !== 'granted') return false;
  const e = Desk.of(line.slug); if (!e || (e.n && !now && Date.now() - (e.nAt || 0) < 864e5)) return true;
  telling = true;
  try { const sub = await subscribed(); if (e.n !== sub.endpoint || now) { if (!await ask({ t: 'nudges', sub }, true)) return false; } e.n = sub.endpoint; e.nAt = Date.now(); Desk.save(); return true; }
  catch (x) { return false; } finally { telling = false; }
}
/* you're here now, so put away any nudge about this table */
function clearNote(s) {
  if (document.hidden) return;
  try { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => { /* no badge */ }); if (Phone.ready) navigator.serviceWorker.ready.then(r => r.getNotifications && r.getNotifications({ tag: 'hexed-' + s })).then(l => (l || []).forEach(n => n.close())).catch(() => { /* none showing */ }); } catch (e) { /* none showing */ }
}

/* ---------- coming and going ---------- */
function deskStart() {
  if (!DESK) return;
  mind = Object.assign(mind, recall('hexed-me', {})); Desk.mine = recall('hexed-tables', []).filter(e => e && e.s && e.k); listTables();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { Desk.save(); if (line.up && line.ws && line.ws.readyState === 1) try { line.ws.send('{"t":"away"}'); } catch (e) { /* gone already */ } return; }
    if (line.slug) { if (line.up && line.ws && line.ws.readyState === 1) { try { line.ws.send('{"t":"here"}'); } catch (e) { /* the probe will notice */ } clearNote(line.slug); } probe(1600); } else lookIn();
  });
  addEventListener('online', () => { if (line.slug) probe(1500); else lookIn(); });
  addEventListener('pageshow', ev => { if (ev.persisted) { if (line.slug) probe(1500); else lookIn(); } });
  addEventListener('hashchange', () => { const s = slugOf(location.hash); if (s && s !== line.slug) net.desk.enter(s); });
  setInterval(() => { if (!document.hidden) probe(7000); }, 25000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', ev => { const s = ev.data && slugOf(ev.data.table); if (s) net.desk.enter(s); });
  const s = slugOf(location.hash); if (s) net.desk.enter(s); else { render(); lookIn(); }
}
/* ---------- living on a phone: the Home Screen, playing with no signal, newer versions ---------- */
const UA = navigator.userAgent, ANDROID = /Android/.test(UA), APPLE = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let atHome = navigator.standalone === true; try { atHome = atHome || matchMedia('(display-mode: standalone)').matches; } catch (e) { /* a page in a browser, then */ }
const Phone = {
  ask: null, fresh: false, ready: false, kept: false,
  /* Android and some computers will put the app on the Home Screen for you, once the page asks */
  install() { const ev = Phone.ask; if (!ev) return; Phone.ask = null; ev.prompt(); Promise.resolve(ev.userChoice).then(r => { if (r && r.outcome === 'accepted') atHome = true; render(); }, () => render()); },
  start() {
    addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); Phone.ask = ev; if (!S) render(); });
    addEventListener('appinstalled', () => { atHome = true; Phone.ask = null; if (!S) render(); });
    if (ANDROID) Phone.back();
    if (!('serviceWorker' in navigator)) return;
    const sw = navigator.serviceWorker, had = !!sw.controller;
    sw.addEventListener('controllerchange', () => { if (had) { Phone.fresh = true; if (!S) render(); } });         // a newer Hexed is on the phone: offer it, never mid-game
    sw.register('sw.js').then(reg => {
      Phone.look = () => reg.update().catch(() => { /* no signal */ });
      let last = Date.now();
      document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 36e5) { last = Date.now(); reg.update().catch(() => { /* no signal */ }); } });
      return sw.ready;
    }).then(() => {
      Phone.ready = true; if (net.desk) { if (net.on) render(); mayNudge(); }
      let told = true; try { told = !!localStorage.getItem('hexed-home'); if (atHome) localStorage.setItem('hexed-home', '1'); } catch (e) { /* never mind, then */ }
      if (atHome && !told) { if (net.desk) { if (!S) toast('Saved on your phone. It’ll open with no signal', 4600, 1); } else { Phone.kept = true; if (!S) render(); } }
    }).catch(() => { /* it still plays, but only with a signal */ });
  },
  /* Android's back button puts away whatever is on top, then the game, and only then the app */
  back() {
    let held = false;
    const hold = () => { if (!held) { held = true; history.pushState({ hexed: 1 }, ''); } };
    addEventListener('click', hold, true);
    addEventListener('popstate', () => {
      held = false;
      if (ui.sheet && sheetClosable()) shut();
      else if (S && S.phase === 'over' && !ui.overShut) act({ dataset: { a: 'overshut' } });
      else if (S && !ui.sheet && !ui.reveals.length) act({ dataset: { a: 'leaveview' } });
      else if (S) return;
      else { history.back(); return; }
    });
  }
};
function appWhisper() {
  if (!APP) return '';
  return (net.desk ? '<button class="whisper" data-a="joinsheet">Join a friend’s table</button>' : '')
    + (Phone.fresh ? '<button class="whisper" data-a="refresh">There’s a newer Hexed. Tap to load it</button>' : Phone.kept ? '<p class="whisper">Saved on your phone. It’ll open with no signal</p>'
      : atHome ? '<button class="whisper" data-a="tell">Send Hexed to a friend</button>' : APPLE || ANDROID || Phone.ask ? '<button class="whisper" data-a="getapp">Put Hexed on your Home Screen</button>' : '');
}
/* the app has no address bar, so this is how the link gets out */
function tellFriend() {
  const url = SHARE_URL, text = 'Hexed, a witchy board game for your phone. Raise your coven:';
  const copy = () => navigator.clipboard.writeText(url).then(() => toast('Link copied'), () => toast(url, 9000));
  if (!navigator.share) { copy(); return; }
  navigator.share({ title: 'Hexed', text, url }).catch(e => { if (e && e.name !== 'AbortError') copy(); });
}
function getAppSheet(sh) {
  const steps = APPLE
    ? ['Tap Share. If you can’t see it, tap the three dots by the address first.', 'Scroll down and choose Add to Home Screen, then tap Add.', 'Open Hexed from its new icon once while you’re online. After that it plays anywhere, with no signal.']
    : ['Tap the three dots at the top of your browser.', 'Choose Add to Home screen, then Install.', 'Open Hexed from its new icon once while you’re online. After that it plays anywhere, with no signal.'];
  if (sh && sh.table && net.on) steps.push(`In there, tap Join a friend’s table, type ${esc(net.code)} and tap your seat. Then come back here and say it’s you.`);
  return sheetWrap('On your Home Screen', `<div class="homeward"><img src="icons/icon-192.png" width="76" height="76" alt=""><p>It gets its own icon, fills the screen and ${sh && sh.table ? 'can nudge you when it’s your turn' : 'keeps your saved game safe'}.</p></div><ol class="steps">${steps.map((s, i) => `<li><b class="n">${i + 1}</b><span>${s}</span></li>`).join('')}</ol>${APPLE ? `<p class="dim mid">No Add to Home Screen? Open this page in Safari and try again.</p>${ui.saved && ui.saved.state && ui.saved.state.phase !== 'over' ? '<p class="dim mid">The game you’ve started stays here in the browser. It won’t move across.</p>' : ''}` : ''}`);
}


/* ---------- taps ---------- */
const sheetClosable = () => ui.sheet && ['pend', 'victim'].indexOf(ui.sheet.t) < 0;
const openSheet = sh => { ui.sheet = sh; renderSheet(); renderLift(); };
function shut() { if (ui.sheet && ui.sheet.t === 'join' && net.desk) stopFinding(); ui.sheet = null; render(); }
const redraw = () => { renderSheet(); renderLift(); };
function howtoTo(d) {
  const w = document.querySelector('.howto'); if (!w || !ui.sheet) return;
  const i = Math.max(0, Math.min(HOWTO.length - 1, (ui.sheet.at || 0) + d)); w.children[i].scrollIntoView({ behavior: STILL ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
}
document.addEventListener('scroll', ev => {
  const w = ev.target; if (!w.classList || !w.classList.contains('howto') || !ui.sheet) return;
  const i = Math.round(w.scrollLeft / (w.scrollWidth - w.clientWidth || 1) * (HOWTO.length - 1)); if (i !== (ui.sheet.at || 0)) { ui.sheet.at = i; renderSheet(); }
}, true);
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') {
    if (ui.reveals.length) { ui.kept = ui.reveals.shift(); render(); scheduleBots(); }
    else if (sheetClosable()) shut();
    else if (liftKey === 'over') { ui.overShut = true; render(); }
    else if (ui.pick) { ui.pick = null; render(); }
    return;
  }
  if (ui.sheet && ui.sheet.t === 'howto' && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { howtoTo(ev.key === 'ArrowRight' ? 1 : -1); return; }
  const b = ev.target.closest && ev.target.closest('[role="button"][data-a]');
  if (b && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); act(b, ev); }
});
document.addEventListener('click', ev => {
  if (ui.dragged) { ui.dragged = false; if (ev.target.closest('#board')) { ev.preventDefault(); return; } }
  const box = ev.target.closest('#sheet,#lift'); if ((box && !box.classList.contains('open')) || ev.target.closest('.out')) return;   // it is already on its way out
  const el = ev.target.closest('[data-a]');
  if (ui.sheet && ui.sheet.t === 'place' && !box && !(el && el.classList.contains('seat'))) { shut(); return; }      // beside the table: another seat, or put it away
  if (el && !el.disabled) { act(el, ev); return; }
  if (ev.target.id === 'sheet' && sheetClosable()) { shut(); return; }
  if (shown === 'play' && ev.target.closest('#board')) {
    const n = nearest(ev); if (!n) return;
    if (n.pick !== undefined) choose(n.pick); else openSheet(n.thin !== undefined ? { t: 'thin', n: n.thin } : { t: 'knight', kid: n.witch });
  }
});
function choose(v) { const pk = ui.cur; if (pk) { ui.pick = null; pk.onPick(v); if (!busy && ui.cur === pk) render(); } }
function act(el, ev) {
  if (net.desk && netAct(el, ev)) return;
  const A1 = el.dataset.a, id = el.dataset.id, a = acting(), sh = ui.sheet;
  switch (A1) {
    case 'pick': choose(+id); break;
    case 'pickcancel': ui.pick = null; render(); break;
    case 'pickskip': { const pk = ui.cur; if (pk && pk.skip) pk.skip(); break; }
    case 'close': shut(); break;
    case 'recipes': openSheet({ t: 'recipes', from: sh && ['menu', 'howto'].indexOf(sh.t) >= 0 ? (sh.t === 'menu' ? 'menu' : 'howto') : '' }); break;
    case 'howto': openSheet({ t: 'howto', from: sh && sh.t === 'menu' ? 'menu' : '' }); break;
    case 'hnext': howtoTo(1); break;
    case 'hprev': howtoTo(-1); break;
    case 'cktoggle': ui.ck = el.checked ? 'on' : 'off'; try { localStorage.setItem('hexed-ck', ui.ck); } catch (e) { /* fine */ } render(); break;
    case 'pinfo': openSheet({ t: 'pinfo', i: +id }); break;
    case 'good': openSheet({ t: 'good', k: id }); break;
    case 'menu': openSheet({ t: 'menu' }); break;
    case 'covens': openSheet({ t: 'covens', keep: true }); break;
    case 'begin': case 'again': layTable(); break;
    case 'place': if (!ui.opening) { ui.sheet = { t: 'place', p: +id, keep: true }; render(); } break;
    case 'whoelse': case 'whoback': sh.who = A1 === 'whoelse' ? 1 : 0; renderSheet(); break;
    case 'who': seatWho(sh.p, id); break;
    case 'dress': if (net.on) { const q = seating()[sh.p]; if (q && q.c !== +id) send({ type: 'skill', uid: S.players[q.i].uid, skill: q.k, c: +id }, q.i); } else seatCoven(sh.p - 1, +id); break;
    case 'light': if (net.on) { const q = seating()[sh.p]; if (q) send({ type: 'skill', uid: S.players[q.i].uid, skill: id }, q.i); } else { rivals()[sh.p - 1].k = id; keepTable(); } break;
    case 'beckon': beckon(); break;
    case 'surprise': { const list = rivals(), none = !list.some(Boolean), out = ui.rivals = list.map(q => q && q.p ? q : null); list.forEach((q, i) => { if (none || (q && !q.p)) out[i] = { c: anyOf(spare(out).filter(c => !q || c !== q.c)), k: q ? q.k : anyOf(SKILL)[0] }; }); keepTable(); break; }
    case 'play': { const seats = seating().filter(Boolean), land = sealsUp(seats); startLocal(seats, S); land(); keepSaves(); break; }
    case 'contlocal': { const sv = ui.saved; if (!sv || !sv.state) break; if (net.desk) stopFinding(); if (unsub) { unsub(); unsub = null; } ref = null; local.on = true; ui.game = null; ui.game2 = null; ui.zoom = null; ui.pick = null; ui.sheet = null; S = JSON.parse(JSON.stringify(sv.state)); if (S.phase === 'play') E.returnTarot(S); onState(); break; }
    case 'discard': if (el.dataset.sure) { dropSaved(); ui.last = null; render(); } else { el.dataset.sure = '1'; el.textContent = 'Tap again'; } break;
    case 'getapp': if (Phone.ask) Phone.install(); else openSheet({ t: 'getapp', keep: true }); break;
    case 'refresh': location.reload(); break;
    case 'tell': tellFriend(); break;
    case 'invite': openSheet({ t: 'invite', keep: true }); break;
    case 'copyinv': {
      const t = inviteText(), ta = $('invtext');
      const fallback = () => { try { ta.focus(); ta.select(); toast(document.execCommand('copy') ? 'Invitation copied' : 'Select the message and copy it'); } catch (e) { toast('Select the message and copy it'); } };
      try { navigator.clipboard.writeText(t).then(() => toast('Invitation copied'), fallback); } catch (e) { fallback(); }
      break;
    }
    case 'wf': openSheet({ t: 'wf' }); break;
    case 'sinceclose': ui.sinceShut = id; render(); break;
    case 'zin': zoomBy(1.4); break;
    case 'zout': zoomBy(1 / 1.4); break;
    case 'zreset': zoomTo({ s: 1, x: 0, y: 0 }); break;
    case 'pickseat': ui.pickSeat = +id; render(); break;
    case 'pickcoven': send({ type: 'coven', c: +id }, +el.dataset.q); break;
    case 'addbot': send({ type: 'join', uid: 'bot-' + Math.random().toString(36).slice(2, 8), bot: true }, 0); break;
    case 'open': ui.sheet = null; ui.last = null; openGame(id); renderSheet(); break;
    case 'delgame': if (el.dataset.sure) { db.doc('games/' + id).delete().catch(() => toast('Could not delete')); } else { el.dataset.sure = '1'; el.textContent = 'Tap again'; } break;
    case 'leaveview': if (unsub) unsub(); unsub = null; S = null; ref = null; local.on = false; net.on = false; ui.opening = false; ui.door = null; ui.game = null; ui.sheet = null; ui.pick = null; ui.reveals = []; ui.overShut = false; ui.zoom = null; clearTimeout(botTimer); try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ } render(); break;
    case 'join': send({ type: 'join', uid: me }, 0); break;
    case 'leaveseat': send({ type: 'leave' }, +id); break;
    case 'start': send({ type: 'start' }, mySeats()[0]); break;
    case 'view': ui.view = +id; render(); break;
    case 'roll': send({ type: 'roll' }); break;
    case 'end': send({ type: 'endTurn' }); break;
    case 'build': openSheet({ t: 'build' }); break;
    case 'arts': openSheet({ t: 'arts' }); break;
    case 'trade': ui.sel = {}; openSheet({ t: 'trade', want: {}, to: -1, keep: true }); break;
    case 'banksheet': openSheet({ t: 'bank', keep: true }); break;
    case 'bankof': openSheet({ t: 'bank', give: id, keep: true }); break;
    case 'offerAsk': { const o = { type: 'offer', give: {}, get: sh.want, to: sh.to }; ui.sheet = null; send(o); render(); break; }
    case 'offerSend': { const o = { type: 'offer', give: Object.assign({}, ui.sel), get: sh.want, to: sh.to }; ui.sheet = null; send(o); render(); break; }
    case 'offerTo': sh.to = +id; renderSheet(); break;
    case 'counter': ui.sel = {}; openSheet({ t: 'counter', q: +id, keep: true }); break;
    case 'countersend': { const q = sh.q, w = Object.assign({}, ui.sel); ui.sheet = null; send({ type: 'counterOffer', want: w }, q); render(); break; }
    case 'decline': send({ type: 'declineOffer' }, +id); break;
    case 'acceptcounter': if (S.offer) send({ type: 'acceptCounter', q: +id }, S.offer.from); break;
    case 'accept': send({ type: 'acceptOffer' }, +id); break;
    case 'canceloffer': if (S.offer) send({ type: 'cancelOffer' }, S.offer.from); break;
    case 'tgive': sh.give = sh.give === id ? null : id; if (sh.get === sh.give) sh.get = null; renderSheet(); break;
    case 'tget': sh.get = sh.get === id ? null : id; renderSheet(); break;
    case 'dobank': send({ type: 'bank', give: sh.give, get: sh.get }).then(ok => { if (ok && ui.sheet === sh) { sh.get = null; if (S.players[a].hand[sh.give] < E.rate(S, a, sh.give)) sh.give = null; renderSheet(); } }); break;
    case 'inc': case 'dec': {
      const box = el.dataset.box === 'want' ? sh.want : ui.sel, cur = box[id] || 0; let max = 9;
      const pe = sh.t === 'pend' ? S.pending.find(z => z.id === sh.id) : null;
      if (sh.t === 'pend') max = S.players[pe && pe.kind === 'take' ? pe.from : a].hand[id];
      if (sh.t === 'trade' && box === ui.sel) max = S.players[a].hand[id];
      if (sh.t === 'counter' && !net.on) max = S.players[S.offer.from].hand[id];
      const v = Math.max(0, Math.min(max || 0, cur + (A1 === 'inc' ? 1 : -1))); if (v) box[id] = v; else delete box[id]; redraw(); break;
    }
    case 'dobuild': {
      const w = id;
      if (w === 'raise') { setPick('v', () => raiseKids(a), 'Choose a witch to raise', v => send({ type: 'promote', kid: E.occ(S, v).id })); break; }
      if (w === 'wake') { setPick('v', () => wakeKids(a), 'Choose a witch to wake', v => send({ type: 'activate', kid: E.occ(S, v).id })); break; }
      const f = { road: () => E.roadOptions(S, a), settlement: () => E.settleOptions(S, a), city: () => E.cityOptions(S, a), wall: () => E.wallOptions(S, a), knight: () => E.knightPlaceOptions(S, a) }[w];
      const lab = { road: 'Choose where to lay the path', settlement: 'Choose where to build the cottage', city: 'Choose a cottage to raise into a tower', wall: 'Choose a tower to ward', knight: 'Choose where your maiden stands' }[w];
      setPick(w === 'road' ? 'e' : 'v', f, lab, x => send(w === 'road' ? { type: 'build', what: 'road', e: x } : { type: 'build', what: w, v: x })); break;
    }
    case 'improve': {
      const t = id, l = S.players[a].impr[t] + 1, m = S.metro[t];
      const will = (l === 4 && !m) || (l === 5 && m && m.o !== a && S.players[m.o].impr[t] < 5), cs = E.metroCities(S, a);
      if (will && cs.length > 1) setPick('v', () => E.metroCities(S, a), 'Choose the tower for your ' + TR[t].n + ' Coven Seat', v => send({ type: 'improve', track: t, v }));
      else { if (will) ui.sheet = null; send({ type: 'improve', track: t }); }
      break;
    }
    case 'knight': openSheet({ t: 'knight', kid: id }); break;
    case 'kwake': ui.sheet = null; send({ type: 'activate', kid: sh.kid }); break;
    case 'kraise': ui.sheet = null; send({ type: 'promote', kid: sh.kid }); break;
    case 'kmove': { const kid = sh.kid; setPick('v', () => S.knights[kid] ? E.knightMoves(S, kid) : [], 'Move her, or send her at a weaker rival', v => send({ type: 'knightMove', kid, v })); break; }
    case 'kchase': { const kid = sh.kid; setPick('h', () => G.hexes.map((h, i) => i).filter(i => i !== S.board.robber), 'Chase the Warlock to a land', h => robberThen(h, (hh, vic) => send({ type: 'chase', kid, h: hh, victim: vic }))); break; }
    case 'victim': { if (!sh || !sh.done) break; const d = sh.done; ui.sheet = null; renderSheet(); d(sh.h, +id); break; }
    case 'card': { const vs = viewSeat(); ui.sel = {}; ui.sheet = { t: 'card', idx: +id, seat: vs, c: S.players[vs].prog[+id], prm: {} }; render(); break; }
    case 'putback': shut(); break;
    case 'keep': ui.kept = ui.reveals.shift(); render(); scheduleBots(); break;
    case 'overshut': ui.overShut = true; render(); break;
    case 'cset': { const k = el.dataset.k; let v = id; if (['red', 'yellow', 'target'].indexOf(k) >= 0) v = +id; sh.prm[k] = v; if (k === 'target') { ui.sel = {}; delete sh.prm.take; } renderLift(); break; }
    case 'cres': sh.prm.res = id; renderLift(); break;
    case 'choff': { sh.prm.offers = sh.prm.offers || {}; if (id === 'none') delete sh.prm.offers[el.dataset.q]; else sh.prm.offers[el.dataset.q] = id; renderLift(); break; }
    case 'playgo': {
      const c = S.players[viewSeat()].prog[sh.idx], prm = sh.prm;
      ui.sheet = null;
      if (boardCard(c, a) !== null) break;
      const x = { type: 'play', card: c };
      if (c === 'alchemist') { x.red = prm.red; x.yellow = prm.yellow; }
      if (['merchantFleet', 'resourceMonopoly', 'tradeMonopoly'].indexOf(c) >= 0) x.res = prm.res;
      if (c === 'commercialHarbor') x.offers = prm.offers || {};
      if (c === 'deserter') x.target = prm.target;
      if (c === 'masterMerchant' || c === 'spy') { x.target = prm.target; x.look = true; }                // the choosing comes once you've seen them
      ui.liftOut = 'play'; send(x).then(ok => { if (!ok) render(); }); break;
    }
    case 'pendcards': { const e = S.pending.find(z => z.id === sh.id), cards = Object.assign({}, ui.sel); ui.sheet = null; renderSheet(); send({ type: 'resolve', id: e.id, cards }); break; }
    case 'pdpick': sh.pick = +id; renderSheet(); break;
    case 'pendcard': { const pe = S.pending.find(z => z.id === sh.id), c = S.players[pe && pe.kind === 'takeCard' ? pe.from : a].prog[sh.pick], pid = sh.id; ui.sheet = null; renderSheet(); send({ type: 'resolve', id: pid, card: c }); break; }
    case 'pendres': { const pid = sh.id; ui.sheet = null; renderSheet(); send({ type: 'resolve', id: pid, res: id }); break; }
    case 'pendcom': { const pid = sh.id; ui.sheet = null; renderSheet(); send({ type: 'resolve', id: pid, com: id }); break; }
    case 'pendtrack': { const pid = sh.id; ui.sheet = null; renderSheet(); send({ type: 'resolve', id: pid, track: id }); break; }
  }
}

/* ---------- lighting the candles ---------- */
$('gdefs').innerHTML = `<defs><radialGradient id="ground"><stop offset="0" stop-color="#241d17"/><stop offset=".5" stop-color="#16120f"/><stop offset="1" stop-color="#0f0d0b" stop-opacity="0"/></radialGradient>${A.defs()}</defs>`;
buildScene(); skyInit(); loadSaved(); try { ui.ck = localStorage.getItem('hexed-ck') || 'off'; } catch (e) { ui.ck = 'off'; }
(async () => {
  const f = document.fonts, wait = ms => new Promise(r => setTimeout(r, ms));
  try { await Promise.race([Promise.all(['16px Fell', 'italic 16px Fell', '16px "Fell SC"', '700 16px Numerals', '500 16px Text', '700 16px Text'].map(x => f.load(x, 'Hexed 13'))), wait(2500)]); } catch (e) { /* the page's own fonts will do */ }
  render();
  if (APP) { Phone.start(); if (net.desk) deskStart(); return; }                                     // no table to share yet: everything happens on this phone
  try { db = await claude.use('db'); } catch (e) { db = null; }
  try { user = await claude.use('user'); } catch (e) { user = null; }
  if (user) { try { me = (await user.id()) || 'local'; } catch (e) { me = 'local'; } }
  if (!db || me === 'local') { db = null; if (!S) render(); return; }
  Promise.resolve().then(() => db.doc('data/users/' + me + '/solo').get()).then(snap => {
    const r = snap && snap.exists ? snap.data() : null;
    if (r && r.state && Array.isArray(r.state.players) && (!ui.saved || (r.savedAt || 0) > (ui.saved.savedAt || 0))) { ui.saved = r; if (!S) render(); }
  }).catch(() => { /* the device copy is enough */ });
  listUnsub = db.collection('games').orderBy('created', 'desc').limit(25).onSnapshot(snap => {
    games = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
    if (!S) render();
  }, () => { /* the list is optional */ });
  const h = (location.hash || '').slice(1);
  if (/^g[a-z0-9]+$/.test(h)) openGame(h.slice(1)); else if (!S) render();
})();
}
