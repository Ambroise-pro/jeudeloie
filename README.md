# jeudeloie
jeu de l'oie laser Run

- `index.html` — Jeu de l'oie, mode Tir à l'Arc.
- `laser.html` — Jeu de l'oie, mode Tir Laser.
- `chrono.html` — chronomètre solo Laser Run, indépendant.
- `board3d.js` — moteur du plateau 3D partagé par les deux modes.
- `eps-sdk.js` / `eps-adapter.js` — intégration avec « EPS Manager » (modules EPS Manager, localStorage).
- `carnet-bridge.js` / `carnet-app.json` — intégration avec le [Carnet de bord EPS](https://carnetapp2.vercel.app)
  (catalogue d'applications, pont `postMessage`), distincte d'EPS Manager ci-dessus.

## Intégration avec le Carnet de bord EPS

Quand l'application est ouverte dans une iframe du Carnet de bord EPS (et qu'EPS Manager n'est pas actif), elle
récupère automatiquement les élèves présents de l'appel du jour (`Carnet.context()`) et les propose dans les
listes déroulantes de création d'équipe (même mécanisme que pour EPS Manager : `gameData.roster` +
`studentId` sur chaque membre d'équipe, donc aucun changement nécessaire côté formulaire).

Les résultats (points/flèches pour le Tir à l'Arc, LEDs pour le Tir Laser, case atteinte, équipe, pénalités,
temps moyen par tour) sont envoyés **automatiquement** dans la fiche de chaque élève relié au carnet, sans
bouton, et mis à jour à chaque changement de la partie (`Carnet.saveSession`, identifiant de séance stable
`oie-arc-<id partie>` ou `oie-laser-<id partie>`, qui remplace l'envoi précédent). Un encadré « Carnet de bord
EPS » affiche un statut discret, un bouton de secours « Renvoyer maintenant », un bouton « Actualiser l'appel »
et un bouton « ← Retour au carnet ».

Seul `index.html` (Tir à l'Arc) est annoncé dans le catalogue via `carnet-app.json` ; `laser.html` (Tir Laser)
bénéficie du même pont mais n'a pas (encore) sa propre entrée de catalogue.

Hors du carnet, rien ne change.
