// The shared game interface. Each game lives in src/games/<id>/:
//   meta.ts   default export GameMeta (loaded with the library)
//   Board.tsx default export a Board component (loaded on first play)
// and in wasm/games/<id>-state.c, which exports upstream's state as JSON.
import type { FunctionComponent } from "preact";

export type Category = "Logic grids" | "Lines & loops" | "Numbers" | "Regions" | "Sliding & moving" | "Deduction";

export interface GameMeta {
  /** Upstream's puzzle id, e.g. "net". */
  id: string;
  category: Category;
  /** How to play, in short plain sentences, for someone new to the game. */
  rules: string[];
  /**
   * Getting started: the first deductions a newcomer can make, in plain
   * steps ("A 0 clue means none of its neighbours is shaded, so dot them all").
   */
  tips?: string[];
  /** Controls, one line each ("Tap a tile to rotate it clockwise"). */
  controls: string[];
  /** Upstream preset index to start a new player on. Default 0. */
  defaultPreset?: number;
  /** Options passed to the state exporter (wasm/games/<id>-state.c). */
  stateOpts?: string;
  /**
   * How scripts/thumbs.sh draws the library thumbnail. Default: preset 0,
   * solved by upstream.
   */
  thumb?: { preset?: number; params?: string; seed?: string; moves?: string[]; solve?: boolean };
  /**
   * The worked example in "How to play": a small puzzle beside its
   * solution, generated from a fixed seed so the caption can point at
   * what it shows. Default: preset 0, seed "example", no caption.
   */
  example?: { preset?: number; params?: string; seed?: string; caption?: string[] };
}

export interface BoardProps<S> {
  /** The current state, from the game's exporter. */
  state: S;
  /** The state before the last move or undo, for animation (null at start). */
  prev: S | null;
  /** The last change: a move string, "undo", "redo" or "restart". */
  lastChange: string | null;
  params: string;
  /** +1 solved, 0 in progress, -1 lost. */
  status: number;
  /**
   * Apply an upstream move string. Returns false if upstream rejected it.
   * The board must not change its own copy of the state: the page passes
   * the new state back in.
   */
  move(m: string): boolean;
  /** True when input should be ignored (solved, or a sheet is open). */
  locked: boolean;
  reduceMotion: boolean;
}

export type Board<S = any> = FunctionComponent<BoardProps<S>>;
