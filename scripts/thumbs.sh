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
failed=()
for g in "${games[@]}"; do
  ok=1
  for theme in light dark; do
    if node scripts/snapshot.mjs "$g" --thumb --theme "$theme" --transparent --size 480 \
      --out "build/thumbs/$g-$theme" >/dev/null; then
      magick "build/thumbs/$g-$theme.png" -trim +repage -resize 240x240 -quality 82 "public/thumbs/$g-$theme.webp"
    else
      ok=0
    fi
  done
  if [ "$ok" = 1 ]; then echo "thumb: $g"; else failed+=("$g"); fi
done
if [ ${#failed[@]} -gt 0 ]; then
  echo "failed: ${failed[*]}" >&2
  exit 1
fi
