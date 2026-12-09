// Tents through the WebAssembly core and the Session: tents, grass, a
// joined drag move, touching-tent errors, rejected moves, solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("tents");

interface TentsState {
  w: number; h: number; grid: number[]; cols: number[]; rows: number[];
  errors: number[]; colErrors: number[]; rowErrors: number[]; completed: boolean;
}
const BLANK = 0, TREE = 1, TENT = 2, GRASS = 3;

const params = "8x8de";
const { desc, aux } = core.newDesc(params, "tents-test");

/** A 2x2 block of blank squares. */
function blankBlock(st: TentsState): [number, number] {
  for (let y = 0; y + 1 < st.h; y++)
    for (let x = 0; x + 1 < st.w; x++)
      if ([0, 1, st.w, st.w + 1].every((d) => st.grid[y * st.w + x + d] === BLANK)) return [x, y];
  throw new Error("no blank block");
}

describe("tents", () => {
  test("exports trees and clues", () => {
    const st = Session.start(core, "tents", params, desc, aux).json<TentsState>();
    expect(st.grid).toHaveLength(64);
    expect(st.cols).toHaveLength(8);
    expect(st.rows).toHaveLength(8);
    const trees = st.grid.filter((v) => v === TREE).length;
    expect(st.cols.reduce((a, b) => a + b, 0)).toBe(trees);
  });

  test("tents, grass and a joined drag move", () => {
    const s = Session.start(core, "tents", params, desc, aux);
    const [x, y] = blankBlock(s.json<TentsState>());
    const i = y * 8 + x;
    expect(s.apply(`T${x},${y}`)).toBe(true);
    expect(s.json<TentsState>().grid[i]).toBe(TENT);
    expect(s.apply(`N${x},${y + 1};N${x + 1},${y + 1}`)).toBe(true);
    const st = s.json<TentsState>();
    expect(st.grid[i + 8]).toBe(GRASS);
    expect(st.grid[i + 9]).toBe(GRASS);
    expect(s.saved.moves).toHaveLength(2);
    expect(s.apply(`B${x},${y}`)).toBe(true);
    expect(s.json<TentsState>().grid[i]).toBe(BLANK);
  });

  test("touching tents are marked on both squares", () => {
    const s = Session.start(core, "tents", params, desc, aux);
    const [x, y] = blankBlock(s.json<TentsState>());
    s.apply(`T${x},${y}`);
    s.apply(`T${x + 1},${y + 1}`);
    const st = s.json<TentsState>();
    expect(st.errors[y * 8 + x] & (1 << 11)).toBeTruthy(); // bottom-right
    expect(st.errors[(y + 1) * 8 + x + 1] & (1 << 4)).toBeTruthy(); // top-left
  });

  test("rejects moves on trees and off the board", () => {
    const s = Session.start(core, "tents", params, desc, aux);
    const t = s.json<TentsState>().grid.indexOf(TREE);
    expect(s.apply(`T${t % 8},${Math.floor(t / 8)}`)).toBe(false);
    expect(s.apply("T8,0")).toBe(false);
    expect(s.saved.moves).toEqual([]);
  });

  test("solves to +1 with no errors", () => {
    const s = Session.start(core, "tents", params, desc, aux);
    const r = core.solve(s.state, s.state, aux) as { move: string };
    expect(s.apply(r.move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<TentsState>();
    expect(st.completed).toBe(true);
    expect(st.errors.every((e) => e === 0)).toBe(true);
    expect(st.grid.filter((v) => v === TENT).length).toBe(st.grid.filter((v) => v === TREE).length);
  });
});
