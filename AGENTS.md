# Headscratch

Headscratch is a web app of classic logic puzzles with new graphics, a polished site and saved
progress. It starts from Simon Tatham's Portable Puzzle Collection (MIT) and may add other
puzzles later. It builds to a static site, served by Cloudflare Workers static assets.

## Architecture

- `upstream/puzzles` is a git submodule of Simon Tatham's collection. Do not edit it.
  Patches to the C code live in `patches/*.patch` (`diff -u` against the upstream root,
  applied with `-p1` in name order) and apply to an exported copy at build time.
- **The C core runs in WebAssembly.** Upstream code generates every puzzle, solves it for
  hints, and checks that a solution is unique. Headscratch does not rewrite a generator or a
  solver.
- `wasm/shim.c` wraps one game's `game` struct in a small C API, without the midend or
  drawing. `src/core/core.ts` is its TypeScript API. Each game builds to its own module,
  `build/wasm/<game>.mjs` and `.wasm`, loaded on first play.
- **Boards read upstream's state, never re-implement rules.** `wasm/games/<game>-state.c`
  includes upstream's `<game>.c` and prints its `game_state` as JSON (`wasm/hsjson.h`).
  The board draws that JSON and sends upstream move strings; upstream's `execute_move`
  decides what a move does.
- The site is Preact + TypeScript on Vite. Generation and solving run in a Web Worker
  (`src/core/worker.ts`); moves and state run on the main thread (`src/play/session.ts`).
- **Each game's board is new TypeScript.** Rendering, input, animation and win display
  are Headscratch's own. The shared game interface is `src/games/types.ts`; how to port a
  game is in `docs/porting.md`.
- **Progress stays in the browser** (IndexedDB), with export and import. No server and
  no account.
- The build output is static files: no server code, no runtime CDN. Fonts, icons and
  art ship in the bundle.

## Commands

- `scripts/emsdk.sh` installs the emscripten version pinned in `wasm/EMSDK_VERSION`.
  It goes in `.cache/emsdk`, or in `$EMSDK_DIR` when set.
- `pnpm wasm [game ...]` builds the WebAssembly modules (default: every game).
  `EMCC_EXTRA="-sSAFE_HEAP=1 -sASSERTIONS=1"` makes a debug build.
- `pnpm dev` serves the site on port 4417. `pnpm build` typechecks and builds to `dist/`.
- `pnpm test` runs the tests (vitest). They need the modules built first.
- `pnpm run deploy` builds and uploads `dist/` as the Cloudflare Worker `headscratch`, static
  assets only (`wrangler.jsonc`). It needs `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit) and
  `CLOUDFLARE_ACCOUNT_ID` in the environment.
- CI (`.github/workflows/ci.yml`) runs `pnpm build:ci`, which installs emscripten and
  builds everything, then `pnpm test`.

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
