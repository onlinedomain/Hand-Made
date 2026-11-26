'use strict';
// ───────────── Outils génériques ─────────────
const U = {
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  rand: (a, b) => a + Math.random() * (b - a),
  randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
  pick: arr => arr[Math.floor(Math.random() * arr.length)],
  // tirage pondéré dans un objet {clé: poids}
  wpick(obj) {
    let tot = 0;
    for (const k in obj) tot += Math.max(0, obj[k]);
    if (tot <= 0) return null;
    let r = Math.random() * tot;
    for (const k in obj) { r -= Math.max(0, obj[k]); if (r <= 0) return k; }
    return Object.keys(obj)[0];
  },
  hourDist(a, b) { let d = Math.abs(a - b) % 24; return d > 12 ? 24 - d : d; },
  // courbe d'affluence : somme de "cloches" autour des heures de pointe
  peakWeight(peaks, h) {
    let w = 0;
    for (const [c, wd, m] of peaks) {
      const d = U.hourDist(c, h);
      w = Math.max(w, m * Math.exp(-(d * d) / (2 * wd * wd)));
    }
    return w;
  },
  // open = null (24h/24) ou [ouverture, fermeture] ; fermeture > 24 = après minuit
  inOpen(open, h) {
    if (!open) return true;
    const [o, c] = open;
    if (c <= 24) return h >= o && h < c;
    return h >= o || h < c - 24;
  },
  hh(h) { h = ((h % 24) + 24) % 24; return Math.floor(h) + 'h'; },
  esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
};

// ───────────── Notation coréenne de la monnaie ─────────────
// 만 = 10⁴, 억 = 10⁸, 조 = 10¹², 경 = 10¹⁶ … (on compte par paquets de 4 zéros)
const KR_UNITS = [[1e48, '극'], [1e44, '재'], [1e40, '정'], [1e36, '간'], [1e32, '구'], [1e28, '양'],
  [1e24, '자'], [1e20, '해'], [1e16, '경'], [1e12, '조'], [1e8, '억'], [1e4, '만']];

function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n);
  if (n < 1e4) return Math.floor(n).toLocaleString('fr-FR');
  for (const [v, u] of KR_UNITS) {
    if (n >= v) {
      const x = n / v;
      let s;
      if (x >= 1000) s = Math.floor(x).toLocaleString('fr-FR');
      else if (x >= 100) s = x.toFixed(0);
      else if (x >= 10) s = x.toFixed(1);
      else s = x.toFixed(2);
      return s.replace('.', ',') + u;
    }
  }
  return String(n);
}
const won = n => fmt(n) + ' ₩';
