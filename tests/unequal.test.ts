// Unequal through the WebAssembly core: digits, pencil marks, clue
// flags, the H and M moves, and solving, in both modes.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("unequal");

interface UnequalState {
  order: number; adjacent: boolean; grid: number[]; immutable: number[]; pencil: number[];
  adj: number[]; errDir: number[]; spent: number[]; errors: number[];
}

function start(params: string, seed = "unequal") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "unequal", params, desc, aux);
}

describe("unequal", () => {
  test("exports clues in both modes", () => {
    const gt = start("5dk").json<UnequalState>();
    expect(gt.adjacent).toBe(false);
    expect(gt.adj.some((a) => a)).toBe(true);
    const adj = start("5adk").json<UnequalState>();
    expect(adj.adjacent).toBe(true);
  });

  test("pencil marks follow the cell, not its transpose", () => {
    const s = start("5dk");
    const st = s.json<UnequalState>();
    const i = st.grid.findIndex((v, i) => !v && i % 5 !== Math.floor(i / 5));
    const x = i % 5, y = Math.floor(i / 5);
    expect(s.apply(`P${x},${y},3`)).toBe(true);
    const after = s.json<UnequalState>().pencil;
    expect(after[i]).toBe(1 << 3);
    expect(after.filter((m) => m).length).toBe(1);
  });

  test("marks a broken sign and a repeated digit", () => {
    const s = start("5dk");
    const st = s.json<UnequalState>();
    // A greater-than clue between two empty cells: put the digits the wrong way round.
    const steps = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    let found = false;
    for (let i = 0; i < 25 && !found; i++) {
      for (let d = 0; d < 4 && !found; d++) {
        const x = i % 5, y = Math.floor(i / 5), nx = x + steps[d][0], ny = y + steps[d][1];
        if (!(st.adj[i] & (1 << d)) || st.grid[i] || st.grid[ny * 5 + nx]) continue;
        found = true;
        expect(s.apply(`R${x},${y},1`)).toBe(true);
        expect(s.apply(`R${nx},${ny},2`)).toBe(true);
        expect(s.json<UnequalState>().errDir[i] & (1 << d)).toBe(1 << d);
      }
    }
    expect(found).toBe(true);
    const t = start("5dk");
    const row = t.json<UnequalState>().grid.slice(0, 5);
    const [a, b] = [...row.keys()].filter((x) => !row[x]);
    t.apply(`R${a},0,3`);
    t.apply(`R${b},0,3`);
    expect(t.json<UnequalState>().errors[a]).toBe(1);
  });

  test("greys out a clue with F", () => {
    const s = start("5dk");
    const st = s.json<UnequalState>();
    const i = st.adj.findIndex((a) => a);
    const bit = st.adj[i] & -st.adj[i]; // lowest direction bit: up=1 ... left=8
    expect(s.apply(`F${i % 5},${Math.floor(i / 5)},${bit * 1024}`)).toBe(true);
    expect(s.json<UnequalState>().spent[i]).toBe(bit);
  });

  test("rejects bad moves", () => {
    const s = start("4de");
    expect(s.apply("R0,0,5")).toBe(false);
    expect(s.apply("F0,0,2")).toBe(false); // not a spent flag
    expect(s.apply("Q")).toBe(false);
  });

  test("H can fill an easy grid; re-entering a digit completes it", () => {
    const s = start("4de", "hint");
    expect(s.apply("H")).toBe(true);
    const st = s.json<UnequalState>();
    expect(st.grid.every((v) => v)).toBe(true);
    expect(s.status()).toBe(0);
    const i = st.immutable.indexOf(0);
    expect(s.apply(`R${i % 4},${Math.floor(i / 4)},${st.grid[i]}`)).toBe(true);
    expect(s.status()).toBe(1);
  });

  test("solves to a finished status", () => {
    const s = start("6adk");
    const r = core.solve(s.state, s.state, s.saved.aux);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
  });
});
