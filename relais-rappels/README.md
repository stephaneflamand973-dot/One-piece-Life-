# Relais des notifications de Hoop Performance

Une app web installée sur iPhone ne peut pas programmer une notification elle-même. Ce petit relais personnel, hébergé gratuitement chez Cloudflare, garde le minuteur du repos et envoie la notification à l'heure dite, même si l'iPhone est verrouillé. L'Apple Watch affiche celles de l'iPhone verrouillé.

- **Installation :** automatique. Le projet Cloudflare `one-piece-life` est relié à ce dépôt et suit `wrangler.jsonc`, à la racine, à chaque modification de `main`.
- **Branchement :** l'adresse du relais (`https://one-piece-life.….workers.dev`) va dans `RELAIS`, en haut de `hoop-performance/rappels.js`. Augmenter `CACHE` dans `sw.js`.
- **Données :** le relais reçoit l'adresse de notification du téléphone et une durée. Jamais l'exercice ni la charge. Il oublie le rappel dès qu'il est envoyé ou annulé.
- **Secret :** la clé de signature est créée par le relais au premier usage et n'en sort pas.
- **Accès :** seul le site indiqué dans `SITE` (`wrangler.jsonc`) peut l'utiliser depuis un navigateur, et il n'appelle que les services de notification d'Apple, Google, Mozilla et Microsoft.
- **Tests :** `node --test test/relais-rappels.test.mjs` (chiffrement comparé à l'exemple de la RFC 8291, signature, adresses).
