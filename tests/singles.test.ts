// Singles through the WebAssembly core and the Session: shading, circling,
// clearing, touching-black errors, rejected moves, solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("singles");

interface SinglesState { w: number; h: number; nums: number[]; flags: number[]; completed: boolean }
const BLACK = 1, CIRCLE = 2, ERROR = 4;

const params = "6x6de";
const { desc, aux } = core.newDesc(params, "singles-test");

describe("singles", () => {
  test("exports the numbers", () => {
    const st = Session.start(core, "singles", params, desc, aux).json<SinglesState>();
    expect(st.nums).toHaveLength(36);
    expect(st.nums.every((n) => n >= 1 && n <= 6)).toBe(true);
    expect(st.flags.every((f) => f === 0)).toBe(true);
  });

  test("shade, circle and clear", () => {
    const s = Session.start(core, "singles", params, desc, aux);
    s.apply("B2,2");
    expect(s.json<SinglesState>().flags[14] & BLACK).toBeTruthy();
    s.apply("C2,2");
    expect(s.json<SinglesState>().flags[14] & (BLACK | CIRCLE)).toBe(CIRCLE);
    s.apply("E2,2");
    expect(s.json<SinglesState>().flags[14]).toBe(0);
  });

  test("touching black squares are errors", () => {
    const s = Session.start(core, "singles", params, desc, aux);
    s.apply("B0,0;B1,0");
    const st = s.json<SinglesState>();
    expect(st.flags[0] & ERROR).toBeTruthy();
    expect(st.flags[1] & ERROR).toBeTruthy();
  });

  test("rejects off-board and malformed moves", () => {
    const s = Session.start(core, "singles", params, desc, aux);
    expect(s.apply("B6,0")).toBe(false);
    expect(s.apply("X0,0")).toBe(false);
    expect(s.saved.moves).toEqual([]);
  });

  test("solves to +1", () => {
    const s = Session.start(core, "singles", params, desc, aux);
    const r = core.solve(s.state, s.state, aux) as { move: string };
    expect(s.apply(r.move)).toBe(true);
    expect(s.status()).toBe(1);
    expect(s.json<SinglesState>().flags.every((f) => !(f & ERROR))).toBe(true);
  });
});
