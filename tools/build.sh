#!/bin/sh
# Aggiorna dist/ (solo i file del gioco, mantenendo l'eventuale repository git) e crea rotta-aurora.zip.
cd "$(dirname "$0")/.." || exit 1
mkdir -p dist
rsync -a --delete --exclude '.git' --exclude '.nojekyll' index.html manifest.json sw.js js story cine icons dist/
touch dist/.nojekyll
find dist -name '.DS_Store' -delete
rm -f rotta-aurora.zip; (cd dist && zip -qr ../rotta-aurora.zip . -x '.git/*')
echo "dist/ pronto ($(du -sh --exclude=.git dist 2>/dev/null | cut -f1)), archivio: rotta-aurora.zip"
