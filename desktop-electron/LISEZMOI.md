# Baby Globe : compagnon de bureau

Baby Globe se promène en bas de l'écran, affiche des astuces et répond à tes questions sur Wikipédia et les projets Wikimedia.

## Animations
Attente, coucou, marche, parle, joie, montre, surprise, réfléchit (pendant la recherche), dort, lit son smartphone, lit un livre, prend une photo.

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

## Langues
Deux sous-menus de l'icône : **Langue de Baby Globe** (français, anglais, arabe, espagnol ; l'arabe s'affiche de droite à gauche) et **Langue de Wikipédia** (le site interrogé). Les deux sont indépendants : interface en français et recherche sur ar.wikipedia.org, par exemple. L'IA répond toujours dans la langue de Baby Globe. Les textes sont dans `i18n.js`.

## Paramètres
Le fichier `settings.json` s'ouvre depuis le menu de l'icône. Après une modification, clique sur « Recharger les paramètres ».

| Clé | Rôle |
|---|---|
| `uiLang` | Langue de Baby Globe : menu, bulles, astuces et réponses de l'IA (`fr`, `en`, `ar`, `es`) |
| `lang` | Langue de Wikipédia interrogée (`fr`, `en`, `ar`, `es`, `de`, `it`, `pt`, ou tout autre code de Wikipédia) |
| `provider` | `gemini`, `deepseek` ou `anthropic` |
| `geminiApiKey` / `geminiModel` | Clé et modèle Gemini (`gemini-flash-latest` par défaut) |
| `deepseekApiKey` / `deepseekModel` | Clé et modèle DeepSeek (`deepseek-flash` par défaut, ou `deepseek-v4-pro`) |
| `anthropicApiKey` / `anthropicModel` | Clé et modèle Claude (`claude-haiku-5-5` par défaut) |
| `wander` | `true` : il se promène ; `false` : il reste sur place |
| `tipsEveryMin` | Intervalle entre deux astuces, en minutes |
| `sound` | `true` : logo sonore Wikimedia après chaque réponse tirée de Wikipédia |
| `sleepAfterMin` | Minutes sans interaction avant qu'il s'endorme (un clic le réveille) |

Sans clé, Baby Globe cite le résumé de l'article Wikipédia le plus pertinent. Avec une clé, la réponse est rédigée par le modèle choisi à partir des extraits Wikipédia, et Baby Globe se souvient des 3 derniers échanges. Si le modèle configuré n'existe plus, il en essaie un autre. Les API Gemini, DeepSeek et Claude sont payantes à l'usage au-delà des quotas gratuits.



## Sources des réponses
Les réponses viennent de l'API publique de Wikipédia : recherche, puis résumé de l'article trouvé. Aucune donnée n'est envoyée ailleurs, sauf à l'API Claude si tu as configuré une clé.

## Licence
Logo sonore Wikimedia, version 1 s (`assets/soundlogo.wav`) : son original de Thaddeus Osborne, réenregistré par MassiveMusic/Robby Stone pour la Wikimedia Foundation, CC BY-SA 4.0, marque de la Wikimedia Foundation. Fichier non modifié. Source : https://commons.wikimedia.org/wiki/File:Wikimedia_Sonic_Logo_-_1-second.wav
Baby Globe : dessin original de BaduFerreira, adaptation de la Wikimedia Foundation, CC BY-SA 4.0. Le sprite pixel est une œuvre dérivée, sous CC BY-SA 4.0. Le globe-puzzle est une marque de la Wikimedia Foundation.
