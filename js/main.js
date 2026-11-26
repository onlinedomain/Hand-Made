'use strict';
// ═════════════════════════════════════════════
//  DÉMARRAGE & BOUCLES
// ═════════════════════════════════════════════
const Game = {
  // vérifications faites une fois par seconde
  second() {
    if (!S || Sim.over) return;
    // succès
    for (const a of ACH) {
      if (S.ach[a.id]) continue;
      let ok = false;
      try { ok = a.check(S); } catch (e) { ok = false; }
      if (ok) { S.ach[a.id] = Date.now(); UI.toast(`🏆 Succès : <b>${a.name}</b> (+1 % de revenus)`); }
    }
    // montée de statut
    const L = Sim.level();
    if (L > S.unlockShown) {
      for (let l = S.unlockShown + 1; l <= L; l++) {
        const T = titleOf(l);
        const biz = BIZ_LIST.filter(b => b.L === l);
        let html = `Tu deviens <b>${T.kr}</b> (${T.fr}) ! Tous tes revenus gagnent +3 %.<br><br>`;
        if (LEVEL_UNLOCKS[l]) html += LEVEL_UNLOCKS[l] + '<br><br>';
        if (biz.length) html += `Nouveaux commerces disponibles : ${biz.map(b => `<b>${b.e} ${b.kr}</b> (${b.fr})`).join(', ')}.`;
        UI.queueDialog(`👑 Niveau ${l} : ${T.kr}`, html, '화이팅 !');
        addNews(`👑 Promotion : te voilà « ${T.fr} » (${T.kr}) !`);
      }
      S.unlockShown = L;
    }
    if (Sim.has('staff') && !S.candidates.length && !S.staff.length) S.candidates = [Sim.genCandidate(), Sim.genCandidate(), Sim.genCandidate()];
    Tut.update();
  },
};

(function start() {
  if (!loadGame()) newGame();
  Sim.init();
  R.init();
  UI.init();

  // Simulation : tourne même si l'onglet est en arrière-plan (mais jamais page fermée)
  let last = performance.now(), acc = 0;
  setInterval(() => {
    const now = performance.now();
    const dt = Math.min(1, (now - last) / 1000);
    last = now;
    const paused = !S || S.speed === 0 || UI.modalKind != null || Sim.over;
    if (!paused) {
      let rem = dt * S.speed;
      while (rem > 0) { const st = Math.min(0.1, rem); Sim.update(st); rem -= st; }
      Sim.earnEma = Sim.earnEma * 0.97 + (Sim.tickEarn / Math.max(dt, 0.001)) * 0.03;
    }
    Sim.tickEarn = 0;
    acc += dt;
    if (acc >= 1) { acc = 0; Game.second(); }
  }, 50);

  // Rendu
  let lastF = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - lastF) / 1000);
    lastF = now;
    try { R.draw(UI.modalKind ? 0 : dt); } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  setInterval(() => UI.refresh(false), 400);
  setInterval(saveGame, 10000);
  window.addEventListener('beforeunload', saveGame);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
})();
