'use strict';
// ═════════════════════════════════════════════
//  INTERFACE
// ═════════════════════════════════════════════
const TABS = [
  { id: 'biz', e: '🏢', fr: 'Commerce', feat: null },
  { id: 'staff', e: '👥', fr: 'Équipe', feat: 'staff' },
  { id: 'street', e: '🛣️', fr: 'Rue', feat: 'street' },
  { id: 'social', e: '📱', fr: 'Réseaux', feat: 'social' },
  { id: 'bank', e: '🏦', fr: 'Banque', feat: 'bank' },
  { id: 'stats', e: '📊', fr: 'Stats', feat: 'stats' },
  { id: 'district', e: '👑', fr: 'Statut', feat: null },
  { id: 'ach', e: '🏆', fr: 'Succès', feat: null },
  { id: 'guide', e: '❓', fr: 'Guide', feat: null },
  { id: 'settings', e: '⚙️', fr: 'Options', feat: null },
];
const TAB_INTRO = {
  staff: 'Recrute des employés et choisis <b>où</b> et <b>quand</b> ils travaillent.',
  street: 'Équipe la rue elle-même : ces améliorations profitent à <b>tous</b> tes commerces.',
  social: 'Le <b>buzz</b> rend tes commerces plus attirants. Il baisse chaque nuit : entretiens-le.',
  bank: 'Emprunte pour accélérer… mais les intérêts tombent chaque nuit.',
  stats: 'D’où vient ton argent, heure par heure et commerce par commerce.',
  district: 'Ton titre, ta progression et les prochaines nouveautés.',
  ach: 'Chaque succès donne +1 % de revenus pour toujours.',
  guide: 'Toutes les règles du jeu, au fur et à mesure que tu les débloques.',
};
const UP_DESC = ['+20 % de prix par niveau', 'places en plus par niveau', '+0,3 de satisfaction et +5 % d’attractivité par niveau'];
const HINTS = {
  full: ['만석 : c’est plein !', 'Un de tes commerces affiche <b>만석 plein</b> : il refuse des clients. Monte-le de niveau (+10 % de places)' + ' ou achète son amélioration de places quand elle sera débloquée.'],
  season: ['🌸 Nouveau mois', 'Un nouveau mois commence, avec son événement coréen. La bannière au-dessus de la carte indique ce qui marche en ce moment.'],
  burnout: ['😵 Burnout !', 'Un employé a atteint 100 % de fatigue : il est absent jusqu’à la fin de demain. Évite les doubles services, ou recrute des profils « 💪 Endurant ».'],
  viral: ['🔥 Un commerce devient viral', 'Une rumeur s’est confirmée : un type de commerce a sa hype multipliée par 2,2 pendant 2 jours… avant de s’effondrer. Si tu en as un, profite !'],
  rival: ['⚔️ Un concurrent arrive', 'Une franchise rivale s’installe pendant 4 jours et rend un de tes types de commerce moins attirant. La bannière au-dessus de la carte permet de lancer une contre-campagne.'],
};

const UI = {
  tab: 'biz', sel: null, hover: null, previewType: null, lastPanel: '', lastTabs: '', pointerDown: false,
  dialogs: [], modalKind: null, assign: null, pendingConfirm: null, openDet: new Set(), tickerI: 0, dragging: false,

  init() {
    document.addEventListener('click', e => this.onClick(e));
    const body = document.getElementById('panelBody');
    body.addEventListener('pointerdown', () => this.pointerDown = true);
    window.addEventListener('pointerup', () => setTimeout(() => this.pointerDown = false, 30));
    body.addEventListener('mouseover', e => { const el = e.target.closest('[data-preview]'); this.previewType = el ? el.dataset.preview : null; });
    body.addEventListener('mouseleave', () => this.previewType = null);
    body.addEventListener('toggle', e => {
      const id = e.target.dataset && e.target.dataset.det;
      if (id) { if (e.target.open) this.openDet.add(id); else this.openDet.delete(id); }
    }, true);
    this.initMap();
    setInterval(() => this.rotateTicker(), 9000);
    this.refresh(true);
    this.rotateTicker();
  },

  // ───────── Carte : clic, survol, glisser, molette ─────────
  initMap() {
    const sc = document.getElementById('mapScroll'), cv = document.getElementById('map');
    let down = null;
    cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') down = { x: e.clientX, sl: sc.scrollLeft }; this.dragging = false; });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 6) this.dragging = true;
      if (this.dragging) sc.scrollLeft = down.sl - dx;
    });
    window.addEventListener('pointerup', () => { down = null; });
    cv.addEventListener('mousemove', e => { const p = R.toWorld(e); this.hover = R.hit(p.x, p.y); });
    cv.addEventListener('mouseleave', () => this.hover = null);
    cv.addEventListener('click', e => {
      if (this.dragging) { this.dragging = false; return; }
      const p = R.toWorld(e), h = R.hit(p.x, p.y);
      this.sel = h; this.previewType = null;
      if (h) this.tab = 'biz';
      this.refresh(true);
      if (h && window.innerWidth < 900) document.getElementById('panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    sc.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && sc.scrollWidth > sc.clientWidth) { sc.scrollLeft += e.deltaY; e.preventDefault(); }
    }, { passive: false });
    window.addEventListener('resize', () => R.resize());
  },
  scrollMapTo(li) {
    const sc = document.getElementById('mapScroll');
    sc.scrollTo({ left: Sim.doorX(li) * R.zoom - sc.clientWidth / 2, behavior: 'smooth' });
  },

  // ───────── Actions (data-a="…") ─────────
  onClick(e) {
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled) return;
    const fn = this.A[el.dataset.a];
    if (fn) { fn.call(this, el.dataset, el); this.refresh(true); }
  },
  A: {
    tab(d) { this.tab = d.tab; S.seen['tab_' + d.tab] = true; },
    dialogTab(d) { this.tab = d.tab; S.seen['tab_' + d.tab] = true; this.closeModal(); },
    flyer() { Sim.flyer(); },
    speed(d) { S.speed = +d.v; if (S.speed === 5) S.life.usedX5++; },
    legend() { S.ui.legendOpen = !S.ui.legendOpen; },
    gains() { S.ui.showGains = !S.ui.showGains; },
    sel(d) { this.sel = { li: +d.li, f: d.f !== undefined ? +d.f : undefined }; this.tab = 'biz'; this.scrollMapTo(+d.li); },
    unsel() { this.sel = null; },
    preview(d) { this.previewType = d.t; },
    build(d) { if (this.sel && Sim.build(this.sel.li, this.sel.f, d.t)) this.previewType = null; },
    lvl(d) { Sim.levelUp(+d.k); },
    up(d) { Sim.upgrade(+d.k, +d.i); },
    sell(d) { this.confirm('Fermer ce commerce ?', 'Tu récupères 30 % du prix d’ouverture. Les employés affectés seront libérés.', () => Sim.sell(+d.k)); },
    convertMenu(d) { this.openConvert(+d.k); },
    convert(d) { Sim.convert(+d.k, d.t); this.closeModal(); },
    fuse(d) { Sim.fuse(+d.li, +d.f); },
    unlockBld(d) { Sim.unlockBuilding(+d.li); },
    unlockEntry(d) { Sim.unlockEntry(+d.li); },
    buyBld(d) { Sim.buyBuilding(+d.li); },
    street(d) { Sim.streetUp(d.id); },
    // équipe
    recruitOpen() { this.openRecruit(); },
    hire(d) {
      const n = S.staff.length, ctx = this.assignCtx;
      Sim.hire(+d.i);
      if (S.staff.length > n) { const st = S.staff[S.staff.length - 1]; this.closeModal(); this.openAssign({ id: st.id, at: ctx }); }
      else this.openRecruit();
    },
    reroll() { Sim.reroll(); this.openRecruit(); },
    assignOpen(d) { this.openAssign({ id: d.id ? +d.id : null }); },
    assignTo(d) { this.assignCtx = +d.k; this.openAssign({ at: +d.k }); },
    asEmp(d) { const st = S.staff.find(x => x.id === +d.id); this.assign.id = +d.id; if (st && !this.assign.fromBiz) { this.assign.role = st.role || 'shift'; this.assign.at = st.at; this.assign.shift = st.shift || this.assign.shift; } this.renderAssign(); },
    asRole(d) { this.assign.role = d.role; if (d.k !== undefined) this.assign.at = +d.k; this.renderAssign(); },
    asShift(d) { this.assign.shift = d.s; this.renderAssign(); },
    asOk() { const a = this.assign; Sim.assign(a.id, a.role === 'none' ? null : a.role, a.at, a.shift); this.toast('✅ Affectation enregistrée'); this.closeModal(); },
    fire(d) { const st = S.staff.find(x => x.id === +d.id); this.confirm('Renvoyer ' + (st ? U.esc(st.name) : '') + ' ?', 'Cet employé quittera définitivement ton équipe.', () => Sim.fire(+d.id)); },
    auto(d) { Sim.toggleAuto(+d.k); },
    story(d) { Sim.postStory(+d.k); },
    loan(d) { Sim.takeLoan(+d.i); },
    repay(d) { Sim.repayLoan(+d.i); },
    sachae() { Sim.repaySachae(); },
    rival() { Sim.counterRival(); },
    relocate(d) {
      const D = DISTRICTS[d.id];
      this.confirm(`Déménager à ${D.kr} (${D.fr}) ?`, `Tu revends <b>tout</b> ton quartier actuel (commerces, équipe, rue, argent) et tu gagnes <b>+${Sim.repGain()} réputation</b> (+10 % de revenus par point, pour toujours). Tu gardes ton statut, tes succès et tes commerces débloqués, et tu repars avec <b>${won(S.runEarnings * 0.02)}</b> de capital.`, () => Sim.relocate(d.id));
    },
    closeModal() { this.closeModal(); },
    confirmOk() { const fn = this.pendingConfirm; this.pendingConfirm = null; this.closeModal(); if (fn) fn(); },
    restart() { newGame(); S.gameOvers++; Sim.init(); R.rebuild(); this.sel = null; this.closeModal(); },
    save() { this.toast(saveGame() ? '💾 Partie sauvegardée' : '⚠️ Impossible de sauvegarder (navigation privée ?)'); },
    exportOpen() {
      this.showModal(`<h3>📤 Exporter ma sauvegarde</h3><p class="muted">Copie ce code et garde-le précieusement. Il te permet de récupérer ta partie sur un autre navigateur.</p>
        <textarea id="exportBox" readonly rows="6">${exportSave()}</textarea>
        <div class="modal-actions"><button class="btn" data-a="copyExport">📋 Copier</button><button class="btn primary" data-a="closeModal">Fermer</button></div>`, 'export');
    },
    copyExport() { const t = document.getElementById('exportBox'); t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } this.toast('📋 Copié !'); },
    importOpen() {
      this.showModal(`<h3>📥 Importer une sauvegarde</h3><p class="muted">Colle ici un code exporté. ⚠️ Ta partie actuelle sera remplacée.</p>
        <textarea id="importBox" rows="6" placeholder="Colle ton code ici…"></textarea>
        <div class="modal-actions"><button class="btn" data-a="closeModal">Annuler</button><button class="btn primary" data-a="doImport">Importer</button></div>`, 'import');
    },
    doImport() {
      try { importSave(document.getElementById('importBox').value); Sim.init(); R.rebuild(); this.sel = null; this.closeModal(); this.toast('✅ Sauvegarde importée'); }
      catch (e) { this.toast('❌ Code invalide'); }
    },
    reset() {
      this.confirm('Recommencer à zéro ?', 'Toute ta progression sera <b>définitivement effacée</b> (succès compris).', () => {
        localStorage.removeItem(SAVE_KEY); S = null; newGame(); S.ach = {}; Sim.init(); R.rebuild(); this.sel = null; this.dialogs = [];
      });
    },
  },

  // ───────── Fenêtres ─────────
  showModal(html, kind, wide) {
    const box = document.getElementById('modalBox');
    box.innerHTML = html;
    box.classList.toggle('wide', !!wide);
    document.getElementById('modal').classList.remove('hidden');
    this.modalKind = kind;
  },
  closeModal() {
    document.getElementById('modal').classList.add('hidden');
    this.modalKind = null; this.assignCtx = null;
    if (this.dialogs.length) setTimeout(() => this.nextDialog(), 150);
  },
  queueDialog(title, html, btn, tab) {
    this.dialogs.push({ title, html, btn, tab });
    if (!this.modalKind) this.nextDialog();
  },
  nextDialog() {
    if (this.modalKind || !this.dialogs.length) return;
    const d = this.dialogs.shift();
    const tabBtn = d.tab ? `<button class="btn" data-a="dialogTab" data-tab="${d.tab}">Voir l’onglet ${TABS.find(t => t.id === d.tab).e} ${TABS.find(t => t.id === d.tab).fr}</button>` : '';
    this.showModal(`<div class="dlg"><div class="dlg-ava">👴</div><div class="dlg-body"><div class="dlg-name">박 삼촌 · Oncle Park</div>
      <h3>${d.title}</h3><div class="dlg-text">${d.html}</div></div></div>
      <div class="modal-actions">${tabBtn}<button class="btn primary" data-a="closeModal">${d.btn || 'Compris !'}</button></div>`, 'dialog');
  },
  confirm(title, text, fn) {
    this.pendingConfirm = fn;
    this.showModal(`<h3>${title}</h3><p>${text}</p><div class="modal-actions"><button class="btn" data-a="closeModal">Annuler</button><button class="btn danger" data-a="confirmOk">Confirmer</button></div>`, 'confirm');
  },
  hint(key) {
    if (!S || S.seen['h_' + key] || !HINTS[key]) return;
    S.seen['h_' + key] = true;
    this.queueDialog(HINTS[key][0], HINTS[key][1]);
  },
  sachaeStrike(n) {
    if (n === 0) this.queueDialog('📞 Un appel inconnu…', `Tu n’avais pas assez d’argent pour payer tes charges cette nuit (loyers, salaires). Des <b>사채업자 (usuriers)</b> ont « gentiment » avancé la différence : <b>${won(S.sachae.debt)}</b>.<br><br>Leur taux : <b>10 % par jour</b>. Tu as <b>3 nuits</b> pour tout rembourser (bouton rouge au-dessus de la carte). Sinon… ils viendront régler ça eux-mêmes.`, 'Je vais payer…');
    else if (n === 1) this.queueDialog('😠 Premier avertissement', `Les usuriers ne sont pas contents. Ta dette est maintenant de <b>${won(S.sachae.debt)}</b>.<br><br>Plus que <b>2 nuits</b> pour rembourser.`);
    else if (n === 2) {
      let victim = null; Sim.each(s => { if (!victim || Math.random() < 0.5) victim = s; });
      if (victim) { victim.sat = 1; victim.buzz = 0; }
      this.queueDialog('💢 Dernier avertissement', `Cette nuit, des hommes en costume noir ont saccagé ${victim ? 'ton ' + BIZ[victim.t].e + ' ' + BIZ[victim.t].kr : 'ta devanture'}.<br><br>Dette : <b>${won(S.sachae.debt)}</b>. <b>C’est ta dernière nuit.</b> Rembourse TOUT, ou c’est fini.`);
    }
  },
  gameOver() {
    this.dialogs = [];
    this.showModal(`<div class="gameover"><div class="go-emo">🕶️</div><h2>GAME OVER</h2>
      <p>Les usuriers ont perdu patience. Une nuit, ils sont venus « récupérer leur dû »… et on n’a plus jamais revu le patron de la rue.</p>
      <p class="muted">Ta partie est perdue. Seuls tes succès sont conservés.</p>
      <div class="modal-actions"><button class="btn primary" data-a="restart">Recommencer à Sinchon</button></div></div>`, 'gameover');
  },
  openConvert(k) {
    const s = Sim.slot(k); if (!s) return;
    const rows = Sim.unlockedTypes().filter(t => t !== s.t).map(t => {
      const b = BIZ[t], c = Sim.convertCost(t), hype = S.hype[t] || 1;
      return `<button class="opt-line" data-a="convert" data-k="${k}" data-t="${t}" ${S.money < c ? 'disabled' : ''}><span>${b.e} <b>${b.kr}</b> <span class="muted">${b.fr}</span>${Sim.has('trends') ? ` <span class="${hype >= 1 ? 'up' : 'down'}">hype ${Math.round(hype * 100)} %</span>` : ''}</span><span>${won(c)}</span></button>`;
    }).join('');
    this.showModal(`<h3>🔄 Reconvertir ${BIZ[s.t].e} ${BIZ[s.t].kr}</h3><p class="muted">Le commerce garde sa place, perd 3 niveaux (min. 1) et ses améliorations. Prix : la moitié d’une ouverture.</p><div class="opt-list">${rows}</div><div class="modal-actions"><button class="btn" data-a="closeModal">Annuler</button></div>`, 'convert');
  },

  // ───────── Recrutement ─────────
  empCard(c, extra) {
    const tr = TRAITS[c.trait];
    return `<div class="emp-head"><span class="ava">${c.e}</span><div><b>${U.esc(c.name)}</b> <span class="muted">${c.kr}</span>
      <div><span class="stars" title="Compétence">${'★'.repeat(c.skill)}${'☆'.repeat(5 - c.skill)}</span></div></div></div>
      <div class="emp-facts"><div><span class="muted">Trait</span><b>${tr.e} ${tr.fr}</b><small>${tr.desc}</small></div>
      <div><span class="muted">Salaire</span><b>${won(c.wage)}</b><small>par jour</small></div>${extra || ''}</div>`;
  },
  openRecruit() {
    const max = Sim.maxStaff(), full = S.staff.length >= max;
    let h = `<h3>➕ Recruter un employé</h3>
      <p class="muted">Équipe : ${S.staff.length}/${max} places. La <b>compétence</b> (★) rend l’employé plus efficace. Le <b>salaire</b> est payé chaque nuit. De nouveaux candidats arrivent chaque matin.</p>
      ${full ? '<p class="tip warn">Équipe complète : monte en statut pour avoir plus de places (2 par niveau).</p>' : ''}<div class="emp-grid">`;
    h += S.candidates.map((c, i) => `<div class="emp">${this.empCard(c)}<button class="btn buy" data-a="hire" data-i="${i}" ${full ? 'disabled' : ''}>Recruter ${U.esc(c.name.split(' ')[1] || c.name)}</button></div>`).join('')
      || '<p class="muted">Plus de candidats aujourd’hui.</p>';
    h += `</div><div class="modal-actions">${this.costBtn('🔄 Autres candidats', Sim.rerollCost(), 'reroll', {}, 'small')}<button class="btn" data-a="closeModal">Fermer</button></div>`;
    this.showModal(h, 'recruit', true);
  },

  // ───────── Fenêtre d'affectation ─────────
  jobText(st) {
    if (st.role === 'shift' && Sim.slot(st.at)) { const s = Sim.slot(st.at); return `${this.bizName(s.t)} · ${SHIFTS[st.shift].e} ${SHIFTS[st.shift].fr}`; }
    if (st.role === 'sns' && Sim.slot(st.at)) return `📱 Réseaux de ${this.bizName(Sim.slot(st.at).t)}`;
    if (st.role === 'flyers') return `📣 Flyers · ${SHIFTS[st.shift].e} ${SHIFTS[st.shift].fr}`;
    return 'Sans affectation';
  },
  coverage(k) {
    const c = { M: 0, S: 0, N: 0 };
    for (const st of S.staff) {
      if (st.role !== 'shift' || st.at !== k) continue;
      for (const x of ['M', 'S', 'N']) if (st.shift === x || (st.shift === 'MS' && x !== 'N') || (st.shift === 'SN' && x !== 'M')) c[x]++;
    }
    return c;
  },
  openAssign(opts) {
    const st = opts.id != null ? S.staff.find(x => x.id === opts.id) : (S.staff.find(x => !x.role) || S.staff[0]);
    if (!st) { this.openRecruit(); return; }
    const fromBiz = opts.at != null && opts.id == null;
    this.assign = { id: st.id, role: fromBiz ? 'shift' : (st.role || 'shift'), at: opts.at != null ? opts.at : st.at, shift: st.shift || 'S', fromBiz };
    if (opts.at != null && !fromBiz) this.assign.role = 'shift';
    this.renderAssign();
  },
  renderAssign() {
    const a = this.assign, st = S.staff.find(x => x.id === a.id);
    if (!st) { this.closeModal(); return; }
    // 1. Qui ?
    let emps = S.staff.map(e => `<button class="emp-pick ${e.id === a.id ? 'on' : ''}" data-a="asEmp" data-id="${e.id}">
      <span class="ava">${e.e}</span><span class="ep-body"><b>${U.esc(e.name)}</b> <span class="stars">${'★'.repeat(e.skill)}</span><br>
      <small>${TRAITS[e.trait].e} ${TRAITS[e.trait].fr} · ${won(e.wage)}/j</small><br><small class="${e.role ? 'muted' : 'red'}">${this.jobText(e)}</small></span></button>`).join('');
    // 2. Où ?
    const dests = [];
    Sim.each((s, li, f, k) => {
      const cv = this.coverage(k), need = Sim.need(s);
      const cov = ['M', 'S', 'N'].map(x => `<span class="${cv[x] >= need ? 'green' : cv[x] ? '' : 'red'}">${SHIFTS[x].e}${cv[x]}</span>`).join(' ');
      dests.push(`<button class="dest ${a.role === 'shift' && a.at === k ? 'on' : ''}" data-a="asRole" data-role="shift" data-k="${k}">
        <b>${this.bizName(s.t)}</b><small>${this.bldName(li)} · ${f + 1}F</small><small>Équipe : ${cov} <span class="muted">(besoin ${need})</span></small></button>`);
    });
    let others = `<button class="dest ${a.role === 'flyers' ? 'on' : ''}" data-a="asRole" data-role="flyers"><b>📣 Flyers dans la rue</b><small>Attire plus de passants pendant son service</small></button>`;
    if (Sim.has('social')) Sim.each((s, li, f, k) => {
      others += `<button class="dest ${a.role === 'sns' && a.at === k ? 'on' : ''}" data-a="asRole" data-role="sns" data-k="${k}"><b>📱 Réseaux de ${this.bizName(s.t)}</b><small>Community manager, 10h–22h</small></button>`;
    });
    others += `<button class="dest ${a.role === 'none' ? 'on' : ''}" data-a="asRole" data-role="none"><b>💤 Sans affectation</b><small>Il ne travaille pas (mais reste payé)</small></button>`;
    // 3. Quand ?
    let when = '';
    if (a.role === 'shift' || a.role === 'flyers') {
      const shifts = Sim.has('fatigue') ? Object.keys(SHIFTS) : ['M', 'S', 'N'];
      when = `<div class="lbl">3. Quand ?</div><div class="seg">${shifts.map(k => `<button class="${a.shift === k ? 'on' : ''}" data-a="asShift" data-s="${k}">${SHIFTS[k].e} ${SHIFTS[k].fr}<small>${SHIFTS[k].h}</small></button>`).join('')}</div>`;
      if (a.role === 'shift' && Sim.slot(a.at)) {
        const s = Sim.slot(a.at), d = BIZ[s.t];
        const cells = Array.from({ length: 24 }, (_, h) => {
          const open = U.inOpen(d.open, h), w = open ? U.peakWeight(d.peaks, h) : 0;
          return `<i class="${inShift(a.shift, h) ? 'sh' : ''}" style="background:${open ? `rgba(57,255,136,${(0.15 + 0.85 * w).toFixed(2)})` : '#1a1730'}" title="${h}h"></i>`;
        }).join('');
        when += `<div class="timeline">${cells}</div><div class="chart-x"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div>
          <p class="tiny muted">En vert : quand ${d.e} ${d.kr} est ouvert (plus c’est vif, plus il y a de clients). Encadré : le service choisi.</p>`;
      }
      if (a.shift === 'MS' || a.shift === 'SN') when += `<p class="tip warn">⚠️ Un double service fatigue énormément : risque de burnout.</p>`;
    }
    const ok = a.role === 'none' || a.role === 'flyers' || (a.at != null && Sim.slot(a.at));
    let summary = `${st.e} <b>${U.esc(st.name)}</b> → `;
    if (a.role === 'none') summary += 'sans affectation';
    else if (a.role === 'flyers') summary += `📣 flyers, ${SHIFTS[a.shift].fr.toLowerCase()} (${SHIFTS[a.shift].h})`;
    else if (ok) summary += `${this.bizName(Sim.slot(a.at).t)}${a.role === 'sns' ? ' (réseaux)' : `, ${SHIFTS[a.shift].fr.toLowerCase()} (${SHIFTS[a.shift].h})`}`;
    else summary += '<span class="red">choisis un commerce</span>';
    const html = `<h3>🧭 Affecter un employé</h3>
      <div class="as-grid"><div><div class="lbl">1. Qui ?</div><div class="emp-list">${emps}</div>
        <button class="btn ghost small mt" data-a="recruitOpen">➕ Recruter quelqu’un d’autre</button></div>
      <div><div class="lbl">2. Où ?</div><div class="dest-list">${dests.join('')}${others}</div>${when}</div></div>
      <div class="as-summary">${summary}</div>
      <div class="modal-actions"><button class="btn ghost danger small" data-a="fire" data-id="${st.id}">Renvoyer</button><span style="flex:1"></span><button class="btn" data-a="closeModal">Annuler</button><button class="btn primary" data-a="asOk" ${ok ? '' : 'disabled'}>Valider</button></div>`;
    this.showModal(html, 'assign', true);
  },

  // ───────── Notifications ─────────
  toast(msg) {
    const box = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = 'toast'; el.innerHTML = msg;
    box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(() => el.classList.add('out'), 3500);
    setTimeout(() => el.remove(), 4000);
  },
  onNews(txt) {
    const t = document.getElementById('tickerText');
    if (!t) return;
    t.textContent = txt; t.classList.remove('slide'); void t.offsetWidth; t.classList.add('slide');
    this.tickerI = 0;
  },
  rotateTicker() {
    if (!S || !S.news.length) return;
    const n = S.news[this.tickerI % Math.min(6, S.news.length)];
    this.tickerI++;
    this.onNews(n.txt);
  },

  // ───────── Rafraîchissement ─────────
  refresh(force) {
    if (!S) return;
    this.renderTop();
    this.renderBar();
    this.renderMission();
    if (!force && this.pointerDown) return;
    const tabs = this.renderTabs();
    if (tabs !== this.lastTabs) { document.getElementById('tabs').innerHTML = tabs; this.lastTabs = tabs; }
    let html;
    try { html = this.panel(); } catch (e) { console.error(e); html = '<div class="card">Erreur d’affichage</div>'; }
    if (html !== this.lastPanel) { document.getElementById('panelBody').innerHTML = html; this.lastPanel = html; }
  },
  setHTML(id, h) { const el = document.getElementById(id); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } },
  renderTop() {
    const L = Sim.level(), T = titleOf(L), wd = Sim.weekday();
    document.getElementById('money').textContent = won(S.money);
    document.getElementById('rate').textContent = '≈ +' + fmt(Sim.earnEma * 60) + ' ₩/min';
    const hh = Math.floor(S.hour), mm = Math.floor((S.hour % 1) * 6) * 10;
    const icon = (S.hour >= 6 && S.hour < 19) ? '☀️' : '🌙';
    const day = Sim.has('calendar') ? `${WEEKDAYS[wd][1]} ${WEEKDAYS[wd][0]} · ` : '';
    this.setHTML('clock', `<b>${icon} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</b><span>${day}Jour ${S.day + 1}${Sim.has('seasons') ? ' · ' + MONTHS[Sim.month()] : ''}</span>`);
    const cur = levelThreshold(L), next = levelThreshold(L + 1);
    const pct = U.clamp((S.lifetime - cur) / (next - cur) * 100, 0, 100);
    this.setHTML('status', `<span class="lv">Niv. ${L}</span><span class="tt">${T.kr}<small>${T.fr}</small></span><span class="pbar"><i style="width:${pct.toFixed(1)}%"></i></span>`);
    this.setHTML('speed', [[0, '⏸'], [1, '▶'], [2, '▶▶'], [5, '×5']].map(([v, l]) => `<button class="${S.speed === v ? 'on' : ''}" data-a="speed" data-v="${v}" title="Vitesse ×${v}">${l}</button>`).join(''));
  },
  renderBar() {
    const b = [`<button class="barbtn" data-a="legend">🎨 Clients ${S.ui.legendOpen ? '▴' : '▾'}</button>`];
    if (S.sachae.debt > 0) b.push(`<div class="chip danger">🕶️ Usuriers : ${won(S.sachae.debt)} · ⚠️ ${S.sachae.strikes}/3 <button data-a="sachae">Rembourser</button></div>`);
    const se = Sim.season();
    if (se) b.push(`<div class="chip" title="${se.desc}">${se.e} ${se.fr} : ${se.desc}</div>`);
    if (Sim.isHoesik()) b.push(`<div class="chip hot">🍶 회식 du vendredi : salariés ×3</div>`);
    else if (Sim.has('calendar') && Sim.weekday() >= 5) b.push(`<div class="chip">🎉 Week-end</div>`);
    if (S.viral && S.viral.stage === 'hot') b.push(`<div class="chip hot">🔥 Viral : ${BIZ[S.viral.t].e} ${BIZ[S.viral.t].kr}</div>`);
    else if (S.rumor) b.push(`<div class="chip">👀 Rumeur : ${BIZ[S.rumor.t].e} ${BIZ[S.rumor.t].kr} demain ?</div>`);
    if (S.rival) b.push(`<div class="chip danger">⚔️ ${U.esc(S.rival.name)} (${S.rival.days} j) <button data-a="rival" ${S.money < Sim.rivalCost() ? 'disabled' : ''}>Chasser ${won(Sim.rivalCost())}</button></div>`);
    this.setHTML('mapBar', b.join(''));
    const lg = document.getElementById('legend');
    lg.classList.toggle('hidden', !S.ui.legendOpen);
    this.setHTML('legend', `<div class="lg-title">Chaque point = ${Sim.groupSize() > 1 ? 'un groupe de ' + Sim.groupSize() + ' clients' : 'un client'}</div>` +
      Object.values(CUSTOMERS).map(c => `<div class="lg-row"><span class="cdot" style="--c:${c.color}"></span>${c.fr} <span class="muted">${c.kr}</span></div>`).join('') +
      `<p class="tiny muted">Quand un client entre dans un commerce, son point apparaît dans la vitrine.</p>`);
  },
  renderMission() {
    const m = Tut.current(), L = Sim.level();
    const cur = levelThreshold(L), next = levelThreshold(L + 1);
    const pct = U.clamp((S.lifetime - cur) / (next - cur) * 100, 0, 100);
    let h = '';
    if (m) h += `<div class="mi-goal">🎯 <b>${m.goal}</b>${m.how ? `<small>${m.how}</small>` : ''}</div>`;
    if (S.tut.done) h += `<div class="mi-next"><span>Niveau ${L + 1} : <b>${Tut.nextUnlock()}</b></span><span class="pbar big"><i style="width:${pct.toFixed(1)}%"></i></span><small>${won(S.lifetime)} / ${won(next)} gagnés au total</small></div>`;
    this.setHTML('mission', h);
    document.getElementById('mission').classList.toggle('hidden', !h);
  },
  renderTabs() {
    return TABS.filter(t => !t.feat || Sim.has(t.feat) || (t.id === 'bank' && S.sachae.debt > 0)).map(t => {
      const isNew = t.feat && !S.seen['tab_' + t.id];
      return `<button class="${this.tab === t.id ? 'on' : ''} ${isNew ? 'isnew' : ''}" data-a="tab" data-tab="${t.id}">${t.e}<span>${t.fr}</span>${isNew ? '<i class="new">NEW</i>' : ''}</button>`;
    }).join('');
  },
  panel() {
    const intro = TAB_INTRO[this.tab] ? `<p class="tab-intro">${TAB_INTRO[this.tab]}</p>` : '';
    switch (this.tab) {
      case 'staff': return intro + this.pStaff();
      case 'street': return intro + this.pStreet();
      case 'social': return intro + this.pSocial();
      case 'bank': return intro + this.pBank();
      case 'stats': return intro + this.pStats();
      case 'district': return intro + this.pDistrict();
      case 'ach': return intro + this.pAch();
      case 'guide': return intro + this.pGuide();
      case 'settings': return this.pSettings();
      default: return this.pBiz();
    }
  },

  // ───────── Petits composants ─────────
  costBtn(label, cost, a, data, extra) {
    const attrs = Object.entries(data || {}).map(([k, v]) => `data-${k}="${v}"`).join(' ');
    return `<button class="btn buy ${extra || ''}" data-a="${a}" ${attrs} ${S.money < cost ? 'disabled' : ''}><span>${label}</span><b>${won(cost)}</b></button>`;
  },
  bar(pct, col) { return `<span class="bar"><i style="width:${U.clamp(pct, 0, 100)}%;background:${col || 'var(--accent)'}"></i></span>`; },
  stars(v) { const n = Math.round(v); return `<span class="stars">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`; },
  det(id, sum, content) { return `<details data-det="${id}" ${this.openDet.has(id) ? 'open' : ''}><summary>${sum}</summary><div class="det">${content}</div></details>`; },
  custDots(likes) {
    return Object.entries(likes).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1])
      .map(([t]) => `<span class="cchip"><span class="cdot" style="--c:${CUSTOMERS[t].color}"></span>${CUSTOMERS[t].fr}</span>`).join('');
  },
  openTxt(d) { return d.open ? `ouvert de ${d.open[0]}h à ${d.open[1] % 24}h` : 'ouvert 24h/24'; },
  bldName(li) { let n = 0; for (let i = 0; i <= li; i++) if (S.lots[i].kind === 'bld') n++; return 'Immeuble ' + n; },
  relTxt(li, f, nl, nf) { return nl === li ? (nf > f ? 'au-dessus' : 'en dessous') : (nl < li ? 'à gauche' : 'à droite'); },
  bizName(t) { return `${BIZ[t].e} ${BIZ[t].kr}`; },
  back() { return `<button class="btn ghost small back" data-a="unsel">‹ Tous mes commerces</button>`; },

  // ═════════ Onglet Commerce ═════════
  pBiz() {
    if (!this.sel) return this.pBizOverview();
    const li = this.sel.li, l = S.lots[li];
    if (!l) { this.sel = null; return this.pBizOverview(); }
    if (l.kind === 'entry') return this.back() + this.pEntry(l, li);
    if (!l.unlocked) return this.back() + this.pLocked(l, li);
    if (this.sel.f === undefined || this.sel.f === null || this.sel.f >= l.floors) return this.back() + this.pBuilding(l, li);
    const f = this.sel.f, s = l.slots[f];
    return this.back() + (s ? this.pSlot(s, li, f) : this.pEmpty(li, f)) + this.pBldFooter(l, li);
  },
  pBizOverview() {
    let h = `<div class="card intro"><h3>👆 Clique sur un étage de la carte</h3><p>Pour voir un de tes commerces, ou ouvrir un nouveau commerce sur un étage <b class="red">임대 · Libre</b>.</p></div>`;
    const rows = [];
    Sim.each((s, li, f) => rows.push(`<button class="opt-line" data-a="sel" data-li="${li}" data-f="${f}"><span>${this.bizName(s.t)} <small class="muted">${this.bldName(li)}, ${f + 1}F · niv. ${s.lvl}</small></span><span class="green">+${won(s.todayRev)}</span></button>`));
    h += `<div class="card"><h4>Mes commerces <span class="muted tiny">· gains d’aujourd’hui</span></h4><div class="opt-list">${rows.join('') || '<p class="muted">Aucun commerce pour l’instant.</p>'}</div></div>`;
    const locked = S.lots.findIndex(l => l.kind === 'bld' && !l.unlocked);
    if (locked >= 0 && Sim.has('expand')) h += `<div class="card"><h4>🏗️ Agrandir la rue</h4><p class="muted">Construis l’immeuble suivant pour avoir plus d’étages à louer.</p>${this.costBtn('Construire un immeuble', Sim.unlockBldCost(), 'unlockBld', { li: locked })}</div>`;
    return h;
  },
  pEntry(l, li) {
    const E = ENTRIES[l.type];
    let h = `<div class="card"><h3>${E.e} ${l.type === 'metro' ? Sim.dist().kr + '역 · ' : ''}${E.fr}</h3><p>Les clients arrivent dans la rue par ici. On y trouve surtout :</p><div class="chips">${this.custDots(Object.fromEntries(Object.entries(E.mix).map(([k, v]) => [k, v + 0.5])))}</div>`;
    if (l.locked) h += Sim.has('entries') ? `<p class="muted">Ouvre cette entrée pour amener de nouveaux clients.</p>${this.costBtn('Ouvrir cette entrée', Sim.unlockEntryCost(), 'unlockEntry', { li })}` : `<p class="muted">🔒 Cette entrée est fermée pour l’instant. Tu pourras l’ouvrir au niveau ${FEAT.entries}.</p>`;
    return h + '</div>';
  },
  pLocked(l, li) {
    if (!Sim.has('expand')) return `<div class="card"><h3>🔒 Terrain à construire</h3><p>Ici pourra s’élever un immeuble de <b>${l.floors} étages</b>. Tu pourras construire au niveau ${FEAT.expand}.</p></div>`;
    return `<div class="card"><h3>🏗️ Terrain à construire</h3><p>Ici peut s’élever un immeuble de <b>${l.floors} étages</b>, soit ${l.floors} nouveaux locaux à louer.</p>${this.costBtn('Construire l’immeuble', Sim.unlockBldCost(), 'unlockBld', { li })}<p class="tiny muted">Chaque nouvel immeuble coûte plus cher que le précédent.</p></div>`;
  },
  pBuilding(l, li) {
    let h = `<div class="card"><h3>🏢 ${this.bldName(li)} · ${l.floors} étages</h3><div class="opt-list">`;
    for (let f = l.floors - 1; f >= 0; f--) {
      const s = l.slots[f];
      h += `<button class="opt-line" data-a="sel" data-li="${li}" data-f="${f}"><span>${f + 1}F · ${s ? this.bizName(s.t) + ' (niv. ' + s.lvl + ')' : '<span class="red">임대 · libre</span>'}</span><span>›</span></button>`;
    }
    return h + '</div></div>' + this.pBldFooter(l, li);
  },
  pBldFooter(l, li) {
    let h = `<div class="card slim"><div class="row"><span>🏢 ${this.bldName(li)}</span><span>${l.owned ? '🏠 Propriétaire (+5 %)' : 'Loyer : ' + won(Sim.bldRent(li)) + ' / nuit'}</span></div>`;
    if (!l.owned && Sim.has('buyBld')) h += this.costBtn('🏠 Acheter l’immeuble (plus de loyer, +5 %)', Sim.buyBldCost(li), 'buyBld', { li }, 'small wide');
    return h + '</div>';
  },
  pEmpty(li, f) {
    const L = Sim.level(), syn = Sim.has('synergy');
    const types = Sim.unlockedTypes().map(t => ({ t, syn: Sim.synergyAt(li, f, t), cost: Sim.buildCost(t) }))
      .sort((a, b) => (b.syn.tot - a.syn.tot) || (b.cost - a.cost));
    let h = `<div class="card intro"><h3>${this.bldName(li)} · ${f + 1}F <span class="red">(libre)</span></h3>
      <p>Choisis quel commerce ouvrir à cet étage.${syn ? ' Sur la carte, ses <b>voisins</b> sont entourés de pointillés ; ils passent au <b class="green">vert</b> quand le commerce survolé leur donnerait un bonus.' : ''}</p></div>`;
    h += types.map(({ t, syn: sy, cost }) => {
      const d = BIZ[t];
      const synTxt = syn && sy.tot > 0 ? `<div class="syn">🔗 Bonus de voisinage <b>+${Math.round(sy.tot * 100)} %</b> avec ${sy.list.map(x => this.bizName(x.t) + ' (' + this.relTxt(li, f, x.li, x.f) + ')').join(', ')}</div>` : '';
      return `<div class="opt ${S.money < cost ? 'poor' : ''} ${sy.tot > 0 && syn ? 'good' : ''}" data-preview="${t}" data-a="preview" data-t="${t}">
        <div class="opt-h"><span class="big">${d.e}</span><div><b>${d.kr}</b> <span class="muted">${d.fr}</span>
        <div class="tiny muted">${this.openTxt(d)} · le plus de monde vers ${U.hh(d.peaks[0][0])}</div></div></div>
        <div class="chips">${this.custDots(d.likes)}</div>${synTxt}
        <div class="tiny muted">Loyer : ${won(Sim.rentOf(li, f, t))} par nuit</div>
        ${this.costBtn('Ouvrir ici', cost, 'build', { t })}</div>`;
    }).join('');
    const nl = Object.keys(TRACK).map(Number).find(l => l > L && TRACK[l].biz);
    if (nl) h += `<div class="card slim muted">🔒 Prochain commerce au niveau ${nl} : ${this.bizName(TRACK[nl].biz)}</div>`;
    return h;
  },
  pSlot(s, li, f) {
    const k = li * 10 + f, d = BIZ[s.t], open = U.inOpen(d.open, S.hour), occ = Sim.occ[k] || 0, cap = Sim.cap(s);
    const er = Sim.effAt(s, k, Math.floor(S.hour)), syn = Sim.synergyAt(li, f, s.t);
    let h = `<div class="card bizhead" style="--nc:${d.col}"><div class="neon">${d.e} ${d.kr}</div>
      <div class="muted">${d.fr} · ${this.bldName(li)}, ${f + 1}F · niveau ${s.lvl}</div>
      <div class="kpis"><div><small>Gagné aujourd’hui</small><b class="green">+${won(s.todayRev)}</b></div>
        <div><small>Clients à l’intérieur</small><b>${occ} / ${cap}</b></div>
        <div><small>Satisfaction</small><b>${this.stars(s.sat)}</b></div></div>
      <p class="tiny ${open ? '' : 'red'}">${open ? '🟢 Ouvert' : '🔴 Fermé pour l’instant'} · ${this.openTxt(d)} · le plus de monde vers ${U.hh(d.peaks[0][0])}</p>
      ${this.costBtn(`⬆️ Améliorer au niveau ${s.lvl + 1} <small>chaque client paie +30 %</small>`, Sim.levelCost(s), 'lvl', { k }, 'big')}
    </div>`;

    if (Sim.has('synergy')) {
      const partners = synergyPartners(d.combo ? d.combo[0] : s.t).filter(([t]) => BIZ[t].L <= Sim.level()).slice(0, 4);
      h += `<div class="card"><h4>🔗 Voisins</h4>`;
      h += syn.list.length ? syn.list.map(x => `<div class="row"><span>${this.bizName(x.t)} <small class="muted">${this.relTxt(li, f, x.li, x.f)}</small></span><b class="green">+${Math.round(x.b * 100)} %</b></div>`).join('') : '<p class="muted tiny">Aucun bonus de voisinage pour l’instant.</p>';
      if (partners.length) h += `<p class="tiny muted">Bons voisins pour ${d.kr} : ${partners.map(([t, v]) => `${this.bizName(t)} (+${Math.round(v * 100)} %)`).join(', ')}</p>`;
      h += '</div>';
    }

    if (Sim.has('ups')) {
      h += `<div class="card"><h4>🛠️ Améliorations</h4>`;
      d.ups.forEach((name, i) => {
        const capTxt = i === 1 ? `+${Math.max(1, Math.round(d.cap / 5))} ${UP_DESC[1]}` : UP_DESC[i];
        h += `<div class="upg"><div><b>${name}</b> <span class="pips">${'●'.repeat(s.up[i])}${'○'.repeat(5 - s.up[i])}</span><div class="tiny muted">${capTxt}</div></div>
          ${s.up[i] < 5 ? this.costBtn('', Sim.upCost(s, i), 'up', { k, i }, 'small') : '<span class="green tiny">MAX</span>'}</div>`;
      });
      h += '</div>';
    }

    if (Sim.has('staff')) {
      const team = S.staff.filter(st => st.at === k);
      const cv = this.coverage(k), need = Sim.need(s);
      h += `<div class="card"><h4>👥 Équipe ici</h4>
        <div class="cover">${['M', 'S', 'N'].map(x => `<div class="${cv[x] >= need ? 'ok' : 'ko'}"><span>${SHIFTS[x].e} ${SHIFTS[x].fr}</span><b>${cv[x]} / ${need}</b></div>`).join('')}</div>
        <p class="tiny muted">Efficacité en ce moment : <b>${Math.round(er.eff * 100)} %</b>${er.power === 0 ? ' (personne en service : 40 %)' : ''}.</p>`;
      h += team.map(st => `<div class="row"><span>${st.e} ${U.esc(st.name)}</span><span class="tiny">${st.role === 'sns' ? '📱 réseaux' : SHIFTS[st.shift].e + ' ' + SHIFTS[st.shift].fr}${Sim.has('fatigue') ? ' · fatigue ' + Math.round(st.fat) + ' %' : ''} <button class="link" data-a="assignOpen" data-id="${st.id}">modifier</button></span></div>`).join('');
      h += S.staff.length ? `<button class="btn wide" data-a="assignTo" data-k="${k}">➕ Affecter un employé ici</button>` : `<button class="btn wide" data-a="recruitOpen">➕ Recruter un employé</button>`;
      if (Sim.has('auto')) h += `<div class="seg mt"><button class="${s.auto ? 'on' : ''}" data-a="${s.auto ? '' : 'auto'}" data-k="${k}">🤖 Planning auto</button><button class="${!s.auto ? 'on' : ''}" data-a="${s.auto ? 'auto' : ''}" data-k="${k}">✋ Manuel (+10 %)</button></div>`;
      h += '</div>';
    }

    if (Sim.has('social')) {
      const posted = s.story === S.day;
      h += `<div class="card"><h4>📱 Réseaux sociaux</h4>
        <div class="row"><span>Buzz</span><span>${this.bar(s.buzz, '#ff5fa2')} ${Math.round(s.buzz)}/100</span></div>
        <div class="row"><span>Abonnés</span><span>${fmt(s.fol)}</span></div>
        ${Sim.has('trends') ? `<div class="row"><span>Hype des ${d.kr}</span><span class="${(S.hype[s.t] || 1) >= 1 ? 'up' : 'down'}">${Math.round((S.hype[s.t] || 1) * 100)} %</span></div>` : ''}
        ${posted ? '<p class="tiny muted">📸 Story déjà postée aujourd’hui.</p>' : this.costBtn('📸 Poster une story (+15 buzz)', Sim.storyCost(s), 'story', { k }, 'small wide')}</div>`;
    }

    if (Sim.has('fusion')) {
      const fo = Sim.fusionOption(li, f);
      if (fo) {
        const o = S.lots[li].slots[fo.fo];
        h += `<div class="card fusion"><h4>🧬 Fusion possible</h4><p>${this.bizName(s.t)} + ${this.bizName(o.t)} (${fo.fo > f ? 'au-dessus' : 'en dessous'}) → <b>${fo.combo.e} ${fo.combo.kr}</b> <span class="muted">${fo.combo.fr}</span></p>`;
        h += fo.ready ? this.costBtn('Fusionner', fo.cost, 'fuse', { li, f }) : `<p class="tiny muted">Les deux commerces doivent être au niveau 5 ou plus.</p>`;
        h += '</div>';
      }
    }

    const parts = [['Prix de base', won(d.price)], [`Niveau ${s.lvl}`, '×' + Sim.lvlMult(s.lvl).toFixed(2)]];
    if (Sim.has('ups')) parts.push(['Amélioration de prix', '×' + (1 + 0.2 * s.up[0]).toFixed(1)]);
    if (Sim.has('synergy')) parts.push(['Voisins', '+' + Math.round(syn.tot * 100) + ' %']);
    parts.push(['Satisfaction', '×' + (0.8 + 0.08 * s.sat).toFixed(2)], ['Équipe', '×' + (0.5 + 0.5 * er.eff).toFixed(2)]);
    if (Sim.groupSize() > 1) parts.push(['Taille des groupes', '×' + Sim.groupSize()]);
    parts.push(['Statut et succès', '×' + Sim.globalMult().toFixed(2)]);
    if (Sim.has('chain')) parts.push(['2차, 3차…', '×' + chainMult(2).toFixed(2) + ', ×' + chainMult(3).toFixed(2)]);
    h += `<div class="card slim">${this.det('calc' + k, '🧮 Comment est calculé ce que paie un client ?', parts.map(([a, b]) => `<div class="row tiny"><span>${a}</span><span>${b}</span></div>`).join(''))}</div>`;

    h += `<div class="card slim actions">`;
    if (Sim.has('convert')) h += `<button class="btn ghost small" data-a="convertMenu" data-k="${k}">🔄 Reconvertir</button>`;
    h += `<button class="btn ghost small danger" data-a="sell" data-k="${k}">🔑 Fermer ce commerce</button></div>`;
    return h;
  },

  // ═════════ Onglet Équipe ═════════
  pStaff() {
    const max = Sim.maxStaff();
    let h = `<div class="card"><div class="row"><span>👥 <b>${S.staff.length}</b> / ${max} employés</span><span>Salaires : <b>${won(Sim.totalWages())}</b> / nuit</span></div>
      <div class="two"><button class="btn primary" data-a="recruitOpen">➕ Recruter</button><button class="btn" data-a="assignOpen" ${S.staff.length ? '' : 'disabled'}>🧭 Affecter / déplacer</button></div></div>`;
    // qui travaille où
    h += `<div class="card"><h4>Qui travaille où ?</h4>`;
    const rows = [];
    Sim.each((s, li, f, k) => {
      const team = S.staff.filter(st => st.role === 'shift' && st.at === k);
      rows.push(`<div class="where"><div class="wh-biz">${this.bizName(s.t)} <small class="muted">${this.bldName(li)}, ${f + 1}F</small></div>
        ${team.map(st => `<button class="emp-chip" data-a="assignOpen" data-id="${st.id}">${st.e} ${U.esc(st.name)} <span>${SHIFTS[st.shift].e} ${SHIFTS[st.shift].fr}</span>${Sim.has('fatigue') ? `<span class="${st.fat > 60 ? 'red' : 'muted'}">😫 ${Math.round(st.fat)} %</span>` : ''}${st.out > 0 ? '<span class="red">burnout</span>' : ''}</button>`).join('') || `<button class="emp-chip empty" data-a="assignTo" data-k="${k}">Personne · ➕ affecter</button>`}</div>`);
    });
    h += rows.join('') || '<p class="muted tiny">Aucun commerce.</p>';
    const extra = S.staff.filter(st => st.role === 'flyers' || st.role === 'sns' || !st.role);
    if (extra.length) h += `<div class="where"><div class="wh-biz">Autres postes</div>${extra.map(st => `<button class="emp-chip ${st.role ? '' : 'warn'}" data-a="assignOpen" data-id="${st.id}">${st.e} ${U.esc(st.name)} <span>${this.jobText(st)}</span></button>`).join('')}</div>`;
    h += '</div>';
    h += `<div class="card">${this.det('staffhelp', '❓ Comment fonctionne l’équipe ?', `<p>Chaque commerce a besoin d’<b>1 employé par service</b> (2 dès le niveau 4, 3 dès le niveau 7). Les services : 🌅 Matin (6h–14h), 🌇 Soir (14h–22h), 🌙 Nuit (22h–6h).</p><p>Sans personne, un commerce tourne à 40 %. Bien staffé, il monte à 100 % (jusqu’à 120 % en sureffectif).</p><p>Place tes employés quand ton commerce est <b>ouvert</b> et qu’il a <b>le plus de clients</b> : la fenêtre d’affectation te le montre.</p>`)}</div>`;
    return h;
  },

  // ═════════ Onglet Rue ═════════
  pStreet() {
    const L = Sim.level();
    let h = '';
    const locked = S.lots.findIndex(l => l.kind === 'bld' && !l.unlocked);
    if (locked >= 0 && Sim.has('expand')) h += `<div class="card"><h4>🏗️ Nouvel immeuble</h4><p class="tiny muted">Encore ${S.lots.filter(l => l.kind === 'bld' && !l.unlocked).length} terrain(s) à construire.</p>${this.costBtn('Construire l’immeuble suivant', Sim.unlockBldCost(), 'unlockBld', { li: locked })}</div>`;
    const ents = S.lots.map((l, li) => [l, li]).filter(([l]) => l.kind === 'entry' && l.locked);
    if (ents.length && Sim.has('entries')) h += `<div class="card"><h4>🚏 Nouvelles entrées</h4>${ents.map(([l, li]) => `<div class="upg"><div><b>${ENTRIES[l.type].e} ${ENTRIES[l.type].fr}</b><div class="chips">${this.custDots(Object.fromEntries(Object.entries(ENTRIES[l.type].mix).map(([k, v]) => [k, v + .5])))}</div></div>${this.costBtn('', Sim.unlockEntryCost(), 'unlockEntry', { li }, 'small')}</div>`).join('')}</div>`;
    h += `<div class="card"><h4>✨ Équipements</h4>`;
    for (const u of STREET) {
      if (L < u.L) continue;
      const lv = S.street[u.id] || 0;
      h += `<div class="upg"><div><b>${u.e} ${u.fr}</b> <span class="pips">${lv}/${u.max}</span><div class="tiny muted">${u.desc}</div></div>
        ${lv < u.max ? this.costBtn('', Sim.streetCost(u), 'street', { id: u.id }, 'small') : '<span class="green tiny">MAX</span>'}</div>`;
    }
    const nextU = STREET.filter(u => u.L > L).sort((a, b) => a.L - b.L)[0];
    if (nextU) h += `<p class="tiny muted">🔒 Prochain équipement au niveau ${nextU.L}.</p>`;
    return h + '</div>';
  },

  // ═════════ Onglet Réseaux & tendances ═════════
  pSocial() {
    let h = '';
    if (Sim.has('trends')) {
      const types = Sim.unlockedTypes().sort((a, b) => (S.hype[b] || 1) - (S.hype[a] || 1));
      h += `<div class="card"><h3>📈 Tendances</h3><p class="tiny muted">La hype multiplie l’attractivité de tous les commerces d’un type. 100 % = normal.</p>`;
      if (S.rumor) h += `<p class="tip">👀 Rumeur : ${this.bizName(S.rumor.t)} pourrait exploser demain.</p>`;
      if (S.viral) h += `<p class="tip ${S.viral.stage === 'hot' ? 'hot' : 'warn'}">${S.viral.stage === 'hot' ? '🔥 Viral' : '📉 En chute'} : ${this.bizName(S.viral.t)} (encore ${S.viral.days} j)</p>`;
      h += types.map(t => {
        const v = S.hype[t] || 1, tg = S.hypeTarget[t] || 1, hist = S.hypeHist[t] || [];
        const arrow = tg > v + 0.02 ? '<span class="up">▲</span>' : tg < v - 0.02 ? '<span class="down">▼</span>' : '<span class="muted">•</span>';
        return `<div class="row trend"><span>${this.bizName(t)}</span><span>${this.spark(hist)} ${arrow} <b class="${v >= 1 ? 'up' : 'down'}">${Math.round(v * 100)} %</b></span></div>`;
      }).join('');
      h += '</div>';
    }
    h += `<div class="card"><h3>📱 Tes commerces</h3>`;
    const rows = [];
    Sim.each((s, li, f, k) => {
      const cm = S.staff.filter(st => st.role === 'sns' && st.at === k).length;
      rows.push(`<div class="upg"><div><b>${this.bizName(s.t)}</b> <span class="tiny muted">${fmt(s.fol)} abonnés${cm ? ' · 📱 ' + cm + ' community manager' : ''}</span><div>${this.bar(s.buzz, '#ff5fa2')} <span class="tiny">buzz ${Math.round(s.buzz)}</span></div></div>
        ${s.story === S.day ? '<span class="tiny muted">posté ✓</span>' : this.costBtn('📸', Sim.storyCost(s), 'story', { k }, 'small')}</div>`);
    });
    h += rows.join('') || '<p class="muted">Aucun commerce.</p>';
    h += '</div>';
    h += `<div class="card"><h4>📰 Fil d’actus</h4>${S.news.slice(0, 15).map(n => `<div class="news"><span class="muted tiny">Jour ${n.d + 1}</span> ${n.txt}</div>`).join('')}</div>`;
    return h;
  },
  spark(hist) {
    if (hist.length < 2) return '';
    const w = 60, hgt = 16, max = 2.3, min = 0.4, y1 = (hgt - (1 - min) / (max - min) * hgt).toFixed(1);
    const pts = hist.map((v, i) => `${(i / (hist.length - 1) * w).toFixed(1)},${(hgt - (v - min) / (max - min) * hgt).toFixed(1)}`).join(' ');
    return `<svg class="spark" width="${w}" height="${hgt}" viewBox="0 0 ${w} ${hgt}"><line x1="0" x2="${w}" y1="${y1}" y2="${y1}" stroke="#555" stroke-dasharray="2 2"/><polyline points="${pts}" fill="none" stroke="#ff5fa2" stroke-width="1.5"/></svg>`;
  },

  // ═════════ Onglet Banque ═════════
  pBank() {
    let h = '';
    const charges = Sim.totalRent() + Sim.totalWages() + Sim.totalInterest();
    h += `<div class="card"><h3>🌙 Charges de cette nuit</h3>
      <div class="row"><span>Loyers</span><span>${won(Sim.totalRent())}</span></div>
      <div class="row"><span>Salaires</span><span>${won(Sim.totalWages())}</span></div>
      ${Sim.has('bank') ? `<div class="row"><span>Intérêts bancaires</span><span>${won(Sim.totalInterest())}</span></div>` : ''}
      <div class="row total"><span>Total à minuit</span><b class="${S.money < charges ? 'red' : ''}">${won(charges)}</b></div>
      ${S.money < charges ? '<p class="tip warn">⚠️ Tu n’as pas assez pour payer cette nuit ! Le manque sera avancé de force par les usuriers.</p>' : ''}</div>`;
    if (S.sachae.debt > 0) {
      h += `<div class="card danger-card"><h3>🕶️ Dette aux usuriers (사채)</h3>
        <div class="row"><span>Montant</span><b>${won(S.sachae.debt)}</b></div>
        <div class="row"><span>Intérêts</span><span>+10 % chaque nuit</span></div>
        <div class="row"><span>Avertissements</span><b class="red">${S.sachae.strikes}/3</b></div>
        <p class="tiny">Chaque nuit où la dette n’est pas soldée = un avertissement. Au 3ᵉ : <b>game over</b>.</p>
        <button class="btn danger wide" data-a="sachae" ${S.money <= 0 ? 'disabled' : ''}>Rembourser ${won(Math.min(S.money, S.sachae.debt))}</button></div>`;
    }
    if (Sim.has('bank')) {
      h += `<div class="card"><h4>📄 Tes prêts (${S.loans.length}/3)</h4>`;
      h += S.loans.map((L, i) => `<div class="upg"><div><b>${won(L.amt)}</b><div class="tiny muted">${(L.rate * 100).toFixed(0)} % par nuit → ${won(L.amt * L.rate)}</div></div>${this.costBtn('Rembourser', L.amt, 'repay', { i }, 'small')}</div>`).join('') || '<p class="muted tiny">Aucun prêt en cours.</p>';
      h += '</div>';
      if (S.loans.length < 3) {
        const base = Sim.loanBase();
        h += `<div class="card"><h4>💳 Offres de la banque</h4><p class="tiny muted">Le montant dépend de tes revenus récents.</p>`;
        h += LOAN_OFFERS.map((o, i) => `<div class="upg"><div><b>${o.e} ${o.fr} : ${won(Math.round(base * o.m))}</b><div class="tiny muted">${(o.rate * 100).toFixed(0)} % par nuit → ${won(base * o.m * o.rate)}</div></div><button class="btn small" data-a="loan" data-i="${i}">Emprunter</button></div>`).join('');
        h += '</div>';
      }
    }
    return h;
  },

  // ═════════ Onglet Stats ═════════
  pStats() {
    const hist = S.history;
    const best = hist.reduce((m, x) => Math.max(m, x.rev), 0);
    let h = `<div class="card">
      <div class="row"><span>Aujourd’hui</span><b class="green">+${won(S.today.rev)}</b></div>
      <div class="row"><span>Hier</span><span>${hist.length ? won(hist[hist.length - 1].rev) : '—'}</span></div>
      <div class="row"><span>Meilleure journée</span><span>${won(best)}</span></div>
      <div class="row"><span>Gagné au total</span><span>${won(S.lifetime)}</span></div></div>`;
    const rh = S.today.revHour, mx = Math.max(1, ...rh), hn = Math.floor(S.hour);
    h += `<div class="card"><h4>🕐 Revenus heure par heure (aujourd’hui)</h4><div class="chart">${rh.map((v, i) => `<i class="${i === hn ? 'now' : ''}" style="height:${(v / mx * 100).toFixed(0)}%" title="${i}h : ${won(v)}"></i>`).join('')}</div><div class="chart-x"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div></div>`;
    if (hist.length) {
      const last = hist.slice(-14), m2 = Math.max(1, ...last.map(x => Math.max(x.rev, x.cost)));
      h += `<div class="card"><h4>📅 Derniers jours <span class="tiny"><span class="green">■ gains</span> <span class="red">■ charges</span></span></h4><div class="chart days">${last.map(x => `<span><i style="height:${(x.rev / m2 * 100).toFixed(0)}%" title="Jour ${x.day + 1} : +${won(x.rev)}"></i><i class="c" style="height:${(x.cost / m2 * 100).toFixed(0)}%" title="Charges : ${won(x.cost)}"></i></span>`).join('')}</div></div>`;
    }
    const rows = []; Sim.each((s, li, f) => rows.push([s, li, f]));
    rows.sort((a, b) => b[0].todayRev - a[0].todayRev);
    const m3 = Math.max(1, ...rows.map(r => r[0].todayRev));
    h += `<div class="card"><h4>🏢 Par commerce (aujourd’hui)</h4>${rows.map(([s, li, f]) => `<div class="row tiny"><span>${this.bizName(s.t)} <span class="muted">${f + 1}F</span></span><span>${this.bar(s.todayRev / m3 * 100, BIZ[s.t].col)} ${won(s.todayRev)}</span></div>`).join('')}</div>`;
    const vis = S.today.visits, m4 = Math.max(1, ...Object.values(vis));
    h += `<div class="card"><h4>🎨 Clients servis aujourd’hui</h4>${Object.entries(CUSTOMERS).map(([t, c]) => `<div class="row tiny"><span><span class="cdot" style="--c:${c.color}"></span>${c.fr}</span><span>${this.bar((vis[t] || 0) / m4 * 100, c.color)} ${fmt(vis[t] || 0)}</span></div>`).join('')}</div>`;
    return h;
  },

  // ═════════ Onglet Statut ═════════
  pDistrict() {
    const L = Sim.level(), T = titleOf(L), cur = levelThreshold(L), next = levelThreshold(L + 1);
    const D = Sim.dist();
    let h = `<div class="card bizhead" style="--nc:#ffd23f"><div class="neon">👑 ${T.kr}</div><div class="muted">${T.fr} · niveau ${L}</div>
      <div class="row"><span>Vers le niveau ${L + 1}</span><span>${won(S.lifetime)} / ${won(next)}</span></div>${this.bar((S.lifetime - cur) / (next - cur) * 100, '#ffd23f')}
      <div class="row"><span>Bonus de statut</span><span class="green">+${(L - 1) * 3} % de revenus</span></div>
      ${S.rep ? `<div class="row"><span>Réputation</span><span class="green">${S.rep} pt → +${S.rep * 10} %</span></div>` : ''}
      <div class="row"><span>Succès</span><span class="green">${Object.keys(S.ach).length} → +${Object.keys(S.ach).length} %</span></div></div>`;
    // prochaines nouveautés
    const up = [];
    for (let l = L + 1; l <= L + 3; l++) { const t = TRACK[l]; if (t) up.push(`<div class="row tiny"><span>Niveau ${l}</span><span>${t.title || (t.biz ? this.bizName(t.biz) + ' ' + BIZ[t.biz].fr : '')}</span></div>`); }
    if (up.length) h += `<div class="card"><h4>🔜 Prochaines nouveautés</h4>${up.join('')}</div>`;
    // déjà débloqué
    const done = [];
    for (let l = 2; l <= L; l++) { const t = TRACK[l]; if (t) done.push(`<div class="row tiny"><span>✅ Niveau ${l}</span><span>${t.title || this.bizName(t.biz)}</span></div>`); }
    if (done.length) h += `<div class="card">${this.det('done', `📜 Déjà débloqué (${done.length})`, done.reverse().join(''))}</div>`;
    h += `<div class="card"><h4>📍 ${D.e} ${D.kr} (${D.fr})</h4><p class="tiny muted">${D.desc}</p></div>`;
    if (Sim.has('prestige')) {
      const g = Sim.repGain();
      h += `<div class="card"><h3>🚚 Déménager</h3><p class="tiny">Revends tout ce quartier contre <b>+${g} réputation</b> (selon les ${won(S.runEarnings)} gagnés ici). Chaque point = +10 % de revenus pour toujours.</p>`;
      if (S.loans.length || S.sachae.debt > 0) h += `<p class="tip warn">Rembourse d’abord tous tes prêts et dettes.</p>`;
      else if (g < 1) h += `<p class="tip">Gagne encore un peu dans ce quartier pour obtenir au moins 1 point de réputation.</p>`;
      h += DISTRICT_ORDER.map(id => {
        const d = DISTRICTS[id], ok = d.rep <= S.rep + g;
        return `<div class="upg ${ok ? '' : 'locked'}"><div><b>${d.e} ${d.kr} · ${d.fr}</b> ${id === S.districtId ? '<span class="tiny muted">(actuel)</span>' : ''}<div class="tiny muted">${d.desc} Dépenses ×${d.spend}, coûts ×${d.cost}.${ok ? '' : ' 🔒 ' + d.rep + ' de réputation requis.'}</div></div>
          ${ok ? `<button class="btn small" data-a="relocate" data-id="${id}" ${Sim.canRelocate() ? '' : 'disabled'}>Y aller</button>` : ''}</div>`;
      }).join('');
      h += '</div>';
    }
    return h;
  },

  // ═════════ Onglet Succès ═════════
  pAch() {
    const n = Object.keys(S.ach).length;
    let h = `<div class="card"><b>${n}</b> / ${ACH.length} succès · <span class="green">+${n} % de revenus</span></div><div class="achgrid">`;
    const sorted = [...ACH].sort((a, b) => (S.ach[b.id] ? 1 : 0) - (S.ach[a.id] ? 1 : 0));
    h += sorted.map(a => `<div class="ach ${S.ach[a.id] ? 'on' : ''}"><span class="ae">${a.e}</span><div><b>${a.name}</b><div class="tiny">${a.desc}</div></div></div>`).join('');
    return h + '</div>';
  },

  // ═════════ Onglet Guide ═════════
  pGuide() {
    return GUIDE.map((g, i) => (!g.f || Sim.has(g.f)) ? `<div class="card slim">${this.det('g' + i, g.t, `<p>${g.x}</p>`)}</div>` : '').join('');
  },

  // ═════════ Onglet Options ═════════
  pSettings() {
    return `<div class="card"><h3>⚙️ Options</h3>
      <label class="toggle"><input type="checkbox" data-a="gains" ${S.ui.showGains ? 'checked' : ''}> Afficher chaque gain sur la carte (plus chargé)</label>
      <p class="tiny muted">La partie est sauvegardée automatiquement dans ce navigateur toutes les 10 secondes. Elle ne tourne que lorsque la page est ouverte.</p>
      <button class="btn wide" data-a="save">💾 Sauvegarder maintenant</button>
      <button class="btn wide" data-a="exportOpen">📤 Exporter ma sauvegarde</button>
      <button class="btn wide" data-a="importOpen">📥 Importer une sauvegarde</button>
      <button class="btn wide danger" data-a="reset">🗑️ Tout effacer et recommencer</button></div>
      <div class="card tiny muted">동네 Dongne · jeu incrémental · parties perdues contre les usuriers : ${S.gameOvers}</div>`;
  },
};
