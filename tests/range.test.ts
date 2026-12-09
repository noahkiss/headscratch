// Range through the WebAssembly core and the Session: row-first moves, two
// moves joined with no separator, touching-black errors, the hint, solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("range");

interface RangeState { w: number; h: number; grid: number[]; errors: number[]; hint: string | null; solved: boolean }
const BLACK = -2, WHITE = -1, EMPTY = 0;

const params = "9x6";
const { desc, aux } = core.newDesc(params, "range-test");

/** Two undecided squares, one above the other. */
function emptyPair(st: RangeState): [number, number] {
  for (let r = 0; r + 1 < st.h; r++)
    for (let c = 0; c < st.w; c++)
      if (st.grid[r * st.w + c] === EMPTY && st.grid[(r + 1) * st.w + c] === EMPTY) return [r, c];
  throw new Error("no empty pair");
}

describe("range", () => {
  test("moves name the row first", () => {
    const s = Session.start(core, "range", params, desc, aux);
    const [r, c] = emptyPair(s.json<RangeState>());
    expect(s.apply(`B,${r},${c}`)).toBe(true);
    expect(s.json<RangeState>().grid[r * 9 + c]).toBe(BLACK);
    expect(s.apply(`E,${r},${c}`)).toBe(true);
    expect(s.json<RangeState>().grid[r * 9 + c]).toBe(EMPTY);
  });

  test("Shift+arrow's joined move dots two squares as one undo step", () => {
    const s = Session.start(core, "range", params, desc, aux);
    const [r, c] = emptyPair(s.json<RangeState>());
    expect(s.apply(`W,${r},${c}W,${r + 1},${c}`)).toBe(true);
    const st = s.json<RangeState>();
    expect(st.grid[r * 9 + c]).toBe(WHITE);
    expect(st.grid[(r + 1) * 9 + c]).toBe(WHITE);
    expect(s.saved.moves).toHaveLength(1);
  });

  test("touching black squares are errors", () => {
    const s = Session.start(core, "range", params, desc, aux);
    const [r, c] = emptyPair(s.json<RangeState>());
    s.apply(`B,${r},${c}B,${r + 1},${c}`);
    const st = s.json<RangeState>();
    expect(st.errors[r * 9 + c]).toBe(1);
    expect(st.errors[(r + 1) * 9 + c]).toBe(1);
  });

  test("rejects off-board and malformed moves", () => {
    const s = Session.start(core, "range", params, desc, aux);
    expect(s.apply("B,6,0")).toBe(false);
    expect(s.apply("X,0,0")).toBe(false);
    expect(s.saved.moves).toEqual([]);
  });

  test("the hint is a move upstream accepts", () => {
    const s = Session.start(core, "range", params, desc, aux);
    const { hint } = s.json<RangeState>();
    expect(hint).toMatch(/^[BW],\d+,\d+$/);
    expect(s.apply(hint!)).toBe(true);
  });

  test("solves to +1", () => {
    const s = Session.start(core, "range", params, desc, aux);
    const r = core.solve(s.state, s.state, aux) as { move: string };
    expect(s.apply(r.move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<RangeState>();
    expect(st.errors.every((e) => e === 0)).toBe(true);
    expect(st.hint).toBeNull();
  });
});
