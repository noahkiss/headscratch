#!/usr/bin/env bash
# Draw library thumbnails for every ported game (or the games named) into
# public/thumbs/<id>-light.webp and -dark.webp. Needs the WebAssembly
# modules, Chrome (see scripts/snapshot.mjs) and ImageMagick. Commit the output.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
if [ $# -gt 0 ]; then games=("$@"); else
  games=()
  for d in src/games/*/meta.ts; do games+=("$(basename "$(dirname "$d")")"); done
fi
mkdir -p public/thumbs build/thumbs
for g in "${games[@]}"; do
  for theme in light dark; do
    node scripts/snapshot.mjs "$g" --thumb --theme "$theme" --transparent --size 480 \
      --out "build/thumbs/$g-$theme" >/dev/null
    magick "build/thumbs/$g-$theme.png" -trim +repage -resize 240x240 -quality 82 "public/thumbs/$g-$theme.webp"
  done
  echo "thumb: $g"
done
