# 동네 Dongne — Empire de quartier

Jeu incrémental jouable dans le navigateur : ouvre des PC방, noraebangs, pojangmachas et bowlings dans les quartiers de Séoul.

## Le principe
- La rue est vue de côté : chaque immeuble a plusieurs étages à louer.
- Les clients (points colorés) sortent du métro ou de l'université, entrent dans tes commerces et paient en sortant.
- **Synergies** : deux commerces voisins compatibles (étage au-dessus ou en dessous, ou même étage de l'immeuble d'à côté) gagnent un bonus.
- **2차, 3차** : un client qui enchaîne plusieurs de tes commerces dépense de plus en plus.
- Cycle jour/nuit (1 journée = 2 minutes), heures de pointe.
- **Une seule nouveauté par niveau de statut**, expliquée par l'oncle Park avec une mission pour l'essayer : équipe, améliorations, rue, hoesik du vendredi, fatigue, saisons, réseaux sociaux, tendances, banque (et usuriers…), fusions, déménagement (prestige), concurrents… et 32 commerces.

## Équilibrage
Les seuils de niveau (`LVL_TABLE` dans `js/data.js`) ont été calibrés avec un bot qui joue automatiquement : environ 2 à 5 minutes par niveau pour un joueur efficace.

## Jouer en local
Ouvre simplement `index.html` dans ton navigateur (double-clic).

## Publier sur GitHub Pages
1. Crée un dépôt sur GitHub et envoie le contenu de ce dossier (`index.html` à la racine).
2. Sur GitHub : **Settings → Pages → Build and deployment → Source : Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Après une minute, le jeu est disponible sur `https://<ton-pseudo>.github.io/<nom-du-depot>/`.

La sauvegarde est stockée dans le navigateur (localStorage). Utilise **Options → Exporter** pour la transférer sur un autre appareil.

## Structure
| Fichier | Rôle |
|---|---|
| `js/util.js` | Outils et notation coréenne des nombres (만, 억, 조…) |
| `js/data.js` | Commerces, clients, quartiers, synergies, succès, saisons |
| `js/state.js` | État de la partie, sauvegarde, export/import |
| `js/sim.js` | Simulation : clients, économie, équipe, actions du joueur |
| `js/render.js` | Dessin de la rue sur le canvas |
| `js/ui.js` | Interface : onglets, fiches, fenêtres |
| `js/tutorial.js` | Tutoriel de l'oncle Park |
| `js/main.js` | Démarrage et boucles de jeu |
