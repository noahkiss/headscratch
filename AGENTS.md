# Headscratch

Headscratch is a web app of classic logic puzzles with new graphics, a polished site and saved
progress. It starts from Simon Tatham's Portable Puzzle Collection (MIT) and may add other
puzzles later. It builds to a static site for Cloudflare Pages.

## Architecture

- `upstream/puzzles` is a git submodule of Simon Tatham's collection. Do not edit it.
  Patches to the C code live outside the submodule and apply at build time.
- **The C core runs in WebAssembly.** Upstream code generates every puzzle, solves it for
  hints, and checks that a solution is unique. Headscratch does not rewrite a generator or a
  solver.
- **Each game's board is new TypeScript.** Rendering, input, animation and win display
  are Headscratch's own. A game reads the puzzle from upstream's game description string and
  asks the WebAssembly core to validate and solve.
- **Progress stays in the browser** (IndexedDB), with export and import. No server and
  no account.
- The build output is static files: no server code, no runtime CDN. Fonts, icons and
  art ship in the bundle.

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
