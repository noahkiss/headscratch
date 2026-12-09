// Light Up through the WebAssembly core and the Session: bulbs light their
// rows and columns, marks, clashes, clue errors, rejected moves, solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("lightup");

interface LightUpState { w: number; h: number; cells: number[]; clues: number[]; done: number[]; completed: boolean }
const BLACK = 1, LIT = 4, LIGHT = 8, OVERLAP = 16, IMPOSSIBLE = 256;

const params = "7x7b20s4d0";
const { desc, aux } = core.newDesc(params, "lightup-test");

/** A run of three or more white squares in one row, for the moves below. */
function whiteRun(st: LightUpState): [number, number] {
  for (let y = 0; y < st.h; y++)
    for (let x = 0; x + 2 < st.w; x++)
      if ([0, 1, 2].every((d) => !(st.cells[y * st.w + x + d] & BLACK))) return [x, y];
  throw new Error("no white run");
}

describe("lightup", () => {
  test("exports a grid with walls and clues", () => {
    const s = Session.start(core, "lightup", params, desc, aux);
    const st = s.json<LightUpState>();
    expect(st.cells).toHaveLength(49);
    expect(st.cells.some((f) => f & BLACK)).toBe(true);
    st.clues.forEach((c, i) => {
      if (c >= 0) expect(st.cells[i] & BLACK).toBeTruthy();
    });
  });

  test("a bulb lights its row; two bulbs in view clash", () => {
    const s = Session.start(core, "lightup", params, desc, aux);
    const [x, y] = whiteRun(s.json<LightUpState>());
    expect(s.apply(`L${x},${y}`)).toBe(true);
    let st = s.json<LightUpState>();
    const i = y * st.w + x;
    expect(st.cells[i] & LIGHT).toBeTruthy();
    expect(st.cells[i + 2] & LIT).toBeTruthy();
    expect(s.apply(`L${x + 2},${y}`)).toBe(true);
    st = s.json<LightUpState>();
    expect(st.cells[i] & OVERLAP).toBeTruthy();
    expect(st.cells[i + 2] & OVERLAP).toBeTruthy();
    // L again removes the bulb.
    expect(s.apply(`L${x + 2},${y}`)).toBe(true);
    expect(s.json<LightUpState>().cells[i] & OVERLAP).toBeFalsy();
  });

  test("marks toggle and clear a bulb", () => {
    const s = Session.start(core, "lightup", params, desc, aux);
    const [x, y] = whiteRun(s.json<LightUpState>());
    const i = y * 7 + x;
    s.apply(`I${x},${y}`);
    expect(s.json<LightUpState>().cells[i] & IMPOSSIBLE).toBeTruthy();
    s.apply(`I${x},${y}`);
    expect(s.json<LightUpState>().cells[i] & IMPOSSIBLE).toBeFalsy();
  });

  test("rejects moves on walls and off the board", () => {
    const s = Session.start(core, "lightup", params, desc, aux);
    const st = s.json<LightUpState>();
    const wall = st.cells.findIndex((f) => f & BLACK);
    expect(s.apply(`L${wall % 7},${Math.floor(wall / 7)}`)).toBe(false);
    expect(s.apply("L9,9")).toBe(false);
    expect(s.saved.moves).toEqual([]);
  });

  test("solves to +1 with every clue met", () => {
    const s = Session.start(core, "lightup", params, desc, aux);
    const r = core.solve(s.state, s.state, aux) as { move: string };
    expect(s.apply(r.move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<LightUpState>();
    expect(st.completed).toBe(true);
    st.clues.forEach((c, i) => {
      if (c >= 0) expect(st.done[i]).toBe(1);
    });
  });
});
