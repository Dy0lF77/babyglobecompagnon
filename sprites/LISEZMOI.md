# Sprites pixel de Baby Globe

`babyglobe.py` dessine Baby Globe pixel par pixel (64 x 64) et définit les animations dans `ANIMS`.
`build.py` produit dans `pack/` : la planche (`babyglobe_spritesheet.png` + `.json`), des GIF transparents et sur fond blanc (x6), et chaque image en PNG.

    pip install pillow
    python3 build.py

Animations : `idle`, `wave`, `walk`, `talk`, `happy`, `point`, `surprised`.
Pour mettre à jour les applications, copier la planche dans `desktop-electron/assets/` et régénérer les images 256 px de `gnome-extension/babyglobe@mhenni.tn/frames/` (une image par animation et par frame, agrandissement « plus proche voisin »).

Licence : CC BY-SA 4.0 (œuvre dérivée de Baby Globe), voir `../LICENSE-ASSETS.md`.
