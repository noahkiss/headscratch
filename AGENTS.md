# Headscratch

Headscratch is a web app of classic logic puzzles with new graphics, a polished site and saved
progress. It starts from Simon Tatham's Portable Puzzle Collection (MIT) and may add other
puzzles later. It builds to a static site for Cloudflare Pages.

## Architecture

- `upstream/puzzles` is a git submodule of Simon Tatham's collection. Do not edit it.
  Patches to the C code live in `patches/*.patch` (`diff -u` against the upstream root,
  applied with `-p1` in name order) and apply to an exported copy at build time.
- **The C core runs in WebAssembly.** Upstream code generates every puzzle, solves it for
  hints, and checks that a solution is unique. Headscratch does not rewrite a generator or a
  solver.
- `wasm/shim.c` wraps one game's `game` struct in a small C API, without the midend or
  drawing. `wasm/core.mjs` is its JavaScript API. Each game builds to its own module,
  `build/wasm/<game>.mjs` and `.wasm`.
- **Each game's board is new TypeScript.** Rendering, input, animation and win display
  are Headscratch's own. A game reads the puzzle from upstream's game description string and
  asks the WebAssembly core to validate and solve.
- **Progress stays in the browser** (IndexedDB), with export and import. No server and
  no account.
- The build output is static files: no server code, no runtime CDN. Fonts, icons and
  art ship in the bundle.

## Commands

- `scripts/emsdk.sh` installs the emscripten version pinned in `wasm/EMSDK_VERSION`.
  It goes in `.cache/emsdk`, or in `$EMSDK_DIR` when set.
- `scripts/build-wasm.sh [game ...]` builds the WebAssembly modules (default: every game).
- `node --test 'tests/*.test.mjs'` runs the tests. They need the modules built first.

## Conventions

- One game ports at a time, behind a shared game interface. A game is done when it
  matches upstream's rules, generates every upstream preset, and works by touch, mouse
  and keyboard.
- Mobile-first: the app must work installed to the iOS home screen (safe areas,
  viewport, touch).

## Licensing

- Upstream code keeps its `LICENCE` file and copyright notice in every build that
  includes it.
- The About page credits Simon Tatham and the upstream contributors. The app's name and
  branding never include "Simon Tatham".
