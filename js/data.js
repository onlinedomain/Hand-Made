'use strict';
// ═════════════════════════════════════════════
//  DONNÉES DU JEU
// ═════════════════════════════════════════════
const HOUR_SEC = 5;          // 1 heure de jeu = 5 secondes réelles (x1) → 1 journée = 2 min
const MAX_CUSTOMERS = 120;   // nombre max de points affichés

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
// c / p = facteurs de coût / prix (le niveau de déblocage L vient de TRACK plus bas)
function biz(id, kr, fr, e, _tier, c, p, cap, stay, open, peaks, likes, tags, ups, col) {
  return { id, kr, fr, e, c, p, cap, stay, open, peaks, likes, tags, ups, col, L: 99 };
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

// ═════════════ PROGRESSION : une seule nouveauté par niveau ═════════════
// Équilibrage économique
const ECO = { cost0: 5e4, costG: 1.6, price0: 4000, priceG: 1.6, lvl0: 1e6, lvlG: 1.6, lvlPrice: 1.3, lvlCost: 1.7 };
const MAX_LVL = 100;
// Seuils de gains totaux pour chaque niveau (calibrés par simulation : ~2 à 5 min par niveau)
const LVL_TABLE = [0, 0, 9.04e5, 1.36e7, 6.16e7, 1.82e8, 3.58e8, 7.07e8, 1.58e9, 3.55e9, 7.51e9, 2.01e10, 3.76e10, 7.27e10, 1.14e11, 1.82e11,
  2.56e11, 3.66e11, 4.83e11, 6.42e11, 7.97e11, 1.03e12, 1.30e12, 1.59e12, 1.93e12, 2.35e12, 2.82e12, 3.32e12, 3.90e12, 4.56e12, 5.30e12,
  6.14e12, 7.10e12, 8.19e12, 9.45e12, 1.09e13, 1.25e13, 1.45e13, 1.67e13, 1.92e13, 2.21e13, 2.55e13, 2.93e13, 3.37e13, 3.87e13, 4.45e13, 5.12e13];
function levelThreshold(n) {
  if (n <= 1) return 0;
  if (n < LVL_TABLE.length) return LVL_TABLE[n];
  return LVL_TABLE[LVL_TABLE.length - 1] * Math.pow(1.18, n - LVL_TABLE.length + 1);
}
function statusLevel(lifetime) { let l = 1; while (lifetime >= levelThreshold(l + 1) && l < 80) l++; return l; }

// biz : commerce débloqué · feat : mécanique débloquée · street : équipements de rue ajoutés
// mission : petit objectif pour apprendre à s'en servir · tab : onglet à ouvrir
const TRACK = {
  2: { biz: 'conv', feat: 'synergy', title: 'La supérette… et les synergies',
    text: `Nouveau commerce : <b>🏪 편의점 (supérette)</b>.<br><br>C’est l’occasion de découvrir la mécanique la plus importante du jeu : les <b>synergies</b>. Deux commerces <b>voisins</b> qui vont bien ensemble gagnent chacun un bonus de revenus. Les gamers du PC방 adorent descendre acheter des snacks : <b>PC방 + supérette = +25 %</b>.<br><br><b>Voisins</b> = l’étage juste au-dessus ou juste en dessous dans le même immeuble, <b>ou</b> le même étage dans l’immeuble collé à gauche ou à droite.<br><br>Clique sur un étage libre : ses voisins s’entourent de pointillés, et deviennent <b class="green">verts</b> quand le commerce que tu regardes leur donnerait un bonus.`,
    mission: { goal: 'Ouvre une supérette voisine de ton PC방', how: 'Clique sur l’étage 1F juste sous ton PC방 (ou le 2F de l’immeuble d’à côté), puis « Ouvrir » sur la supérette.', check: () => Sim.synergyPairs() >= 1 } },
  3: { biz: 'bunsik', feat: 'chain', title: 'Le 2차 : la soirée qui s’enchaîne',
    text: `Nouveau commerce : <b>🍙 분식집 (snack tteokbokki)</b>.<br><br>En Corée, une sortie se fait en plusieurs étapes : <b>1차</b> (on mange), <b>2차</b> (on joue ou on chante), <b>3차</b> (on boit un dernier verre)…<br><br>Ici, un client qui enchaîne plusieurs de tes commerces <b>paie plus cher à chaque étape</b>. Quand ça arrive, un petit « 2차 ! » jaune apparaît sur la carte.<br><br>Astuce : des commerces <b>variés</b> et <b>proches</b> les uns des autres donnent envie de continuer la soirée.`,
    mission: { goal: 'Ouvre un 분식집 et attends un client qui enchaîne 2 commerces (2차)', how: 'Plus tu as de commerces différents, plus les clients enchaînent.', check: () => S.life.maxChain >= 2 && !!S.life.built.bunsik } },
  4: { feat: 'staff', tab: 'staff', title: 'Ton équipe',
    text: `Tu peux maintenant <b>recruter des employés</b> (nouvel onglet <b>👥 Équipe</b>).<br><br>Sans personne, un commerce tourne à <b>40 %</b> de ses capacités : service lent, clients moins contents. Avec un employé sur le bon <b>service</b>, il monte à 100 %.<br><br>Il y a 3 services : 🌅 <b>Matin</b> (6h–14h), 🌇 <b>Soir</b> (14h–22h) et 🌙 <b>Nuit</b> (22h–6h). Place tes employés quand ton commerce a le plus de clients ! Chaque employé coûte un salaire, payé chaque nuit.`,
    mission: { goal: 'Recrute un employé et affecte-le à un commerce', how: 'Onglet 👥 Équipe → « Recruter », puis choisis où et quand il travaille.', check: () => S.staff.some(st => st.role === 'shift') } },
  5: { biz: 'cafe' },
  6: { feat: 'ups', title: 'Les améliorations',
    text: `Chaque commerce a maintenant <b>3 améliorations</b> à lui (dans sa fiche, sous le niveau) :<br><br>• la 1ʳᵉ augmente le <b>prix</b> payé (+20 % par niveau)<br>• la 2ᵉ ajoute des <b>places</b> (utile quand un commerce affiche 만석 = complet)<br>• la 3ᵉ améliore le <b>confort</b> (satisfaction et attractivité)<br><br>Chacune monte jusqu’à 5.`,
    mission: { goal: 'Achète une amélioration', how: 'Clique sur un de tes commerces : les améliorations sont sous le bouton de niveau.', check: () => { let r = false; Sim.each(s => { if (s.up.some(u => u > 0)) r = true; }); return r; } } },
  7: { biz: 'coinnore' },
  8: { feat: 'expand', title: 'Agrandir la rue',
    text: `Tu peux maintenant <b>construire de nouveaux immeubles</b> sur les terrains 🔒 de ta rue. Chaque immeuble apporte plusieurs étages à louer. Chaque nouvel immeuble coûte plus cher que le précédent.`,
    mission: { goal: 'Construis un nouvel immeuble', how: 'Clique sur un terrain 🔒 « À construire » sur la carte.', check: () => S.lots.filter(l => l.kind === 'bld' && l.unlocked).length >= 4 } },
  9: { biz: 'norae' },
  10: { feat: 'street', tab: 'street', street: ['neon', 'lights', 'crossing'], title: 'Aménager la rue',
    text: `Nouvel onglet <b>🛣️ Rue</b> : tu peux équiper la rue elle-même. Ces équipements profitent à <b>tous</b> tes commerces :<br><br>• 🔆 <b>Néons</b> : les passants sont plus attirés par tes commerces<br>• 💡 <b>Lampadaires</b> : plus de monde dehors la nuit<br>• 🚸 <b>Passages piétons</b> : les clients marchent plus vite et enchaînent plus volontiers`,
    mission: { goal: 'Achète un équipement de rue', how: 'Onglet 🛣️ Rue.', check: () => S.life.streetBought >= 1 } },
  11: { biz: 'pocha' },
  12: { feat: 'calendar', title: 'Le vendredi, c’est 회식 !',
    text: `La semaine compte maintenant :<br><br>• le <b>week-end</b>, plus de jeunes et de couples, moins de salariés<br>• le <b>vendredi soir</b>, c’est le <b>회식 (hoesik)</b> : les collègues de bureau sortent ensemble. <b>Trois fois plus de salariés</b> dans la rue, qui enchaînent une étape de plus que d’habitude !<br><br>Le jour de la semaine est affiché à côté de l’horloge.` },
  13: { biz: 'chicken' },
  14: { feat: 'fatigue', title: 'La fatigue',
    text: `Tes employés se <b>fatiguent</b> maintenant : la fatigue monte pendant leur service (plus vite quand c’est bondé) et redescend quand ils se reposent.<br><br>Au-dessus de 60 %, ils ralentissent. À 100 %, c’est le <b>burnout</b> : absent jusqu’à la fin du lendemain.<br><br>Tu débloques aussi les <b>doubles services</b> (16h d’affilée) : pratique, mais épuisant.` },
  15: { biz: 'hof' },
  16: { feat: 'stats', tab: 'stats', title: 'Les statistiques',
    text: `Nouvel onglet <b>📊 Stats</b> : revenus heure par heure, jours précédents, commerce par commerce et type de client par type de client. Pratique pour savoir quand placer tes employés et quoi améliorer.` },
  17: { biz: 'bbq' },
  18: { feat: 'seasons', street: ['benches'], title: 'Les saisons coréennes',
    text: `Le calendrier avance : <b>1 mois = 3 jours de jeu</b>. Chaque mois a son événement coréen (Saint-Valentin, cerisiers, festivals universitaires, Chuseok, Halloween, Noël…) qui booste certains clients et certains commerces.<br><br>La bannière au-dessus de la carte indique ce qui marche en ce moment.<br><br>Nouvel équipement de rue : 🌳 <b>bancs & arbres</b> (satisfaction).` },
  19: { biz: 'bowling' },
  20: { feat: 'social', tab: 'social', title: 'Les réseaux sociaux',
    text: `Nouvel onglet <b>📱 Réseaux</b>. Chaque commerce a un <b>buzz</b> (0 à 100) qui le rend plus attirant et lui fait gagner des abonnés.<br><br>Le buzz baisse un peu chaque nuit. Pour l’entretenir :<br>• poste une <b>story</b> (payante, 1 par jour et par commerce)<br>• ou affecte un employé comme <b>community manager</b> (il travaille de 10h à 22h).`,
    mission: { goal: 'Poste une story pour un de tes commerces', how: 'Onglet 📱 Réseaux, bouton 📸.', check: () => { let r = false; Sim.each(s => { if (s.story >= 0) r = true; }); return r; } } },
  21: { biz: 'arcade' },
  22: { feat: 'entries', street: ['wifi'], title: 'Nouvelles entrées',
    text: `Tu peux ouvrir de <b>nouvelles entrées</b> dans ta rue (arrêt de bus, résidences…). Chacune amène son propre mélange de clients. Clique sur une entrée 🔒 de la carte, ou va dans l’onglet 🛣️ Rue.<br><br>Nouvel équipement de rue : 📶 <b>Wi-Fi public</b> (attire étudiants et gamers).` },
  23: { biz: 'bakery' },
  24: { feat: 'trends', street: ['led'], title: 'Les tendances',
    text: `Les modes vont et viennent ! Chaque type de commerce a une <b>hype</b> (visible dans 📱 Réseaux).<br><br>Quand le fil d’actus annonce une <b>rumeur</b>, ce type de commerce risque d’<b>exploser le lendemain</b> (×2,2 pendant 2 jours)… puis de s’effondrer. La rumeur est vraie 8 fois sur 10.<br><br>Nouvel équipement : 📺 <b>écran LED géant</b> (plus de buzz).` },
  25: { biz: 'billiard' },
  26: { feat: 'buyBld', title: 'Devenir propriétaire',
    text: `Tu peux <b>acheter un immeuble</b> entier (bouton en bas de la fiche d’un étage). Plus aucun loyer à payer pour cet immeuble, et +5 % de revenus pour tous les commerces qui s’y trouvent.` },
  27: { biz: 'escape' },
  28: { feat: 'bank', tab: 'bank', title: 'La banque',
    text: `Nouvel onglet <b>🏦 Banque</b> : tu peux emprunter pour accélérer. Les intérêts sont prélevés <b>chaque nuit</b> tant que tu n’as pas remboursé.<br><br>⚠️ Si un soir tu ne peux pas payer tes charges, la différence est avancée de force par des <b>usuriers (사채)</b> à 10 % par jour. Sans remboursement en 3 nuits… c’est la fin de la partie.` },
  29: { biz: 'catcafe' },
  30: { feat: 'auto', title: 'Le planning automatique',
    text: `Ton manager peut maintenant faire le planning à ta place. Dans la fiche d’un commerce, choisis :<br><br>• 🤖 <b>Auto</b> : chaque nuit, le manager place l’équipe sur les services les plus chargés<br>• ✋ <b>Manuel</b> : tu choisis toi-même, et tes employés motivés gagnent <b>+10 %</b> d’efficacité` },
  31: { biz: 'jjim', street: ['bike'] },
  32: { feat: 'fusion', title: 'Les fusions',
    text: `Deux commerces compatibles <b>l’un au-dessus de l’autre</b>, tous les deux <b>niveau 5 ou plus</b>, peuvent fusionner en un commerce combiné bien plus rentable (ex. PC방 + Café = PC café premium). L’étage du dessus est libéré.<br><br>Quand une fusion est possible, un encadré violet apparaît dans la fiche du commerce.` },
  33: { biz: 'manhwa' },
  34: { feat: 'convert', title: 'La reconversion',
    text: `Tu peux <b>changer le type</b> d’un commerce (bouton 🔄 dans sa fiche) pour la moitié du prix d’une ouverture. Il perd 3 niveaux et ses améliorations, mais garde sa place. Idéal pour suivre les tendances !` },
  35: { biz: 'boardgame' },
  36: { feat: 'prestige', tab: 'district', title: 'Déménager',
    text: `Tu peux maintenant <b>déménager</b> (onglet 👑 Statut) : tu revends tout ton quartier contre de la <b>réputation</b>, un bonus permanent de +10 % de revenus par point. Puis tu recommences dans un quartier plus riche (Hongdae, Itaewon, Gangnam…).<br><br>Tu gardes ton statut, tes succès et tous tes commerces débloqués.` },
  37: { biz: 'photo' },
  38: { feat: 'rivals', street: ['cctv'], title: 'Les concurrents',
    text: `Ton succès attire les <b>franchises rivales</b> : de temps en temps, l’une d’elles s’installe 4 jours et rend un de tes types de commerce moins attirant (−35 %).<br><br>Tu peux la chasser avec une <b>contre-campagne</b> (bannière au-dessus de la carte) ou réduire l’impact avec des 📹 <b>caméras CCTV</b>.` },
};
['golf', 'claw', 'massage', 'gym', 'club', 'winebar', 'bingsu', 'study', 'vr', 'nail', 'gukbap', 'hanbok'].forEach((id, i) => TRACK[39 + i] = { biz: id });

const FEAT = {};
BIZ.pcbang.L = 1;
for (const l in TRACK) {
  const t = TRACK[l];
  if (t.feat) FEAT[t.feat] = +l;
  if (t.biz) BIZ[t.biz].L = +l;
}
for (const b of BIZ_LIST) {
  b.cost = Math.round(ECO.cost0 * Math.pow(ECO.costG, b.L - 1) * b.c / 100) * 100;
  b.price = Math.round(ECO.price0 * Math.pow(ECO.priceG, b.L - 1) * b.p / 10) * 10;
}
BIZ_LIST.sort((a, b) => a.L - b.L);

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
  hongdae:    { id: 'hongdae', kr: '홍대', fr: 'Hongdae', e: '🎸', lots: 'metro|3|4|univ|5|3|bus*|4|6|apt*|3|5|4', spend: 2.2, cost: 2, spawn: 1.15, rep: 2, desc: 'Musique live, street art et vie nocturne. Jeunes et couples adorent.' },
  itaewon:    { id: 'itaewon', kr: '이태원', fr: 'Itaewon', e: '🌍', lots: 'metro|3|hotel|4|5|bus*|3|6|hotel*|4|5|apt*|3', spend: 4.5, cost: 3.5, spawn: 1.2, rep: 8, desc: 'Quartier international : touristes, couples et clubs.' },
  jamsil:     { id: 'jamsil', kr: '잠실', fr: 'Jamsil', e: '🎡', lots: 'metro|4|apt|5|6|bus*|4|office*|5|6|apt*|4|5', spend: 9, cost: 7, spawn: 1.3, rep: 20, desc: 'Parcs d’attractions et grandes résidences : les familles sont reines.' },
  gangnam:    { id: 'gangnam', kr: '강남', fr: 'Gangnam', e: '💎', lots: 'metro|5|office|6|5|bus*|6|office*|5|6|hotel*|6|5|metro*|6', spend: 20, cost: 15, spawn: 1.4, rep: 50, desc: 'Le quartier chic : salariés aisés, loyers énormes, revenus énormes.' },
  myeongdong: { id: 'myeongdong', kr: '명동', fr: 'Myeongdong', e: '🛍️', lots: 'metro|5|hotel|6|5|hotel*|6|bus*|5|6|metro*|6|hotel*|5|6', spend: 45, cost: 30, spawn: 1.5, rep: 120, desc: 'Le temple du shopping touristique. Le sommet de ton empire.' },
};
const DISTRICT_ORDER = ['sinchon', 'hongdae', 'itaewon', 'jamsil', 'gangnam', 'myeongdong'];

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
// un nouveau titre tous les 3 niveaux
function titleOf(l) { return TITLES[Math.min(1 + Math.floor((l - 1) / 3), TITLES.length - 1)]; }

// ───────────── Rue : améliorations ─────────────
// k = prix relatif au coût d'un commerce débloqué au même niveau
const STREET = [
  { id: 'neon', e: '🔆', kr: '네온 간판', fr: 'Enseignes néon', k: 1.2, max: 10, mult: 1.8, desc: '+8 % d’attractivité pour tous tes commerces (par niveau).' },
  { id: 'lights', e: '💡', kr: '가로등', fr: 'Lampadaires', k: 1.5, max: 5, mult: 2.1, desc: '+15 % de passants la nuit (20h–6h) par niveau.' },
  { id: 'crossing', e: '🚸', kr: '횡단보도', fr: 'Passages piétons', k: 2, max: 5, mult: 2.1, desc: '+10 % de vitesse de marche, et les clients enchaînent plus volontiers un commerce de plus.' },
  { id: 'benches', e: '🌳', kr: '벤치와 나무', fr: 'Bancs & arbres', k: 1.5, max: 5, mult: 2.2, desc: '+0,15 de satisfaction à chaque visite (par niveau).' },
  { id: 'wifi', e: '📶', kr: '공공 와이파이', fr: 'Wi-Fi public', k: 1.5, max: 5, mult: 2.2, desc: '+12 % d’étudiants et de gamers (par niveau).' },
  { id: 'bike', e: '🚲', kr: '따릉이', fr: 'Vélos en libre-service', k: 2, max: 3, mult: 3, desc: '+25 % de chances qu’un client fasse une étape de plus dans sa soirée (par niveau).' },
  { id: 'led', e: '📺', kr: '대형 전광판', fr: 'Écran LED géant', k: 2, max: 5, mult: 2.4, desc: '+15 % de buzz gagné sur les réseaux et +5 % de passants (par niveau).' },
  { id: 'cctv', e: '📹', kr: 'CCTV', fr: 'Caméras de sécurité', k: 2, max: 3, mult: 3, desc: 'Réduit de 20 % (par niveau) l’impact des concurrents.' },
];
for (const l in TRACK) for (const id of (TRACK[l].street || [])) {
  const u = STREET.find(x => x.id === id);
  u.L = +l;
  u.base = Math.round(ECO.cost0 * Math.pow(ECO.costG, u.L - 1) * u.k);
}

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
  { f: null, t: '🧭 Le principe', x: 'Tu possèdes des commerces dans les étages des immeubles de ta rue. Les passants (les points colorés) sortent du métro ou de l’université, choisissent un commerce, y restent un moment puis <b>paient en sortant</b>.' },
  { f: null, t: '🎨 Les couleurs des clients', x: 'Chaque couleur est un type de client (bouton 🎨 Clients au-dessus de la carte). Chaque type a ses horaires et ses commerces préférés : les gamers adorent le PC방 la nuit, les salariés sortent après le travail, etc.' },
  { f: 'synergy', t: '🔗 Synergies (bien placer ses commerces)', x: 'Deux commerces <b>voisins</b> qui vont bien ensemble gagnent chacun un bonus de revenus (ex. PC방 + supérette = +25 %).<br><b>Voisins</b> = l’étage juste au-dessus ou juste en dessous dans le même immeuble, <b>ou</b> le même étage dans l’immeuble collé à gauche ou à droite. Une entrée (métro, université…) entre deux immeubles les sépare.<br>Quand tu choisis quoi ouvrir, le jeu affiche le bonus exact que tu obtiendras.' },
  { f: 'chain', t: '🍻 2차, 3차 : la soirée qui s’enchaîne', x: 'En Corée, une soirée se fait en plusieurs étapes : 1차 (le resto), 2차 (le karaoké), 3차 (le bar)… Ici, un client qui enchaîne plusieurs de tes commerces <b>dépense de plus en plus à chaque étape</b>. Avoir des commerces variés et proches les uns des autres est donc très rentable.' },
  { f: null, t: '🕐 Heures de pointe & ouverture', x: 'Chaque commerce a ses heures d’ouverture et ses heures de pointe (le café le matin, le noraebang la nuit…). Une journée de jeu dure 2 minutes. ' },
  { f: null, t: '⬆️ Niveaux & capacité', x: 'Chaque niveau augmente le prix payé (+32 %) et la capacité (+15 %). Un commerce plein affiche 만석 et refuse les clients : pense à l’agrandir.' },
  { f: null, t: '⭐ Satisfaction', x: 'Chaque commerce a une note sur 5 étoiles. Elle dépend de l’équipe, du confort et de l’affluence. Une bonne note attire plus de clients (bouche-à-oreille) et augmente les pourboires.' },
  { f: null, t: '💸 Loyers', x: 'Chaque nuit à minuit, tu paies le loyer de chaque étage occupé (les rez-de-chaussée et les emplacements près des entrées coûtent plus cher), ainsi que les salaires.' },
  { f: null, t: '💰 Les nombres coréens', x: 'Les Coréens comptent par paquets de 4 zéros :<br>만 = 10 000 · 억 = 100 millions · 조 = mille milliards · 경 = 10 millions de milliards · 해, 자, 양… pour encore plus gros.' },
  { f: null, t: '👑 Statut', x: 'Tes gains totaux font monter ton <b>niveau de statut</b>. Chaque niveau te donne un nouveau titre, +3 % de revenus et débloque de nouveaux commerces ou mécaniques.' },
  { f: 'staff', t: '👥 Équipe & services', x: 'Recrute des employés et affecte-les à un commerce sur un service : 🌅 Matin (6h–14h), 🌇 Soir (14h–22h), 🌙 Nuit (22h–6h) ou un double service. Un commerce a besoin d’1 employé par service (2 au niveau 4, 3 au niveau 7…). Sans personne, il tourne à 40 %.' },
  { f: 'fatigue', t: '😫 Fatigue', x: 'Un employé se fatigue en travaillant (surtout si le commerce est bondé) et récupère en dehors de son service. Au-delà de 60 % de fatigue, il est moins efficace. À 100 %, c’est le burnout : il est absent jusqu’au lendemain soir. Les doubles services fatiguent vite !' },
  { f: 'street', t: '🛣️ La rue', x: 'Améliore la rue elle-même : néons (attractivité), lampadaires (passants la nuit), passages piétons, Wi-Fi… Tu peux aussi ouvrir de nouvelles entrées (arrêt de bus, résidences) qui amènent de nouveaux clients.' },
  { f: 'seasons', t: '🌸 Saisons', x: 'Un mois dure 3 jours de jeu. Chaque mois a son événement coréen (Seollal, cerisiers, Chuseok, Halloween, Noël…) qui booste certains clients et certains commerces.' },
  { f: 'social', t: '📱 Réseaux sociaux', x: 'Chaque commerce a un <b>buzz</b> (0–100) qui augmente son attractivité, et des abonnés qui s’accumulent. Le buzz baisse chaque nuit : entretiens-le avec un employé « community manager » ou en postant une story (1 par jour et par commerce).' },
  { f: 'trends', t: '📈 Tendances', x: 'Chaque type de commerce a une <b>hype</b> qui monte et descend. Quand le fil d’actus annonce une rumeur, le type concerné risque d’exploser le lendemain (×2,2 pendant 2 jours)… puis de s’effondrer. Ouvre au bon moment, reconvertis avant la chute !' },
  { f: 'buyBld', t: '🏠 Acheter un immeuble', x: 'Acheter un immeuble supprime tous ses loyers et donne +5 % de revenus aux commerces qui s’y trouvent.' },
  { f: 'bank', t: '🏦 Banque & usuriers', x: 'La banque te prête de l’argent contre des intérêts payés chaque nuit. Si tu ne peux pas payer tes charges à minuit, la différence est empruntée de force aux <b>사채업자 (usuriers)</b> : 10 % d’intérêts par jour. Si leur dette n’est pas remboursée en 3 nuits… <b>c’est la fin de la partie</b>.' },
  { f: 'auto', t: '🤖 Planning auto ou manuel', x: 'Pour chaque commerce, tu peux laisser ton manager répartir l’équipe sur les services les plus chargés (gratuit, recalculé chaque nuit) ou gérer toi-même. En manuel, tes employés sont motivés : <b>+10 % d’efficacité</b>.' },
  { f: 'fusion', t: '🧬 Fusions', x: 'Deux commerces compatibles l’un au-dessus de l’autre, tous les deux niveau 5 ou plus, peuvent fusionner en un commerce combiné bien plus rentable (ex. PC방 + Café = PC café premium). L’étage du dessus est libéré.' },
  { f: 'prestige', t: '🚚 Déménager (prestige)', x: 'Revends tout ton quartier contre de la <b>réputation</b> (+10 % de revenus par point, pour toujours) et repars dans un quartier plus riche. Tu gardes ton statut, tes succès et tes commerces débloqués.' },
  { f: 'convert', t: '🔄 Reconversion', x: 'Change le type d’un commerce pour la moitié du prix : il garde une partie de son niveau (−3).' },
  { f: 'rivals', t: '⚔️ Concurrents', x: 'Une franchise rivale peut s’installer et réduire l’attractivité d’un de tes types de commerce pendant 4 jours. Paie une contre-campagne pour la chasser, ou installe des caméras CCTV pour réduire l’impact.' },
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
  ach('lvl10', '🌟', 'Commerce vedette', 'Amener un commerce au niveau 10.', () => Sim.maxBizLevel() >= 10);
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
  [10, 25, 40].forEach(n => ach('status' + n, '👑', titleOf(n).kr, `Atteindre le niveau de statut ${n} (${titleOf(n).fr}).`, S => statusLevel(S.lifetime) >= n));
  ach('speed5', '⏩', 'Pressé', 'Jouer en vitesse ×5.', S => S.life.usedX5 >= 1);
  ach('group3', '👨‍👩‍👧', 'En bande', 'Attirer des groupes de 3 clients ou plus.', () => Sim.groupSize() >= 3);
})();
