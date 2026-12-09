// Mosaic through the WebAssembly core and the Session: the click cycle in
// both directions, a drag segment, rejected moves, solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("mosaic");

interface MosaicState { w: number; h: number; cells: number[]; clues: number[]; cluesLeft: number; cheated: boolean }

const params = "10x10";
const { desc, aux } = core.newDesc(params, "mosaic-test");
const mark = (s: Session, i: number) => s.json<MosaicState>().cells[i] & 3;

describe("mosaic", () => {
  test("exports cells and shown clues", () => {
    const st = Session.start(core, "mosaic", params, desc, aux).json<MosaicState>();
    expect(st.cells).toHaveLength(100);
    expect(st.clues.some((c) => c >= 0)).toBe(true);
    expect(st.clues.some((c) => c < 0)).toBe(true);
    expect(st.cluesLeft).toBeGreaterThan(0);
  });

  test("t cycles forwards and T backwards", () => {
    const s = Session.start(core, "mosaic", params, desc, aux);
    s.apply("t0,0");
    expect(mark(s, 0)).toBe(1);
    s.apply("t0,0");
    expect(mark(s, 0)).toBe(2);
    s.apply("t0,0");
    expect(mark(s, 0)).toBe(0);
    s.apply("T0,0");
    expect(mark(s, 0)).toBe(2);
  });

  test("a drag segment paints unmarked squares but not the start", () => {
    const s = Session.start(core, "mosaic", params, desc, aux);
    s.apply("t0,0"); // filled
    s.apply("T3,0"); // empty: the drag must not overwrite it
    expect(s.apply("d4,0,0,0,1")).toBe(true);
    expect([0, 1, 2, 3, 4].map((x) => mark(s, x))).toEqual([1, 1, 1, 2, 1]);
  });

  test("rejects malformed and off-board moves", () => {
    const s = Session.start(core, "mosaic", params, desc, aux);
    expect(s.apply("t10,0")).toBe(false);
    expect(s.apply("t0")).toBe(false);
    expect(s.saved.moves).toEqual([]);
  });

  test("solves to +1 with no clues left", () => {
    const s = Session.start(core, "mosaic", params, desc, aux);
    const r = core.solve(s.state, s.state, aux) as { move: string };
    expect(s.apply(r.move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<MosaicState>();
    expect(st.cluesLeft).toBe(0);
    expect(st.cheated).toBe(true);
  });
});
