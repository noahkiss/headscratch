// Loopy through the core: edge moves, drags, errors, clue states, solving,
// and grids other than squares.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { clickMove, dragMove, edgeIndex, NO, UNKNOWN, YES } from "../src/games/loopy/edges";
import type { GridJson } from "../src/games/shared/grid";
import { nodeCore } from "./helpers";

const core = await nodeCore("loopy");

interface LoopyState {
  lines: number[];
  errors: number[];
  clues: number[];
  clueState: number[];
  incentres: number[];
  solved: boolean;
  grid: GridJson;
}

function start(params: string, seed = "t") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "loopy", params, desc, aux);
}

describe("loopy", () => {
  test("a click cycles an edge as upstream does", () => {
    const s = start("7x7t0de");
    const st = s.json<LoopyState>();
    expect(st.lines.every((v) => v === UNKNOWN)).toBe(true);
    expect(st.incentres).toHaveLength(st.clues.length * 2);
    expect(clickMove(st.lines, 3, false)).toBe("3y");
    expect(s.apply("3y")).toBe(true);
    const a = s.json<LoopyState>();
    expect(a.lines[3]).toBe(YES);
    expect(clickMove(a.lines, 3, false)).toBe("3u");
    expect(clickMove(a.lines, 3, true)).toBe("3u");
    expect(clickMove(a.lines, 4, true)).toBe("4n");
    expect(s.apply("4n")).toBe(true);
    expect(s.json<LoopyState>().lines[4]).toBe(NO);
  });

  test("rejects a bad edge or letter", () => {
    const s = start("7x7t0de");
    const n = s.json<LoopyState>().lines.length;
    expect(s.apply(`${n}y`)).toBe(false);
    expect(s.apply("3q")).toBe(false);
  });

  test("a drag along dots makes one move", () => {
    const s = start("7x7t0de");
    const st = s.json<LoopyState>();
    const ei = edgeIndex(st.grid);
    // Walk three dots along the top row.
    const d0 = ei.nearestDot(st.grid.bounds[0], st.grid.bounds[1], 1);
    const e1 = ei.dotEdges[d0][0];
    const [a, b] = st.grid.edges[e1];
    const d1 = a === d0 ? b : a;
    const path = [e1, ...ei.dotEdges[d1].filter((e) => e !== e1).slice(0, 1)];
    const m = dragMove(st.lines, path, false);
    expect(m).toBe(`${path[0]}y${path[1]}y`);
    expect(s.apply(m)).toBe(true);
    const after = s.json<LoopyState>();
    expect(after.lines[path[0]]).toBe(YES);
    expect(after.lines[path[1]]).toBe(YES);
    // Starting on a drawn line clears the run.
    expect(dragMove(after.lines, path, false)).toBe(`${path[0]}u${path[1]}u`);
    // A secondary drag crosses out only open lines.
    expect(dragMove(after.lines, path, true)).toBe("");
  });

  test("a clue with too many lines is an error", () => {
    const s = start("7x7t0de");
    const st = s.json<LoopyState>();
    const g = st.grid;
    // Find a face with clue 0 or 1 and draw all its edges.
    const f = st.clues.findIndex((c) => c >= 0 && c < g.faces[0].length);
    const edges = g.edges.flatMap(([, , f1, f2], i) => (f1 === f || f2 === f ? [i] : []));
    expect(s.apply(edges.map((e) => `${e}y`).join(""))).toBe(true);
    const after = s.json<LoopyState>();
    expect(after.clueState[f]).toBe(1);
  });

  test.each(["7x7t0de", "10x10t11dh", "10x10t16dh", "5x3t13dh"])("solves %s to +1", (params) => {
    const s = start(params, "solve");
    const r = core.solve(s.state, s.state, s.saved.aux);
    expect("move" in r).toBe(true);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<LoopyState>();
    expect(st.solved).toBe(true);
    expect(st.errors.every((e) => e === 0)).toBe(true);
    expect(st.clueState.filter((_, i) => st.clues[i] >= 0).every((c) => c === 2)).toBe(true);
  });

  test.each(["7x7t0de", "10x10t11dh", "10x10t16dh", "5x3t13dh", "12x10t1dh"])("arrow keys reach every edge on %s", (params) => {
    const st = start(params).json<LoopyState>();
    const ei = edgeIndex(st.grid);
    const seen = new Set([0]);
    const queue = [0];
    while (queue.length) {
      const e = queue.shift()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = ei.step(e, dx, dy);
        if (n >= 0 && !seen.has(n)) { seen.add(n); queue.push(n); }
      }
    }
    expect(seen.size).toBe(st.grid.edges.length);
  });

  test("hit testing and keyboard steps find edges", () => {
    const st = start("7x7t0de").json<LoopyState>();
    const ei = edgeIndex(st.grid);
    const m = ei.mid[10];
    expect(ei.nearestEdge(m.x, m.y + 1, 5)).toBe(10);
    const right = ei.step(10, 1, 0);
    expect(right).toBeGreaterThanOrEqual(0);
    expect(ei.mid[right].x).toBeGreaterThan(m.x);
    // From an inner horizontal edge, one press down reaches a vertical edge.
    const d = st.grid.dots;
    const flat = st.grid.edges.findIndex(([a, b, f1, f2]) => d[2 * a + 1] === d[2 * b + 1] && f1 >= 0 && f2 >= 0);
    const [a, b] = st.grid.edges[ei.step(flat, 0, 1)];
    expect(d[2 * a]).toBe(d[2 * b]);
  });
});
