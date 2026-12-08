#!/bin/sh
# Pubblica una nuova versione su GitHub Pages: controlla i contenuti, cambia la versione della cache offline
# (così gli iPhone scaricano la novità alla prima apertura online), fa commit e push.
# Funziona in due modi:
#  - dentro una copia del repository GitHub (consigliato): pubblica direttamente da qui;
#  - nella vecchia cartella di lavoro con dist/ (dist/.git): aggiorna dist/ come prima, ma prima scarica da GitHub.
cd "$(dirname "$0")/.." || exit 1
node tools/check.js >/dev/null || { node tools/check.js; echo "Pubblicazione annullata: correggi gli errori sopra."; exit 1; }
V="aurora-$(date +%Y%m%d-%H%M%S)"
if [ -d dist/.git ]; then
  (cd dist && git pull -q --ff-only) || { echo "dist/ non si allinea con GitHub: controlla a mano."; exit 1; }
  sh tools/build.sh >/dev/null
  DIR=dist
else
  git pull -q --ff-only || { echo "Il repository non si allinea con GitHub: controlla a mano."; exit 1; }
  DIR=.
fi
sed "s/const V = '[^']*'/const V = '$V'/" "$DIR/sw.js" > "$DIR/sw.js.tmp" && mv "$DIR/sw.js.tmp" "$DIR/sw.js"
cd "$DIR" && git add -A && git commit -qm "Aggiornamento $V" && git push -q && echo "Pubblicato: $V"
