# Baby Globe : compagnon de bureau

Baby Globe se promène en bas de l'écran, affiche des astuces et répond à tes questions sur Wikipédia et les projets Wikimedia.

## Utilisation
- **Clic** sur Baby Globe : ouvre la bulle de question. Tape ta question, puis Entrée.
- **Glisser** Baby Globe : il se déplace, puis retombe au sol quand tu le lâches.
- **Échap** ou **×** : ferme la bulle.
- **Icône dans la barre système** (clic droit) : poser une question, rester sur place, ouvrir les paramètres, quitter.
- Un lien « Lire … » ouvre l'article Wikipédia source dans ton navigateur.

## Lancer depuis le code (Ubuntu ou Windows)
Il faut Node.js 20 ou plus récent.
```
npm install
npm start
```
Sous Linux, l'app passe automatiquement par XWayland. Sous Wayland, une fenêtre n'a pas le droit de se déplacer seule, ce qui empêcherait Baby Globe de marcher.

## Fabriquer l'exécutable
- Linux : `npm run dist:linux` produit un AppImage et un .deb dans `dist/`.
- Windows : lancer `npm run dist:win` **sur un PC Windows**. Tu obtiens un installateur et une version portable dans `dist/`.

## Paramètres
Le fichier `settings.json` s'ouvre depuis le menu de l'icône. Après une modification, clique sur « Recharger les paramètres ».

| Clé | Rôle |
|---|---|
| `lang` | Langue de Wikipédia interrogée (`fr`, `en`, `ar`…) |
| `anthropicApiKey` | Facultatif. Avec une clé Claude, les réponses sont rédigées en langage naturel à partir des extraits Wikipédia. Sans clé, Baby Globe cite le résumé de l'article le plus pertinent. |
| `model` | Modèle Claude utilisé si une clé est présente (`claude-haiku-5-5` par défaut, rapide et économique) |
| `wander` | `true` : il se promène ; `false` : il reste sur place |
| `tipsEveryMin` | Intervalle entre deux astuces, en minutes |
| `sound` | `true` : logo sonore Wikimedia après chaque réponse tirée de Wikipédia |

La clé Claude peut aussi être passée par la variable d'environnement `ANTHROPIC_API_KEY`. Une clé API est payante à l'usage.

## Sources des réponses
Les réponses viennent de l'API publique de Wikipédia : recherche, puis résumé de l'article trouvé. Aucune donnée n'est envoyée ailleurs, sauf à l'API Claude si tu as configuré une clé.

## Licence
Logo sonore Wikimedia, version 1 s (`assets/soundlogo.wav`) : son original de Thaddeus Osborne, réenregistré par MassiveMusic/Robby Stone pour la Wikimedia Foundation, CC BY-SA 4.0, marque de la Wikimedia Foundation. Fichier non modifié. Source : https://commons.wikimedia.org/wiki/File:Wikimedia_Sonic_Logo_-_1-second.wav
Baby Globe : dessin original de BaduFerreira, adaptation de la Wikimedia Foundation, CC BY-SA 4.0. Le sprite pixel est une œuvre dérivée, sous CC BY-SA 4.0. Le globe-puzzle est une marque de la Wikimedia Foundation.
