#!/usr/bin/env bash
# Fabrique le zip installable de l'extension, puis l'installe si --install est passé.
set -euo pipefail
cd "$(dirname "$0")/babyglobe@mhenni.tn"
OUT="../babyglobe@mhenni.tn.shell-extension.zip"
rm -f "$OUT"
zip -qr "$OUT" metadata.json extension.js answer.js i18n.js stylesheet.css sprite.json icon.png soundlogo.wav frames LISEZMOI.md
echo "Créé : $(realpath "$OUT")"
if [[ "${1:-}" == "--install" ]]; then
  gnome-extensions install --force "$OUT"
  echo "Installé. Déconnecte-toi puis reconnecte-toi, puis : gnome-extensions enable babyglobe@mhenni.tn"
fi
