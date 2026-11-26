'use strict';
// ═════════════════════════════════════════════
//  MISSIONS : l'oncle Park explique chaque nouveauté
// ═════════════════════════════════════════════
const Tut = {
  // premiers pas (niveau 1)
  intro: [
    {
      title: '안녕하세요 ! Bienvenue à Sinchon',
      text: `Je suis ton oncle Park. Je prends ma retraite et je te confie mon petit <b>PC방</b> (une salle de jeux vidéo, très populaire en Corée).<br><br>
        Regarde la carte : c’est ta rue, vue de côté. Chaque <b>immeuble</b> a plusieurs <b>étages</b>, numérotés à gauche : <b>1F</b> = rez-de-chaussée, <b>2F</b> = 1ᵉʳ étage, etc. Mon PC방 est au <b>2F</b> du premier immeuble.<br><br>
        Les étages marqués <b class="red">임대 · Libre</b> sont à louer : tu pourras y ouvrir d’autres commerces plus tard.`,
      goal: 'Clique sur ton PC방', how: 'Il est au 2F du premier immeuble, avec l’enseigne verte 💻 PC방.',
      check: () => UI.sel && UI.sel.f != null && S.lots[UI.sel.li].slots && (S.lots[UI.sel.li].slots[UI.sel.f] || {}).t === 'pcbang',
    },
    {
      title: 'Comment tu gagnes de l’argent',
      text: `La fiche de ton PC방 s’est ouverte dans le panneau.<br><br>
        Les <b>petits points lumineux</b> qui marchent dans la rue sont des clients. Ils sortent du métro, entrent dans un commerce (ils apparaissent alors dans la vitrine), restent un moment, puis <b>paient en sortant</b>.<br><br>
        La couleur indique le type de client (bouton <b>🎨 Clients</b> au-dessus de la carte). Pas besoin de tout retenir pour l’instant !<br><br>
        Pour attirer du monde plus vite, distribue des <b>flyers</b> avec le gros bouton 📣.`,
      goal: 'Distribue 5 flyers', how: 'Gros bouton jaune 📣 en bas à droite de la carte. Chaque flyer amène un client.',
      check: () => S.life.flyerClicks >= 5,
    },
    {
      title: 'Réinvestir',
      text: `Bien ! Ton argent est affiché en haut à gauche (en wons ₩ : <b>만</b> veut dire 10 000).<br><br>
        Pour gagner plus, <b>monte ton PC방 de niveau</b> : chaque niveau augmente le prix que paie chaque client. C’est le gros bouton vert dans sa fiche.`,
      goal: 'Monte ton PC방 au niveau 2', how: 'Dans la fiche du PC방 : bouton vert « Améliorer ».',
      check: () => Sim.maxBizLevel() >= 2,
    },
    {
      title: 'Ton statut',
      text: `Parfait. Tout ce que tu gagnes fait monter ton <b>statut</b> (la barre jaune en haut).<br><br>
        <b>À chaque niveau de statut, tu débloques UNE nouveauté</b> : un nouveau commerce ou une nouvelle mécanique. Je viendrai te l’expliquer à chaque fois, avec une petite mission pour l’essayer.<br><br>
        En attendant, continue d’améliorer ton PC방 et de distribuer des flyers. Prends ton temps !`,
      goal: null, how: null, check: () => true,
    },
  ],

  // mission liée à un niveau (texte écrit à la main, ou mission auto « Ouvre un X »)
  missionOf(l) {
    const t = TRACK[l];
    if (!t) return null;
    if (t.mission) return t.mission;
    if (t.biz) { const b = BIZ[t.biz]; return { goal: `Ouvre un ${b.e} ${b.kr} (${b.fr})`, how: 'Clique sur un étage libre, puis « Ouvrir ». Regarde les bonus de synergie affichés !', check: () => !!S.life.built[t.biz] }; }
    return null;
  },

  // dialogue de déblocage d'un niveau
  unlockDialog(l) {
    const t = TRACK[l] || {}, T = titleOf(l);
    let title = `👑 Niveau ${l}`, html = '';
    if (titleOf(l - 1) !== T) html += `<p class="tip hot">Nouveau titre : <b>${T.kr}</b> (${T.fr}) !</p>`;
    if (t.title) { title += ' : ' + t.title; html += t.text; }
    else if (t.biz) {
      const b = BIZ[t.biz];
      const partners = synergyPartners(t.biz).slice(0, 3).map(([id, v]) => `${BIZ[id].e} ${BIZ[id].kr} (+${Math.round(v * 100)} %)`).join(', ');
      title += ` : ${b.e} ${b.kr}`;
      html += `Nouveau commerce : <b>${b.e} ${b.kr}</b> (${b.fr}).<br><br>
        • ${UI.openTxt(b)}, le plus de monde vers <b>${U.hh(b.peaks[0][0])}</b><br>
        • Clients préférés : ${Object.entries(b.likes).filter(([, v]) => v >= .7).map(([k]) => CUSTOMERS[k].fr.toLowerCase()).join(', ')}<br>
        ${partners ? `• Bons voisins (synergies) : ${partners}` : ''}`;
    } else { title += ` : ${T.kr}`; html += 'Tous tes revenus progressent. Continue comme ça !'; }
    const m = this.missionOf(l);
    if (m) html += `<p class="tip">🎯 <b>Mission :</b> ${m.goal}</p>`;
    UI.queueDialog(title, html, '화이팅 !', t.tab);
  },

  update() {
    // 1) premiers pas
    if (!S.tut.done) {
      if (S.districtId !== 'sinchon' || S.life.relocations > 0) { S.tut.done = true; }
      else {
        const st = this.intro[S.tut.step];
        if (!st) { S.tut.done = true; }
        else {
          if (!S.tut.shown) { S.tut.shown = true; UI.queueDialog(st.title, st.text, st.goal ? 'C’est parti !' : 'Compris !'); return; }
          if (!UI.modalKind && st.check()) { S.tut.step++; S.tut.shown = false; if (st.goal) UI.toast('✅ Mission accomplie : ' + st.goal); }
          return;
        }
      }
    }
    // 2) déblocages de niveau, un dialogue à la fois
    const L = Sim.level();
    if (L > S.unlockShown && !UI.modalKind && !UI.dialogs.length) {
      S.unlockShown++;
      this.unlockDialog(S.unlockShown);
      addNews(`👑 Niveau ${S.unlockShown} atteint !`);
      return;
    }
    // 3) missions des niveaux
    for (let l = 2; l <= S.unlockShown; l++) {
      const m = this.missionOf(l);
      if (!m || S.missions[l]) continue;
      if (m.check()) { S.missions[l] = true; UI.toast('✅ Mission accomplie : ' + m.goal); }
      break;
    }
  },

  // mission affichée dans le panneau
  current() {
    if (!S) return null;
    if (!S.tut.done) {
      const st = this.intro[S.tut.step];
      if (st && S.tut.shown && st.goal) return { goal: st.goal, how: st.how };
      return null;
    }
    for (let l = 2; l <= S.unlockShown; l++) {
      const m = this.missionOf(l);
      if (m && !S.missions[l]) return { goal: m.goal, how: m.how };
    }
    return null;
  },
  // prochaine nouveauté
  nextUnlock() {
    const L = Sim.level(), t = TRACK[L + 1];
    if (!t) return `+3 % de revenus`;
    if (t.title) return t.title;
    if (t.biz) return `${BIZ[t.biz].e} ${BIZ[t.biz].kr} (${BIZ[t.biz].fr})`;
    return 'une surprise';
  },
};
