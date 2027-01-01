# Relais des notifications de Hoop Performance

Une app web installée sur iPhone ne peut pas programmer une notification elle-même. Ce petit relais personnel, hébergé gratuitement chez Cloudflare, garde le minuteur du repos et envoie la notification à l'heure dite, même si l'iPhone est verrouillé. L'Apple Watch affiche celles de l'iPhone verrouillé.

[![Installer sur Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/stephaneflamand973-dot/One-piece-Life-/tree/main/relais-rappels)

1. Appuyer sur le bouton, créer un compte Cloudflare gratuit et laisser tous les réglages proposés.
2. Copier l'adresse obtenue, du type `https://hoop-rappels.….workers.dev`.
3. La mettre dans `RELAIS`, en haut de `hoop-performance/rappels.js`, et augmenter `CACHE` dans `sw.js`.

- **Données :** le relais reçoit l'adresse de notification du téléphone et une durée. Jamais l'exercice ni la charge. Il oublie le rappel dès qu'il est envoyé ou annulé.
- **Secret :** la clé de signature est créée par le relais au premier usage et n'en sort pas.
- **Accès :** seul le site indiqué dans `SITE` (`wrangler.jsonc`) peut l'utiliser depuis un navigateur, et il n'appelle que les services de notification d'Apple, Google, Mozilla et Microsoft.
- **Tests :** `node --test test/relais-rappels.test.mjs` (chiffrement comparé à l'exemple de la RFC 8291, signature, adresses).
