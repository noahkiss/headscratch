// Flood: upstream's Solve does not change the grid. It stores a solution
// path, so the status stays 0 until the player follows it to the end.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("flood");

interface F {
  w: number; h: number; nColours: number; moves: number; moveLimit: number; complete: boolean; cheated: boolean;
  grid: number[]; region: number[]; solnNext: number; solnLeft?: number; solnCells?: number[];
}

function start(params = "12x12c6m5", seed = "fl") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "flood", params, desc, aux);
}

describe("flood", () => {
  test("a move paints the flood and grows it", () => {
    const s = start();
    const st = s.json<F>();
    expect(st.region[0]).toBe(1);
    expect(st.solnNext).toBe(-1);
    const c = st.grid.find((v, i) => !st.region[i] && v !== st.grid[0])!;
    expect(s.apply(`M${st.grid[0]}`)).toBe(false); // same colour
    expect(s.apply(`M${st.nColours}`)).toBe(false);
    expect(s.apply(`M${c}`)).toBe(true);
    const after = s.json<F>();
    expect(after.moves).toBe(1);
    expect(after.grid[0]).toBe(c);
    expect(after.region.filter(Boolean).length).toBeGreaterThan(st.region.filter(Boolean).length);
    for (let i = 0; i < after.grid.length; i++) if (after.region[i]) expect(after.grid[i]).toBe(c);
  });

  test("Solve marks a path; following it wins", () => {
    const s = start();
    const r = core.solve(s.state, s.state, s.saved.aux) as { move: string };
    expect(r.move).toMatch(/^S\d+(,\d+)*$/);
    expect(s.apply(r.move)).toBe(true);
    let st = s.json<F>();
    expect(s.status()).toBe(0);
    expect(st.cheated).toBe(true);
    expect(st.moves).toBe(0);
    expect(st.solnNext).toBeGreaterThanOrEqual(0);
    expect(st.solnCells!.some(Boolean)).toBe(true);
    const steps = st.solnLeft!;
    for (let n = 0; n < steps; n++) {
      expect(s.apply(`M${s.json<F>().solnNext}`)).toBe(true);
    }
    st = s.json<F>();
    expect(st.complete).toBe(true);
    expect(st.solnNext).toBe(-1);
    expect(s.status()).toBe(1);
  });

  test("straying from the path drops it", () => {
    const s = start();
    const r = core.solve(s.state, s.state, s.saved.aux) as { move: string };
    s.apply(r.move);
    const st = s.json<F>();
    const other = [...Array(st.nColours).keys()].find((c) => c !== st.solnNext && c !== st.grid[0])!;
    expect(s.apply(`M${other}`)).toBe(true);
    expect(s.json<F>().solnNext).toBe(-1);
  });

  test("running out of moves loses", () => {
    const s = start("12x12c6m0", "lose");
    // Cycle colours blindly: this wastes moves and hits the limit.
    while (s.status() === 0) expect(s.apply(`M${(s.json<F>().grid[0] + 1) % 6}`)).toBe(true);
    const st = s.json<F>();
    expect(s.status()).toBe(-1);
    expect(st.moves).toBe(st.moveLimit);
    expect(st.complete).toBe(false);
  });
});
