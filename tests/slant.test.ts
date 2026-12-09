// Slant through the core: cycling moves, loop and clue errors, solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { cycleMove } from "../src/games/slant/Board";
import { nodeCore } from "./helpers";

const core = await nodeCore("slant");

interface SlantState {
  w: number;
  h: number;
  cells: number[];
  clues: number[];
  clueErr: number[];
  clueDone: number[];
  loopErr: number[];
  completed: boolean;
}

function start(params = "5x5de", seed = "t") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "slant", params, desc, aux);
}

describe("slant", () => {
  test("clicks cycle as upstream does", () => {
    expect(cycleMove(0, 1, 2, false)).toBe("\\1,2");
    expect(cycleMove(-1, 1, 2, false)).toBe("/1,2");
    expect(cycleMove(1, 1, 2, false)).toBe("C1,2");
    expect(cycleMove(0, 1, 2, true)).toBe("/1,2");
    expect(cycleMove(1, 1, 2, true)).toBe("\\1,2");
    expect(cycleMove(-1, 1, 2, true)).toBe("C1,2");
  });

  test("moves set cells and bad moves are rejected", () => {
    const s = start();
    expect(s.apply("\\0,0")).toBe(true);
    expect(s.apply("/1,0")).toBe(true);
    const st = s.json<SlantState>();
    expect(st.cells[0]).toBe(-1);
    expect(st.cells[1]).toBe(1);
    expect(s.apply("C0,0")).toBe(true);
    expect(s.json<SlantState>().cells[0]).toBe(0);
    expect(s.apply("\\9,9")).toBe(false);
    expect(s.apply("X0,0")).toBe(false);
  });

  test("a closed diamond is a loop error", () => {
    const s = start();
    expect(s.apply("/1,1;\\2,1;\\1,2;/2,2")).toBe(true);
    const st = s.json<SlantState>();
    for (const i of [6, 7, 11, 12]) expect(st.loopErr[i]).toBe(1);
    expect(st.loopErr[0]).toBe(0);
  });

  test("a clue with too many lines is an error", () => {
    const s = start();
    const st = s.json<SlantState>();
    const W = st.w + 1;
    // An inner clue below 4: point every square around it at it.
    const v = st.clues.findIndex((c, i) => c >= 0 && c < 4 && i % W > 0 && i % W < st.w && i >= W && i < W * st.h);
    expect(v).toBeGreaterThanOrEqual(0);
    const x = v % W, y = Math.floor(v / W);
    expect(s.apply(`\\${x - 1},${y - 1};/${x},${y - 1};/${x - 1},${y};\\${x},${y}`)).toBe(true);
    expect(s.json<SlantState>().clueErr[v]).toBe(1);
  });

  test.each(core.presets().map((p) => p.params))("solves %s", (params) => {
    const s = start(params, "solve");
    const r = core.solve(s.state, s.state, s.saved.aux);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<SlantState>();
    expect(st.completed).toBe(true);
    expect(st.clues.every((c, i) => c < 0 || st.clueDone[i] === 1)).toBe(true);
  });
});
