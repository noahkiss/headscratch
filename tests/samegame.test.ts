// Same Game: upstream has no solver, and its move names the cells to remove.
// The exporter's groups tell the board which cells make one move.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("samegame");

interface SG {
  w: number; h: number; score: number; complete: boolean; impossible: boolean;
  tiles: number[]; group: number[]; groups: { size: number; points: number }[];
}

function start(params = "5x5c3s2", seed = "sg") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "samegame", params, desc, aux);
}

const cellsOf = (st: SG, g: number) => st.group.flatMap((v, i) => (v === g ? [i] : []));

describe("samegame", () => {
  test("has no solver", () => {
    expect(core.canSolve).toBe(false);
  });

  test("groups match the tiles", () => {
    const st = start().json<SG>();
    expect(st.tiles.every((c) => c >= 1 && c <= 3)).toBe(true);
    for (const [g, { size }] of st.groups.entries()) {
      const cells = cellsOf(st, g);
      expect(cells.length).toBe(size);
      expect(new Set(cells.map((i) => st.tiles[i])).size).toBe(1);
    }
  });

  test("removing a group scores and drops the tiles", () => {
    const s = start();
    const st = s.json<SG>();
    const g = st.groups.findIndex((x) => x.size >= 2);
    const cells = cellsOf(st, g);
    expect(s.apply(`M${cells.join(",")}`)).toBe(true);
    const after = s.json<SG>();
    expect(after.score).toBe(st.groups[g].points);
    expect(after.tiles.filter((c) => c).length).toBe(25 - cells.length);
    // Gravity: no empty cell sits under a tile.
    for (let i = 0; i < 20; i++) if (after.tiles[i]) expect(after.tiles[i + 5]).not.toBe(0);
    expect(s.apply("M99")).toBe(false);
    expect(s.apply("X1")).toBe(false);
  });

  test("greedy play ends cleared (+1) or stuck (0)", () => {
    for (const params of ["5x5c3s2", "10x5c3s2"]) {
      const s = start(params, "greedy");
      for (let n = 0; n < 200; n++) {
        const st = s.json<SG>();
        if (st.complete || st.impossible) break;
        let best = -1;
        st.groups.forEach((x, g) => { if (x.size > 1 && (best < 0 || x.size > st.groups[best].size)) best = g; });
        expect(s.apply(`M${cellsOf(st, best).join(",")}`)).toBe(true);
      }
      const st = s.json<SG>();
      expect(st.complete || st.impossible).toBe(true);
      expect(s.status()).toBe(st.complete ? 1 : 0);
      if (st.impossible) expect(st.groups.every((g) => g.size === 1)).toBe(true);
    }
  });
});
