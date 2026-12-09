// Pearl through the core: edge clicks, drag paths as upstream builds them,
// marks blocking lines, errors, hints and solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { D, L, R, edgeMove, extendPath, pathMove } from "../src/games/pearl/drag";
import { nodeCore } from "./helpers";

const core = await nodeCore("pearl");

interface PearlState {
  w: number;
  h: number;
  clues: number[];
  lines: number[];
  marks: number[];
  errors: number[];
  completed: boolean;
}

function start(params = "6x6de", seed = "t") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "pearl", params, desc, aux);
}

describe("pearl", () => {
  test("an edge click lays both halves; a mark blocks a line", () => {
    const s = start();
    const g = s.json<PearlState>();
    const m = edgeMove(g, 0, 0, R, true)!;
    expect(m).toBe("F1,0,0;F4,1,0");
    expect(s.apply(m)).toBe(true);
    const a = s.json<PearlState>();
    expect(a.lines[0] & R).toBe(R);
    expect(a.lines[1] & L).toBe(L);
    // A mark where a line is: refused by the board and by upstream.
    expect(edgeMove(a, 0, 0, R, false)).toBeNull();
    expect(s.apply("M1,0,0;M4,1,0")).toBe(false);
    expect(s.apply(edgeMove(a, 0, 0, D, false)!)).toBe(true);
    const b = s.json<PearlState>();
    expect(b.marks[0] & D).toBe(D);
    expect(edgeMove(b, 0, 0, D, true)).toBeNull();
  });

  test("rejects half an edge and moves off the grid", () => {
    const s = start();
    expect(s.apply("F1,0,0")).toBe(false);
    expect(s.apply("F4,0,0;F1,-1,0")).toBe(false);
  });

  test("a drag path follows rook moves, backs up, and stops at marks", () => {
    const s = start();
    let g = s.json<PearlState>();
    let path = [0];
    path = extendPath(g, path, 3, 0); // a straight run of three steps
    expect(path).toEqual([0, 1, 2, 3]);
    path = extendPath(g, path, 3, 2);
    expect(path).toEqual([0, 1, 2, 3, 9, 15]);
    expect(extendPath(g, path, 5, 5)).toBe(path); // diagonal: ignored
    path = extendPath(g, path, 2, 0); // back onto the path: cut it there
    expect(path).toEqual([0, 1, 2]);
    const m = pathMove(g, path);
    expect(m).toBe("F1,0,0;F4,1,0;F1,1,0;F4,2,0");
    expect(s.apply(m)).toBe(true);
    g = s.json<PearlState>();
    // Dragging back over drawn lines clears them.
    expect(pathMove(g, [2, 1])).toBe("F4,2,0;F1,1,0");
    // A mark stops the path.
    expect(s.apply("M8,0,1;M2,0,2")).toBe(true);
    g = s.json<PearlState>();
    expect(extendPath(g, [0], 0, 4)).toEqual([0, 6]);
  });

  test("a drag can close a loop back on its start", () => {
    const g = start().json<PearlState>();
    let path = [0];
    for (const [x, y] of [[1, 0], [1, 1], [0, 1], [0, 0]]) path = extendPath(g, path, x, y);
    expect(path).toEqual([0, 1, 7, 6, 0]);
    expect(pathMove(g, path).split(";")).toHaveLength(8);
  });

  test("H fills in what the solver can", () => {
    const s = start();
    expect(s.apply("H")).toBe(true);
    expect(s.json<PearlState>().lines.some((l) => l)).toBe(true);
  });

  test.each(core.presets().map((p) => p.params))("solves %s", (params) => {
    const s = start(params, "solve");
    const first = core.newGame(params, s.saved.desc)!;
    s.apply("F1,0,0;F4,1,0");
    const r = core.solve(first, s.state, s.saved.aux);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<PearlState>();
    expect(st.completed).toBe(true);
    expect(st.errors.every((e) => e === 0)).toBe(true);
  });
});
