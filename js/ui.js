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
const FEAT_FR = {
  staff: '👥 Équipe & recrutement', ups: '🛠️ Améliorations de commerce', street: '🛣️ Aménagement de la rue', stats: '📊 Statistiques',
  seasons: '🌸 Saisons coréennes', entries: '🚌 Nouvelles entrées', social: '📱 Réseaux sociaux', trends: '📈 Tendances',
  buyBld: '🏠 Achat d’immeubles', bank: '🏦 Banque', auto: '🤖 Planning automatique', fusion: '🧬 Fusions', prestige: '🚚 Déménagement (prestige)',
  convert: '🔄 Reconversion', rivals: '⚔️ Concurrents',
};
const UP_DESC = ['+20 % de prix par niveau', 'places en plus par niveau', '+0,3 de satisfaction et +5 % d’attractivité par niveau'];
const HINTS = {
  full: ['만석 : c’est plein !', 'Un de tes commerces affiche <b>만석</b> (complet) : il refuse des clients. Monte-le de niveau (+15 % de capacité) ou achète l’amélioration de capacité (2ᵉ amélioration) dès qu’elle est disponible.'],
  hoesik: ['회식 : le vendredi des salariés', 'Chaque <b>vendredi soir</b>, les collègues de bureau sortent ensemble : c’est le <b>hoesik</b>. Trois fois plus de salariés dans la rue, et ils enchaînent une étape de plus que d’habitude. Les barbecues, noraebangs et pochas vont se régaler !'],
  season: ['🌸 Les saisons', 'Chaque mois (3 jours de jeu) apporte un événement coréen qui booste certains clients et certains commerces. Regarde la bannière en haut de la carte pour savoir ce qui marche en ce moment.'],
  burnout: ['😵 Burnout !', 'Un employé a atteint 100 % de fatigue : il est absent jusqu’à la fin de demain. Évite les doubles services, ou recrute des profils « 💪 Endurant ». Les employés récupèrent hors de leur service.'],
  viral: ['🔥 Un commerce devient viral', 'Une rumeur s’est confirmée : un type de commerce a sa hype multipliée par 2,2 pendant 2 jours… avant de s’effondrer. Si tu en as un, profite ! Sinon, c’est peut-être le moment d’en ouvrir (ou d’en reconvertir) un.'],
  rival: ['⚔️ Un concurrent arrive', 'Une franchise rivale s’installe pendant 4 jours et rend un de tes types de commerce moins attirant (−35 %). Dans la bannière en haut de la carte, tu peux payer une contre-campagne pour la chasser.'],
};

const UI = {
  tab: 'biz', sel: null, previewType: null, lastPanel: '', lastTabs: '', pointerDown: false,
  dialogs: [], modalKind: null, assign: null, pendingConfirm: null, openDet: new Set(),
  tickerI: 0, dragging: false,

  init() {
    document.addEventListener('click', e => this.onClick(e));
    const body = document.getElementById('panelBody');
    body.addEventListener('pointerdown', () => this.pointerDown = true);
    window.addEventListener('pointerup', () => setTimeout(() => this.pointerDown = false, 30));
    body.addEventListener('mouseover', e => {
      const el = e.target.closest('[data-preview]');
      this.previewType = el ? el.dataset.preview : null;
    });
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

  // ───────── Carte : clic, glisser, molette ─────────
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
    cv.addEventListener('click', e => {
      if (this.dragging) { this.dragging = false; return; }
      const p = R.toWorld(e), h = R.hit(p.x, p.y);
      this.sel = h; this.previewType = null;
      if (h) { this.tab = 'biz'; }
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
    flyer() { Sim.flyer(); },
    speed(d) { S.speed = +d.v; if (S.speed === 5) S.life.usedX5++; },
    legend() { S.ui.legendOpen = !S.ui.legendOpen; },
    sel(d) { this.sel = { li: +d.li, f: d.f !== undefined ? +d.f : undefined }; this.tab = 'biz'; this.scrollMapTo(+d.li); },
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
    hire(d) { Sim.hire(+d.i); },
    reroll() { Sim.reroll(); },
    fire(d) { const st = S.staff.find(x => x.id === +d.id); this.confirm('Renvoyer ' + (st ? st.name : '') + ' ?', 'Cet employé quittera définitivement ton équipe.', () => Sim.fire(+d.id)); },
    assignOpen(d) { this.openAssign(+d.id); },
    asRole(d) { this.assign.role = d.role === 'none' ? null : d.role; this.renderAssign(); },
    asAt(d) { this.assign.at = +d.k; this.renderAssign(); },
    asShift(d) { this.assign.shift = d.s; this.renderAssign(); },
    asOk() { const a = this.assign; Sim.assign(a.id, a.role, a.at, a.shift); this.closeModal(); },
    auto(d) { Sim.toggleAuto(+d.k); },
    story(d) { Sim.postStory(+d.k); },
    loan(d) { Sim.takeLoan(+d.i); },
    repay(d) { Sim.repayLoan(+d.i); },
    sachae() { Sim.repaySachae(); },
    rival() { Sim.counterRival(); },
    relocate(d) {
      const D = DISTRICTS[d.id];
      this.confirm(`Déménager à ${D.kr} (${D.fr}) ?`, `Tu revends <b>tout</b> ton quartier actuel (commerces, équipe, rue, argent) et tu gagnes <b>+${Sim.repGain()} réputation</b> (+10 % de revenus par point, pour toujours). Tu gardes ton statut, tes succès et tes commerces débloqués.`, () => Sim.relocate(d.id));
    },
    closeModal() { this.closeModal(); },
    confirmOk() { const fn = this.pendingConfirm; this.pendingConfirm = null; this.closeModal(); if (fn) fn(); },
    restart() { newGame(); S.gameOvers++; Sim.init(); R.rebuild(); this.sel = null; this.closeModal(); },
    save() { this.toast(saveGame() ? '💾 Partie sauvegardée' : '⚠️ Impossible de sauvegarder (navigation privée ?)'); },
    exportOpen() {
      this.showModal(`<h3>📤 Exporter ma sauvegarde</h3><p class="muted">Copie ce code et garde-le précieusement (fichier texte, mail…). Il te permet de récupérer ta partie sur un autre navigateur.</p>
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
  showModal(html, kind) {
    document.getElementById('modalBox').innerHTML = html;
    document.getElementById('modal').classList.remove('hidden');
    this.modalKind = kind;
  },
  closeModal() {
    document.getElementById('modal').classList.add('hidden');
    this.modalKind = null;
    if (this.dialogs.length) setTimeout(() => this.nextDialog(), 150);
  },
  queueDialog(title, html, btn) {
    this.dialogs.push({ title, html, btn });
    if (!this.modalKind) this.nextDialog();
  },
  nextDialog() {
    if (this.modalKind || !this.dialogs.length) return;
    const d = this.dialogs.shift();
    this.showModal(`<div class="dlg"><div class="dlg-ava">👴</div><div class="dlg-body"><div class="dlg-name">박 삼촌 · Oncle Park</div>
      <h3>${d.title}</h3><div class="dlg-text">${d.html}</div></div></div>
      <div class="modal-actions"><button class="btn primary" data-a="closeModal">${d.btn || 'Compris !'}</button></div>`, 'dialog');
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
    if (n === 0) this.queueDialog('📞 Un appel inconnu…', `Tu n’avais pas assez d’argent pour payer tes charges cette nuit. Des <b>사채업자 (usuriers)</b> ont « gentiment » avancé la différence : <b>${won(S.sachae.debt)}</b>.<br><br>Leur taux : <b>10 % par jour</b>. Tu as <b>3 nuits</b> pour tout rembourser (bouton rouge en haut de la carte). Sinon… ils viendront régler ça eux-mêmes.`, 'Je vais payer…');
    else if (n === 1) this.queueDialog('😠 Premier avertissement', `Les usuriers ne sont pas contents. Ta dette est maintenant de <b>${won(S.sachae.debt)}</b>.<br><br>Plus que <b>2 nuits</b> pour rembourser.`);
    else if (n === 2) {
      let victim = null; Sim.each(s => { if (!victim || Math.random() < 0.5) victim = s; });
      if (victim) { victim.sat = 1; victim.buzz = 0; }
      this.queueDialog('💢 Dernier avertissement', `Cette nuit, des hommes en costume noir ont saccagé ${victim ? 'ton ' + BIZ[victim.t].e + ' ' + BIZ[victim.t].kr + ' (satisfaction effondrée)' : 'ta devanture'}.<br><br>Dette : <b>${won(S.sachae.debt)}</b>. <b>C’est ta dernière nuit.</b> Rembourse TOUT, ou c’est fini.`);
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
    this.showModal(`<h3>🔄 Reconvertir ${BIZ[s.t].e} ${BIZ[s.t].kr}</h3><p class="muted">Le commerce garde son emplacement, perd 3 niveaux (min. 1) et ses améliorations. Prix : la moitié d’une ouverture.</p><div class="opt-list">${rows}</div><div class="modal-actions"><button class="btn" data-a="closeModal">Annuler</button></div>`, 'convert');
  },
  openAssign(id) {
    const st = S.staff.find(x => x.id === id); if (!st) return;
    this.assign = { id, role: st.role || 'shift', at: st.at, shift: st.shift || 'S' };
    this.renderAssign();
  },
  renderAssign() {
    const a = this.assign, st = S.staff.find(x => x.id === a.id);
    const roles = [['shift', '🧑‍🍳 Service en commerce'], ['flyers', '📣 Flyers dans la rue']];
    if (Sim.has('social')) roles.splice(1, 0, ['sns', '📱 Community manager']);
    roles.push(['none', '💤 Au repos']);
    let html = `<h3>${st.e} Affecter ${U.esc(st.name)}</h3>`;
    html += `<div class="lbl">Rôle</div><div class="seg">${roles.map(([r, n]) => `<button class="${(a.role || 'none') === r ? 'on' : ''}" data-a="asRole" data-role="${r}">${n}</button>`).join('')}</div>`;
    if (a.role === 'shift' || a.role === 'sns') {
      const list = [];
      Sim.each((s, li, f, k) => list.push(`<button class="${a.at === k ? 'on' : ''}" data-a="asAt" data-k="${k}">${BIZ[s.t].e} ${BIZ[s.t].kr} <small>${this.bldName(li)} · ${f + 1}F</small></button>`));
      html += `<div class="lbl">Commerce</div><div class="seg wrap">${list.join('') || '<span class="muted">Aucun commerce</span>'}</div>`;
    }
    if (a.role === 'shift' || a.role === 'flyers') {
      html += `<div class="lbl">Service</div><div class="seg wrap">${Object.entries(SHIFTS).map(([k, v]) => `<button class="${a.shift === k ? 'on' : ''}" data-a="asShift" data-s="${k}">${v.e} ${v.fr}<small>${v.h}</small></button>`).join('')}</div>`;
      if (a.role === 'shift' && a.at != null && Sim.slot(a.at)) {
        const d = BIZ[Sim.slot(a.at).t];
        html += `<p class="tip">💡 ${d.e} ${d.kr} : ${this.openTxt(d)}, pic d’affluence vers <b>${U.hh(d.peaks[0][0])}</b>. ${Sim.slot(a.at).auto ? '🤖 Ce commerce est en planning auto : le manager choisira le service chaque nuit.' : ''}</p>`;
      }
      if (a.shift === 'MS' || a.shift === 'SN') html += `<p class="tip warn">⚠️ Un double service fatigue énormément : risque de burnout.</p>`;
    }
    if (a.role === 'sns') html += `<p class="tip">📱 Le community manager fait monter le buzz du commerce choisi de 10h à 22h.</p>`;
    if (a.role === 'flyers') html += `<p class="tip">📣 Pendant son service, il distribue des flyers : +${Math.round(15 * st.skill / 3 * (st.trait === 'loud' ? 2 : 1))} % de passants dans toute la rue.</p>`;
    const ok = !a.role || a.role === 'flyers' || a.at != null;
    html += `<div class="modal-actions"><button class="btn" data-a="closeModal">Annuler</button><button class="btn primary" data-a="asOk" ${ok ? '' : 'disabled'}>Valider</button></div>`;
    this.showModal(html, 'assign');
  },

  // ───────── Notifications ─────────
  toast(msg) {
    const box = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = 'toast'; el.innerHTML = msg;
    box.appendChild(el);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => el.classList.add('out'), 3200);
    setTimeout(() => el.remove(), 3700);
  },
  onNews(txt) {
    const t = document.getElementById('tickerText');
    if (!t) return;
    t.textContent = txt; t.classList.remove('slide'); void t.offsetWidth; t.classList.add('slide');
    this.tickerI = 0;
  },
  rotateTicker() {
    if (!S || !S.news.length) return;
    const n = S.news[this.tickerI % Math.min(8, S.news.length)];
    this.tickerI++;
    const t = document.getElementById('tickerText');
    t.textContent = n.txt; t.classList.remove('slide'); void t.offsetWidth; t.classList.add('slide');
  },

  // ───────── Rafraîchissement ─────────
  refresh(force) {
    if (!S) return;
    this.renderTop();
    this.renderOverlay();
    if (!force && this.pointerDown) return;
    const tabs = this.renderTabs();
    if (tabs !== this.lastTabs) { document.getElementById('tabs').innerHTML = tabs; this.lastTabs = tabs; }
    let html;
    try { html = this.panel(); } catch (e) { console.error(e); html = '<div class="card">Erreur d’affichage</div>'; }
    if (html !== this.lastPanel) { document.getElementById('panelBody').innerHTML = html; this.lastPanel = html; }
  },
  renderTop() {
    const L = Sim.level(), T = titleOf(L), wd = Sim.weekday();
    document.getElementById('money').textContent = won(S.money);
    document.getElementById('rate').textContent = '≈ +' + fmt(Sim.earnEma * 60) + ' ₩/min';
    const hh = Math.floor(S.hour), mm = Math.floor((S.hour % 1) * 6) * 10;
    const icon = (S.hour >= 6 && S.hour < 19) ? '☀️' : '🌙';
    document.getElementById('clock').innerHTML = `<b>${icon} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</b><span>${WEEKDAYS[wd][0]} ${WEEKDAYS[wd][1]} · Jour ${S.day + 1}${Sim.has('seasons') ? ' · ' + MONTHS[Sim.month()] : ''}</span>`;
    const cur = levelThreshold(L), next = levelThreshold(L + 1);
    const pct = U.clamp((S.lifetime - cur) / (next - cur) * 100, 0, 100);
    document.getElementById('status').innerHTML = `<span class="lv">Lv ${L}</span><span class="tt">${T.kr}<small>${T.fr}</small></span><span class="pbar"><i style="width:${pct}%"></i></span>`;
    const sp = [[0, '⏸'], [1, '▶'], [2, '▶▶'], [5, '×5']];
    const spHtml = sp.map(([v, l]) => `<button class="${S.speed === v ? 'on' : ''}" data-a="speed" data-v="${v}" title="Vitesse ${v}">${l}</button>`).join('');
    const spEl = document.getElementById('speed');
    if (spEl.dataset.h !== spHtml) { spEl.innerHTML = spHtml; spEl.dataset.h = spHtml; }
  },
  renderOverlay() {
    // légende
    const lg = document.getElementById('legend');
    let h = `<div class="lg-head" data-a="legend">${S.ui.legendOpen ? '▾' : '▸'} Clients <span class="muted">· 1 point = ${Sim.groupSize()}</span></div>`;
    if (S.ui.legendOpen) h += Object.values(CUSTOMERS).map(c => `<div class="lg-row"><span class="cdot" style="--c:${c.color}"></span>${c.fr} <span class="muted">${c.kr}</span></div>`).join('');
    if (lg.dataset.h !== h) { lg.innerHTML = h; lg.dataset.h = h; }
    // bannières
    const b = [];
    if (S.sachae.debt > 0) b.push(`<div class="chip danger">🕶️ Usuriers : ${won(S.sachae.debt)} · ⚠️ ${S.sachae.strikes}/3 <button data-a="sachae">Rembourser</button></div>`);
    const se = Sim.season();
    if (se) b.push(`<div class="chip" title="${se.desc}">${se.e} ${se.kr} · ${se.fr}</div>`);
    if (Sim.isHoesik()) b.push(`<div class="chip hot">🍶 회식 du vendredi : salariés ×3</div>`);
    else if (Sim.weekday() >= 5) b.push(`<div class="chip">🎉 Week-end : jeunes ×1,3</div>`);
    if (S.viral && S.viral.stage === 'hot') b.push(`<div class="chip hot">🔥 Viral : ${BIZ[S.viral.t].e} ${BIZ[S.viral.t].kr}</div>`);
    else if (S.rumor) b.push(`<div class="chip">👀 Rumeur : ${BIZ[S.rumor.t].e} ${BIZ[S.rumor.t].kr} demain ?</div>`);
    if (S.rival) b.push(`<div class="chip danger">⚔️ ${U.esc(S.rival.name)} (${S.rival.days} j) <button data-a="rival" ${S.money < Sim.rivalCost() ? 'disabled' : ''}>Contre-campagne ${won(Sim.rivalCost())}</button></div>`);
    const bh = b.join('');
    const be = document.getElementById('banners');
    if (be.dataset.h !== bh) { be.innerHTML = bh; be.dataset.h = bh; }
    // objectif du tutoriel
    const goal = Tut.goal(), ob = document.getElementById('objective');
    ob.classList.toggle('hidden', !goal);
    if (goal && ob.dataset.h !== goal) { ob.innerHTML = '📌 ' + goal; ob.dataset.h = goal; }
  },
  renderTabs() {
    return TABS.filter(t => !t.feat || Sim.has(t.feat) || (t.id === 'bank' && S.sachae.debt > 0)).map(t => {
      const isNew = t.feat && !S.seen['tab_' + t.id];
      return `<button class="${this.tab === t.id ? 'on' : ''}" data-a="tab" data-tab="${t.id}">${t.e}<span>${t.fr}</span>${isNew ? '<i class="new">NEW</i>' : ''}</button>`;
    }).join('');
  },
  panel() {
    switch (this.tab) {
      case 'staff': return this.pStaff();
      case 'street': return this.pStreet();
      case 'social': return this.pSocial();
      case 'bank': return this.pBank();
      case 'stats': return this.pStats();
      case 'district': return this.pDistrict();
      case 'ach': return this.pAch();
      case 'guide': return this.pGuide();
      case 'settings': return this.pSettings();
      default: return this.pBiz();
    }
  },

  // ───────── Petits composants ─────────
  costBtn(label, cost, a, data, extra) {
    const attrs = Object.entries(data || {}).map(([k, v]) => `data-${k}="${v}"`).join(' ');
    return `<button class="btn buy ${extra || ''}" data-a="${a}" ${attrs} ${S.money < cost ? 'disabled' : ''}>${label}<b>${won(cost)}</b></button>`;
  },
  bar(pct, col) { return `<span class="bar"><i style="width:${U.clamp(pct, 0, 100)}%;background:${col || 'var(--accent)'}"></i></span>`; },
  stars(v) { const n = Math.round(v); return `<span class="stars">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span> ${v.toFixed(1).replace('.', ',')}`; },
  det(id, sum, content) { return `<details data-det="${id}" ${this.openDet.has(id) ? 'open' : ''}><summary>${sum}</summary><div class="det">${content}</div></details>`; },
  custDots(likes) {
    return Object.entries(likes).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1])
      .map(([t]) => `<span class="cchip"><span class="cdot" style="--c:${CUSTOMERS[t].color}"></span>${CUSTOMERS[t].fr}</span>`).join('');
  },
  openTxt(d) { return d.open ? `ouvert ${d.open[0]}h–${d.open[1] % 24}h` : 'ouvert 24h/24'; },
  bldName(li) { let n = 0; for (let i = 0; i <= li; i++) if (S.lots[i].kind === 'bld') n++; return 'Imm. ' + n; },
  relTxt(li, f, nl, nf) { return nl === li ? (nf > f ? 'au-dessus' : 'en dessous') : (nl < li ? 'à gauche' : 'à droite'); },
  bizName(t) { return `${BIZ[t].e} ${BIZ[t].kr}`; },

  // ═════════ Onglet Commerce ═════════
  pBiz() {
    if (!this.sel) return this.pBizOverview();
    const li = this.sel.li, l = S.lots[li];
    if (!l) { this.sel = null; return this.pBizOverview(); }
    if (l.kind === 'entry') return this.pEntry(l, li);
    if (!l.unlocked) return this.pLocked(l, li);
    if (this.sel.f === undefined || this.sel.f === null || this.sel.f >= l.floors) return this.pBuilding(l, li);
    const f = this.sel.f, s = l.slots[f];
    return (s ? this.pSlot(s, li, f) : this.pEmpty(li, f)) + this.pBldFooter(l, li);
  },
  pBizOverview() {
    let h = `<div class="card intro"><h3>👆 Clique sur un étage</h3><p>Choisis un étage sur la carte pour voir ton commerce ou en ouvrir un nouveau. Les étages <b class="red">임대</b> sont à louer.</p></div>`;
    const rows = [];
    Sim.each((s, li, f, k) => rows.push(`<button class="opt-line" data-a="sel" data-li="${li}" data-f="${f}"><span>${this.bizName(s.t)} <small class="muted">${this.bldName(li)} · ${f + 1}F · Lv${s.lvl}</small></span><span>+${won(s.todayRev)}</span></button>`));
    h += `<div class="card"><h4>Tes commerces (${rows.length})</h4><div class="opt-list">${rows.join('') || '<p class="muted">Aucun commerce pour l’instant.</p>'}</div></div>`;
    const locked = S.lots.findIndex(l => l.kind === 'bld' && !l.unlocked);
    if (locked >= 0) h += `<div class="card"><h4>🏗️ Agrandir la rue</h4><p class="muted">Construis l’immeuble suivant pour avoir plus d’étages à louer.</p>${this.costBtn('Construire un immeuble', Sim.unlockBldCost(), 'unlockBld', { li: locked })}</div>`;
    return h;
  },
  pEntry(l, li) {
    const E = ENTRIES[l.type];
    let h = `<div class="card"><h3>${E.e} ${l.type === 'metro' ? Sim.dist().kr + '역 · ' : ''}${E.fr}</h3><p>Les clients arrivent dans la rue par ici. Types de clients :</p><div class="chips">${this.custDots(Object.fromEntries(Object.entries(E.mix).map(([k, v]) => [k, v + 0.5])))}</div>`;
    if (l.locked) {
      h += Sim.has('entries') ? `<p class="muted">Ouvre cette entrée pour amener de nouveaux clients dans la rue.</p>${this.costBtn('Ouvrir cette entrée', Sim.unlockEntryCost(), 'unlockEntry', { li })}` : `<p class="muted">🔒 Les nouvelles entrées se débloquent au niveau de statut ${FEAT.entries}.</p>`;
    }
    return h + '</div>';
  },
  pLocked(l, li) {
    return `<div class="card"><h3>🏗️ Terrain à construire</h3><p>Ici peut s’élever un immeuble de <b>${l.floors} étages</b>, soit ${l.floors} nouveaux locaux à louer.</p>${this.costBtn('Construire l’immeuble', Sim.unlockBldCost(), 'unlockBld', { li })}<p class="tiny muted">Chaque nouvel immeuble coûte plus cher que le précédent.</p></div>`;
  },
  pBuilding(l, li) {
    let h = `<div class="card"><h3>🏢 ${this.bldName(li)} · ${l.floors} étages</h3><div class="opt-list">`;
    for (let f = l.floors - 1; f >= 0; f--) {
      const s = l.slots[f];
      h += `<button class="opt-line" data-a="sel" data-li="${li}" data-f="${f}"><span>${f + 1}F · ${s ? this.bizName(s.t) + ' Lv' + s.lvl : '<span class="red">임대 à louer</span>'}</span><span>›</span></button>`;
    }
    return h + '</div></div>' + this.pBldFooter(l, li);
  },
  pBldFooter(l, li) {
    let h = `<div class="card slim"><div class="row"><span>🏢 ${this.bldName(li)}</span><span>${l.owned ? '🏠 Propriétaire (+5 %)' : 'Loyer : ' + won(Sim.bldRent(li)) + '/jour'}</span></div>`;
    if (!l.owned && Sim.has('buyBld')) h += this.costBtn('🏠 Acheter l’immeuble (plus de loyer, +5 % de revenus)', Sim.buyBldCost(li), 'buyBld', { li }, 'small');
    return h + '</div>';
  },
  pEmpty(li, f) {
    const L = Sim.level();
    const types = Sim.unlockedTypes().map(t => ({ t, syn: Sim.synergyAt(li, f, t), cost: Sim.buildCost(t) }))
      .sort((a, b) => (b.syn.tot - a.syn.tot) || (a.cost - b.cost));
    let h = `<div class="card intro"><h3>${this.bldName(li)} · ${f + 1}F — <span class="red">임대 À louer</span></h3>
      <p>Choisis quoi ouvrir. Sur la carte, les cadres pointillés montrent les <b>voisins</b> de cet étage ; ils deviennent <b class="green">verts</b> quand le commerce survolé aurait une synergie avec eux.</p></div>`;
    h += types.map(({ t, syn, cost }) => {
      const d = BIZ[t];
      const synTxt = syn.tot > 0 ? `<div class="syn">🔗 Synergie <b>+${Math.round(syn.tot * 100)} %</b> avec ${syn.list.map(x => this.bizName(x.t) + ' (' + this.relTxt(li, f, x.li, x.f) + ')').join(', ')}</div>` : '';
      const hype = Sim.has('trends') ? (S.hype[t] || 1) : 1;
      return `<div class="opt ${S.money < cost ? 'poor' : ''} ${syn.tot > 0 ? 'good' : ''}" data-preview="${t}" data-a="preview" data-t="${t}">
        <div class="opt-h"><span class="big">${d.e}</span><div><b>${d.kr}</b> <span class="muted">${d.fr}</span>${hype !== 1 ? ` <span class="${hype >= 1 ? 'up' : 'down'}">hype ${Math.round(hype * 100)} %</span>` : ''}
        <div class="tiny muted">${this.openTxt(d)} · pic vers ${U.hh(d.peaks[0][0])} · loyer ${won(Sim.rentOf(li, f, t))}/j</div></div></div>
        <div class="chips">${this.custDots(d.likes)}</div>${synTxt}
        ${this.costBtn('Ouvrir', cost, 'build', { t })}</div>`;
    }).join('');
    const next = BIZ_LIST.filter(b => b.L > L).sort((a, b) => a.L - b.L);
    if (next.length) h += `<div class="card slim muted">🔒 Au niveau de statut ${next[0].L} : ${next.filter(b => b.L === next[0].L).map(b => b.e + ' ' + b.kr).join(', ')}</div>`;
    return h;
  },
  pSlot(s, li, f) {
    const k = li * 10 + f, d = BIZ[s.t], open = U.inOpen(d.open, S.hour), occ = Sim.occ[k] || 0, cap = Sim.cap(s);
    const er = Sim.effAt(s, k, Math.floor(S.hour)), syn = Sim.synergyAt(li, f, s.t);
    const parts = {
      'Prix de base': won(d.price),
      [`Niveau ${s.lvl}`]: '×' + Sim.lvlMult(s.lvl).toFixed(2),
      'Amélioration de prix': '×' + (1 + 0.2 * s.up[0]).toFixed(2),
      'Synergies': '+' + Math.round(syn.tot * 100) + ' %',
      'Satisfaction': '×' + (0.8 + 0.08 * s.sat).toFixed(2),
      'Équipe (efficacité)': '×' + (0.5 + 0.5 * er.eff).toFixed(2),
      'Quartier': '×' + Sim.dist().spend,
      'Taille des groupes': '×' + Sim.groupSize(),
      'Statut, réputation, succès': '×' + Sim.globalMult().toFixed(2),
      '2차, 3차…': '×' + chainMult(2).toFixed(2) + ', ×' + chainMult(3).toFixed(2) + '…',
    };
    if (S.lots[li].owned) parts['Propriétaire'] = '×1,05';
    const est = d.price * Sim.lvlMult(s.lvl) * (1 + 0.2 * s.up[0]) * (1 + syn.tot) * (0.8 + 0.08 * s.sat) * (0.5 + 0.5 * er.eff) * Sim.dist().spend * Sim.groupSize() * Sim.globalMult() * (S.lots[li].owned ? 1.05 : 1);

    let h = `<div class="card bizhead" style="--nc:${d.col}"><div class="neon">${d.e} ${d.kr}</div><div class="muted">${d.fr} · ${this.bldName(li)} · ${f + 1}F</div>
      <div class="row"><span>Niveau <b>${s.lvl}</b>/10</span><span>${this.stars(s.sat)}</span></div>
      <div class="chips"><span class="chip2 ${open ? 'ok' : 'ko'}">${open ? '🟢 Ouvert' : '🔴 Fermé'} · ${this.openTxt(d)}</span><span class="chip2">👥 ${occ}/${cap}${occ >= cap ? ' 만석' : ''}</span><span class="chip2">⚡ ${Math.round(er.eff * 100)} %</span></div>
      <div class="row"><span>Aujourd’hui</span><b class="green">+${won(s.todayRev)}</b></div>
      <div class="row"><span>Depuis l’ouverture</span><span>${won(s.totalRev)}</span></div>
      <div class="row"><span>Par client (1ʳᵉ étape)</span><span>≈ ${won(est)}</span></div>
      ${this.det('calc' + k, '🧮 Comment est calculé le prix ?', Object.entries(parts).map(([a, b]) => `<div class="row tiny"><span>${a}</span><span>${b}</span></div>`).join('') + '<p class="tiny muted">On multiplie tout ensemble. Les clients préférés de ce commerce : ' + this.custDots(d.likes) + '</p>')}
    </div>`;

    // Niveau
    h += `<div class="card"><h4>⬆️ Niveau</h4>`;
    h += s.lvl < 10 ? this.costBtn(`Niveau ${s.lvl} → ${s.lvl + 1} <small>prix ×1,32 · capacité +15 %</small>`, Sim.levelCost(s), 'lvl', { k }, 'wide') : '<p class="green">🌟 Niveau maximum atteint !</p>';
    h += '</div>';

    // Synergies
    const partners = synergyPartners(BIZ[s.t].combo ? BIZ[s.t].combo[0] : s.t).slice(0, 5);
    h += `<div class="card"><h4>🔗 Synergies</h4>`;
    h += syn.list.length ? syn.list.map(x => `<div class="row"><span>${this.bizName(x.t)} <small class="muted">${this.relTxt(li, f, x.li, x.f)}</small></span><b class="green">+${Math.round(x.b * 100)} %</b></div>`).join('') : '<p class="muted">Aucune synergie active.</p>';
    h += `<p class="tiny muted">Partenaires idéaux : ${partners.map(([t, v]) => `${this.bizName(t)} +${Math.round(v * 100)} %`).join(' · ')}</p></div>`;

    // Améliorations
    if (Sim.has('ups')) {
      h += `<div class="card"><h4>🛠️ Améliorations</h4>`;
      d.ups.forEach((name, i) => {
        const capTxt = i === 1 ? `+${Math.max(1, Math.round(d.cap / 5))} ${UP_DESC[1]}` : UP_DESC[i];
        h += `<div class="upg"><div><b>${name}</b> <span class="pips">${'●'.repeat(s.up[i])}${'○'.repeat(5 - s.up[i])}</span><div class="tiny muted">${capTxt}</div></div>
          ${s.up[i] < 5 ? this.costBtn('', Sim.upCost(s, i), 'up', { k, i }, 'small') : '<span class="green tiny">MAX</span>'}</div>`;
      });
      h += '</div>';
    }

    // Équipe
    if (Sim.has('staff')) {
      const team = S.staff.filter(st => st.at === k);
      h += `<div class="card"><h4>👥 Équipe <span class="muted tiny">besoin : ${er.need} par service</span></h4>`;
      h += `<p class="tiny">En service maintenant : puissance <b>${er.power.toFixed(1)}</b> / ${er.need} → efficacité <b>${Math.round(er.eff * 100)} %</b>${er.power === 0 ? ' <span class="red">(personne : 40 %)</span>' : ''}</p>`;
      h += team.map(st => `<div class="row tiny"><span>${st.e} ${U.esc(st.name)} ${TRAITS[st.trait].e}</span><span>${st.role === 'sns' ? '📱 réseaux' : SHIFTS[st.shift].e + ' ' + SHIFTS[st.shift].fr} · 😫 ${Math.round(st.fat)} %</span></div>`).join('') || '<p class="tiny muted">Aucun employé affecté.</p>';
      if (Sim.has('auto')) h += `<div class="seg mt"><button class="${s.auto ? 'on' : ''}" data-a="${s.auto ? '' : 'auto'}" data-k="${k}">🤖 Planning auto</button><button class="${!s.auto ? 'on' : ''}" data-a="${s.auto ? 'auto' : ''}" data-k="${k}">✋ Manuel (+10 %)</button></div>`;
      h += `<button class="btn ghost mt" data-a="tab" data-tab="staff">Gérer l’équipe ›</button></div>`;
    }

    // Réseaux sociaux
    if (Sim.has('social')) {
      const posted = s.story === S.day;
      h += `<div class="card"><h4>📱 Réseaux sociaux</h4>
        <div class="row"><span>Buzz</span><span>${this.bar(s.buzz, '#ff5fa2')} ${Math.round(s.buzz)}</span></div>
        <div class="row"><span>Abonnés</span><span>${fmt(s.fol)}</span></div>
        ${Sim.has('trends') ? `<div class="row"><span>Hype des ${d.kr}</span><span class="${(S.hype[s.t] || 1) >= 1 ? 'up' : 'down'}">${Math.round((S.hype[s.t] || 1) * 100)} %</span></div>` : ''}
        ${posted ? '<p class="tiny muted">📸 Story déjà postée aujourd’hui.</p>' : this.costBtn('📸 Poster une story (+15 buzz)', Sim.storyCost(s), 'story', { k }, 'small')}</div>`;
    }

    // Fusion
    if (Sim.has('fusion')) {
      const fo = Sim.fusionOption(li, f);
      if (fo) {
        const o = S.lots[li].slots[fo.fo];
        h += `<div class="card fusion"><h4>🧬 Fusion possible</h4><p>${this.bizName(s.t)} + ${this.bizName(o.t)} (${fo.fo > f ? 'au-dessus' : 'en dessous'}) → <b>${fo.combo.e} ${fo.combo.kr}</b> <span class="muted">${fo.combo.fr}</span></p>`;
        h += fo.ready ? this.costBtn('Fusionner', fo.cost, 'fuse', { li, f }) : `<p class="tiny muted">Les deux commerces doivent être au niveau 5 ou plus.</p>`;
        h += '</div>';
      }
    }

    h += `<div class="card slim actions">`;
    if (Sim.has('convert')) h += `<button class="btn ghost small" data-a="convertMenu" data-k="${k}">🔄 Reconvertir</button>`;
    h += `<button class="btn ghost small danger" data-a="sell" data-k="${k}">🔑 Fermer</button></div>`;
    return h;
  },

  // ═════════ Onglet Équipe ═════════
  pStaff() {
    const max = Sim.maxStaff();
    let h = `<div class="card"><h3>👥 Équipe ${S.staff.length}/${max}</h3><div class="row"><span>Salaires</span><span>${won(Sim.totalWages())}/jour</span></div>
      ${this.det('staffhelp', '❓ Comment ça marche ?', `<p>Affecte chaque employé à un commerce et à un <b>service</b> : 🌅 Matin (6h–14h), 🌇 Soir (14h–22h), 🌙 Nuit (22h–6h), ou un double service.</p><p>Un commerce a besoin d’<b>1 employé par service</b> (2 dès le niveau 4, 3 dès le niveau 7). Sans personne il tourne à 40 % ; bien staffé, il monte à 100 % (et jusqu’à 120 % en sureffectif).</p><p>La <b>fatigue</b> monte pendant le service (plus vite quand c’est bondé) et descend au repos. Au-dessus de 60 %, l’employé ralentit ; à 100 %, burnout.</p><p>La compétence (★) et le trait de caractère changent son efficacité.</p>`)}</div>`;
    h += `<div class="card"><h4>📋 Candidats du jour <span class="tiny muted">nouveaux chaque nuit</span></h4>`;
    h += S.candidates.map((c, i) => `<div class="staff cand"><div class="ava">${c.e}</div><div class="info"><b>${U.esc(c.name)}</b> <span class="muted">${c.kr}</span>
      <div><span class="stars">${'★'.repeat(c.skill)}${'☆'.repeat(5 - c.skill)}</span> <span class="trait" title="${TRAITS[c.trait].desc}">${TRAITS[c.trait].e} ${TRAITS[c.trait].fr}</span></div>
      <div class="tiny muted">${TRAITS[c.trait].desc} · ${won(c.wage)}/jour</div></div>
      <button class="btn buy small" data-a="hire" data-i="${i}" ${S.staff.length >= max ? 'disabled' : ''}>Recruter</button></div>`).join('') || '<p class="muted tiny">Plus de candidats aujourd’hui.</p>';
    h += this.costBtn('🔄 Nouveaux candidats', Sim.rerollCost(), 'reroll', {}, 'small') + '</div>';
    h += `<div class="card"><h4>🧑‍🤝‍🧑 Ton équipe</h4>`;
    const hNow = Math.floor(S.hour);
    h += S.staff.map(st => {
      let job = '<span class="red">En attente d’affectation</span>';
      if (st.role === 'shift' && Sim.slot(st.at)) job = `${this.bizName(Sim.slot(st.at).t)} · ${SHIFTS[st.shift].e} ${SHIFTS[st.shift].fr} <small>${SHIFTS[st.shift].h}</small>`;
      else if (st.role === 'sns' && Sim.slot(st.at)) job = `📱 Réseaux de ${this.bizName(Sim.slot(st.at).t)}`;
      else if (st.role === 'flyers') job = `📣 Flyers · ${SHIFTS[st.shift].e} ${SHIFTS[st.shift].fr}`;
      const working = st.out <= 0 && ((st.role === 'sns' && hNow >= 10 && hNow < 22) || ((st.role === 'shift' || st.role === 'flyers') && inShift(st.shift, hNow)));
      const state = st.out > 0 ? '<span class="red">😵 burnout</span>' : working ? '<span class="green">au travail</span>' : '<span class="muted">au repos</span>';
      const fc = st.fat > 80 ? '#e63946' : st.fat > 60 ? '#ffa630' : '#39ff88';
      return `<div class="staff"><div class="ava">${st.e}</div><div class="info"><b>${U.esc(st.name)}</b> <span class="stars">${'★'.repeat(st.skill)}</span> <span class="trait" title="${TRAITS[st.trait].desc}">${TRAITS[st.trait].e} ${TRAITS[st.trait].fr}</span>
        <div class="tiny">${job}</div><div class="tiny">Fatigue ${this.bar(st.fat, fc)} ${Math.round(st.fat)} % · ${state}</div></div>
        <div class="col"><button class="btn small" data-a="assignOpen" data-id="${st.id}">Affecter</button><button class="btn ghost small danger" data-a="fire" data-id="${st.id}">✕</button></div></div>`;
    }).join('') || '<p class="muted tiny">Personne pour l’instant : recrute un candidat ci-dessus !</p>';
    return h + '</div>';
  },

  // ═════════ Onglet Rue ═════════
  pStreet() {
    const L = Sim.level();
    let h = `<div class="card intro"><h3>🛣️ Aménager la rue</h3><p>Ces améliorations profitent à <b>tous</b> tes commerces de ${Sim.dist().kr}. Elles sont perdues si tu déménages.</p></div>`;
    const locked = S.lots.findIndex(l => l.kind === 'bld' && !l.unlocked);
    if (locked >= 0) h += `<div class="card"><h4>🏗️ Nouvel immeuble</h4><p class="tiny muted">Encore ${S.lots.filter(l => l.kind === 'bld' && !l.unlocked).length} terrain(s) à construire.</p>${this.costBtn('Construire l’immeuble suivant', Sim.unlockBldCost(), 'unlockBld', { li: locked })}</div>`;
    const ents = S.lots.map((l, li) => [l, li]).filter(([l]) => l.kind === 'entry' && l.locked);
    if (ents.length && Sim.has('entries')) h += `<div class="card"><h4>🚏 Nouvelles entrées</h4>${ents.map(([l, li]) => `<div class="upg"><div><b>${ENTRIES[l.type].e} ${ENTRIES[l.type].fr}</b><div class="chips">${this.custDots(Object.fromEntries(Object.entries(ENTRIES[l.type].mix).map(([k, v]) => [k, v + .5])))}</div></div>${this.costBtn('', Sim.unlockEntryCost(), 'unlockEntry', { li }, 'small')}</div>`).join('')}</div>`;
    h += `<div class="card"><h4>✨ Équipements</h4>`;
    for (const u of STREET) {
      const lv = S.street[u.id] || 0;
      if (L < u.L) { h += `<div class="upg locked"><div><b>🔒 ${u.e} ${u.fr}</b><div class="tiny muted">Niveau de statut ${u.L}</div></div></div>`; continue; }
      h += `<div class="upg"><div><b>${u.e} ${u.fr}</b> <span class="muted tiny">${u.kr}</span> <span class="pips">${lv}/${u.max}</span><div class="tiny muted">${u.desc}</div></div>
        ${lv < u.max ? this.costBtn('', Sim.streetCost(u), 'street', { id: u.id }, 'small') : '<span class="green tiny">MAX</span>'}</div>`;
    }
    return h + '</div>';
  },

  // ═════════ Onglet Réseaux & tendances ═════════
  pSocial() {
    let h = '';
    if (Sim.has('trends')) {
      const types = Sim.unlockedTypes().sort((a, b) => (S.hype[b] || 1) - (S.hype[a] || 1));
      h += `<div class="card"><h3>📈 Tendances</h3><p class="tiny muted">La hype multiplie l’attractivité de tous les commerces d’un type. Une rumeur annonce un type qui va exploser <b>demain</b> (×2,2 pendant 2 jours, puis chute).</p>`;
      if (S.rumor) h += `<p class="tip">👀 Rumeur : ${this.bizName(S.rumor.t)} demain ?</p>`;
      if (S.viral) h += `<p class="tip ${S.viral.stage === 'hot' ? 'hot' : 'warn'}">${S.viral.stage === 'hot' ? '🔥 Viral' : '📉 En chute'} : ${this.bizName(S.viral.t)} (${S.viral.days} j)</p>`;
      h += types.map(t => {
        const v = S.hype[t] || 1, tg = S.hypeTarget[t] || 1, hist = S.hypeHist[t] || [];
        const arrow = tg > v + 0.02 ? '<span class="up">▲</span>' : tg < v - 0.02 ? '<span class="down">▼</span>' : '<span class="muted">•</span>';
        return `<div class="row trend"><span>${this.bizName(t)}</span><span>${this.spark(hist)} ${arrow} <b class="${v >= 1 ? 'up' : 'down'}">${Math.round(v * 100)} %</b></span></div>`;
      }).join('');
      h += '</div>';
    }
    h += `<div class="card"><h3>📱 Tes commerces sur les réseaux</h3><p class="tiny muted">Le buzz (0–100) augmente l’attractivité et baisse de 25 % chaque nuit. Les abonnés s’accumulent selon le buzz.</p>`;
    const rows = [];
    Sim.each((s, li, f, k) => {
      const cm = S.staff.filter(st => st.role === 'sns' && st.at === k).length;
      rows.push(`<div class="upg"><div><b>${this.bizName(s.t)}</b> <span class="tiny muted">${fmt(s.fol)} abonnés${cm ? ' · 📱×' + cm : ''}</span><div>${this.bar(s.buzz, '#ff5fa2')} <span class="tiny">${Math.round(s.buzz)}</span></div></div>
        ${s.story === S.day ? '<span class="tiny muted">posté ✓</span>' : this.costBtn('📸', Sim.storyCost(s), 'story', { k }, 'small')}</div>`);
    });
    h += rows.join('') || '<p class="muted">Aucun commerce.</p>';
    h += '</div>';
    h += `<div class="card"><h4>📰 Fil d’actus</h4>${S.news.slice(0, 15).map(n => `<div class="news"><span class="muted tiny">J${n.d + 1}</span> ${n.txt}</div>`).join('')}</div>`;
    return h;
  },
  spark(hist) {
    if (hist.length < 2) return '';
    const w = 60, hgt = 16, max = 2.3, min = 0.4;
    const pts = hist.map((v, i) => `${(i / (hist.length - 1) * w).toFixed(1)},${(hgt - (v - min) / (max - min) * hgt).toFixed(1)}`).join(' ');
    return `<svg class="spark" width="${w}" height="${hgt}" viewBox="0 0 ${w} ${hgt}"><line x1="0" x2="${w}" y1="${(hgt - (1 - min) / (max - min) * hgt).toFixed(1)}" y2="${(hgt - (1 - min) / (max - min) * hgt).toFixed(1)}" stroke="#555" stroke-dasharray="2 2"/><polyline points="${pts}" fill="none" stroke="#ff5fa2" stroke-width="1.5"/></svg>`;
  },

  // ═════════ Onglet Banque ═════════
  pBank() {
    let h = '';
    const charges = Sim.totalRent() + Sim.totalWages() + Sim.totalInterest();
    h += `<div class="card"><h3>🏦 Charges de cette nuit</h3>
      <div class="row"><span>Loyers</span><span>${won(Sim.totalRent())}</span></div>
      <div class="row"><span>Salaires</span><span>${won(Sim.totalWages())}</span></div>
      <div class="row"><span>Intérêts bancaires</span><span>${won(Sim.totalInterest())}</span></div>
      <div class="row total"><span>Total à minuit</span><b class="${S.money < charges ? 'red' : ''}">${won(charges)}</b></div>
      ${S.money < charges ? '<p class="tip warn">⚠️ Tu n’as pas assez pour payer cette nuit ! Le manque sera emprunté de force aux usuriers.</p>' : ''}</div>`;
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
      h += S.loans.map((L, i) => `<div class="upg"><div><b>${won(L.amt)}</b><div class="tiny muted">${(L.rate * 100).toFixed(0)} %/jour → ${won(L.amt * L.rate)} d’intérêts chaque nuit</div></div>${this.costBtn('Rembourser', L.amt, 'repay', { i }, 'small')}</div>`).join('') || '<p class="muted tiny">Aucun prêt en cours.</p>';
      h += '</div>';
      if (S.loans.length < 3) {
        const base = Sim.loanBase();
        h += `<div class="card"><h4>💳 Offres de la banque</h4><p class="tiny muted">Le montant dépend de tes revenus récents. Les intérêts sont prélevés chaque nuit tant que le prêt n’est pas remboursé.</p>`;
        h += LOAN_OFFERS.map((o, i) => `<div class="upg"><div><b>${o.e} ${o.fr} : ${won(Math.round(base * o.m))}</b><div class="tiny muted">${(o.rate * 100).toFixed(0)} %/jour → ${won(base * o.m * o.rate)} chaque nuit</div></div><button class="btn small" data-a="loan" data-i="${i}">Emprunter</button></div>`).join('');
        h += '</div>';
      }
    }
    return h;
  },

  // ═════════ Onglet Stats ═════════
  pStats() {
    const hist = S.history;
    const best = hist.reduce((m, x) => Math.max(m, x.rev), 0);
    let h = `<div class="card"><h3>📊 Statistiques</h3>
      <div class="row"><span>Aujourd’hui</span><b class="green">+${won(S.today.rev)}</b></div>
      <div class="row"><span>Hier</span><span>${hist.length ? won(hist[hist.length - 1].rev) : '—'}</span></div>
      <div class="row"><span>Meilleure journée</span><span>${won(best)}</span></div>
      <div class="row"><span>Gagné dans ce quartier</span><span>${won(S.runEarnings)}</span></div>
      <div class="row"><span>Gagné au total</span><span>${won(S.lifetime)}</span></div></div>`;
    const rh = S.today.revHour, mx = Math.max(1, ...rh), hn = Math.floor(S.hour);
    h += `<div class="card"><h4>🕐 Revenus par heure (aujourd’hui)</h4><div class="chart">${rh.map((v, i) => `<i class="${i === hn ? 'now' : ''}" style="height:${(v / mx * 100).toFixed(0)}%" title="${i}h : ${won(v)}"></i>`).join('')}</div><div class="chart-x"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div></div>`;
    if (hist.length) {
      const last = hist.slice(-14), m2 = Math.max(1, ...last.map(x => Math.max(x.rev, x.cost)));
      h += `<div class="card"><h4>📅 ${last.length} derniers jours <span class="tiny"><span class="green">■ revenus</span> <span class="red">■ charges</span></span></h4><div class="chart days">${last.map(x => `<span><i style="height:${(x.rev / m2 * 100).toFixed(0)}%" title="Jour ${x.day + 1} : +${won(x.rev)}"></i><i class="c" style="height:${(x.cost / m2 * 100).toFixed(0)}%" title="Charges : ${won(x.cost)}"></i></span>`).join('')}</div></div>`;
    }
    const rows = []; Sim.each((s, li, f) => rows.push([s, li, f]));
    rows.sort((a, b) => b[0].todayRev - a[0].todayRev);
    const m3 = Math.max(1, ...rows.map(r => r[0].todayRev));
    h += `<div class="card"><h4>🏢 Par commerce (aujourd’hui)</h4>${rows.map(([s, li, f]) => `<div class="row tiny"><span>${this.bizName(s.t)} <span class="muted">${f + 1}F</span></span><span>${this.bar(s.todayRev / m3 * 100, BIZ[s.t].col)} ${won(s.todayRev)}</span></div>`).join('')}</div>`;
    const vis = S.today.visits, m4 = Math.max(1, ...Object.values(vis));
    h += `<div class="card"><h4>🎨 Clients servis aujourd’hui</h4>${Object.entries(CUSTOMERS).map(([t, c]) => `<div class="row tiny"><span><span class="cdot" style="--c:${c.color}"></span>${c.fr}</span><span>${this.bar((vis[t] || 0) / m4 * 100, c.color)} ${fmt(vis[t] || 0)}</span></div>`).join('')}</div>`;
    const lf = S.life;
    h += `<div class="card"><h4>🏅 Records</h4>
      <div class="row tiny"><span>Plus longue soirée</span><span>${lf.maxChain}차</span></div>
      <div class="row tiny"><span>Flyers distribués</span><span>${fmt(lf.flyerClicks)}</span></div>
      <div class="row tiny"><span>Employés recrutés</span><span>${lf.hired}</span></div>
      <div class="row tiny"><span>Jours joués</span><span>${lf.daysPlayed}</span></div>
      <div class="row tiny"><span>Déménagements</span><span>${lf.relocations}</span></div></div>`;
    return h;
  },

  // ═════════ Onglet Statut ═════════
  unlocksAt(l) {
    const feats = Object.entries(FEAT).filter(([, v]) => v === l).map(([k]) => FEAT_FR[k]);
    const biz = BIZ_LIST.filter(b => b.L === l).map(b => b.e + ' ' + b.kr);
    const st = STREET.filter(u => u.L === l).map(u => u.e + ' ' + u.fr);
    return [...feats, ...biz, ...st];
  },
  pDistrict() {
    const L = Sim.level(), T = titleOf(L), cur = levelThreshold(L), next = levelThreshold(L + 1);
    const D = Sim.dist();
    let h = `<div class="card bizhead" style="--nc:#ffd23f"><div class="neon">👑 ${T.kr}</div><div class="muted">${T.fr} · niveau ${L}</div>
      <div class="row"><span>Prochain niveau</span><span>${won(S.lifetime)} / ${won(next)}</span></div>${this.bar((S.lifetime - cur) / (next - cur) * 100, '#ffd23f')}
      <div class="row"><span>Bonus de statut</span><span class="green">+${(L - 1) * 3} % de revenus</span></div>
      <div class="row"><span>Réputation</span><span class="green">${S.rep} pt → +${S.rep * 10} %</span></div>
      <div class="row"><span>Succès</span><span class="green">${Object.keys(S.ach).length} → +${Object.keys(S.ach).length} %</span></div></div>`;
    const nu = this.unlocksAt(L + 1);
    h += `<div class="card"><h4>🔜 Au niveau ${L + 1} : ${titleOf(L + 1).kr}</h4><p>${nu.length ? nu.join(' · ') : '+3 % de revenus et un titre plus prestigieux.'}</p></div>`;
    h += `<div class="card"><h4>📍 Quartier actuel : ${D.e} ${D.kr} (${D.fr})</h4><p class="tiny muted">${D.desc}</p><div class="row tiny"><span>Dépenses des clients</span><span>×${D.spend}</span></div><div class="row tiny"><span>Coûts</span><span>×${D.cost}</span></div></div>`;
    if (Sim.has('prestige')) {
      const g = Sim.repGain();
      h += `<div class="card"><h3>🚚 Déménager</h3><p class="tiny">Revends tout ce quartier contre <b>+${g} réputation</b> (calculée sur les ${won(S.runEarnings)} gagnés ici : racine carrée des millions). Chaque point = +10 % de revenus pour toujours.</p>`;
      if (S.loans.length || S.sachae.debt > 0) h += `<p class="tip warn">Rembourse d’abord tous tes prêts et dettes.</p>`;
      else if (g < 1) h += `<p class="tip">Gagne au moins ${won(1e6)} dans ce quartier pour pouvoir déménager.</p>`;
      h += DISTRICT_ORDER.map(id => {
        const d = DISTRICTS[id], ok = d.rep <= S.rep + g;
        return `<div class="upg ${ok ? '' : 'locked'}"><div><b>${d.e} ${d.kr} · ${d.fr}</b> ${id === S.districtId ? '<span class="tiny muted">(actuel)</span>' : ''}<div class="tiny muted">${d.desc} Dépenses ×${d.spend}, coûts ×${d.cost}.${ok ? '' : ' 🔒 ' + d.rep + ' de réputation requis.'}</div></div>
          ${ok ? `<button class="btn small" data-a="relocate" data-id="${id}" ${Sim.canRelocate() ? '' : 'disabled'}>Y aller</button>` : ''}</div>`;
      }).join('');
      h += '</div>';
    }
    h += `<div class="card"><h4>🪜 L’échelle du succès</h4>${TITLES.slice(1).map((t, i) => `<div class="row tiny ${i + 1 <= L ? '' : 'muted'}"><span>${i + 1 <= L ? '✅' : '⬜'} Nv ${i + 1} · <b>${t.kr}</b> ${t.fr}</span><span>${i ? won(levelThreshold(i + 1)) : ''}</span></div>`).join('')}</div>`;
    return h;
  },

  // ═════════ Onglet Succès ═════════
  pAch() {
    const n = Object.keys(S.ach).length;
    let h = `<div class="card"><h3>🏆 Succès ${n}/${ACH.length}</h3><p class="tiny muted">Chaque succès donne <b>+1 % de revenus</b> pour toujours (actuellement +${n} %).</p></div><div class="achgrid">`;
    h += ACH.map(a => `<div class="ach ${S.ach[a.id] ? 'on' : ''}"><span class="ae">${a.e}</span><div><b>${a.name}</b><div class="tiny">${a.desc}</div></div></div>`).join('');
    return h + '</div>';
  },

  // ═════════ Onglet Guide ═════════
  pGuide() {
    const L = Sim.level();
    return `<div class="card intro"><h3>❓ Guide de Dongne</h3><p class="tiny">Le guide se complète à mesure que tu débloques de nouvelles mécaniques.</p></div>` +
      GUIDE.map((g, i) => g.L <= L ? `<div class="card">${this.det('g' + i, g.t, `<p>${g.x}</p>`)}</div>` : `<div class="card slim muted">🔒 ${g.t} <span class="tiny">(niveau ${g.L})</span></div>`).join('');
  },

  // ═════════ Onglet Options ═════════
  pSettings() {
    return `<div class="card"><h3>⚙️ Options</h3>
      <p class="tiny muted">La partie est sauvegardée automatiquement dans ce navigateur toutes les 10 secondes. Elle ne tourne que lorsque la page est ouverte.</p>
      <button class="btn wide" data-a="save">💾 Sauvegarder maintenant</button>
      <button class="btn wide" data-a="exportOpen">📤 Exporter ma sauvegarde</button>
      <button class="btn wide" data-a="importOpen">📥 Importer une sauvegarde</button>
      <button class="btn wide danger" data-a="reset">🗑️ Tout effacer et recommencer</button></div>
      <div class="card tiny muted">동네 Dongne · jeu incrémental · parties perdues contre les usuriers : ${S.gameOvers}</div>`;
  },
};
