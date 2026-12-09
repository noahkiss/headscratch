// Keen through the WebAssembly core: digits, pencil marks, cage clues,
// error marks and solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("keen");

interface KeenState {
  w: number; grid: number[]; pencil: number[]; cage: number[]; clue: string[]; errors: number[]; multOnly: boolean;
}

function start(params: string, seed = "keen") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "keen", params, desc, aux);
}

describe("keen", () => {
  test("exports one clue per cage, on the cage's first cell", () => {
    const st = start("5de").json<KeenState>();
    expect(st.w).toBe(5);
    const cages = new Set(st.cage);
    for (const c of cages) {
      expect(st.clue[c]).toMatch(/^\d+[+−×÷]?$/);
      expect(Math.min(...st.cage.map((v, i) => (v === c ? i : Infinity)))).toBe(c);
    }
    expect(st.clue.filter((c) => c).length).toBe(cages.size);
  });

  test("multiplication-only clues have no operator", () => {
    const st = start("5dem").json<KeenState>();
    expect(st.multOnly).toBe(true);
    expect(st.clue.filter((c) => c).every((c) => /^\d+$/.test(c))).toBe(true);
  });

  test("sets digits and pencil marks, and marks repeats", () => {
    const s = start("5de");
    expect(s.apply("P0,0,3")).toBe(true);
    expect(s.json<KeenState>().pencil[0]).toBe(1 << 3);
    expect(s.apply("R0,0,2")).toBe(true);
    expect(s.apply("R1,0,2")).toBe(true);
    const st = s.json<KeenState>();
    expect(st.grid.slice(0, 2)).toEqual([2, 2]);
    expect(st.pencil[0]).toBe(0);
    expect(st.errors[0] & 1).toBe(1);
    expect(st.errors[1] & 1).toBe(1);
  });

  test("rejects bad moves", () => {
    const s = start("4de");
    expect(s.apply("R0,0,5")).toBe(false);
    expect(s.apply("R4,0,1")).toBe(false);
    expect(s.apply("S123")).toBe(false);
  });

  test("M fills every empty cell", () => {
    const s = start("4de");
    s.apply("R0,0,1");
    s.apply("M");
    const st = s.json<KeenState>();
    expect(st.pencil[0]).toBe(0);
    expect(st.pencil[1]).toBe(0b11110);
  });

  test("solves to a finished status", () => {
    const s = start("6dn");
    const r = core.solve(s.state, s.state, s.saved.aux);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    expect(s.json<KeenState>().errors.every((e) => e === 0)).toBe(true);
  });
});
