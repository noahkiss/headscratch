// Solo through the WebAssembly core: digits, pencil marks, error marks,
// Killer cages, jigsaw blocks and solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("solo");

interface SoloState {
  cr: number; grid: number[]; immutable: number[]; pencil: number[];
  block: number[]; cage?: number[]; cageSum?: number[]; errors: number[]; completed: boolean;
}

function start(params: string, seed = "solo") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "solo", params, desc, aux);
}
const empty = (st: SoloState) => st.grid.findIndex((v, i) => !v && !st.immutable[i]);

describe("solo", () => {
  test("sets and clears a digit, and toggles pencil marks", () => {
    const s = start("3x3db");
    const st = s.json<SoloState>();
    expect(st.cr).toBe(9);
    const i = empty(st), x = i % 9, y = Math.floor(i / 9);
    expect(s.apply(`P${x},${y},4`)).toBe(true);
    expect(s.apply(`P${x},${y},7`)).toBe(true);
    expect(s.json<SoloState>().pencil[i]).toBe((1 << 4) | (1 << 7));
    expect(s.apply(`R${x},${y},5`)).toBe(true);
    expect(s.json<SoloState>().grid[i]).toBe(5);
    expect(s.json<SoloState>().pencil[i]).toBe(0); // a digit clears the marks
    expect(s.apply(`R${x},${y},0`)).toBe(true);
    expect(s.json<SoloState>().grid[i]).toBe(0);
  });

  test("rejects bad moves", () => {
    const s = start("3x3db");
    expect(s.apply("R0,0,10")).toBe(false);
    expect(s.apply("R9,0,1")).toBe(false);
    expect(s.apply("X")).toBe(false);
  });

  test("marks a repeated digit as an error", () => {
    const s = start("3x3db");
    const st = s.json<SoloState>();
    // Find a clue, and put the same digit in an empty cell of its row.
    const cells = (y: number) => st.grid.slice(y * 9, y * 9 + 9);
    const row = [...Array(9).keys()].find((y) => cells(y).some((v) => v) && cells(y).some((v) => !v))!;
    const clueX = st.grid.slice(row * 9, row * 9 + 9).findIndex((v) => v);
    const emptyX = st.grid.slice(row * 9, row * 9 + 9).findIndex((v) => !v);
    expect(s.apply(`R${emptyX},${row},${st.grid[row * 9 + clueX]}`)).toBe(true);
    const e = s.json<SoloState>().errors;
    expect(e[row * 9 + emptyX] & 1).toBe(1);
    expect(e[row * 9 + clueX] & 1).toBe(1);
  });

  test("M fills every empty cell with every mark", () => {
    const s = start("2x2");
    expect(s.apply("M")).toBe(true);
    const st = s.json<SoloState>();
    st.grid.forEach((v, i) => expect(st.pencil[i]).toBe(v ? 0 : 0b11110));
  });

  test("Killer exports cages and sums", () => {
    const st = start("3x3ka").json<SoloState>();
    expect(st.cage).toHaveLength(81);
    const sums = st.cageSum!.filter((v) => v > 0);
    expect(sums.length).toBe(new Set(st.cage).size); // one sum per cage
    expect(sums.reduce((a, b) => a + b, 0)).toBe(45 * 9);
  });

  test("jigsaw blocks have nine cells each", () => {
    const st = start("9jdb").json<SoloState>();
    const sizes = new Map<number, number>();
    for (const b of st.block) sizes.set(b, (sizes.get(b) ?? 0) + 1);
    expect([...sizes.values()]).toEqual(Array(9).fill(9));
    expect(st.cage).toBeUndefined();
  });

  test("solves to a finished status", () => {
    const s = start("3x3db");
    const r = core.solve(s.state, s.state, s.saved.aux);
    expect("move" in r).toBe(true);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    expect(s.json<SoloState>().errors.every((e) => e === 0)).toBe(true);
  });
});
