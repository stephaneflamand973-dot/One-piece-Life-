---
name: youdunit-publication
description: Publier ou programmer un épisode Youdunit Stories sur TikTok et YouTube, vérifier son état réel et enregistrer les liens. À utiliser pour publier, programmer, suspendre (PAUSE), reprendre (RESUME) ou préparer les titres, descriptions et étiquettes d'une vidéo YD-xxx.
---
# Publier un épisode

## Conditions, toutes nécessaires
- `registry.json` : `validation_pilotes` vrai, `publication_en_pause` faux, contenu à l'état `valide`.
- `qc.json` sans échec ; `publications/<id>.json` complet ; lien de la plateforme encore vide (sinon c'est un doublon : s'arrêter).

## Étapes
1. `picsart_social_accounts` : le compte visé existe et `canPost` est vrai. Sinon, proposer la connexion ; ne jamais demander de mot de passe.
2. Envoyer `final.mp4` de la bonne variante avec `picsart_upload_local_files`. Si l'hôte est refusé, utiliser le panneau d'envoi du connecteur.
3. TikTok : `picsart_social_tiktok_options`, puis `picsart_social_post_preview` avec la légende, étiquette IA activée.
4. YouTube : titre, description, « pas pour les enfants », contenu synthétique déclaré.
5. L'utilisateur confirme dans l'aperçu : cette confirmation est exigée par l'outil et ne se contourne pas.
6. Lire `picsart_social_post_status`. Écrire `publie` seulement si un lien public est renvoyé ; sinon `programme` ou `erreur`. En cas de doute, vérifier l'état avant tout nouvel essai.
7. Inscrire lien et date dans `publications/<id>.json` et le registre.

Solution manuelle : télécharger la vidéo depuis le tableau de bord et l'envoyer avec l'application TikTok ou YouTube, avec les textes fournis.

## PAUSE / RESUME
PAUSE met `publication_en_pause` à vrai et liste les publications déjà programmées, que l'utilisateur garde ou annule. RESUME vérifie les comptes puis le remet à faux.

## Cas de test
1. Pilotes non validés : refuser et dire pourquoi.
2. Lien déjà présent : refuser le doublon.
3. Statut `submitting` : ne pas annoncer « publié ».

## Sécurité
Pas de vues, d'abonnés ni de commentaires artificiels. Litiges, menaces, offres commerciales et données personnelles : transmettre à l'utilisateur.
