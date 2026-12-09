#!/usr/bin/env bash
# Build one WebAssembly module per upstream game.
#
#   scripts/build-wasm.sh [game ...]     (default: every game)
#
# The submodule is never touched: its HEAD is exported to build/upstream,
# patches/*.patch are applied there in name order, then emcc compiles it
# with wasm/shim.c. Output: build/wasm/<game>.mjs and <game>.wasm.
# EMCC_EXTRA adds flags to every emcc call, for example a debug build:
#   EMCC_EXTRA="-sSAFE_HEAP=1 -sASSERTIONS=1" scripts/build-wasm.sh mines
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
dir="${EMSDK_DIR:-$root/.cache/emsdk}"
if ! command -v emcc >/dev/null; then
  if [ ! -f "$dir/emsdk_env.sh" ]; then
    echo "emcc not found: run scripts/emsdk.sh first" >&2
    exit 1
  fi
  # shellcheck disable=SC1091
  source "$dir/emsdk_env.sh" >/dev/null 2>&1
fi
want="$(cat "$root/wasm/EMSDK_VERSION")"
have="$(emcc -dumpversion)"
if [ "$have" != "$want" ]; then
  echo "emcc $have does not match wasm/EMSDK_VERSION $want" >&2
  exit 1
fi

if [ ! -f "$root/upstream/puzzles/CMakeLists.txt" ]; then
  git -C "$root" submodule update --init upstream/puzzles
fi

src="$root/build/upstream"
obj="$root/build/obj"
out="$root/build/wasm"
rm -rf "$src" "$obj"
mkdir -p "$src" "$obj" "$out"
git -C "$root/upstream/puzzles" archive HEAD | tar -x -C "$src"
for p in "$root"/patches/*.patch; do
  [ -e "$p" ] || continue
  echo "patch: $(basename "$p")"
  patch -d "$src" -p1 --quiet --forward < "$p"
done

# The games, as upstream's CMakeLists.txt lists them.
all_games() {
  sed -n 's/^puzzle(\([a-z]*\)$/\1/p' "$src/CMakeLists.txt" | grep -v '^nullgame$'
}
if [ $# -gt 0 ]; then games=("$@"); else
  games=()
  while read -r g; do games+=("$g"); done < <(all_games)
fi

cflags=(-O2 -I"$src" -Wno-format -Wno-unused-command-line-argument)
# shellcheck disable=SC2206
[ -n "${EMCC_EXTRA:-}" ] && cflags+=($EMCC_EXTRA)
common=(combi divvy draw-poly dsf findloop grid latin laydomino loopgen
        malloc matching midend misc penrose penrose-legacy random sort tdq
        tree234 version hat spectre nullfe)
objs=()
for f in "${common[@]}"; do
  emcc "${cflags[@]}" -c "$src/$f.c" -o "$obj/$f.o"
  objs+=("$obj/$f.o")
done
emcc "${cflags[@]}" -c "$root/wasm/shim.c" -o "$obj/shim.o"
objs+=("$obj/shim.o")

ldflags=(
  -sMODULARIZE -sEXPORT_ES6 -sEXPORT_NAME=createPuzzleCore
  -sENVIRONMENT=web,worker,node -sALLOW_MEMORY_GROWTH
  -sEXPORTED_FUNCTIONS=_malloc,_free
  -sEXPORTED_RUNTIME_METHODS=ccall,UTF8ToString,stringToNewUTF8,getValue,setValue
)
# A game with an exporter in wasm/games/<game>-state.c compiles that file, which
# includes upstream's <game>.c. The midend's supersede call is renamed so
# the shim can keep Mines' real description.
gflags=(-I"$root/wasm" -Dmidend_supersede_game_desc=hs_supersede_game_desc)
for g in "${games[@]}"; do
  gsrc="$src/$g.c"
  [ -f "$root/wasm/games/$g-state.c" ] && gsrc="$root/wasm/games/$g-state.c"
  emcc "${cflags[@]}" "${gflags[@]}" "$gsrc" "${objs[@]}" "${ldflags[@]}" -o "$out/$g.mjs"
  echo "built: build/wasm/$g.mjs"
done
cp "$src/LICENCE" "$out/LICENCE"
node "$root/scripts/puzzle-list.mjs" "$src/CMakeLists.txt" > "$out/puzzles.json"
