'use strict';
// ═════════════════════════════════════════════
//  DONNÉES DU JEU
// ═════════════════════════════════════════════
const HOUR_SEC = 5;          // 1 heure de jeu = 5 secondes réelles (x1) → 1 journée = 2 min
const MAX_CUSTOMERS = 240;   // nombre max de points affichés

// ───────────── Clients ─────────────
const CUSTOMERS = {
  student: { kr: '학생', fr: 'Étudiants', e: '🎒', color: '#4cc9f0', spend: 0.8, stops: 3, peaks: [[19, 3.5, 1], [13, 2, .5], [1, 2, .35]] },
  office:  { kr: '직장인', fr: 'Salariés', e: '💼', color: '#b9a6ff', spend: 1.4, stops: 3, peaks: [[20, 2.5, 1], [12.5, 1, .7], [8, 1, .35]] },
  couple:  { kr: '커플', fr: 'Couples', e: '💑', color: '#ff5fa2', spend: 1.2, stops: 3, peaks: [[20, 3, 1], [15, 2, .6]] },
  gamer:   { kr: '게이머', fr: 'Gamers', e: '🎮', color: '#39ff88', spend: 0.9, stops: 2, peaks: [[23, 3, 1], [3, 2, .6], [16, 2, .4]] },
  tourist: { kr: '관광객', fr: 'Touristes', e: '📷', color: '#ffd23f', spend: 1.5, stops: 4, peaks: [[15, 4, 1], [20, 2, .6]] },
  ajumma:  { kr: '아줌마', fr: 'Familles & ajummas', e: '👜', color: '#ff8c42', spend: 1.0, stops: 2, peaks: [[10, 3, 1], [15, 2, .8]] },
};

// ───────────── Commerces ─────────────
// L = niveau de statut requis ; c / p = facteurs de coût / prix
function biz(id, kr, fr, e, L, c, p, cap, stay, open, peaks, likes, tags, ups, col) {
  return {
    id, kr, fr, e, L, cap, stay, open, peaks, likes, tags, ups, col,
    cost: Math.round(5e4 * Math.pow(2.6, L - 1) * c / 1000) * 1000,
    price: Math.round(4000 * Math.pow(2.1, L - 1) * p / 100) * 100,
  };
}
const BIZ_LIST = [
  biz('pcbang', 'PC방', 'PC bang', '💻', 1, 1, 1, 6, 2.5, null, [[22, 4, 1], [16, 3, .6]], { gamer: 1, student: .8, office: .2 }, ['game'], ['Cartes graphiques', 'Sièges gaming', 'Ramyeon offert'], '#39ff88'),
  biz('conv', '편의점', 'Supérette', '🏪', 1, .7, .5, 6, .3, null, [[12, 5, 1], [0, 4, .8]], { student: .6, office: .6, gamer: .6, tourist: .5, ajumma: .5, couple: .4 }, ['shop'], ['Rayon kimbap', 'Caisses rapides', 'Tables en terrasse'], '#4cc9f0'),
  biz('bunsik', '분식집', 'Snack tteokbokki', '🍙', 1, .85, 1.1, 5, .8, [10, 24], [[16, 3, 1], [12, 2, .7]], { student: 1, ajumma: .6, couple: .4, office: .3 }, ['food'], ['Sauce maison', 'Tables en plus', 'Kimbap premium'], '#ff7b54'),
  biz('cafe', '카페', 'Café', '☕', 2, 1, 1, 6, 1.2, [7, 23], [[14, 3, 1], [9, 1.5, .7]], { couple: 1, student: .8, office: .6, tourist: .6, ajumma: .5 }, ['cafe'], ['Machine espresso', 'Prises USB partout', 'Déco Instagram'], '#e0b084'),
  biz('coinnore', '코인노래방', 'Karaoké à pièces', '🪙', 2, .9, .8, 5, .7, [11, 28], [[20, 3, 1], [16, 2, .5]], { student: 1, couple: .6, gamer: .3 }, ['karaoke'], ['Micros sans fil', 'Cabines en plus', 'Effets lumineux'], '#ffd23f'),
  biz('norae', '노래방', 'Noraebang', '🎤', 3, 1, 1.1, 5, 1.5, [17, 29], [[23, 3, 1]], { office: 1, student: .6, couple: .5, tourist: .4 }, ['karaoke', 'nightlife'], ['Système son', 'Salles VIP', 'Tambourins LED'], '#ff4fd8'),
  biz('pocha', '포장마차', 'Pojangmacha', '🍢', 3, .9, 1, 6, 1.5, [18, 29], [[0, 3, 1], [21, 2, .7]], { office: 1, couple: .6, tourist: .6, student: .4 }, ['drink', 'food'], ['Soju glacé', 'Tables pliantes', 'Bâche chauffante'], '#ff5050'),
  biz('chicken', '치킨집', 'Poulet frit', '🍗', 4, 1, 1, 6, 1.2, [15, 26], [[20, 3, 1]], { office: .8, student: .7, couple: .7, ajumma: .4, gamer: .4 }, ['food'], ['Recette secrète', 'Livraison moto', 'Sauce yangnyeom'], '#ffa630'),
  biz('bbq', '고깃집', 'Barbecue coréen', '🥩', 4, 1.3, 1.5, 6, 1.5, [11, 24], [[19.5, 2, 1], [12.5, 1, .5]], { office: 1, tourist: .8, ajumma: .6, couple: .5 }, ['food'], ['Bœuf hanwoo', 'Grilles en plus', 'Banchan à volonté'], '#ff3860'),
  biz('hof', '호프집', 'Bar à bière', '🍺', 4, 1.1, 1.1, 6, 1.5, [18, 28], [[22, 3, 1]], { office: .9, student: .7, couple: .5, tourist: .4 }, ['drink', 'nightlife'], ['Bière pression', 'Terrasse', 'Écrans de sport'], '#f9c74f'),
  biz('bowling', '볼링장', 'Bowling', '🎳', 5, 1.4, 1.3, 6, 1.5, [12, 26], [[20, 3, 1], [15, 2, .6]], { couple: .8, student: .7, office: .7, ajumma: .4 }, ['sport', 'game'], ['Pistes néon', 'Pistes en plus', 'Chaussures neuves'], '#7b8cff'),
  biz('arcade', '오락실', 'Salle d’arcade', '🕹️', 5, 1, .9, 8, 1, [12, 26], [[19, 4, 1]], { gamer: .9, student: .9, couple: .5 }, ['game'], ['Bornes rétro', 'Machines en plus', 'Tournois'], '#00f5d4'),
  biz('bakery', '빵집', 'Boulangerie', '🥐', 5, .9, .8, 6, .4, [7, 22], [[8.5, 1.5, 1], [16, 2, .7]], { ajumma: 1, office: .6, tourist: .6, couple: .5 }, ['cafe', 'shop'], ['Croissants au beurre', 'Four plus grand', 'Vitrine dorée'], '#f4a261'),
  biz('billiard', '당구장', 'Billard', '🎱', 6, 1, 1, 6, 2, [13, 28], [[21, 3, 1]], { office: .9, student: .7 }, ['sport', 'game'], ['Tapis neufs', 'Tables en plus', 'Jjajangmyeon livré'], '#2ec4b6'),
  biz('escape', '방탈출', 'Escape game', '🔐', 6, 1.3, 1.6, 4, 1.2, [11, 24], [[16, 4, 1]], { couple: 1, student: .9, tourist: .5 }, ['game', 'culture'], ['Énigmes inédites', 'Salles en plus', 'Décors immersifs'], '#9b5de5'),
  biz('catcafe', '고양이카페', 'Café à chats', '🐱', 6, 1.1, 1.1, 5, 1, [11, 22], [[15, 3, 1]], { couple: .9, tourist: .9, student: .6 }, ['cafe'], ['Chats de race', 'Coussins en plus', 'Friandises'], '#ffafcc'),
  biz('jjim', '찜질방', 'Jjimjilbang', '♨️', 7, 1.6, 1.2, 10, 4, null, [[23, 4, 1], [10, 3, .6]], { ajumma: 1, tourist: .8, office: .6, couple: .4 }, ['relax'], ['Sauna de sel', 'Salles chaudes', 'Œufs & sikhye'], '#ff9e00'),
  biz('manhwa', '만화카페', 'Café manhwa', '📚', 7, 1, .9, 8, 2.5, [10, 28], [[18, 4, 1]], { student: .9, couple: .7, gamer: .5 }, ['cafe', 'culture'], ['Nouveaux webtoons', 'Cabanes en plus', 'Ramyeon & snacks'], '#a2d2ff'),
  biz('boardgame', '보드게임카페', 'Café jeux de société', '🎲', 7, 1.1, 1, 6, 2, [12, 26], [[20, 3, 1]], { student: 1, couple: .8 }, ['cafe', 'game'], ['Jeux rares', 'Tables en plus', 'Maître du jeu'], '#caffbf'),
  biz('photo', '인생네컷', 'Photomaton 4 poses', '📸', 7, .8, .6, 4, .2, null, [[18, 4, 1]], { couple: 1, student: .9, tourist: .8 }, ['culture', 'shop'], ['Cadres exclusifs', 'Cabines en plus', 'Accessoires drôles'], '#fdffb6'),
  biz('golf', '스크린골프', 'Golf virtuel', '⛳', 8, 1.5, 1.6, 4, 2, [9, 26], [[20, 3, 1], [12, 1, .5]], { office: 1, ajumma: .4 }, ['sport'], ['Simulateur 4K', 'Salles en plus', 'Bar privé'], '#80ed99'),
  biz('claw', '인형뽑기', 'Pinces à peluches', '🧸', 8, .8, .5, 6, .3, null, [[21, 4, 1]], { couple: .8, student: .8, gamer: .6, tourist: .6 }, ['game', 'shop'], ['Peluches de collection', 'Machines en plus', 'Pinces « généreuses »'], '#ff99c8'),
  biz('massage', '마사지샵', 'Salon de massage', '💆', 8, 1.4, 1.5, 4, 1.5, [10, 26], [[20, 3, 1]], { office: .8, ajumma: .9, tourist: .8 }, ['relax'], ['Huiles premium', 'Tables en plus', 'Pierres chaudes'], '#cdb4db'),
  biz('gym', '헬스장', 'Salle de sport', '🏋️', 8, 1.1, .9, 10, 1.5, [6, 24], [[7, 1.5, 1], [19.5, 2, 1]], { office: .9, student: .6 }, ['sport'], ['Machines neuves', 'Vestiaires agrandis', 'Coach privé'], '#06d6a0'),
  biz('club', '클럽', 'Club', '🪩', 9, 1.6, 1.4, 12, 3, [22, 30], [[1, 3, 1]], { student: .8, tourist: .9, couple: .6 }, ['nightlife', 'drink'], ['DJ invités', 'Piste agrandie', 'Lasers'], '#f15bb5'),
  biz('winebar', '와인바', 'Bar à vin', '🍷', 9, 1.2, 1.4, 5, 2, [18, 28], [[22, 2.5, 1]], { couple: 1, office: .7, tourist: .6 }, ['drink', 'nightlife'], ['Grands crus', 'Tables en plus', 'Sommelier'], '#c77dff'),
  biz('bingsu', '빙수카페', 'Café bingsu', '🍧', 9, 1, .9, 6, .8, [11, 23], [[15, 3, 1]], { couple: .9, student: .8, tourist: .9, ajumma: .5 }, ['cafe', 'food'], ['Bingsu mangue', 'Tables en plus', 'Toppings à volonté'], '#90e0ef'),
  biz('study', '스터디카페', 'Café d’étude', '📖', 9, .9, .6, 10, 4, null, [[15, 5, 1], [1, 3, .5]], { student: 1, office: .3 }, ['culture', 'cafe'], ['Lampes design', 'Places en plus', 'Silence absolu'], '#e9edc9'),
  biz('vr', 'VR방', 'Salle VR', '🥽', 10, 1.3, 1.4, 5, 1, [12, 28], [[20, 4, 1]], { gamer: 1, student: .8, couple: .6, tourist: .5 }, ['game'], ['Casques 8K', 'Cabines en plus', 'Jeux exclusifs'], '#4361ee'),
  biz('nail', '네일샵', 'Salon d’ongles', '💅', 10, 1, 1.2, 4, 1, [10, 22], [[15, 3, 1]], { couple: .8, ajumma: .7, tourist: .7 }, ['relax', 'shop'], ['Nail art', 'Postes en plus', 'Massage des mains'], '#ff70a6'),
  biz('gukbap', '국밥집', 'Soupe gukbap', '🍲', 10, 1.1, .9, 8, .7, null, [[13, 2, 1], [3, 2, .8]], { office: 1, ajumma: .7, student: .5 }, ['food'], ['Bouillon 24h', 'Tables en plus', 'Kimchi maison'], '#e76f51'),
  biz('hanbok', '한복대여', 'Location de hanbok', '👘', 11, 1.3, 1.6, 6, 3, [9, 19], [[13, 3, 1]], { tourist: 1, couple: .8 }, ['culture', 'shop'], ['Hanbok de soie', 'Cabines en plus', 'Séance photo'], '#ef476f'),
];
const BIZ = {};
BIZ_LIST.forEach(b => BIZ[b.id] = b);

// ───────────── Fusions (commerces combinés) ─────────────
const COMBO_LIST = [
  ['pccafe', 'pcbang', 'cafe', 'PC카페', 'PC café premium', '🖥️', '#5efc8d'],
  ['pochanorae', 'pocha', 'coinnore', '포차 노래방', 'Pocha-karaoké', '🏮', '#ff6b6b'],
  ['noraepub', 'norae', 'hof', '노래주점', 'Bar-karaoké', '🎙️', '#ff4fd8'],
  ['chimaek', 'chicken', 'hof', '치맥집', 'Temple du chimaek', '🍻', '#ffb703'],
  ['bowlarcade', 'bowling', 'arcade', '볼링 아케이드', 'Bowling-arcade', '🎯', '#7b8cff'],
  ['catbook', 'catcafe', 'manhwa', '고양이 북카페', 'Café chats & manhwa', '😺', '#ffc8dd'],
  ['spa', 'jjim', 'massage', '스파랜드', 'Spa-land', '🧖', '#ffb4a2'],
  ['gamezone', 'vr', 'pcbang', '게임존', 'Méga zone de jeux', '👾', '#4cc9f0'],
];
const COMBOS = [];
for (const [id, a, b, kr, fr, e, col] of COMBO_LIST) {
  const A = BIZ[a], B = BIZ[b];
  const likes = {};
  for (const k in CUSTOMERS) likes[k] = Math.max(A.likes[k] || 0, B.likes[k] || 0) * 1.1;
  const open = (!A.open || !B.open) ? null : [Math.min(A.open[0], B.open[0]), Math.max(A.open[1], B.open[1])];
  BIZ[id] = {
    id, kr, fr, e, col, combo: [a, b], L: Math.max(A.L, B.L),
    cost: (A.cost + B.cost) * 2, price: Math.round((A.price + B.price) * 1.4),
    cap: Math.max(A.cap, B.cap) + 2, stay: (A.stay + B.stay) / 2, open,
    peaks: [...A.peaks, ...B.peaks], likes, tags: [...new Set([...A.tags, ...B.tags])],
    ups: ['Formule tout compris', 'Espace agrandi', 'Ambiance signature'],
  };
  COMBOS.push(BIZ[id]);
}

// ───────────── Synergies de voisinage ─────────────
const SYN_LIST = [
  ['pcbang', 'conv', .25], ['pcbang', 'bunsik', .15], ['pcbang', 'cafe', .1], ['bunsik', 'conv', .1],
  ['cafe', 'bakery', .25], ['cafe', 'photo', .15], ['coinnore', 'bunsik', .15], ['coinnore', 'photo', .2],
  ['norae', 'pocha', .25], ['norae', 'bbq', .2], ['norae', 'hof', .2], ['pocha', 'bbq', .15], ['pocha', 'conv', .1],
  ['chicken', 'hof', .25], ['chicken', 'pcbang', .15], ['bbq', 'hof', .2], ['bowling', 'chicken', .2],
  ['bowling', 'arcade', .15], ['arcade', 'claw', .25], ['arcade', 'pcbang', .15], ['billiard', 'hof', .2],
  ['billiard', 'pcbang', .1], ['escape', 'cafe', .15], ['escape', 'boardgame', .2], ['catcafe', 'photo', .2],
  ['catcafe', 'bakery', .15], ['jjim', 'gukbap', .2], ['jjim', 'massage', .2], ['jjim', 'conv', .1], ['manhwa', 'bunsik', .2],
  ['boardgame', 'chicken', .15], ['photo', 'claw', .2], ['golf', 'bbq', .2], ['golf', 'gym', .15],
  ['massage', 'nail', .2], ['gym', 'conv', .15], ['club', 'pocha', .2], ['club', 'winebar', .15], ['club', 'norae', .15],
  ['winebar', 'bbq', .15], ['bingsu', 'photo', .2], ['bingsu', 'cafe', .1], ['study', 'cafe', .2], ['study', 'conv', .2],
  ['vr', 'arcade', .2], ['vr', 'pcbang', .15], ['nail', 'cafe', .15], ['gukbap', 'hof', .15], ['hanbok', 'photo', .25], ['hanbok', 'cafe', .15],
];
const SYN = {};
for (const [a, b, v] of SYN_LIST) { SYN[a + '|' + b] = v; SYN[b + '|' + a] = v; }
function synergyBetween(a, b) {
  const pa = BIZ[a].combo || [a], pb = BIZ[b].combo || [b];
  let best = 0;
  for (const x of pa) for (const y of pb) best = Math.max(best, SYN[x + '|' + y] || 0);
  return best;
}
function synergyPartners(t) {
  const res = [];
  for (const id in BIZ) { const v = synergyBetween(t, id); if (v > 0 && !BIZ[id].combo) res.push([id, v]); }
  return res.sort((a, b) => b[1] - a[1]);
}

// ───────────── Entrées de la rue (d'où viennent les clients) ─────────────
const ENTRIES = {
  metro:  { e: '🚇', fr: 'Sortie de métro', mix: { office: 1, student: .7, couple: .6, tourist: .5, ajumma: .5, gamer: .4 }, rate: 1 },
  univ:   { e: '🎓', fr: 'Université', mix: { student: 1, gamer: .5, couple: .3 }, rate: .8 },
  office: { e: '🏢', fr: 'Tours de bureaux', mix: { office: 1, couple: .15 }, rate: .8 },
  hotel:  { e: '🏨', fr: 'Hôtel', mix: { tourist: 1, couple: .3 }, rate: .6 },
  apt:    { e: '🏘️', fr: 'Résidences', mix: { ajumma: 1, student: .3, couple: .3, gamer: .3 }, rate: .7 },
  bus:    { e: '🚌', fr: 'Arrêt de bus', mix: { student: .5, office: .5, ajumma: .5, couple: .4, gamer: .4, tourist: .3 }, rate: .6 },
};

// ───────────── Quartiers ─────────────
// lots : "entrée" ou nombre d'étages ; * = entrée verrouillée au départ
const DISTRICTS = {
  sinchon:    { id: 'sinchon', kr: '신촌', fr: 'Sinchon', e: '🎓', lots: 'metro|2|3|4|univ|3|5|2|bus*|4|6|3', spend: 1, cost: 1, spawn: 1, rep: 0, desc: 'Quartier étudiant autour des universités. Parfait pour débuter.' },
  hongdae:    { id: 'hongdae', kr: '홍대', fr: 'Hongdae', e: '🎸', lots: 'metro|3|4|univ|5|3|bus*|4|6|apt*|3|5|4', spend: 2.2, cost: 2, spawn: 1.15, rep: 4, desc: 'Musique live, street art et vie nocturne. Jeunes et couples adorent.' },
  itaewon:    { id: 'itaewon', kr: '이태원', fr: 'Itaewon', e: '🌍', lots: 'metro|3|hotel|4|5|bus*|3|6|hotel*|4|5|apt*|3', spend: 4.5, cost: 3.5, spawn: 1.2, rep: 15, desc: 'Quartier international : touristes, couples et clubs.' },
  jamsil:     { id: 'jamsil', kr: '잠실', fr: 'Jamsil', e: '🎡', lots: 'metro|4|apt|5|6|bus*|4|office*|5|6|apt*|4|5', spend: 9, cost: 7, spawn: 1.3, rep: 40, desc: 'Parcs d’attractions et grandes résidences : les familles sont reines.' },
  gangnam:    { id: 'gangnam', kr: '강남', fr: 'Gangnam', e: '💎', lots: 'metro|5|office|6|5|bus*|6|office*|5|6|hotel*|6|5|metro*|6', spend: 20, cost: 15, spawn: 1.4, rep: 100, desc: 'Le quartier chic : salariés aisés, loyers énormes, revenus énormes.' },
  myeongdong: { id: 'myeongdong', kr: '명동', fr: 'Myeongdong', e: '🛍️', lots: 'metro|5|hotel|6|5|hotel*|6|bus*|5|6|metro*|6|hotel*|5|6', spend: 45, cost: 30, spawn: 1.5, rep: 250, desc: 'Le temple du shopping touristique. Le sommet de ton empire.' },
};
const DISTRICT_ORDER = ['sinchon', 'hongdae', 'itaewon', 'jamsil', 'gangnam', 'myeongdong'];

// ───────────── Déblocages par niveau de statut ─────────────
const FEAT = { staff: 2, ups: 2, street: 3, stats: 3, seasons: 3, entries: 3, social: 4, trends: 4, buyBld: 4, bank: 5, auto: 5, fusion: 5, prestige: 6, convert: 6, rivals: 7 };

const LEVEL_UNLOCKS = {
  2: 'Tu peux maintenant <b>recruter des employés</b> (onglet 👥 Équipe) et acheter des <b>améliorations spécifiques</b> pour chaque commerce. Sans employé, un commerce tourne à 40 % d’efficacité ; avec une équipe, il sert mieux et les clients sont plus contents.',
  3: 'La mairie t’autorise à <b>aménager la rue</b> (onglet 🛣️ Rue) : néons, lampadaires, passages piétons… et à ouvrir de <b>nouvelles entrées</b> (arrêt de bus…). Les <b>saisons coréennes</b> arrivent aussi (cerisiers, Chuseok, Noël…), avec leurs bonus. L’onglet 📊 Stats te montre d’où vient ton argent.',
  4: 'Bienvenue sur les <b>réseaux sociaux</b> ! Chaque commerce a un <b>buzz</b> à entretenir (employé « community manager » ou story payante). Les <b>tendances</b> font monter ou chuter certains types de commerces : guette les rumeurs dans le fil d’actus. Tu peux aussi <b>acheter un immeuble</b> pour ne plus payer de loyer.',
  5: 'La <b>banque</b> te prête de l’argent (attention aux intérêts… et aux usuriers si tu ne peux plus payer !). Ton <b>manager</b> peut planifier les services automatiquement. Et deux commerces niveau 5, l’un au-dessus de l’autre, peuvent <b>fusionner</b> en un commerce unique.',
  6: 'Tu peux <b>déménager</b> : revendre tout ton quartier contre de la <b>réputation</b> (bonus permanent) et recommencer dans un quartier plus riche. Tu peux aussi <b>reconvertir</b> un local sans tout perdre.',
  7: 'Ton succès attire les <b>concurrents</b> : des franchises rivales vont s’installer et te voler des clients. Contre-attaque avec du marketing ou installe des caméras CCTV.',
};

// ───────────── Statuts & titres ─────────────
const TITLES = [
  null,
  { kr: '알바생', fr: 'Petit job' },
  { kr: '초보 사장', fr: 'Patron débutant' },
  { kr: '사장님', fr: 'Patron' },
  { kr: '동네 사장님', fr: 'Patron du quartier' },
  { kr: '골목 대장', fr: 'Roi de la ruelle' },
  { kr: '프랜차이즈 대표', fr: 'Franchiseur' },
  { kr: '체인 회장', fr: 'Président de chaîne' },
  { kr: '건물주', fr: 'Propriétaire d’immeubles' },
  { kr: '재벌 3세', fr: 'Héritier chaebol (3ᵉ gén.)' },
  { kr: '재벌 2세', fr: 'Héritier chaebol (2ᵉ gén.)' },
  { kr: '재벌 총수', fr: 'Chef de chaebol' },
  { kr: '회장님', fr: 'Président du groupe' },
  { kr: '경제 거물', fr: 'Magnat de l’économie' },
  { kr: '한강의 기적', fr: 'Miracle du fleuve Han' },
  { kr: '서울의 전설', fr: 'Légende de Séoul' },
];
function titleOf(l) { return TITLES[Math.min(l, TITLES.length - 1)] || TITLES[1]; }
function levelThreshold(n) { return n <= 1 ? 0 : 15e4 * Math.pow(3.2, n - 2); }
function statusLevel(lifetime) { let l = 1; while (lifetime >= levelThreshold(l + 1) && l < 60) l++; return l; }

// ───────────── Rue : améliorations ─────────────
const STREET = [
  { id: 'neon', e: '🔆', kr: '네온 간판', fr: 'Enseignes néon', L: 3, max: 10, base: 4e4, mult: 1.9, desc: '+8 % d’attractivité pour tous tes commerces (par niveau).' },
  { id: 'lights', e: '💡', kr: '가로등', fr: 'Lampadaires', L: 3, max: 5, base: 6e4, mult: 2.2, desc: '+15 % de passants la nuit (20h–6h) par niveau.' },
  { id: 'crossing', e: '🚸', kr: '횡단보도', fr: 'Passages piétons', L: 3, max: 5, base: 8e4, mult: 2.2, desc: '+10 % de vitesse de marche et les clients enchaînent plus volontiers un commerce de plus.' },
  { id: 'benches', e: '🌳', kr: '벤치와 나무', fr: 'Bancs & arbres', L: 4, max: 5, base: 1.5e5, mult: 2.3, desc: '+0,15 de satisfaction à chaque visite (par niveau).' },
  { id: 'wifi', e: '📶', kr: '공공 와이파이', fr: 'Wi-Fi public', L: 4, max: 5, base: 2e5, mult: 2.3, desc: '+12 % d’étudiants et de gamers (par niveau).' },
  { id: 'bike', e: '🚲', kr: '따릉이', fr: 'Vélos en libre-service', L: 5, max: 3, base: 6e5, mult: 3, desc: '+25 % de chances qu’un client fasse une étape de plus dans sa soirée (par niveau).' },
  { id: 'led', e: '📺', kr: '대형 전광판', fr: 'Écran LED géant', L: 5, max: 5, base: 9e5, mult: 2.5, desc: '+15 % de buzz gagné sur les réseaux et +5 % de passants (par niveau).' },
  { id: 'cctv', e: '📹', kr: 'CCTV', fr: 'Caméras de sécurité', L: 7, max: 3, base: 3e6, mult: 3, desc: 'Réduit de 20 % (par niveau) l’impact des concurrents.' },
];

// ───────────── Équipe ─────────────
const TRAITS = {
  kind:    { e: '😊', kr: '친절', fr: 'Aimable', desc: '+0,4 de satisfaction pour les clients servis' },
  fast:    { e: '⚡', kr: '빠름', fr: 'Rapide', desc: '+25 % d’efficacité', power: 1.25 },
  tough:   { e: '💪', kr: '튼튼', fr: 'Endurant', desc: 'Se fatigue 2× moins vite' },
  insta:   { e: '📱', kr: '인싸', fr: 'Influenceur', desc: 'Réseaux sociaux : buzz ×2' },
  loud:    { e: '📣', kr: '목청', fr: 'Grande gueule', desc: 'Flyers : efficacité ×2' },
  gamer:   { e: '🎮', kr: '게이머', fr: 'Gamer', desc: '+30 % dans les commerces de jeux', tag: 'game' },
  singer:  { e: '🎤', kr: '가수 지망생', fr: 'Chanteur', desc: '+30 % dans les karaokés', tag: 'karaoke' },
  cook:    { e: '🍳', kr: '요리사', fr: 'Cuisinier', desc: '+30 % dans la restauration', tag: 'food' },
  barista: { e: '☕', kr: '바리스타', fr: 'Barista', desc: '+30 % dans les cafés', tag: 'cafe' },
  night:   { e: '🦉', kr: '올빼미', fr: 'Oiseau de nuit', desc: '+30 % en service de nuit' },
  lazy:    { e: '😴', kr: '게으름', fr: 'Flemmard', desc: '−25 % d’efficacité, mais salaire −40 %', power: .75 },
};
const SHIFTS = {
  M:  { e: '🌅', fr: 'Matin', h: '6h–14h' },
  S:  { e: '🌇', fr: 'Soir', h: '14h–22h' },
  N:  { e: '🌙', fr: 'Nuit', h: '22h–6h' },
  MS: { e: '☀️', fr: 'Double jour', h: '6h–22h' },
  SN: { e: '🌃', fr: 'Double nuit', h: '14h–6h' },
};
function inShift(sh, h) {
  switch (sh) {
    case 'M': return h >= 6 && h < 14;
    case 'S': return h >= 14 && h < 22;
    case 'N': return h >= 22 || h < 6;
    case 'MS': return h >= 6 && h < 22;
    case 'SN': return h >= 14 || h < 6;
  }
  return false;
}
const FAMILY = [['김', 'Kim'], ['이', 'Lee'], ['박', 'Park'], ['최', 'Choi'], ['정', 'Jung'], ['강', 'Kang'], ['조', 'Cho'], ['윤', 'Yoon'], ['장', 'Jang'], ['임', 'Lim'], ['한', 'Han'], ['오', 'Oh'], ['서', 'Seo'], ['신', 'Shin']];
const GIVEN = [['민준', 'Minjun'], ['서연', 'Seoyeon'], ['지호', 'Jiho'], ['하은', 'Haeun'], ['도윤', 'Doyun'], ['수아', 'Sua'], ['예준', 'Yejun'], ['지우', 'Jiwoo'], ['시우', 'Siwoo'], ['하린', 'Harin'], ['준서', 'Junseo'], ['유나', 'Yuna'], ['현우', 'Hyunwoo'], ['다은', 'Daeun'], ['태민', 'Taemin'], ['소희', 'Sohee'], ['재원', 'Jaewon'], ['나연', 'Nayeon']];
const AVATARS = ['🧑', '👩', '👨', '🧑‍🦱', '👩‍🦰', '👨‍🦱', '👱', '👩‍🦳', '🧔', '👧', '👦'];

// ───────────── Saisons (1 mois = 3 jours de jeu) ─────────────
const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const SEASONS = [
  { e: '🧧', kr: '설날', fr: 'Nouvel An lunaire', cust: { ajumma: 2, office: .5 }, tags: { food: 1.3 }, desc: 'Familles ×2, salariés ×0,5, restauration +30 %' },
  { e: '💝', kr: '발렌타인데이', fr: 'Saint-Valentin', cust: { couple: 2 }, tags: { cafe: 1.3 }, desc: 'Couples ×2, cafés +30 %' },
  { e: '🎒', kr: '개강', fr: 'Rentrée universitaire', cust: { student: 1.6 }, tags: { drink: 1.2 }, desc: 'Étudiants ×1,6, bars +20 %' },
  { e: '🌸', kr: '벚꽃 축제', fr: 'Cerisiers en fleurs', cust: { tourist: 2, couple: 1.4 }, tags: { cafe: 1.3, culture: 1.2 }, desc: 'Touristes ×2, couples ×1,4' },
  { e: '🎪', kr: '대학 축제', fr: 'Festivals universitaires', cust: { student: 2 }, tags: { drink: 1.3, nightlife: 1.3 }, desc: 'Étudiants ×2, vie nocturne +30 %' },
  { e: '⚽', kr: '축구 응원', fr: 'Soirées foot', cust: { office: 1.3, student: 1.3 }, tags: { drink: 1.5, food: 1.2 }, desc: 'Bars +50 %, restauration +20 %' },
  { e: '🌧️', kr: '장마', fr: 'Mousson', cust: { tourist: .6 }, spawn: .8, tags: { game: 1.4, culture: 1.3, karaoke: 1.3, sport: .7 }, desc: 'Moins de passants, mais jeux & karaokés +30–40 %' },
  { e: '🏖️', kr: '여름휴가', fr: 'Vacances d’été', cust: { tourist: 1.8, office: .6 }, tags: { cafe: 1.3 }, desc: 'Touristes ×1,8, salariés en vacances' },
  { e: '🌕', kr: '추석', fr: 'Chuseok', cust: { ajumma: 1.8, office: .5, student: .7 }, tags: { food: 1.3 }, desc: 'Familles ×1,8, la ville se vide un peu' },
  { e: '🎃', kr: '핼러윈', fr: 'Halloween', cust: { couple: 1.5, tourist: 1.5, student: 1.3 }, tags: { nightlife: 1.6 }, desc: 'Vie nocturne +60 %' },
  { e: '📝', kr: '수능 & 빼빼로데이', fr: 'Suneung & Pepero Day', cust: { student: 1.8, couple: 1.4 }, tags: { game: 1.3 }, desc: 'Fin des examens : étudiants ×1,8' },
  { e: '🎄', kr: '크리스마스 & 송년회', fr: 'Noël & fêtes de fin d’année', cust: { couple: 1.8, office: 1.6 }, tags: { karaoke: 1.4, drink: 1.3 }, desc: 'Couples ×1,8, salariés ×1,6, karaokés +40 %' },
];
const WEEKDAYS = [['월', 'Lun'], ['화', 'Mar'], ['수', 'Mer'], ['목', 'Jeu'], ['금', 'Ven'], ['토', 'Sam'], ['일', 'Dim']];

// ───────────── Fil d'actus ─────────────
const NEWS_FLAVOR = [
  'Le prix du soju augmente de 100 ₩ : les ajeossis sont furieux.',
  'Une idol aurait été aperçue incognito dans une ruelle du quartier !',
  'Un nouveau webtoon cartonne chez les étudiants.',
  'Les livreurs à moto battent un record de vitesse.',
  'Sondage : 7 Coréens sur 10 préfèrent le poulet frit avec de la bière.',
  'Un streamer a fait 30 heures de live depuis un PC방.',
  'La saison de baseball reprend, les bars se frottent les mains.',
  'Tendance : les photos 4 poses envahissent Instagram.',
  'Un drama serait tourné dans le quartier… les fans sont en alerte.',
  'Record de fréquentation dans le métro ce matin.',
  'Nouvelle mode : le tanghulu… déjà dépassé ?',
  'La ville installe enfin de nouvelles poubelles dans la rue.',
  'Les examens approchent : les cafés d’étude sont pleins à craquer.',
  'Un chat errant devient la mascotte officieuse de la rue.',
  'Météo : nuit douce, parfaite pour un 2차 entre collègues.',
];

// ───────────── Guide (s'affiche au fur et à mesure) ─────────────
const GUIDE = [
  { L: 1, t: '🧭 Le principe', x: 'Tu possèdes des commerces dans les étages des immeubles de ta rue. Les passants (les points colorés) sortent du métro ou de l’université, choisissent un commerce, y restent un moment puis <b>paient en sortant</b>.' },
  { L: 1, t: '🎨 Les couleurs des clients', x: 'Chaque couleur est un type de client (voir la légende en haut à gauche de la carte). Chaque type a ses horaires et ses commerces préférés : les gamers adorent le PC방 la nuit, les salariés sortent après le travail, etc.' },
  { L: 1, t: '🔗 Synergies (bien placer ses commerces)', x: 'Deux commerces <b>voisins</b> qui vont bien ensemble gagnent chacun un bonus de revenus (ex. PC방 + supérette = +25 %).<br><b>Voisins</b> = l’étage juste au-dessus ou juste en dessous dans le même immeuble, <b>ou</b> le même étage dans l’immeuble collé à gauche ou à droite. Une entrée (métro, université…) entre deux immeubles les sépare.<br>Quand tu choisis quoi ouvrir, le jeu affiche le bonus exact que tu obtiendras.' },
  { L: 1, t: '🍻 2차, 3차 : la soirée qui s’enchaîne', x: 'En Corée, une soirée se fait en plusieurs étapes : 1차 (le resto), 2차 (le karaoké), 3차 (le bar)… Ici, un client qui enchaîne plusieurs de tes commerces <b>dépense de plus en plus à chaque étape</b>. Avoir des commerces variés et proches les uns des autres est donc très rentable.' },
  { L: 1, t: '🕐 Heures de pointe & ouverture', x: 'Chaque commerce a ses heures d’ouverture et ses heures de pointe (le café le matin, le noraebang la nuit…). Une journée de jeu dure 2 minutes. Le vendredi soir, c’est le <b>회식 (hoesik)</b> : les salariés sortent en masse !' },
  { L: 1, t: '⬆️ Niveaux & capacité', x: 'Chaque niveau augmente le prix payé (+32 %) et la capacité (+15 %). Un commerce plein affiche 만석 et refuse les clients : pense à l’agrandir.' },
  { L: 1, t: '⭐ Satisfaction', x: 'Chaque commerce a une note sur 5 étoiles. Elle dépend de l’équipe, du confort et de l’affluence. Une bonne note attire plus de clients (bouche-à-oreille) et augmente les pourboires.' },
  { L: 1, t: '💸 Loyers', x: 'Chaque nuit à minuit, tu paies le loyer de chaque étage occupé (les rez-de-chaussée et les emplacements près des entrées coûtent plus cher), ainsi que les salaires.' },
  { L: 1, t: '💰 Les nombres coréens', x: 'Les Coréens comptent par paquets de 4 zéros :<br>만 = 10 000 · 억 = 100 millions · 조 = mille milliards · 경 = 10 millions de milliards · 해, 자, 양… pour encore plus gros.' },
  { L: 1, t: '👑 Statut', x: 'Tes gains totaux font monter ton <b>niveau de statut</b>. Chaque niveau te donne un nouveau titre, +3 % de revenus et débloque de nouveaux commerces ou mécaniques.' },
  { L: 2, t: '👥 Équipe & services', x: 'Recrute des employés et affecte-les à un commerce sur un service : 🌅 Matin (6h–14h), 🌇 Soir (14h–22h), 🌙 Nuit (22h–6h) ou un double service. Un commerce a besoin d’1 employé par service (2 au niveau 4, 3 au niveau 7…). Sans personne, il tourne à 40 %.' },
  { L: 2, t: '😫 Fatigue', x: 'Un employé se fatigue en travaillant (surtout si le commerce est bondé) et récupère en dehors de son service. Au-delà de 60 % de fatigue, il est moins efficace. À 100 %, c’est le burnout : il est absent jusqu’au lendemain soir. Les doubles services fatiguent vite !' },
  { L: 3, t: '🛣️ La rue', x: 'Améliore la rue elle-même : néons (attractivité), lampadaires (passants la nuit), passages piétons, Wi-Fi… Tu peux aussi ouvrir de nouvelles entrées (arrêt de bus, résidences) qui amènent de nouveaux clients.' },
  { L: 3, t: '🌸 Saisons', x: 'Un mois dure 3 jours de jeu. Chaque mois a son événement coréen (Seollal, cerisiers, Chuseok, Halloween, Noël…) qui booste certains clients et certains commerces.' },
  { L: 4, t: '📱 Réseaux sociaux', x: 'Chaque commerce a un <b>buzz</b> (0–100) qui augmente son attractivité, et des abonnés qui s’accumulent. Le buzz baisse chaque nuit : entretiens-le avec un employé « community manager » ou en postant une story (1 par jour et par commerce).' },
  { L: 4, t: '📈 Tendances', x: 'Chaque type de commerce a une <b>hype</b> qui monte et descend. Quand le fil d’actus annonce une rumeur, le type concerné risque d’exploser le lendemain (×2,2 pendant 2 jours)… puis de s’effondrer. Ouvre au bon moment, reconvertis avant la chute !' },
  { L: 4, t: '🏠 Acheter un immeuble', x: 'Acheter un immeuble supprime tous ses loyers et donne +5 % de revenus aux commerces qui s’y trouvent.' },
  { L: 5, t: '🏦 Banque & usuriers', x: 'La banque te prête de l’argent contre des intérêts payés chaque nuit. Si tu ne peux pas payer tes charges à minuit, la différence est empruntée de force aux <b>사채업자 (usuriers)</b> : 10 % d’intérêts par jour. Si leur dette n’est pas remboursée en 3 nuits… <b>c’est la fin de la partie</b>.' },
  { L: 5, t: '🤖 Planning auto ou manuel', x: 'Pour chaque commerce, tu peux laisser ton manager répartir l’équipe sur les services les plus chargés (gratuit, recalculé chaque nuit) ou gérer toi-même. En manuel, tes employés sont motivés : <b>+10 % d’efficacité</b>.' },
  { L: 5, t: '🧬 Fusions', x: 'Deux commerces compatibles l’un au-dessus de l’autre, tous les deux niveau 5 ou plus, peuvent fusionner en un commerce combiné bien plus rentable (ex. PC방 + Café = PC café premium). L’étage du dessus est libéré.' },
  { L: 6, t: '🚚 Déménager (prestige)', x: 'Revends tout ton quartier contre de la <b>réputation</b> (+10 % de revenus par point, pour toujours) et repars dans un quartier plus riche. Tu gardes ton statut, tes succès et tes commerces débloqués.' },
  { L: 6, t: '🔄 Reconversion', x: 'Change le type d’un commerce pour la moitié du prix : il garde une partie de son niveau (−3).' },
  { L: 7, t: '⚔️ Concurrents', x: 'Une franchise rivale peut s’installer et réduire l’attractivité d’un de tes types de commerce pendant 4 jours. Paie une contre-campagne pour la chasser, ou installe des caméras CCTV pour réduire l’impact.' },
];

// ───────────── Succès ─────────────
const ACH = [];
function ach(id, e, name, desc, check) { ACH.push({ id, e, name, desc, check }); }
(function buildAchievements() {
  const earn = [1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e14];
  const earnNames = ['Premiers wons', 'Millionnaire (en won)', 'Ça devient sérieux', '1억 !', 'Dix 억', 'Cent 억', 'Mille 억', '1조 : le club des géants', 'Dix 조', 'Cent 조'];
  earn.forEach((v, i) => ach('earn' + i, '💰', earnNames[i], `Gagner ${won(v)} au total (toutes parties confondues).`, S => S.lifetime >= v));
  BIZ_LIST.forEach(b => ach('open_' + b.id, b.e, `Premier ${b.kr}`, `Ouvrir un commerce « ${b.fr} » (${b.kr}).`, S => !!S.life.built[b.id]));
  COMBOS.forEach(b => ach('open_' + b.id, b.e, `Fusion : ${b.kr}`, `Créer un « ${b.fr} » par fusion.`, S => !!S.life.built[b.id]));
  [2, 5, 10, 15, 20, 30].forEach(n => ach('count' + n, '🏢', `${n} commerces`, `Posséder ${n} commerces en même temps.`, () => Sim.bizCount() >= n));
  ach('lvl5', '⬆️', 'Ça monte !', 'Amener un commerce au niveau 5.', () => Sim.maxBizLevel() >= 5);
  ach('lvl10', '🌟', 'Niveau maximum', 'Amener un commerce au niveau 10.', () => Sim.maxBizLevel() >= 10);
  ach('maxups', '🛠️', 'Tout équipé', 'Monter les 3 améliorations d’un même commerce au maximum (5/5).', () => Sim.anyMaxUps());
  [2, 3, 4, 5].forEach(n => ach('chain' + n, '🍻', `${n}차 !`, `Un client enchaîne ${n} de tes commerces dans la même sortie.`, S => S.life.maxChain >= n));
  [1, 3, 6, 10].forEach(n => ach('syn' + n, '🔗', `${n} synergie${n > 1 ? 's' : ''}`, `Avoir ${n} paire${n > 1 ? 's' : ''} de commerces voisins en synergie en même temps.`, () => Sim.synergyPairs() >= n));
  [1, 5, 15, 30].forEach(n => ach('hire' + n, '🤝', `Recruteur ×${n}`, `Recruter ${n} employé${n > 1 ? 's' : ''} au total.`, S => S.life.hired >= n));
  ach('burnout', '😵', 'Patron toxique', 'Pousser un employé jusqu’au burnout (100 % de fatigue).', S => S.life.burnouts >= 1);
  ach('stars5', '⭐', 'Cinq étoiles', 'Avoir un commerce noté 4,8 étoiles ou plus.', () => Sim.maxSat() >= 4.8);
  [10, 100, 1000].forEach(n => ach('flyer' + n, '📣', `Distributeur ×${n}`, `Distribuer ${n} flyers à la main.`, S => S.life.flyerClicks >= n));
  [5, 20, 40].forEach(n => ach('street' + n, '🛣️', `Urbaniste ×${n}`, `Acheter ${n} améliorations de rue au total.`, S => S.life.streetBought >= n));
  [7, 30, 100].forEach(n => ach('days' + n, '📅', `${n} jours`, `Jouer ${n} journées de jeu.`, S => S.life.daysPlayed >= n));
  ach('hoesik', '🍶', 'Survivant du hoesik', 'Vivre ton premier vendredi soir de 회식 (hoesik).', S => S.life.hoesiks >= 1);
  ach('fol1k', '📱', 'Petit influenceur', 'Avoir un commerce avec 1 000 abonnés.', S => S.life.maxFol >= 1000);
  ach('fol100k', '🔥', 'Star des réseaux', 'Avoir un commerce avec 100 000 abonnés.', S => S.life.maxFol >= 1e5);
  ach('rival', '⚔️', 'Pas sur mon trottoir', 'Chasser un concurrent avec une contre-campagne.', S => S.life.rivalsBeaten >= 1);
  ach('loan', '🏦', 'Effet de levier', 'Contracter un prêt bancaire.', S => S.life.loansTaken >= 1);
  ach('repay', '✅', 'Bon payeur', 'Rembourser un prêt bancaire.', S => S.life.loansRepaid >= 1);
  ach('sachae', '😰', 'Sueurs froides', 'Rembourser entièrement une dette aux usuriers.', S => S.life.sachaeSurvived >= 1);
  ach('bld1', '🏠', 'Propriétaire', 'Acheter un immeuble.', S => S.life.buildingsBought >= 1);
  ach('bld3', '🏙️', '건물주', 'Acheter 3 immeubles au total.', S => S.life.buildingsBought >= 3);
  ach('fullbld', '🧱', 'Immeuble complet', 'Occuper tous les étages d’un immeuble.', () => Sim.anyFullBuilding());
  ach('fuse', '🧬', 'Alchimiste', 'Réaliser une fusion de commerces.', S => S.life.fused >= 1);
  ach('convert', '🔄', 'Pivot !', 'Reconvertir un commerce.', S => S.life.converted >= 1);
  [1, 3, 5].forEach(n => ach('move' + n, '🚚', `Déménageur ×${n}`, `Déménager ${n} fois.`, S => S.life.relocations >= n));
  ach('allDistricts', '🗺️', 'Tour de Séoul', 'Avoir joué dans les 6 quartiers.', S => S.visited.length >= 6);
  [5, 10, 15].forEach(n => ach('status' + n, '👑', titleOf(n).kr, `Atteindre le niveau de statut ${n} (${titleOf(n).fr}).`, S => statusLevel(S.lifetime) >= n));
  ach('speed5', '⏩', 'Pressé', 'Jouer en vitesse ×5.', S => S.life.usedX5 >= 1);
  ach('group3', '👨‍👩‍👧', 'En bande', 'Attirer des groupes de 3 clients ou plus.', () => Sim.groupSize() >= 3);
})();
