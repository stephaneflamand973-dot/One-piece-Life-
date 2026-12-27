# Youdunit Stories : studio

Micro-fictions animées à la deuxième personne, en anglais, au format vertical. Tout est dessiné, dit et mis en musique par le code : 0 € par vidéo.

| Dossier | Contenu |
|---|---|
| `registry.json` | État de chaque contenu, comptes, validation, automatisation (source de vérité) |
| `episodes/<id>/episode.json` | Script, voix, bruitages |
| `episodes/<id>/scenes.js` | Dessin des scènes, compteur, couverture |
| `publications/<id>.json` | Titres, descriptions, sources, déclarations, liens après publication |
| `engine/` | Voix, dessin, rendu, son, contrôle |
| `docs/` | Stratégie, marque, outils et licences, journal |
| `../.claude/skills/youdunit-*` | Méthodes de production, publication et analyse |

## Produire
```
./setup.sh                      # une fois par machine
./make.sh YD-004 tiktok         # voix, images, musique, contrôle, couverture
./make.sh YD-004 youtube        # même épisode, fin adaptée à YouTube
```
Résultat dans `build/<id>-<variante>/` : `final.mp4`, `cover.png`, `captions.srt`, `qc.json`. `build/` n'est pas versionné : une vidéo se refabrique à l'identique.

## États
`idee`, `script`, `production`, `controle`, `a_valider`, `valide`, `programme`, `publie`, `erreur`, `archive`.

Ce dépôt est public : aucun revenu, identifiant ou donnée personnelle ici.
