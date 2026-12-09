// Pattern through the core: rectangle moves, clue errors, rejects, solve.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("pattern");

interface PatternState {
  w: number; h: number; completed: boolean; grid: number[]; cols: number[][]; rows: number[][];
  colErr: number[]; rowErr: number[]; colDone: number[]; rowDone: number[];
}

const params = "10x10";
const { desc, aux } = core.newDesc(params, "pattern-test");

describe("pattern", () => {
  test("starts unknown with clues for every line", () => {
    const st = Session.start(core, "pattern", params, desc, aux).json<PatternState>();
    expect(st.grid.every((v) => v === 2)).toBe(true);
    expect(st.cols).toHaveLength(10);
    expect(st.rows).toHaveLength(10);
  });

  test("fills, dots and clears rectangles", () => {
    const s = Session.start(core, "pattern", params, desc, aux);
    expect(s.apply("F0,0,3,1")).toBe(true);
    expect(s.json<PatternState>().grid.slice(0, 4)).toEqual([1, 1, 1, 2]);
    expect(s.apply("E0,1,1,2")).toBe(true);
    const st = s.json<PatternState>();
    expect(st.grid[10]).toBe(0);
    expect(st.grid[20]).toBe(0);
    expect(s.apply("U0,0,10,10")).toBe(true);
    expect(s.json<PatternState>().grid.every((v) => v === 2)).toBe(true);
  });

  test("rejects rectangles off the grid", () => {
    const s = Session.start(core, "pattern", params, desc, aux);
    expect(s.apply("F9,0,2,1")).toBe(false);
    expect(s.apply("Q0,0,1,1")).toBe(false);
  });

  test("a complete row that breaks its clue is flagged", () => {
    const s = Session.start(core, "pattern", params, desc, aux);
    // Fill the whole first row: only a clue of [10] allows it.
    s.apply("F0,0,10,1");
    const st = s.json<PatternState>();
    expect(st.rowErr[0]).toBe(st.rows[0].join() === "10" ? 0 : 1);
  });

  test("filling a row's runs exactly marks the clue done", () => {
    const s = Session.start(core, "pattern", params, desc, aux);
    const runs = s.json<PatternState>().rows[0];
    let x = 0;
    for (const r of runs) {
      s.apply(`F${x},0,${r},1`);
      x += r + 1;
    }
    expect(s.json<PatternState>().rowDone[0]).toBe(1);
  });

  test("solving completes the picture", () => {
    const s = Session.start(core, "pattern", params, desc, aux);
    const r = core.solve(s.state, s.state, aux);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<PatternState>();
    expect(st.completed).toBe(true);
    expect(st.rowDone.every((v) => v === 1) && st.colDone.every((v) => v === 1)).toBe(true);
  });
});
