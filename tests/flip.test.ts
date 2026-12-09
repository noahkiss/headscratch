// Flip: upstream's Solve flips nothing. It marks the squares to tap, so the
// status stays 0 until the player taps each marked square.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("flip");

interface F { w: number; h: number; moves: number; completed: boolean; cheated: boolean; lit: number[]; hint: number[]; affects: number[][] }

function start(params: string, seed = "fp") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "flip", params, desc, aux);
}

describe("flip", () => {
  test("a flip toggles exactly the squares in its map", () => {
    const s = start("5x5c");
    const st = s.json<F>();
    // Crosses: the centre flips itself and its four neighbours.
    expect(st.affects[12].sort((a, b) => a - b)).toEqual([7, 11, 12, 13, 17]);
    expect(s.apply("M2,2")).toBe(true);
    const after = s.json<F>();
    for (let i = 0; i < 25; i++) expect(after.lit[i]).toBe(st.affects[12].includes(i) ? 1 - st.lit[i] : st.lit[i]);
    expect(after.moves).toBe(1);
    expect(s.apply("M5,5")).toBe(false);
    expect(s.apply("M-1,0")).toBe(false);
  });

  test.each(["3x3c", "4x4c", "5x5r"])("Solve marks squares; tapping them wins (%s)", (params) => {
    const s = start(params);
    const r = core.solve(s.state, s.state, s.saved.aux) as { move: string };
    expect(r.move).toMatch(/^S[01]+$/);
    expect(s.apply(r.move)).toBe(true);
    let st = s.json<F>();
    expect(s.status()).toBe(0);
    expect(st.cheated).toBe(true);
    const marked = st.hint.flatMap((v, i) => (v ? [i] : []));
    expect(marked.length).toBeGreaterThan(0);
    for (const i of marked) expect(s.apply(`M${i % st.w},${Math.floor(i / st.w)}`)).toBe(true);
    st = s.json<F>();
    expect(st.completed).toBe(true);
    expect(st.lit.every(Boolean)).toBe(true);
    expect(st.hint.every((v) => !v)).toBe(true);
    expect(s.status()).toBe(1);
  });

  test("a stray tap adds a mark to undo it", () => {
    const s = start("4x4c");
    s.apply((core.solve(s.state, s.state, s.saved.aux) as { move: string }).move);
    const before = s.json<F>().hint;
    const i = before.findIndex((v) => !v);
    s.apply(`M${i % 4},${Math.floor(i / 4)}`);
    expect(s.json<F>().hint[i]).toBe(1);
  });
});
