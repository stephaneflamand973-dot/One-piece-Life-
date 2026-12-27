---
name: youdunit-analyse
description: Relever et interpréter les statistiques de Youdunit Stories (vues, rétention, abonnés, partages), comparer les piliers et décider des prochains épisodes. À utiliser pour ANALYTICS, STATUS, le bilan hebdomadaire ou mensuel, ou « quels sujets marchent le mieux ».
---
# Analyser et décider

1. Relever les vidéos publiques (fournisseur Firecrawl `scrapecreators`, `tiktok/user-videos`, environ 1 crédit ; `youtube-com`, `videos/channel_shorts`). La rétention et les revenus ne sont visibles que dans TikTok Studio et YouTube Studio : demander une capture, une fois par semaine au plus.
2. Écrire `stats` dans `registry.json` avec la date du relevé et la source. Un chiffre absent reste `null`.
3. Comparer à âge égal (7 jours). Ordre des critères : part regardée, abonnés pour 1 000 vues, partages pour 1 000 vues.
4. Appliquer les règles de `docs/STRATEGIE.md`. Moins de 3 vidéos par pilier : dire « trop tôt », ne rien conclure.
5. Mettre à jour les idées du registre et ajouter une ligne à `docs/JOURNAL.md` : constat, hypothèse, unique changement testé.
6. Les revenus et dépenses ne vont pas dans le dépôt public, seulement dans le tableau de bord privé.

## Cas de test
1. Une vidéo à 100 000 vues et deux à 500 dans le même pilier : signaler la valeur extrême, comparer les médianes.
2. Aucun compte publié : répondre « aucune donnée », sans estimation.

## Sécurité
Ne jamais inventer un chiffre ni attribuer un résultat à « l'algorithme » sans preuve.
