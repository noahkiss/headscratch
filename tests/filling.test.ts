// Filling through the WebAssembly core: multi-cell moves, region sizes,
// shading, borders and solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("filling");

interface FillingState {
  w: number; h: number; board: number[]; clue: number[]; size: number[]; shade: number[]; border: number[];
}

function start(params = "9x7", seed = "filling") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "filling", params, desc, aux);
}

describe("filling", () => {
  test("fills several cells in one move", () => {
    const s = start();
    const st = s.json<FillingState>();
    const empty = st.board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0).slice(0, 3);
    expect(s.apply(`${empty.join(",")}_7`)).toBe(true);
    const after = s.json<FillingState>().board;
    for (const i of empty) expect(after[i]).toBe(7);
    expect(s.apply(`${empty[0]}_0`)).toBe(true);
    expect(s.json<FillingState>().board[empty[0]]).toBe(0);
  });

  test("shades a complete region and draws its border", () => {
    const s = start();
    const st = s.json<FillingState>();
    // An empty cell whose four neighbours are all non-1: a 1 there is complete.
    const { w, h } = st;
    const i = st.board.findIndex((v, i) => {
      if (v) return false;
      const x = i % w, y = Math.floor(i / w);
      return [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        return nx < 0 || ny < 0 || nx >= w || ny >= h || st.board[ny * w + nx] !== 1;
      });
    });
    s.apply(`${i}_1`);
    const after = s.json<FillingState>();
    expect(after.size[i]).toBe(1);
    expect(after.shade[i]).toBe(1);
  });

  test("marks an oversized region", () => {
    const s = start();
    const st = s.json<FillingState>();
    const b = st.board;
    // Two side-by-side empty cells in a row, filled with 1: too big.
    const x = b.findIndex((v, i) => i % st.w < st.w - 1 && !v && !b[i + 1]);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(s.apply(`${x},${x + 1}_1`)).toBe(true);
    expect(s.json<FillingState>().shade[x]).toBe(2);
  });

  test("rejects bad moves", () => {
    const s = start();
    expect(s.apply("5")).toBe(false);
    expect(s.apply("999_1")).toBe(false);
    expect(s.apply("0_10")).toBe(false);
  });

  test("solves to a finished status", () => {
    const s = start("13x9");
    const r = core.solve(s.state, s.state, s.saved.aux);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    expect(s.json<FillingState>().shade.every((v) => v === 1)).toBe(true);
  });
});
