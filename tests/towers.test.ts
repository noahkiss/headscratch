// Towers through the WebAssembly core: heights, pencil marks, clue
// error marks, ticking off clues and solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("towers");

interface TowersState {
  w: number; grid: number[]; immutable: number[]; pencil: number[];
  clues: number[]; done: number[]; errors: number[]; clueErrors: number[];
}

function start(params: string, seed = "towers") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "towers", params, desc, aux);
}
/** Clue index to the (x, y) the D move takes. */
function cluePos(i: number, w: number): [number, number] {
  return i < w ? [i, -1] : i < 2 * w ? [i - w, w] : i < 3 * w ? [-1, i - 2 * w] : [w, i - 3 * w];
}

describe("towers", () => {
  test("exports clues around the grid", () => {
    const st = start("5de").json<TowersState>();
    expect(st.clues).toHaveLength(20);
    expect(st.clues.some((c) => c > 0)).toBe(true);
    expect(st.done.every((d) => d === 0)).toBe(true);
  });

  test("sets heights and pencil marks, and marks repeats", () => {
    const s = start("5de");
    const st = s.json<TowersState>();
    // Two empty cells in one row.
    const y = [...Array(5).keys()].find((y) => st.immutable.slice(y * 5, y * 5 + 5).filter((v) => !v).length >= 2)!;
    const [a, b] = [...Array(5).keys()].filter((x) => !st.immutable[y * 5 + x]);
    expect(s.apply(`P${a},${y},2`)).toBe(true);
    expect(s.json<TowersState>().pencil[y * 5 + a]).toBe(1 << 2);
    expect(s.apply(`R${a},${y},3`)).toBe(true);
    expect(s.apply(`R${b},${y},3`)).toBe(true);
    const e = s.json<TowersState>().errors;
    expect(e[y * 5 + a]).toBe(1);
    expect(e[y * 5 + b]).toBe(1);
  });

  test("ticks a clue off and on", () => {
    const s = start("5de");
    const i = s.json<TowersState>().clues.findIndex((c) => c > 0);
    const [x, y] = cluePos(i, 5);
    expect(s.apply(`D${x},${y}`)).toBe(true);
    expect(s.json<TowersState>().done[i]).toBe(1);
    expect(s.apply(`D${x},${y}`)).toBe(true);
    expect(s.json<TowersState>().done[i]).toBe(0);
  });

  test("rejects bad moves", () => {
    const s = start("5de");
    expect(s.apply("R0,0,6")).toBe(false);
    expect(s.apply("D2,2")).toBe(false); // not a clue
  });

  test("a hard puzzle can start with given towers, which cannot change", () => {
    const s = start("6du");
    const st = s.json<TowersState>();
    const given = st.immutable.indexOf(1);
    expect(given).toBeGreaterThanOrEqual(0);
    st.immutable.forEach((v, i) => { if (v) expect(st.grid[i]).toBeGreaterThan(0); });
    expect(s.apply(`R${given % 6},${Math.floor(given / 6)},1`)).toBe(false);
    expect(s.apply(`P${given % 6},${Math.floor(given / 6)},1`)).toBe(false);
  });

  test("solves to a finished status", () => {
    const s = start("6dh");
    const r = core.solve(s.state, s.state, s.saved.aux);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<TowersState>();
    expect(st.errors.every((e) => e === 0) && st.clueErrors.every((e) => e === 0)).toBe(true);
  });
});
