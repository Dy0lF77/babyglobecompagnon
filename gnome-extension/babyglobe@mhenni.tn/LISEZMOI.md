# Baby Globe pour GNOME (extension)

Sous GNOME Wayland, une application ne peut ni se déplacer seule ni rester au premier plan.
Cette extension fait dessiner Baby Globe directement par GNOME Shell : il marche sur tout l'écran,
reste au-dessus des fenêtres, et les clics autour de lui passent aux fenêtres en dessous.

## Installation
    gnome-extensions install --force babyglobe@mhenni.tn.shell-extension.zip
Puis **déconnecte-toi et reconnecte-toi** (obligatoire sous Wayland pour charger une nouvelle extension), puis :
    gnome-extensions enable babyglobe@mhenni.tn

## Utilisation
- Clic sur Baby Globe : bulle de question (Entrée pour envoyer, Échap ou clic ailleurs pour fermer).
- Glisser Baby Globe : il se déplace, puis retombe au sol.
- Icône dans la barre du haut : poser une question, activer ou couper la promenade, paramètres.

## Animations
Attente, coucou, marche, parle, joie, montre, surprise, réfléchit (pendant la recherche), dort (après quelques minutes sans interaction ; un clic le réveille), lit son smartphone, lit un livre, prend une photo.

## Langues
Deux sous-menus de l'icône : **Langue de Baby Globe** (français, anglais, arabe, espagnol ; l'arabe s'affiche de droite à gauche) et **Langue de Wikipédia** (le site interrogé). Les deux sont indépendants : interface en français et recherche sur ar.wikipedia.org, par exemple. L'IA répond toujours dans la langue de Baby Globe. Les textes sont dans `i18n.js`.

## Paramètres
Fichier `~/.config/babyglobe/settings.json` (créé au premier lancement, droits 600) :

| Clé | Rôle |
|---|---|
| `uiLang` | Langue de Baby Globe : menu, bulles, astuces et réponses de l'IA (`fr`, `en`, `ar`, `es`) |
| `lang` | Langue de Wikipédia interrogée (`fr`, `en`, `ar`, `es`, `de`, `it`, `pt`, ou tout autre code de Wikipédia) |
| `provider` | `gemini`, `deepseek` ou `anthropic` |
| `geminiApiKey` / `geminiModel` | Clé et modèle Gemini (`gemini-flash-latest` par défaut ; si le modèle a disparu, Baby Globe en cherche un autre) |
| `deepseekApiKey` / `deepseekModel` | Clé et modèle DeepSeek (`deepseek-flash` par défaut, ou `deepseek-v4-pro`) |
| `anthropicApiKey` / `anthropicModel` | Clé et modèle Claude (`claude-haiku-5-5` par défaut) |
| `wander` | `true` : il se promène |
| `tipsEveryMin` | Minutes entre deux astuces |
| `speed` | Vitesse de marche (pixels par pas) |
| `sound` | Logo sonore Wikimedia après chaque réponse |
| `sleepAfterMin` | Minutes sans interaction avant qu'il s'endorme (5 par défaut) |

Sans clé, Baby Globe affiche le résumé de l'article Wikipédia le plus pertinent.
Après modification : menu de l'icône, « Recharger les paramètres ». « Tester le son » joue le logo sonore.

## En cas de problème
Journal en direct de GNOME Shell :
    journalctl -f -o cat /usr/bin/gnome-shell | grep -i -A5 babyglobe
Désactiver : `gnome-extensions disable babyglobe@mhenni.tn`

## Licence
Logo sonore Wikimedia, version 1 s (`soundlogo.wav`) : son original de Thaddeus Osborne, réenregistré par MassiveMusic/Robby Stone pour la Wikimedia Foundation, CC BY-SA 4.0, marque de la Wikimedia Foundation (politique de marque Wikimedia). Fichier non modifié. Source : https://commons.wikimedia.org/wiki/File:Wikimedia_Sonic_Logo_-_1-second.wav
Sprite dérivé de Baby Globe (BaduFerreira / Wikimedia Foundation), CC BY-SA 4.0.
