# Porting a game

A port gives one upstream puzzle a Headscratch board. Upstream's C code keeps every rule:
it generates, validates, executes moves, solves and decides when the puzzle is solved. The
port adds a state exporter in C and a board in TypeScript. Net (`src/games/net/`) is the
model for a square grid; Mines (`src/games/mines/`) is the model for hidden state and for
grid.c grids of any shape.

## What a port adds

| File | Purpose |
|---|---|
| `wasm/games/<id>-state.c` | Includes upstream's `<id>.c` and defines `hs_export_state`, which prints the `game_state` as JSON |
| `src/games/<id>/meta.ts` | Category, rules for a newcomer, controls, default preset |
| `src/games/<id>/Board.tsx` | The board: draws the JSON, turns input into upstream move strings |
| `src/games/<id>/board.css` | The board's styles, imported by `Board.tsx` |
| `tests/<id>.test.ts` | Moves, solving and any game-specific behaviour |

The registry, the play page, saving, undo, the timer and the generic preset test
(`tests/games.test.ts`) pick up a game from its `meta.ts`. Nothing else needs editing.

## 1. Read upstream first

In `upstream/puzzles/<id>.c`, read:

- `struct game_state` and `struct game_params`: what the board must show.
- `interpret_move`: which click or key makes which **move string**. The board sends the
  same strings. Read `execute_move` to see what each string does and which are rejected.
- `game_redraw` and its helpers: what upstream highlights (errors, completed regions,
  lit cells). Export the same facts, computed by upstream's own static functions.
- `game_status`, `solve_game`, and `game_request_keys` (for keyboard and pad keys).

The rules text is in `upstream/puzzles/puzzles.but`, in the game's chapter.

## 2. The state exporter

```c
#include "<id>.c"
#include "hsjson.h"      /* and "hsgrid.h" for grid.c games */

char *hs_export_state(const game_state *s, const char *opts) { ... }
```

- Export what the board draws, in the plainest shape: flat int arrays indexed
  `y * w + x`, booleans, small objects. Name keys in camelCase.
- Compute derived facts in C by calling upstream's functions (error marks, connectivity,
  counts), so TypeScript never re-implements a rule.
- Export no hidden information while it is hidden (Mines' layout, Guess's code), unless the
  game is over and upstream shows it then.
- `opts` carries settings the board owns, as `k=v;k=v` (`js_opt_int`). Net passes the source
  position. Set the board's value in `meta.stateOpts` if it is fixed.
- Document each key in a comment above the function.

Build it with `pnpm wasm <id>`. A C error appears in that output.

## 3. meta.ts

```ts
export default {
  id: "<id>",
  category: "Logic grids",       // see Category in src/games/types.ts
  rules: ["...", "..."],         // 3 to 6 short sentences for someone who has never played
  controls: ["...", "..."],      // touch first, then mouse, then keyboard
  defaultPreset: 0,              // a small, friendly size to start on
} satisfies GameMeta;
```

Write the rules in plain words, one idea per sentence. The player may never have seen
the puzzle. Do not copy upstream's manual.

## 4. The board

`Board.tsx` default-exports a component taking `BoardProps<YourState>` (`src/games/types.ts`).

- **Never change the state yourself.** Call `p.move("<upstream move string>")`. The page
  applies it through upstream and passes the new state back. A rejected move returns false.
- Draw with SVG inside `BoardFrame` (`src/games/shared/board.tsx`). Pick round user units
  (Net uses 100 per cell) and let the frame scale.
- **Input.** Use `usePress` for taps, long presses, right clicks and drags. Map upstream's
  left click to a tap and its right click to a long press or right click. Use drags where
  upstream does (drawing lines, dragging pegs). Ignore input while `p.locked`.
- **Keyboard.** Use `useCursor` for arrow keys and `CursorRing` to show the cursor. Keep
  upstream's keys where they make sense. The page owns U, R and N (undo, redo, new) and the
  Ctrl or Cmd shortcuts, so do not bind those.
- **Digits and letters.** Games that take values add the shared `Pad`
  (`src/games/shared/pad.tsx`) under the board, inside `<div class="board-with-pad">`.
- **Touch first.** Every action must work by touch alone, with targets at least 44 CSS
  pixels on a phone for the default preset. Bigger presets may be smaller.
- **Animation.** Optional. Use CSS, keyed with `useChangeKey`, and skip it when
  `p.reduceMotion` is true. `p.prev` and `p.lastChange` say what changed.
- **Solved.** Add the class `solved` when `p.status > 0`, and give the pieces a short
  flourish (the shared `win-pulse` keyframes, or your own).
- **Accessibility.** Give `BoardFrame` a `label` that states the game and the size. Clue
  text must stay readable in both themes.

## 5. Styles

- Put every rule in `board.css`, scoped by the board's class (`.net ...`).
- Use only the theme variables in `src/styles/app.css` (`--ink`, `--card`, `--paper-2`,
  `--teal`, `--coral`, `--gold`, `--plum`, `--sky`, `--moss`, `--rose`, ...). Both light and
  dark themes must look right, so never hard-code a colour.
- The look is "paper and ink": raised paper tiles (`.tile-bg`), inked lines, clues in the
  display font (`var(--font-display)`), and jewel colours for meaning. Prefer soft rounded
  shapes and a little depth over flat boxes.

## 6. Tests

`tests/games.test.ts` already runs every preset of every ported game through generate,
validate, export and solve. Add `tests/<id>.test.ts` for:

- a few real moves through `Session`, checking the exported fields change as expected;
- a rejected move;
- solving to the finished status (+1, or what upstream reports);
- anything special about the game (hidden state, a first move that generates, and so on).

Load the core with `nodeCore("<id>")` from `tests/helpers.ts`.

## 7. Look at it

`node scripts/snapshot.mjs <id>` renders the board to `build/snapshots/<id>.png` through
the real core. Options: `--preset`, `--moves '["..."]'`, `--solve`, `--theme dark`. Check
the start, a part-played and a solved board, in both themes, before you call a port done.

## Done when

- Every upstream preset generates and loads (`pnpm test`).
- Every action upstream allows works by touch, mouse and keyboard.
- The rules in `meta.ts` let a newcomer play.
- Snapshots look right in both themes, at the smallest and largest preset.
- `pnpm build` passes with no type errors.
