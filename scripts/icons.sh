#!/usr/bin/env bash
# Derive every app icon from the master art/icon.svg into public/icons/.
# Needs rsvg-convert (librsvg). Run after changing the master; commit the output.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
src="$root/art/icon.svg"
out="$root/public/icons"
mkdir -p "$out"
rsvg-convert -w 512 -h 512 "$src" -o "$out/icon-512.png"
rsvg-convert -w 192 -h 192 "$src" -o "$out/icon-192.png"
rsvg-convert -w 180 -h 180 "$src" -o "$out/apple-touch-icon.png"
# Maskable: the mark inside the central 80% safe zone.
sed 's#<g id="mark"#<g id="mark" transform="translate(51.2 51.2) scale(0.8)"#' "$src" \
  | rsvg-convert -w 512 -h 512 -o "$out/icon-maskable-512.png"
# Favicon: the mark on a rounded tile, no grid.
sed -e 's#<rect width="512" height="512" fill="\#f3ede2"/>#<rect width="512" height="512" rx="112" fill="\#f3ede2"/>#' \
    -e '/stroke="\#e0d6c5"/,/<\/g>/d' "$src" > "$out/favicon.svg"
