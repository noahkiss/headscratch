// Pegs: upstream has no solver. The exporter lists each peg's legal jumps,
// which the board uses for its targets and the tests check against upstream.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("pegs");

interface P { w: number; h: number; completed: boolean; grid: number[]; jumps: number[][]; pegs: number; stuck: boolean }

const mv = (w: number, a: number, b: number) => `${a % w},${Math.floor(a / w)}-${b % w},${Math.floor(b / w)}`;

describe("pegs", () => {
  test("has no solver", () => {
    expect(core.canSolve).toBe(false);
  });

  test("the cross opens with four jumps into the centre", () => {
    const params = "7x7cross";
    const { desc } = core.newDesc(params, "x");
    const s = Session.start(core, "pegs", params, desc, null);
    const st = s.json<P>();
    expect(st.pegs).toBe(32);
    expect(st.grid[24]).toBe(0);
    const movers = st.jumps.flatMap((t, i) => (t.length ? [i] : []));
    expect(movers.sort((a, b) => a - b)).toEqual([10, 22, 26, 38]);
    expect(s.apply("3,3-3,1")).toBe(false); // from a hole
    expect(s.apply("3,1-3,2")).toBe(false); // too short
    expect(s.apply(mv(7, 10, 24))).toBe(true);
    const after = s.json<P>();
    expect(after.grid[10]).toBe(0);
    expect(after.grid[17]).toBe(0);
    expect(after.grid[24]).toBe(1);
    expect(after.pegs).toBe(31);
  });

  test("every listed jump is accepted, and only those", () => {
    const params = "7x7random";
    const { desc } = core.newDesc(params, "r");
    const s = Session.start(core, "pegs", params, desc, null);
    const st = s.json<P>();
    for (let i = 0; i < 49; i++) {
      for (const d of [-14, -2, 2, 14]) {
        const t = i + d;
        if (t < 0 || t >= 49 || (Math.abs(d) === 2 && Math.floor(t / 7) !== Math.floor(i / 7))) continue;
        const next = s.state.move(mv(7, i, t));
        expect(!!next).toBe(st.jumps[i].includes(t));
        next?.free();
      }
    }
  });

  test("one peg left wins", () => {
    // A hand-made board: two pegs and a hole in a row.
    const s = Session.start(core, "pegs", "3x1random", "PPH", null);
    expect(s.json<P>().jumps[0]).toEqual([2]);
    expect(s.apply("0,0-2,0")).toBe(true);
    expect(s.json<P>().completed).toBe(true);
    expect(s.status()).toBe(1);
  });

  test("a stranded board is stuck but not lost", () => {
    const s = Session.start(core, "pegs", "5x1random", "PHHHP", null);
    expect(s.json<P>().stuck).toBe(true);
    expect(s.status()).toBe(0);
  });
});
