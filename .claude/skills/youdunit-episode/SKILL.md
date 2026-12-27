---
name: youdunit-episode
description: Produire un épisode vidéo Youdunit Stories de bout en bout (sujet, vérification des faits, script, dessin animé par code, voix, musique, montage, contrôle). À utiliser pour créer, corriger ou refaire une vidéo YD-xxx, ou quand on demande une nouvelle vidéo TikTok ou YouTube Shorts pour la marque.
---
# Produire un épisode

Lire d'abord `media-studio/registry.json`, `docs/MARQUE.md` et un épisode existant (`episodes/YD-003/`), qui sert de modèle.

## 1. Sujet
Prendre la première `idee` du pilier le moins servi, ou le mieux noté si des statistiques existent. Vérifier dans le registre que le sujet n'est pas déjà traité. Refuser un sujet qui demande les personnages ou l'univers d'un autre.

## 2. Faits (pilier Histoire vraie)
Deux sources, dont une de référence. Chaque affirmation du script doit s'y trouver ; ce qui diverge est évité ou noté dans `reserve`. Aucun fait solide : changer de sujet.

## 3. Script (`episode.json`)
- Histoire complète : 170 à 200 mots, 20 à 24 lignes, 61 à 80 secondes. Histoire en parties : voir la section 3 bis.
- Ligne 1 : l'événement étrange, sans introduction. Un retournement vers 40 %, un autre vers 75 %. La fin répond à l'accroche ou reboucle dessus.
- Chaque ligne doit pouvoir se dessiner. Dernière ligne : une vraie question, puis l'appel (variante `youtube` : « Subscribe »).
- `show` remplace le texte affiché, avec le même nombre de mots ; `~` = mot dit mais masqué. Écrire les nombres en lettres dans `say`.
- Repères : `ligne`, `ligne:3` (4e mot), `ligne:end`.

## 3 bis. Histoire en deux ou trois parties
Demandé par Stéphane le 27/12/2026 : des histoires plus développées. Modèle : `episodes/YD-005-1`, `YD-005-2` et `YD-005-commun.js`.
- Identifiants `YD-0XX-1`, `YD-0XX-2` ; 250 à 330 mots et 90 à 120 secondes par partie. Écrire toute l'histoire, fin comprise, avant de fabriquer la partie 1.
- Un enjeu affectif, des personnages nommés, une règle étrange simple. La partie 1 répond à une première question avant d'en ouvrir une plus forte : jamais de coupure artificielle.
- Partie 2 : accroche comprise sans avoir vu la partie 1, puis rappel de 10 secondes au plus. Elle termine vraiment l'histoire.
- `episode.json` : `partie` (« PART 1 OF 2 »), `commun` (décors et personnages partagés), `mood` en liste `[[repère, ambiance], …]` pour changer de musique, `pitch` dans une voix pour un enfant.
- Fabriquer toutes les parties ensemble ; les publier à un jour d'écart.

## 3 ter. Formats qui marchent (chiffres dans `docs/STRATEGIE.md`)
- **Dilemme.** `YD-008-1` pose un choix en 60 s et finit sur « Comment 1 or 2 ». `YD-008-2` et `-3` sont deux fins complètes, compréhensibles seules, qui renvoient l'une à l'autre. Jamais de promesse de fin sans l'avoir fabriquée.
- **Règle étrange.** « In this town… » : une seule règle, un compteur visible, une histoire d'amour ou de famille qui en découle (`YD-010`).
- **Et si ton corps…** Compteur d'heures ou de jours, faits vérifiés sur deux sources (`YD-011`).
- Reprendre la mécanique, jamais l'intrigue, le nom ou les images d'un autre compte. Un `~` dans `show` retire le mot de la liste : les repères `ligne:n` se comptent sur les mots affichés.

## 4. Dessin (`scenes.js`)
Une scène par ligne environ. Réutiliser `engine/kit.js` (person, phone, door, monitor, city…), mais créer des décors et personnages propres à l'épisode. Zones : accroche y<200, compteur y 270 à 350, sujet y 400 à 1300, sous-titres y≈1385, rien d'important sous 1600.

## 5. Fabriquer et regarder
```
cd media-studio && ./setup.sh
python3 engine/voice.py YD-004 tiktok
node engine/render.mjs YD-004 tiktok --stills auto
montage build/YD-004-tiktok/stills/*.jpg -resize 270x -tile 8x build/planche.jpg
./make.sh YD-004 tiktok && ./make.sh YD-004 youtube
```
Ouvrir la planche et la regarder avant le rendu complet : texte coupé, chevauchement, corps qui flotte, main ambiguë, écran vide pendant l'accroche. Un rendu prend environ 40 s ; le lancer en arrière-plan.

## Validation
- `qc.json` : tout à `true` pour les deux variantes.
- Les lignes « à écouter » de `voice.py` sont expliquées (graphie) ou corrigées.
- `publications/<id>.json` rempli, registre à `a_valider`.

## Cas de test
1. « Refais YD-002 avec une autre fin » : ne changer que les lignes finales et leurs scènes, refabriquer les deux variantes.
2. Mot inconnu dans un repère : le rendu s'arrête avec « mot inconnu », jamais une vidéo décalée.
3. Fait non sourcé : l'épisode reste à l'état `script`.

## Sécurité
Aucune dépense, aucun média de tiers, aucune voix clonée. Ne jamais publier depuis cette compétence.
