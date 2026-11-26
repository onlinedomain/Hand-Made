'use strict';
// ═════════════════════════════════════════════
//  ÉTAT DU JEU & SAUVEGARDE
// ═════════════════════════════════════════════
const SAVE_KEY = 'dongne_save_v1';
let S = null;

// Ce qui est conservé pour toujours (même après un déménagement)
function newPersistent() {
  return {
    v: 1, lifetime: 0, rep: 0, ach: {}, visited: [], unlockShown: 1,
    tut: { step: 0, shown: false, done: false }, seen: {}, ui: { legendOpen: typeof window === 'undefined' || window.innerWidth >= 900 }, speed: 1, gameOvers: 0,
    life: {
      flyerClicks: 0, maxChain: 0, hired: 0, burnouts: 0, rivalsBeaten: 0, loansTaken: 0, loansRepaid: 0,
      sachaeSurvived: 0, relocations: 0, daysPlayed: 0, buildingsBought: 0, usedX5: 0, fused: 0, converted: 0,
      streetBought: 0, built: {}, maxFol: 0, hoesiks: 0,
    },
    news: [],
  };
}

// Ce qui est remis à zéro à chaque nouveau quartier
function newRun(districtId, rep) {
  const d = DISTRICTS[districtId];
  const lots = [];
  let bCount = 0;
  for (const tok of d.lots.split('|')) {
    if (/^\d+$/.test(tok)) {
      const n = +tok;
      lots.push({ kind: 'bld', floors: n, unlocked: bCount < 3, owned: false, slots: Array(n).fill(null) });
      bCount++;
    } else {
      const locked = tok.endsWith('*');
      lots.push({ kind: 'entry', type: tok.replace('*', ''), locked, wasLocked: locked });
    }
  }
  return {
    districtId, lots,
    money: Math.round(15e4 * d.cost * (1 + 0.25 * (rep || 0))),
    runEarnings: 0, day: 0, hour: 9,
    street: {}, staff: [], candidates: [], nextStaffId: 1, bldBought: 0,
    hype: {}, hypeTarget: {}, hypeHist: {}, viral: null, rumor: null,
    loans: [], sachae: { debt: 0, strikes: 0 }, rival: null,
    today: newToday(), history: [],
  };
}
function newToday() {
  return { rev: 0, cost: 0, visits: {}, revHour: Array(24).fill(0) };
}
function newSlot(t) {
  return { t, lvl: 1, up: [0, 0, 0], sat: 3, buzz: 0, fol: 0, auto: false, todayRev: 0, totalRev: 0, story: -1 };
}

function newGame() {
  const keepAch = S ? S.ach : {};
  const gameOvers = S ? S.gameOvers : 0;
  S = Object.assign(newPersistent(), newRun('sinchon', 0));
  S.ach = keepAch;
  S.gameOvers = gameOvers;
  S.visited = ['sinchon'];
  // l'héritage de l'oncle : un PC방 au 2ᵉ étage du premier immeuble
  const first = S.lots.findIndex(l => l.kind === 'bld');
  S.lots[first].slots[1] = newSlot('pcbang');
  S.life.built.pcbang = true;
  addNews('🎉 Ouverture : un nouveau patron reprend le PC방 de M. Park à Sinchon !');
}

function addNews(txt) {
  if (!S) return;
  S.news.unshift({ d: S.day, txt });
  if (S.news.length > 40) S.news.length = 40;
  if (typeof UI !== 'undefined' && UI.onNews) UI.onNews(txt);
}

function saveGame() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); return true; }
  catch (e) { return false; }
}

// Fusionne une sauvegarde avec les valeurs par défaut (pour les futures mises à jour)
function fillDefaults(target, def) {
  for (const k in def) {
    if (target[k] === undefined) target[k] = def[k];
    else if (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k]) && typeof target[k] === 'object') fillDefaults(target[k], def[k]);
  }
  return target;
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !data.lots) return false;
    S = fillDefaults(data, Object.assign(newPersistent(), newRun(data.districtId || 'sinchon', data.rep || 0)));
    return true;
  } catch (e) { return false; }
}

function exportSave() {
  return btoa(unescape(encodeURIComponent(JSON.stringify(S))));
}
function importSave(code) {
  const data = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
  if (!data || !data.lots || !DISTRICTS[data.districtId]) throw new Error('Sauvegarde invalide');
  S = fillDefaults(data, Object.assign(newPersistent(), newRun(data.districtId, data.rep || 0)));
  saveGame();
}
