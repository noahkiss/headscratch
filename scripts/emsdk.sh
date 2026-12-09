#!/usr/bin/env bash
# Install and activate the pinned emscripten SDK (wasm/EMSDK_VERSION).
# EMSDK_DIR chooses where it lives; the default is .cache/emsdk in the repo.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
version="$(cat "$root/wasm/EMSDK_VERSION")"
dir="${EMSDK_DIR:-$root/.cache/emsdk}"

if [ ! -d "$dir" ]; then
  git clone --depth 1 https://github.com/emscripten-core/emsdk.git "$dir"
fi
"$dir/emsdk" install "$version"
"$dir/emsdk" activate "$version"
