'use strict';
// ═════════════════════════════════════════════
//  TUTORIEL : l'oncle Park guide les premiers pas
// ═════════════════════════════════════════════
const Tut = {
  steps: [
    {
      title: '안녕하세요 ! Bienvenue à Sinchon',
      text: `Je suis ton oncle Park. Après 20 ans derrière le comptoir, je prends ma retraite et je te confie mon petit <b>PC방</b>, au 2ᵉ étage du premier immeuble de la rue.<br><br>
        Ton rêve, c’est de posséder toute la rue, et pourquoi pas tout Séoul ? Commençons doucement.`,
      goal: 'Clique sur ton PC방 (2ᵉ étage du premier immeuble)',
      check: () => UI.sel && UI.sel.f != null && (() => { const s = S.lots[UI.sel.li].slots && S.lots[UI.sel.li].slots[UI.sel.f]; return s && s.t === 'pcbang'; })(),
    },
    {
      title: 'Ton premier commerce',
      text: `À droite (ou en dessous sur téléphone), tu vois la fiche de ton PC방.<br><br>
        Les <b>points colorés</b> dans la rue sont des passants. Chaque couleur est un type de client (voir la légende en haut à gauche). Quand l’un d’eux entre, il apparaît à l’intérieur de l’étage, y reste un moment, puis <b>paie en sortant</b>.<br><br>
        Pour attirer du monde plus vite, distribue des flyers !`,
      goal: 'Distribue 5 flyers (bouton 📣 en bas à droite de la carte)',
      check: () => S.life.flyerClicks >= 5,
    },
    {
      title: 'Investir pour grandir',
      text: `Chaque flyer amène un client qui entre dans un de tes commerces.<br><br>
        Maintenant, réinvestis : <b>monter de niveau</b> augmente le prix payé par chaque client (+32 %) et la capacité (+15 %). Le bouton se trouve dans la fiche du commerce.`,
      goal: 'Monte ton PC방 au niveau 2',
      check: () => Sim.maxBizLevel() >= 2,
    },
    {
      title: 'Le secret : bien placer ses commerces 🔗',
      text: `Voici la mécanique la plus importante : les <b>synergies</b>.<br><br>
        Deux commerces <b>voisins</b> qui vont bien ensemble gagnent chacun un bonus. Les gamers du PC방 adorent descendre acheter des snacks : <b>PC방 + supérette = +25 %</b>.<br><br>
        <b>Voisins</b> = l’étage juste <b>au-dessus</b> ou juste <b>en dessous</b> dans le même immeuble, <b>ou</b> le <b>même étage</b> dans l’immeuble collé à gauche ou à droite.<br><br>
        Clique sur l’étage <b>1F sous ton PC방</b> ou sur le <b>2F de l’immeuble voisin</b> : les voisins apparaissent en pointillés, puis en <b class="green">vert</b> quand tu survoles un commerce compatible.`,
      goal: 'Ouvre une supérette (편의점) voisine de ton PC방',
      check: () => Sim.synergyPairs() >= 1,
    },
    {
      title: 'Synergie activée ! Et maintenant, le 2차 🍻',
      text: `Bravo, tes deux commerces gagnent un bonus tant qu’ils restent voisins.<br><br>
        En Corée, une soirée se fait en plusieurs étapes : <b>1차</b> (le resto), <b>2차</b> (le karaoké), <b>3차</b> (le bar)… Ici, un client qui enchaîne plusieurs de tes commerces <b>paie de plus en plus cher à chaque étape</b>. Les gains en jaune « 2차 » sur la carte, ce sont eux !`,
      goal: 'Attends qu’un client enchaîne 2 de tes commerces (2차)',
      check: () => S.life.maxChain >= 2,
    },
    {
      title: '2차 ! Tu as compris l’essentiel',
      text: `Plus tu as de commerces <b>variés</b>, <b>proches</b> et <b>en synergie</b>, plus les soirées s’enchaînent et plus tu gagnes.<br><br>
        Tes gains totaux font monter ton <b>statut</b> (en haut). Chaque niveau débloque de nouveaux commerces et de nouvelles mécaniques : je t’expliquerai tout au fur et à mesure.<br><br>
        Un dernier conseil : ouvre un 3ᵉ immeuble, regarde les heures de pointe de chaque commerce… et amuse-toi bien ! 화이팅 !`,
      goal: () => `Atteins le statut niveau 2 (gagne ${won(levelThreshold(2))} au total)`,
      check: () => Sim.level() >= 2,
    },
  ],
  update() {
    if (S.tut.done) return;
    if (S.districtId !== 'sinchon' || S.life.relocations > 0) { S.tut.done = true; return; }
    const st = this.steps[S.tut.step];
    if (!st) { S.tut.done = true; return; }
    if (!S.tut.shown) { S.tut.shown = true; UI.queueDialog(st.title, st.text, 'C’est parti !'); return; }
    if (!UI.modalKind && st.check()) { S.tut.step++; S.tut.shown = false; }
  },
  goal() {
    if (!S || S.tut.done || !S.tut.shown) return null;
    const st = this.steps[S.tut.step];
    if (!st) return null;
    return typeof st.goal === 'function' ? st.goal() : st.goal;
  },
};
