# Sprites pixel de Baby Globe

- `babyglobe_base.png` : le sprite de base 64 x 64, dessiné par Habib Mhenni (tête ouverte sur l'intérieur de la sphère).
- `babyglobe.py` : repère automatiquement les yeux, les pupilles, la bouche, les bras et les jambes du sprite de base, puis construit chaque animation (bras redessinés, yeux, bouche, accessoires).
- `build.py` : produit dans `pack/` la planche (`babyglobe_spritesheet.png` + `.json`), des GIF transparents et sur fond blanc (x6), chaque image en 64 px et en 256 px.

    pip install pillow
    python3 build.py

Animations : `idle`, `wave`, `walk`, `talk`, `happy`, `point`, `surprised`, `think`, `sleep`, `phone`, `book`, `photo`.

Mettre à jour les applications :
- Windows : copier `pack/babyglobe_spritesheet.png` et `.json` dans `desktop-electron/assets/`, et coller le JSON dans `META` de `desktop-electron/renderer/renderer.js`.
- GNOME : copier `pack/frames256/*` dans `gnome-extension/babyglobe@mhenni.tn/frames/` et le JSON dans `sprite.json`.

`v1-ancien/` contient le premier générateur (Baby Globe dessiné entièrement par code), gardé pour mémoire.

Licence : CC BY-SA 4.0 (œuvre dérivée de Baby Globe), voir `../LICENSE-ASSETS.md`.
