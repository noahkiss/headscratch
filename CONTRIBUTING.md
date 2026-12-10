# Contributing

Thanks for helping. Open an issue for a bug or an idea, and a pull request for a fix.

## Build from source

You need Node 24, pnpm and git. The emscripten toolchain installs into the repo.

```bash
git clone --recursive <this repository>
cd headscratch
pnpm install
scripts/emsdk.sh      # the pinned emscripten, into .cache/emsdk
pnpm wasm             # build every puzzle's WebAssembly module
pnpm dev              # http://localhost:4417
pnpm test
```

## How it fits together

- `upstream/puzzles` is Simon Tatham's collection, as a submodule. It is never edited; patches
  go in `patches/`.
- Each puzzle's C code runs in WebAssembly. A small exporter per game
  (`wasm/games/<id>-state.c`) hands the board its state as JSON.
- Each board is new TypeScript and SVG, in `src/games/<id>/`.

[docs/porting.md](docs/porting.md) walks through a board end to end. `AGENTS.md` lists the
commands and conventions.
