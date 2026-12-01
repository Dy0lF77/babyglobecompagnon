# Baby Globe Compagnon

<p align="center">
  <img src="docs/wave.gif" alt="Baby Globe en pixel art qui fait coucou" width="160">
  <img src="docs/think.gif" alt="Baby Globe qui réfléchit" width="160">
  <img src="docs/book.gif" alt="Baby Globe qui lit un livre" width="160">
  <img src="docs/photo.gif" alt="Baby Globe qui prend une photo" width="160">
  <img src="docs/sleep.gif" alt="Baby Globe qui dort" width="160">
</p>

Un compagnon de bureau en pixel art pour les contributrices et contributeurs Wikimedia.
**Baby Globe**, la mascotte des 25 ans de Wikipédia, se promène en bas de l'écran, donne des astuces et répond aux questions sur Wikipédia et les projets Wikimedia.

> Projet communautaire, en cours de développement. Il n'est ni officiel ni approuvé par la Wikimedia Foundation.

## Ce qu'il fait

- **Vit sa vie** : il se promène, fait coucou, saute de joie, lit un livre, regarde son smartphone, prend des photos. Après quelques minutes sans interaction, il s'endort ; un clic le réveille. On peut le glisser ailleurs : il retombe au sol.
- **Réfléchit** (main au menton, bulle « ? ») pendant qu'il cherche la réponse.
- **Répond aux questions** : un clic ouvre une bulle. Baby Globe cherche dans Wikipédia, affiche la réponse et un lien vers l'article source.
- **Rédige ses réponses avec un modèle de langage** (facultatif) : avec une clé **Gemini**, **DeepSeek** ou **Claude**, la réponse est reformulée à partir des extraits Wikipédia trouvés. Sans clé, il cite le résumé de l'article le plus pertinent.
- **Parle 4 langues** : français, anglais, arabe (de droite à gauche) et espagnol, avec un choix séparé pour la langue de Wikipédia interrogée.
- **Se souvient des 3 derniers échanges** pour les questions de suite (« et pour Commons ? »).
- **Joue le logo sonore Wikimedia** (version 1 s) après chaque réponse tirée de Wikipédia, en suivant les règles d'usage de la Fondation.
- **Donne des astuces** sur les projets Wikimedia à intervalle régulier.

<p align="center">
  <img src="docs/bulle_reponse.png" alt="Bulle de réponse de Baby Globe en français" width="300">
  <img src="docs/bulle_arabe.png" alt="Bulle de Baby Globe en arabe, de droite à gauche" width="460">
</p>

## Deux versions

| Système | Dossier | Technologie | État |
|---|---|---|---|
| Linux, GNOME (Wayland ou X11) | [`gnome-extension/`](gnome-extension/) | Extension GNOME Shell (GJS) | Complète |
| Windows | [`desktop-electron/`](desktop-electron/) | Electron | Complète (même moteur de réponses, généré depuis la version GNOME) |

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
  "uiLang": "fr",
  "lang": "fr",
  "provider": "gemini",
  "geminiApiKey": "",
  "geminiModel": "gemini-flash-latest",
  "deepseekApiKey": "",
  "deepseekModel": "deepseek-flash",
  "anthropicApiKey": "",
  "anthropicModel": "claude-haiku-5-5",
  "wander": true,
  "tipsEveryMin": 4,
  "speed": 2,
  "sound": true,
  "sleepAfterMin": 5
}
```

- `uiLang` : langue de Baby Globe (`fr`, `en`, `ar`, `es`) : menu, bulles, astuces et réponses de l'IA.
- `lang` : langue de Wikipédia interrogée (`fr`, `en`, `ar`, `es`, `de`, `it`, `pt` dans le menu, ou tout autre code).
- Les deux langues se changent aussi depuis le menu de l'icône. Les textes sont dans `i18n.js` : traduire un bloc suffit pour ajouter une langue.
- `provider` : `gemini`, `deepseek` ou `anthropic`. Sans clé, seule la recherche Wikipédia est utilisée.
- Si le modèle choisi n'existe plus, Baby Globe en essaie un autre (pour Gemini, il demande à Google la liste des modèles disponibles).
- `sleepAfterMin` : minutes sans interaction avant qu'il s'endorme.
- Sous Windows, le fichier est dans `%APPDATA%\Baby Globe\settings.json` ; menu de l’icône, « Paramètres (fichier) ».
- Après modification : menu de l'icône, « Recharger les paramètres ».

**Ne publie jamais ce fichier** : il contient tes clés API. Il est exclu par le `.gitignore`.

Détails de chaque version : [`gnome-extension/babyglobe@mhenni.tn/LISEZMOI.md`](gnome-extension/babyglobe@mhenni.tn/LISEZMOI.md) et [`desktop-electron/LISEZMOI.md`](desktop-electron/LISEZMOI.md).

## Traductions

Tous les textes sont dans [`gnome-extension/babyglobe@mhenni.tn/i18n.js`](gnome-extension/babyglobe@mhenni.tn/i18n.js) ; `desktop-electron/i18n.js` en est une copie générée.

```bash
node tools/verifier_traductions.mjs
```

L'outil vérifie que chaque langue a les mêmes clés et le même nombre d'astuces, qu'aucun texte n'est vide ou resté en français, que les paramètres (titre d'article, message d'erreur) sont bien repris et que la copie Windows est à jour. Il produit [`docs/traductions.md`](docs/traductions.md) : un tableau des 4 langues côte à côte, avec une case « Relu » par ligne, à faire relire par des locuteurs natifs.

Les traductions arabe et espagnole n'ont pas encore été relues par des locuteurs natifs : toute correction est bienvenue.

## Sources des réponses

- Recherche et résumés : API publique de Wikipédia (`action=query&list=search` et `/api/rest_v1/page/summary`), avec un User-Agent identifiable comme le demande Wikimedia.
- Reformulation (facultative) : API Gemini, DeepSeek ou Claude, avec une consigne qui limite les réponses au monde Wikimedia, en 4 phrases au plus, sans rien inventer.

Aucune donnée n'est envoyée ailleurs.

## Structure du dépôt

```
gnome-extension/          extension GNOME Shell (version principale)
  babyglobe@mhenni.tn/    code, images 256 px, logo sonore
  pack.sh                 fabrique le zip et l'installe
desktop-electron/         application Windows (Electron)
sprites/                  sprite de base et générateur des 12 animations (Python + Pillow)
docs/                     aperçus
```

## Feuille de route

- [x] Même moteur de réponses sous Windows et sous GNOME
- [x] Nouvelles animations : réfléchir, dormir, smartphone, livre, photo
- [x] DeepSeek comme fournisseur
- [x] Sélecteurs de langue (interface et Wikipédia)
- [ ] Relecture native des traductions arabe et espagnole
- [ ] Fenêtre de paramètres au lieu du fichier JSON
- [ ] Choix de la langue des astuces
- [ ] Notifications de la liste de suivi Wikipédia

## Licences

- **Code** : CC0 1.0, voir [`LICENSE`](LICENSE).
- **Sprites de Baby Globe et logo sonore** : CC BY-SA 4.0, œuvres de tiers ou dérivées. Voir [`LICENSE-ASSETS.md`](LICENSE-ASSETS.md).
- Le globe-puzzle, Baby Globe et le logo sonore sont des marques de la Wikimedia Foundation, soumises à sa [politique de marque](https://foundation.wikimedia.org/wiki/Policy:Trademark_policy).

## Crédits

- Baby Globe : BaduFerreira, Wikimedia Foundation.
- Sprite pixel de base et animations : Habib Mhenni.
- Logo sonore Wikimedia : Thaddeus Osborne ; MassiveMusic/Robby Stone pour la Wikimedia Foundation.
- Compagnon : Habib Mhenni.
