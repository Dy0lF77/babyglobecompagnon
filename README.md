# Baby Globe Compagnon

<p align="center">
  <img src="docs/wave.gif" alt="Baby Globe en pixel art qui fait coucou" width="192">
  <img src="docs/walk.gif" alt="Baby Globe qui marche" width="192">
  <img src="docs/happy.gif" alt="Baby Globe qui saute de joie" width="192">
</p>

Un compagnon de bureau en pixel art pour les contributrices et contributeurs Wikimedia.
**Baby Globe**, la mascotte des 25 ans de Wikipédia, se promène en bas de l'écran, donne des astuces et répond aux questions sur Wikipédia et les projets Wikimedia.

> Projet communautaire, en cours de développement. Il n'est ni officiel ni approuvé par la Wikimedia Foundation.

## Ce qu'il fait

- **Se promène** sur l'écran, fait coucou, saute de joie. On peut le glisser ailleurs : il retombe au sol.
- **Répond aux questions** : un clic ouvre une bulle. Baby Globe cherche dans Wikipédia, affiche la réponse et un lien vers l'article source.
- **Rédige ses réponses avec un modèle de langage** (facultatif) : avec une clé Gemini ou Claude, la réponse est reformulée à partir des extraits Wikipédia trouvés. Sans clé, il cite le résumé de l'article le plus pertinent.
- **Se souvient des 3 derniers échanges** pour les questions de suite (« et pour Commons ? »).
- **Joue le logo sonore Wikimedia** (version 1 s) après chaque réponse tirée de Wikipédia, en suivant les règles d'usage de la Fondation.
- **Donne des astuces** sur les projets Wikimedia à intervalle régulier.

<p align="center"><img src="docs/bulle_reponse.png" alt="Bulle de réponse de Baby Globe" width="300"></p>

## Deux versions

| Système | Dossier | Technologie | État |
|---|---|---|---|
| Linux, GNOME (Wayland ou X11) | [`gnome-extension/`](gnome-extension/) | Extension GNOME Shell (GJS) | Version principale : Gemini, Claude, historique, logo sonore |
| Windows | [`desktop-electron/`](desktop-electron/) | Electron | Wikipédia + Claude ; Gemini et l'historique pas encore portés |

Pourquoi une extension GNOME ? Sous Wayland, une application n'a pas le droit de déplacer sa fenêtre ni de rester au premier plan. Seul GNOME Shell peut dessiner un personnage qui marche sur tout l'écran.

## Installation

### Linux (GNOME 46 à 51)

```bash
git clone https://github.com/Dy0lF77/babyglobecompagnon.git
cd babyglobecompagnon
./gnome-extension/pack.sh --install
```

Puis **déconnecte-toi et reconnecte-toi** (obligatoire sous Wayland), et active l'extension :

```bash
gnome-extensions enable babyglobe@mhenni.tn
```

### Windows

Il faut Node.js 20 ou plus récent.

```bash
cd desktop-electron
npm install
npm start            # lancer
npm run dist:win     # fabriquer l'installateur, à lancer sur Windows
```

## Configuration

L'extension GNOME lit `~/.config/babyglobe/settings.json`, créé au premier lancement avec les droits 600 :

```json
{
  "lang": "fr",
  "provider": "gemini",
  "geminiApiKey": "",
  "geminiModel": "gemini-flash-latest",
  "anthropicApiKey": "",
  "anthropicModel": "claude-haiku-5-5",
  "wander": true,
  "tipsEveryMin": 4,
  "speed": 2,
  "sound": true
}
```

- `lang` : langue de Wikipédia interrogée (`fr`, `en`, `ar`…).
- `provider` : `gemini` ou `anthropic`. Sans clé, seule la recherche Wikipédia est utilisée.
- Si le modèle Gemini choisi n'existe plus, Baby Globe demande à Google la liste des modèles disponibles et prend le Flash le plus récent.
- Après modification : menu de l'icône, « Recharger les paramètres ».

**Ne publie jamais ce fichier** : il contient tes clés API. Il est exclu par le `.gitignore`.

Détails de chaque version : [`gnome-extension/babyglobe@mhenni.tn/LISEZMOI.md`](gnome-extension/babyglobe@mhenni.tn/LISEZMOI.md) et [`desktop-electron/LISEZMOI.md`](desktop-electron/LISEZMOI.md).

## Sources des réponses

- Recherche et résumés : API publique de Wikipédia (`action=query&list=search` et `/api/rest_v1/page/summary`), avec un User-Agent identifiable comme le demande Wikimedia.
- Reformulation (facultative) : API Gemini ou API Claude, avec une consigne qui limite les réponses au monde Wikimedia, en 4 phrases au plus, sans rien inventer.

Aucune donnée n'est envoyée ailleurs.

## Structure du dépôt

```
gnome-extension/          extension GNOME Shell (version principale)
  babyglobe@mhenni.tn/    code, images 256 px, logo sonore
  pack.sh                 fabrique le zip et l'installe
desktop-electron/         application Windows (Electron)
sprites/                  générateur des sprites pixel (Python + Pillow)
docs/                     aperçus
```

## Feuille de route

- [ ] Porter Gemini, l'historique et le nettoyage du Markdown dans la version Windows
- [ ] Fenêtre de paramètres au lieu du fichier JSON
- [ ] Nouvelles animations (lire, photographier pour Commons, dormir)
- [ ] Choix de la langue des astuces
- [ ] Notifications de la liste de suivi Wikipédia

## Licences

- **Code** : CC0 1.0, voir [`LICENSE`](LICENSE).
- **Sprites de Baby Globe et logo sonore** : CC BY-SA 4.0, œuvres de tiers ou dérivées. Voir [`LICENSE-ASSETS.md`](LICENSE-ASSETS.md).
- Le globe-puzzle, Baby Globe et le logo sonore sont des marques de la Wikimedia Foundation, soumises à sa [politique de marque](https://foundation.wikimedia.org/wiki/Policy:Trademark_policy).

## Crédits

- Baby Globe : BaduFerreira, Wikimedia Foundation.
- Logo sonore Wikimedia : Thaddeus Osborne ; MassiveMusic/Robby Stone pour la Wikimedia Foundation.
- Compagnon : Habib Mhenni.
