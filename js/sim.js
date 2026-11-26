'use strict';
// ═════════════════════════════════════════════
//  SIMULATION : clients, économie, équipe, temps
// ═════════════════════════════════════════════
const LOT_W = 132, ENTRY_W = 92, FH = 50, MARGIN = 30;
const WORLD_H = 470, GROUND_Y = WORLD_H - 64;

// ─── Multiplicateur de soirée (2차, 3차…) ───
// stop = numéro de l'étape du client : 1 = premier commerce visité, 2 = deuxième (2차), etc.
// Renvoie le multiplicateur appliqué au paiement de cette étape.
// TODO(human): choisis la courbe de récompense des soirées enchaînées.
//   La version actuelle (linéaire : 1 ; 1,35 ; 1,70 ; 2,05…) est provisoire, le jeu marche avec.
function chainMult(stop) {
  return 1 + 0.35 * (stop - 1);
}

const LOAN_OFFERS = [
  { m: 1, rate: .02, fr: 'Petit prêt', e: '🪙' },
  { m: 3, rate: .03, fr: 'Prêt moyen', e: '💵' },
  { m: 8, rate: .05, fr: 'Gros prêt', e: '💰' },
];

const Sim = {
  cust: [], occ: {}, eff: {}, kind: {}, acc: {}, nid: 1, lastH: -1, floaters: [],
  lotX: [], worldW: 0, earnEma: 0, tickEarn: 0, over: false,

  // ───────── Mise en place ─────────
  init() { this.layout(); this.reset(); },
  layout() {
    let x = MARGIN;
    this.lotX = S.lots.map(l => { const lx = x; x += l.kind === 'bld' ? LOT_W : ENTRY_W; return lx; });
    this.worldW = x + MARGIN;
  },
  reset() {
    this.cust = []; this.occ = {}; this.acc = {}; this.floaters = []; this.over = false;
    this.lastH = Math.floor(S.hour);
    this.recalcEff();
  },
  lotW(li) { return S.lots[li].kind === 'bld' ? LOT_W : ENTRY_W; },
  doorX(li) { return this.lotX[li] + this.lotW(li) / 2; },
  floorY(f) { return GROUND_Y - (f + 1) * FH; },

  // ───────── Accès pratiques ─────────
  dist() { return DISTRICTS[S.districtId]; },
  level() { return statusLevel(S.lifetime); },
  has(f) { return this.level() >= FEAT[f]; },
  slot(k) { const l = S.lots[Math.floor(k / 10)]; return l && l.slots ? l.slots[k % 10] : null; },
  each(cb) { S.lots.forEach((l, li) => { if (l.kind === 'bld') l.slots.forEach((s, f) => { if (s) cb(s, li, f, li * 10 + f); }); }); },
  bizCount() { let n = 0; this.each(() => n++); return n; },
  maxBizLevel() { let m = 0; this.each(s => m = Math.max(m, s.lvl)); return m; },
  maxSat() { let m = 0; this.each(s => m = Math.max(m, s.sat)); return m; },
  anyMaxUps() { let r = false; this.each(s => { if (s.up.every(u => u >= 5)) r = true; }); return r; },
  anyFullBuilding() { return S.lots.some(l => l.kind === 'bld' && l.unlocked && l.slots.every(s => s)); },
  sumLevels() { let n = 0; this.each(s => n += s.lvl); return n; },
  groupSize() { return 1 + Math.floor(Math.sqrt(this.sumLevels() / 6)); },
  unlockedTypes() { const L = this.level(); return BIZ_LIST.filter(b => b.L <= L).map(b => b.id); },
  globalMult() { return (1 + 0.03 * (this.level() - 1)) * (1 + 0.1 * S.rep) * (1 + 0.01 * Object.keys(S.ach).length); },
  lvlMult(l) { return Math.pow(ECO.lvlPrice, l - 1); },
  cap(s) { const d = BIZ[s.t]; return Math.round(d.cap * (1 + 0.1 * Math.min(s.lvl - 1, 30))) + s.up[1] * Math.max(1, Math.round(d.cap / 5)); },
  maxStaff() { return 2 * this.level(); },

  // ───────── Calendrier ─────────
  month() { return (2 + Math.floor(S.day / 3)) % 12; },
  weekday() { return S.day % 7; },
  isHoesik() { return this.has('calendar') && this.weekday() === 4 && S.hour >= 18; },
  season() { return this.has('seasons') ? SEASONS[this.month()] : null; },

  // ───────── Coûts ─────────
  buildCost(t) { return BIZ[t].cost * this.dist().cost; },
  levelCost(s) { return BIZ[s.t].cost * this.dist().cost * 0.6 * Math.pow(ECO.lvlCost, s.lvl - 1); },
  upCost(s, i) { return BIZ[s.t].cost * this.dist().cost * 0.5 * Math.pow(2.2, s.up[i]); },
  prox(li) {
    const a = S.lots[li - 1], b = S.lots[li + 1];
    return ((a && a.kind === 'entry' && !a.locked) || (b && b.kind === 'entry' && !b.locked)) ? 1.3 : 1;
  },
  rentOf(li, f, t) { return BIZ[t].cost * this.dist().cost * 0.08 * (f === 0 ? 1.5 : 1) * this.prox(li); },
  bldRent(li) { const l = S.lots[li]; let r = 0; if (l.owned) return 0; l.slots.forEach((s, f) => { if (s) r += this.rentOf(li, f, s.t); }); return r; },
  totalRent() { let r = 0; S.lots.forEach((l, li) => { if (l.kind === 'bld') r += this.bldRent(li); }); return r; },
  totalWages() { return S.staff.reduce((a, st) => a + st.wage, 0); },
  totalInterest() { return S.loans.reduce((a, L) => a + L.amt * L.rate, 0); },
  tierCost(L) { return ECO.cost0 * Math.pow(ECO.costG, L - 1) * this.dist().cost; },
  unlockBldCost() { const n = S.lots.filter(l => l.kind === 'bld' && l.unlocked).length; return this.tierCost(FEAT.expand) * 2 * Math.pow(2.5, Math.max(0, n - 3)); },
  unlockEntryCost() { const n = S.lots.filter(l => l.kind === 'entry' && l.wasLocked && !l.locked).length; return this.tierCost(FEAT.entries) * 3 * Math.pow(3, n); },
  buyBldCost(li) { const l = S.lots[li]; return Math.max(l.floors * this.tierCost(FEAT.buyBld) * 2 * Math.pow(2.5, S.bldBought), this.bldRent(li) * 40); },
  streetCost(u) { return u.base * this.dist().cost * Math.pow(u.mult, S.street[u.id] || 0); },
  rerollCost() { return Math.round(this.tierCost(this.level()) * 0.15); },
  storyCost(s) { return Math.round(this.buildCost(s.t) * 0.05); },
  convertCost(t) { return this.buildCost(t) * 0.5; },
  rivalCost() { return S.rival ? this.buildCost(S.rival.t) * 2 : 0; },

  // ───────── Voisinage & synergies ─────────
  neighbors(li, f) {
    const r = [], l = S.lots[li];
    if (f > 0) r.push([li, f - 1]);
    if (f < l.floors - 1) r.push([li, f + 1]);
    for (const d of [-1, 1]) { const n = S.lots[li + d]; if (n && n.kind === 'bld' && n.unlocked && f < n.floors) r.push([li + d, f]); }
    return r;
  },
  synergyAt(li, f, t) {
    let tot = 0; const list = [];
    for (const [nl, nf] of this.neighbors(li, f)) {
      const s = S.lots[nl].slots[nf];
      if (!s) continue;
      const b = synergyBetween(t, s.t);
      if (b > 0) { tot += b; list.push({ li: nl, f: nf, t: s.t, b }); }
    }
    return { tot, list };
  },
  synergyPairs() {
    let n = 0;
    this.each((s, li, f, k) => { for (const [nl, nf] of this.neighbors(li, f)) { const o = S.lots[nl].slots[nf]; if (o && nl * 10 + nf > k && synergyBetween(s.t, o.t) > 0) n++; } });
    return n;
  },

  // ───────── Attractivité & efficacité ─────────
  rivalHit(t) { if (!S.rival) return false; const p = BIZ[t].combo || [t]; return p.includes(S.rival.t); },
  seasonTagMult(def) { const se = this.season(); if (!se || !se.tags) return 1; let m = 1; for (const tg of def.tags) if (se.tags[tg]) m *= se.tags[tg]; return m; },
  attraction(s) {
    const def = BIZ[s.t];
    let a = 0.5 + 0.2 * s.sat;
    a *= (S.hype[s.t] || 1);
    a *= 1 + s.buzz / 100;
    a *= 1 + Math.log10(1 + s.fol) / 10;
    a *= 1 + 0.08 * (S.street.neon || 0);
    a *= 1 + 0.05 * s.up[2];
    if (this.rivalHit(s.t)) a *= 1 - 0.35 * (1 - 0.2 * (S.street.cctv || 0));
    a *= this.seasonTagMult(def);
    return a;
  },
  need(s) { return 1 + Math.floor((s.lvl - 1) / 3); },
  fatFactor(st) { return st.fat > 60 ? 1 - (st.fat - 60) / 80 : 1; },
  staffPower(st, def, h, s) {
    let p = st.skill / 3;
    const tr = TRAITS[st.trait];
    if (tr.power) p *= tr.power;
    if (tr.tag && def.tags.includes(tr.tag)) p *= 1.3;
    if (st.trait === 'night' && (h >= 22 || h < 6)) p *= 1.3;
    if (s && !s.auto && this.has('auto')) p *= 1.1;
    return p * this.fatFactor(st);
  },
  effAt(s, k, h) {
    const def = BIZ[s.t];
    let p = 0, kind = false;
    for (const st of S.staff) {
      if (st.role !== 'shift' || st.at !== k || st.out > 0 || !inShift(st.shift, h)) continue;
      p += this.staffPower(st, def, h, s);
      if (st.trait === 'kind') kind = true;
    }
    const need = this.need(s);
    const eff = 0.4 + 0.6 * Math.min(1, p / need) + Math.min(0.2, 0.1 * Math.max(0, p - need));
    return { eff, kind, power: p, need };
  },
  recalcEff() {
    const h = Math.floor(S.hour);
    this.eff = {}; this.kind = {};
    this.each((s, li, f, k) => { const r = this.effAt(s, k, h); this.eff[k] = r.eff; this.kind[k] = r.kind; });
  },
  flyerMult() {
    let m = 1; const h = Math.floor(S.hour);
    for (const st of S.staff) if (st.role === 'flyers' && st.out <= 0 && inShift(st.shift, h)) m += 0.15 * st.skill / 3 * (st.trait === 'loud' ? 2 : 1) * this.fatFactor(st);
    return m;
  },

  // ───────── Boucle principale ─────────
  update(dt) {
    if (!S || this.over) return;
    S.hour += dt / HOUR_SEC;
    if (S.hour >= 24) { S.hour -= 24; this.midnight(); if (this.over) return; }
    const hi = Math.floor(S.hour);
    if (hi !== this.lastH) { this.lastH = hi; this.onHour(hi); }
    for (const t in S.hypeTarget) {
      const cur = S.hype[t] || 1;
      S.hype[t] = cur + (S.hypeTarget[t] - cur) * Math.min(1, dt * 0.08);
    }
    this.spawnStep(dt);
    this.moveStep(dt);
    for (const fl of this.floaters) fl.t += dt;
    this.floaters = this.floaters.filter(fl => fl.t < 1.6);
  },

  // ───────── Clients ─────────
  typeMult(t) {
    let m = 1;
    const se = this.season();
    if (se && se.cust[t]) m *= se.cust[t];
    if (this.has('calendar') && this.weekday() >= 5) { if (t === 'office') m *= 0.5; else if (t !== 'ajumma') m *= 1.3; }
    if (this.isHoesik() && t === 'office') m *= 3;
    if (t === 'student' || t === 'gamer') m *= 1 + 0.12 * (S.street.wifi || 0);
    return m;
  },
  typeWeights(E, h) {
    const w = {};
    for (const t in E.mix) w[t] = E.mix[t] * U.peakWeight(CUSTOMERS[t].peaks, h) * this.typeMult(t);
    return w;
  },
  spawnStep(dt) {
    const d = this.dist(), h = S.hour, se = this.season();
    let g = 0.34 * d.spawn * (1 + 0.12 * this.bizCount()) * (1 + 0.05 * (S.street.led || 0));
    if (h >= 20 || h < 6) g *= 1 + 0.15 * (S.street.lights || 0);
    if (se && se.spawn) g *= se.spawn;
    g *= this.flyerMult();
    S.lots.forEach((l, li) => {
      if (l.kind !== 'entry' || l.locked) return;
      const E = ENTRIES[l.type];
      const w = this.typeWeights(E, h);
      let sum = 0; for (const k in w) sum += w[k];
      this.acc[li] = (this.acc[li] || 0) + g * E.rate * sum * dt;
      let guard = 0;
      while (this.acc[li] >= 1 && guard++ < 10) { this.acc[li] -= 1; const t = U.wpick(w); if (t) this.spawn(li, t, false); }
    });
  },
  spawn(li, type, forced) {
    if (this.cust.length >= MAX_CUSTOMERS) return null;
    let maxStops = CUSTOMERS[type].stops;
    if (this.isHoesik() && type === 'office') maxStops++;
    if (Math.random() < 0.25 * (S.street.bike || 0)) maxStops++;
    const c = {
      id: this.nid++, type, x: this.doorX(li) + U.rand(-10, 10), lane: U.randi(0, 3), st: 'walk',
      stops: 0, maxStops, vis: [], grp: this.groupSize(), target: null, tx: 0, timer: 0,
      sp: U.rand(38, 52) * (1 + 0.1 * (S.street.crossing || 0)), ix: Math.random(), iy: Math.random(),
    };
    const k = this.choose(c, forced);
    if (k == null && !forced && Math.random() > 0.25) return null; // moins de simples passants
    this.cust.push(c);
    if (k != null) this.go(c, k); else this.leave(c, true);
    return c;
  },
  choose(c, forced) {
    const h = S.hour;
    const opts = {}; let tot = 0, any = false;
    this.each((s, li, f, k) => {
      if (c.vis.includes(k)) return;
      const def = BIZ[s.t];
      if (!U.inOpen(def.open, h)) return;
      if ((this.occ[k] || 0) >= this.cap(s)) return;
      const like = def.likes[c.type] || 0.05;
      const dx = Math.abs(this.doorX(li) - c.x);
      const w = like * (0.25 + 0.75 * U.peakWeight(def.peaks, h)) * this.attraction(s) / (1 + dx / 700);
      if (w > 0) { opts[k] = w; tot += w; any = true; }
    });
    if (!any) return null;
    const thr = c.stops === 0 ? 0.6 : Math.max(0.5, 1.1 - 0.05 * (S.street.crossing || 0));
    if (!forced && Math.random() > tot / (tot + thr)) return null;
    return +U.wpick(opts);
  },
  go(c, k) { c.target = k; c.tx = this.doorX(Math.floor(k / 10)) + U.rand(-10, 10); c.st = 'walk'; },
  leave(c, passer) {
    c.target = null; c.st = 'walk';
    const exits = [-20, this.worldW + 20];
    if (!passer) S.lots.forEach((l, li) => { if (l.kind === 'entry' && !l.locked) exits.push(this.doorX(li)); });
    if (passer) c.tx = c.x < this.worldW / 2 ? this.worldW + 20 : -20;
    else c.tx = U.pick(exits);
  },
  moveStep(dt) {
    for (let i = this.cust.length - 1; i >= 0; i--) {
      const c = this.cust[i];
      if (c.st === 'walk') {
        const dx = c.tx - c.x, step = c.sp * dt;
        if (Math.abs(dx) <= step) { c.x = c.tx; this.arrive(c); }
        else c.x += Math.sign(dx) * step;
      } else if (c.st === 'in') {
        c.timer -= dt;
        if (c.timer <= 0) this.finish(c);
      }
      if (c.dead) this.cust.splice(i, 1);
    }
  },
  arrive(c) {
    if (c.target == null) { c.dead = true; return; }
    const k = c.target, s = this.slot(k);
    c.vis.push(k);
    if (!s) { const n = this.choose(c, false); if (n != null) this.go(c, n); else this.leave(c); return; }
    const def = BIZ[s.t];
    const full = (this.occ[k] || 0) >= this.cap(s);
    if (!U.inOpen(def.open, S.hour) || full) {
      if (full) { s.sat = Math.max(0, s.sat - 0.02); UI.hint('full'); }
      const n = this.choose(c, false);
      if (n != null) this.go(c, n); else this.leave(c);
      return;
    }
    this.occ[k] = (this.occ[k] || 0) + 1;
    c.st = 'in';
    c.timer = def.stay * HOUR_SEC * U.rand(.7, 1.3) * (1.15 - 0.15 * (this.eff[k] || 0.4));
  },
  finish(c) {
    const k = c.target;
    this.occ[k] = Math.max(0, (this.occ[k] || 0) - 1);
    c.stops++;
    const s = this.slot(k);
    if (s) this.pay(c, s, k);
    c.x = this.doorX(Math.floor(k / 10)) + U.rand(-6, 6);
    const n = c.stops < c.maxStops ? this.choose(c, false) : null;
    if (n != null) this.go(c, n); else this.leave(c);
  },
  pay(c, s, k) {
    const li = Math.floor(k / 10), f = k % 10, def = BIZ[s.t], eff = this.eff[k] || 0.4;
    const syn = this.synergyAt(li, f, s.t).tot;
    const v = def.price * this.lvlMult(s.lvl) * (1 + 0.2 * s.up[0]) * (1 + syn) * chainMult(c.stops)
      * (0.8 + 0.08 * s.sat) * (0.5 + 0.5 * eff) * CUSTOMERS[c.type].spend * this.dist().spend
      * c.grp * this.globalMult() * (S.lots[li].owned ? 1.05 : 1);
    this.earn(v, s, li, f, c.stops);
    // satisfaction de la visite
    let score = 3 + 0.3 * s.up[2] + 0.15 * (S.street.benches || 0) + (eff - 0.7) * 2.5 + (this.kind[k] ? 0.4 : 0) + 0.05 * s.lvl;
    if ((this.occ[k] || 0) >= this.cap(s) - 1) score -= 0.4;
    s.sat = s.sat * 0.96 + U.clamp(score, 0, 5) * 0.04;
    S.today.visits[c.type] = (S.today.visits[c.type] || 0) + c.grp;
    if (c.stops > S.life.maxChain) S.life.maxChain = c.stops;
  },
  earn(v, s, li, f, stops) {
    S.money += v; S.lifetime += v; S.runEarnings += v;
    s.todayRev += v; s.totalRev += v;
    S.today.rev += v; S.today.revHour[Math.floor(S.hour)] += v;
    this.tickEarn += v;
    const now = performance.now();
    if (S.ui.showGains && this.floaters.length < 25) this.floaters.push({ x: this.doorX(li), y: this.floorY(f) + 10, txt: '+' + fmt(v), t: 0, col: stops >= 2 ? '#ffd23f' : '#7CFFB2' });
    else if (!S.ui.showGains && stops >= 2 && this.has('chain') && now - (this.lastChainFx || 0) > 2500) {
      this.lastChainFx = now;
      this.floaters.push({ x: this.doorX(li), y: this.floorY(f) + 10, txt: stops + '차 !', t: 0, col: '#ffd23f' });
    }
  },

  // ───────── Chaque heure ─────────
  onHour(h) {
    for (const st of S.staff) {
      if (st.out > 0) continue;
      let rate = 0, working = false;
      if (st.role === 'shift' && inShift(st.shift, h)) {
        working = true;
        const s = this.slot(st.at);
        const r = s ? (this.occ[st.at] || 0) / this.cap(s) : 0;
        rate = 9 * (0.6 + 0.6 * r);
      } else if (st.role === 'flyers' && inShift(st.shift, h)) {
        working = true; rate = 8;
      } else if (st.role === 'sns' && h >= 10 && h < 22) {
        working = true; rate = 4;
        const s = this.slot(st.at);
        if (s) s.buzz = Math.min(100, s.buzz + st.skill * 0.8 *(st.trait === 'insta' ? 2 : 1) * (1 + 0.15 * (S.street.led || 0)) * this.fatFactor(st));
      }
      if (st.trait === 'tough') rate *= 0.5;
      if (!this.has('fatigue')) { st.fat = 0; continue; }
      st.fat = U.clamp(working ? st.fat + rate : st.fat - 6, 0, 100);
      if (st.fat >= 100) {
        st.out = 2; S.life.burnouts++;
        addNews(`😵 ${st.name} fait un burnout ! Absent·e jusqu’à la fin de demain.`);
        UI.hint('burnout');
      }
    }
    if (h === 18 && this.isHoesik()) {
      S.life.hoesiks++;
      addNews('🍶 Vendredi soir : c’est le 회식 ! Les salariés envahissent les rues (×3).');
    }
    this.recalcEff();
  },

  // ───────── Chaque nuit (minuit) ─────────
  midnight() {
    const rent = this.totalRent(), wages = this.totalWages(), interest = this.totalInterest();
    const debtBefore = S.sachae.debt;
    if (debtBefore > 0) S.sachae.debt *= 1.1;
    const total = rent + wages + interest;
    S.money -= total;
    S.today.cost += total;
    const summary = { day: S.day, rev: S.today.rev, cost: S.today.cost };

    // Usuriers : une dette non remboursée depuis la veille = un avertissement de plus
    if (debtBefore > 0) {
      S.sachae.strikes++;
      if (S.sachae.strikes >= 3) { this.over = true; UI.gameOver(); return; }
      UI.sachaeStrike(S.sachae.strikes);
    }
    if (S.money < 0) {
      const first = S.sachae.debt <= 0;
      S.sachae.debt += -S.money * 1.2;
      S.money = 0;
      if (first) { S.sachae.strikes = 0; UI.sachaeStrike(0); }
    }

    S.history.push(summary);
    if (S.history.length > 30) S.history.shift();
    S.life.daysPlayed++;
    const gBefore = this.groupSize();
    this.each(s => {
      s.fol += Math.round(s.buzz * s.buzz * 0.3 * (1 + 0.15 * (S.street.led || 0)));
      s.buzz *= 0.75;
      s.todayRev = 0;
      S.life.maxFol = Math.max(S.life.maxFol, s.fol);
    });
    for (const st of S.staff) if (st.out > 0) { st.out--; if (st.out === 0) st.fat = 30; }
    this.trendsDaily();
    this.rivalDaily();
    if (this.has('staff')) S.candidates = [this.genCandidate(), this.genCandidate(), this.genCandidate()];
    S.today = newToday();
    S.day++;
    this.autoPlan();
    if (S.day % 3 === 0 && this.has('seasons')) {
      const se = SEASONS[this.month()];
      addNews(`${se.e} Nouveau mois : ${MONTHS[this.month()]} — ${se.kr} (${se.fr}) : ${se.desc}.`);
      UI.hint('season');
    }
    if (Math.random() < 0.6) addNews('📰 ' + U.pick(NEWS_FLAVOR));
    if (this.groupSize() !== gBefore) addNews(`👨‍👩‍👧 Ta rue devient populaire : chaque point représente maintenant ${this.groupSize()} clients !`);
    UI.toast(`🌙 Fin du jour ${summary.day + 1} : +${won(summary.rev)} gagnés · −${won(total)} de charges`);
    this.recalcEff();
  },

  trendsDaily() {
    if (!this.has('trends')) return;
    const types = this.unlockedTypes();
    for (const t of types) {
      if (S.hypeTarget[t] == null) S.hypeTarget[t] = 1;
      if (S.hype[t] == null) S.hype[t] = 1;
    }
    if (S.viral) {
      S.viral.days--;
      if (S.viral.days <= 0) {
        const t = S.viral.t;
        if (S.viral.stage === 'hot') {
          S.hypeTarget[t] = 0.55; S.viral = { t, stage: 'crash', days: 2 };
          addNews(`📉 La mode des ${BIZ[t].kr} (${BIZ[t].fr}) est passée… la hype s’effondre.`);
        } else { S.hypeTarget[t] = 1; S.viral = null; }
      }
    }
    if (S.rumor) {
      const t = S.rumor.t;
      if (S.rumor.real && !S.viral) {
        S.hypeTarget[t] = 2.2; S.viral = { t, stage: 'hot', days: 2 };
        addNews(`🔥 VIRAL : tout le monde ne parle que des ${BIZ[t].kr} (${BIZ[t].fr}) ! Hype ×2,2.`);
        UI.hint('viral');
      } else addNews(`🤷 Finalement, la rumeur sur les ${BIZ[t].kr} était fausse.`);
      S.rumor = null;
    } else if (!S.viral && Math.random() < 0.4) {
      const t = U.pick(types);
      S.rumor = { t, real: Math.random() < 0.8 };
      addNews(`👀 Rumeur sur les réseaux : les ${BIZ[t].kr} (${BIZ[t].fr}) vont faire le buzz demain ! (fiable à 80 %)`);
    }
    for (const t of types) {
      if (S.viral && S.viral.t === t) continue;
      S.hypeTarget[t] = U.clamp(1 + (S.hypeTarget[t] - 1) * 0.7 + U.rand(-0.15, 0.15), 0.7, 1.35);
      const hist = S.hypeHist[t] || (S.hypeHist[t] = []);
      hist.push(+(S.hype[t] || 1).toFixed(2));
      if (hist.length > 14) hist.shift();
    }
  },

  rivalDaily() {
    if (!this.has('rivals')) return;
    if (S.rival) {
      S.rival.days--;
      if (S.rival.days <= 0) { addNews(`🏳️ La franchise rivale « ${S.rival.name} » a fermé ses portes.`); S.rival = null; }
      return;
    }
    if (this.bizCount() >= 3 && Math.random() < 0.12) {
      const owned = []; this.each(s => { for (const p of (BIZ[s.t].combo || [s.t])) owned.push(p); });
      const t = U.pick(owned);
      const name = U.pick(['MegaStar', 'Golden Chain', 'Nº1 Group', 'K-Franchise', 'Blue Dragon', 'Seoul Express']) + ' ' + BIZ[t].kr;
      S.rival = { t, days: 4, name };
      addNews(`⚔️ Une franchise rivale « ${name} » s’installe dans le quartier ! Tes ${BIZ[t].kr} perdent des clients.`);
      UI.hint('rival');
    }
  },

  // ───────── Équipe ─────────
  genCandidate() {
    const skill = +U.wpick({ 1: .25, 2: .35, 3: .25, 4: .11, 5: .04 });
    const trait = U.pick(Object.keys(TRAITS));
    const [fk, fr] = U.pick(FAMILY), [gk, gr] = U.pick(GIVEN);
    const wage = Math.round(ECO.cost0 * Math.pow(ECO.costG, this.level() - 1) * 0.03 * Math.pow(skill, 1.3) * Math.sqrt(this.dist().cost) * (trait === 'lazy' ? .6 : 1) / 100) * 100;
    return { name: `${fr} ${gr}`, kr: fk + gk, e: U.pick(AVATARS), skill, trait, wage };
  },
  autoPlan() {
    this.each((s, li, f, k) => {
      if (!s.auto) return;
      const def = BIZ[s.t];
      const team = S.staff.filter(st => st.role === 'shift' && st.at === k);
      const dem = {};
      for (const sh of ['M', 'S', 'N']) {
        let d = 0;
        for (let h = 0; h < 24; h++) if (inShift(sh, h) && U.inOpen(def.open, h)) d += U.peakWeight(def.peaks, h) + 0.1;
        dem[sh] = d;
      }
      const count = { M: 0, S: 0, N: 0 };
      team.sort((a, b) => b.skill - a.skill).forEach(st => {
        let best = 'S', bv = -1;
        for (const sh of ['M', 'S', 'N']) { const v = dem[sh] / (1 + count[sh]); if (v > bv) { bv = v; best = sh; } }
        st.shift = best; count[best]++;
      });
    });
  },

  // ═════════ ACTIONS DU JOUEUR ═════════
  pay$(c) { if (S.money < c) { UI.toast('💸 Pas assez d’argent'); return false; } S.money -= c; return true; },

  flyer() {
    S.life.flyerClicks++;
    const ents = [];
    S.lots.forEach((l, li) => { if (l.kind === 'entry' && !l.locked) ents.push(li); });
    const li = U.pick(ents), E = ENTRIES[S.lots[li].type];
    let w = this.typeWeights(E, S.hour);
    if (!U.wpick(w)) w = E.mix;
    this.spawn(li, U.wpick(w), true);
    if (this.floaters.length < 6) this.floaters.push({ x: this.doorX(li), y: GROUND_Y - 10, txt: '📣', t: 0, col: '#fff' });
  },
  build(li, f, t) {
    const l = S.lots[li];
    if (!l || l.kind !== 'bld' || !l.unlocked || l.slots[f]) return false;
    if (!this.pay$(this.buildCost(t))) return false;
    l.slots[f] = newSlot(t);
    S.life.built[t] = true;
    this.recalcEff();
    UI.toast(`${BIZ[t].e} ${BIZ[t].kr} ouvert !`);
    return true;
  },
  levelUp(k) {
    const s = this.slot(k);
    if (!s || s.lvl >= MAX_LVL) return;
    const g = this.groupSize();
    if (!this.pay$(this.levelCost(s))) return;
    s.lvl++;
    this.recalcEff();
    if (this.groupSize() !== g) addNews(`👨‍👩‍👧 Ta rue devient populaire : chaque point représente maintenant ${this.groupSize()} clients !`);
  },
  upgrade(k, i) {
    const s = this.slot(k);
    if (!s || s.up[i] >= 5) return;
    if (!this.pay$(this.upCost(s, i))) return;
    s.up[i]++;
  },
  kickOut(k) {
    for (const c of this.cust) if (c.target === k && c.st === 'in') { c.st = 'walk'; this.leave(c); }
    this.occ[k] = 0;
  },
  unassignAt(k, newK) {
    for (const st of S.staff) if (st.at === k) { if (newK != null) st.at = newK; else { st.role = null; st.at = null; } }
  },
  sell(k) {
    const s = this.slot(k); if (!s) return;
    S.money += this.buildCost(s.t) * 0.3;
    this.kickOut(k); this.unassignAt(k, null);
    S.lots[Math.floor(k / 10)].slots[k % 10] = null;
    this.recalcEff();
    UI.toast('🔑 Local libéré');
  },
  convert(k, t) {
    const s = this.slot(k); if (!s || s.t === t) return;
    if (!this.pay$(this.convertCost(t))) return;
    this.kickOut(k);
    s.t = t; s.lvl = Math.max(1, s.lvl - 3); s.up = [0, 0, 0]; s.buzz *= 0.5;
    S.life.built[t] = true; S.life.converted++;
    this.recalcEff();
    UI.toast(`🔄 Reconverti en ${BIZ[t].e} ${BIZ[t].kr}`);
  },
  fusionOption(li, f) {
    const l = S.lots[li], s = l.slots[f];
    if (!s || BIZ[s.t].combo) return null;
    for (const fo of [f + 1, f - 1]) {
      const o = l.slots[fo];
      if (!o) continue;
      const combo = COMBOS.find(c => (c.combo[0] === s.t && c.combo[1] === o.t) || (c.combo[1] === s.t && c.combo[0] === o.t));
      if (combo) return { combo, fo, ready: s.lvl >= 5 && o.lvl >= 5, cost: combo.cost * this.dist().cost * 0.5 };
    }
    return null;
  },
  fuse(li, f) {
    const opt = this.fusionOption(li, f);
    if (!opt || !opt.ready || !this.has('fusion')) return;
    if (!this.pay$(opt.cost)) return;
    const l = S.lots[li], a = l.slots[f], b = l.slots[opt.fo];
    const lo = Math.min(f, opt.fo), hi = Math.max(f, opt.fo);
    const ns = newSlot(opt.combo.id);
    ns.lvl = Math.min(a.lvl, b.lvl); ns.sat = (a.sat + b.sat) / 2; ns.fol = a.fol + b.fol; ns.buzz = Math.max(a.buzz, b.buzz);
    this.kickOut(li * 10 + f); this.kickOut(li * 10 + opt.fo);
    l.slots[lo] = ns; l.slots[hi] = null;
    this.unassignAt(li * 10 + hi, li * 10 + lo);
    S.life.fused++; S.life.built[opt.combo.id] = true;
    this.recalcEff();
    addNews(`🧬 Fusion réussie : naissance d’un ${opt.combo.kr} (${opt.combo.fr}) !`);
  },
  unlockBuilding(li) {
    const l = S.lots[li];
    if (!l || l.kind !== 'bld' || l.unlocked || !this.has('expand')) return;
    if (!this.pay$(this.unlockBldCost())) return;
    l.unlocked = true;
    UI.toast('🏗️ Nouvel immeuble disponible !');
  },
  unlockEntry(li) {
    const l = S.lots[li];
    if (!l || l.kind !== 'entry' || !l.locked || !this.has('entries')) return;
    if (!this.pay$(this.unlockEntryCost())) return;
    l.locked = false;
    addNews(`${ENTRIES[l.type].e} Nouvelle entrée ouverte : ${ENTRIES[l.type].fr}. De nouveaux clients arrivent !`);
  },
  buyBuilding(li) {
    const l = S.lots[li];
    if (!l || l.owned || !l.unlocked || !this.has('buyBld')) return;
    if (!this.pay$(this.buyBldCost(li))) return;
    l.owned = true; S.bldBought++; S.life.buildingsBought++;
    addNews('🏠 Tu deviens propriétaire d’un immeuble : plus de loyer à payer !');
  },
  streetUp(id) {
    const u = STREET.find(x => x.id === id);
    if (!u || this.level() < u.L || (S.street[id] || 0) >= u.max) return;
    if (!this.pay$(this.streetCost(u))) return;
    S.street[id] = (S.street[id] || 0) + 1;
    S.life.streetBought++;
    this.recalcEff();
  },
  hire(i) {
    const c = S.candidates[i];
    if (!c) return;
    if (S.staff.length >= this.maxStaff()) { UI.toast('👥 Équipe complète (monte en statut pour plus de places)'); return; }
    S.staff.push(Object.assign({ id: S.nextStaffId++, fat: 0, role: null, at: null, shift: 'S', out: 0 }, c));
    S.candidates.splice(i, 1);
    S.life.hired++;
    UI.toast(`🤝 ${c.name} rejoint l’équipe !`);
  },
  reroll() {
    if (!this.pay$(this.rerollCost())) return;
    S.candidates = [this.genCandidate(), this.genCandidate(), this.genCandidate()];
  },
  assign(id, role, at, shift) {
    const st = S.staff.find(x => x.id === id); if (!st) return;
    st.role = role || null; st.at = (role === 'shift' || role === 'sns') ? at : null;
    if (shift) st.shift = shift;
    this.autoPlan(); this.recalcEff();
  },
  fire(id) {
    S.staff = S.staff.filter(x => x.id !== id);
    this.recalcEff();
  },
  toggleAuto(k) {
    const s = this.slot(k); if (!s || !this.has('auto')) return;
    s.auto = !s.auto;
    this.autoPlan(); this.recalcEff();
  },
  postStory(k) {
    const s = this.slot(k); if (!s || s.story === S.day) return;
    if (!this.pay$(this.storyCost(s))) return;
    s.story = S.day;
    s.buzz = Math.min(100, s.buzz + 15 * (1 + 0.15 * (S.street.led || 0)));
    UI.toast('📸 Story publiée : +buzz');
  },
  loanBase() {
    const h = S.history.slice(-3);
    const avg = h.length ? h.reduce((a, x) => a + x.rev, 0) / h.length : 0;
    return Math.max(3e5 * this.dist().cost, avg * 2);
  },
  takeLoan(i) {
    if (S.loans.length >= 3 || !this.has('bank')) return;
    const o = LOAN_OFFERS[i];
    const amt = Math.round(this.loanBase() * o.m);
    S.money += amt;
    S.loans.push({ amt, rate: o.rate });
    S.life.loansTaken++;
    UI.toast(`🏦 Prêt accordé : +${won(amt)}`);
  },
  repayLoan(i) {
    const L = S.loans[i]; if (!L) return;
    if (!this.pay$(L.amt)) return;
    S.loans.splice(i, 1);
    S.life.loansRepaid++;
    UI.toast('✅ Prêt remboursé');
  },
  repaySachae() {
    const a = Math.min(S.money, S.sachae.debt);
    if (a <= 0) return;
    S.money -= a; S.sachae.debt -= a;
    if (S.sachae.debt < 1) {
      S.sachae.debt = 0; S.sachae.strikes = 0; S.life.sachaeSurvived++;
      addNews('😮‍💨 Tu as remboursé les usuriers. Ils te laissent tranquille… pour l’instant.');
    }
  },
  counterRival() {
    if (!S.rival) return;
    if (!this.pay$(this.rivalCost())) return;
    addNews(`📣 Ta contre-campagne a fait fuir « ${S.rival.name} » !`);
    S.rival = null; S.life.rivalsBeaten++;
  },
  repGain() { return Math.floor(3 * Math.pow(S.runEarnings / levelThreshold(FEAT.prestige), 0.35)); },
  canRelocate() { return this.has('prestige') && this.repGain() >= 1 && S.loans.length === 0 && S.sachae.debt <= 0; },
  relocate(did) {
    if (!this.canRelocate()) return;
    const newRep = S.rep + this.repGain();
    if (DISTRICTS[did].rep > newRep) return;
    const capital = S.runEarnings * 0.02; // capital de départ : 2 % des gains du quartier quitté
    S.rep = newRep;
    S.life.relocations++;
    if (!S.visited.includes(did)) S.visited.push(did);
    Object.assign(S, newRun(did, S.rep));
    S.money = Math.max(S.money, capital);
    this.init();
    R.rebuild();
    UI.sel = null;
    addNews(`🚚 Nouveau départ à ${DISTRICTS[did].kr} (${DISTRICTS[did].fr}) ! Réputation : ${S.rep}.`);
  },
};
