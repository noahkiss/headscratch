// Tracks through the core: edge and square clicks, drag paths, upstream's
// straight cross drag, legality flags, errors and solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { D, L, R, S_CLUE, S_NOTRACK, S_TRACK, clickMove, extendPath, pathMoves, squareLineMove, type TracksGrid } from "../src/games/tracks/drag";
import { nodeCore } from "./helpers";

const core = await nodeCore("tracks");

interface TracksState extends TracksGrid {
  completed: boolean;
  rowA: number;
  colB: number;
  clues: number[];
  clueErr: number[];
  order: number[];
}

function start(params = "8x8de", seed = "t") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "tracks", params, desc, aux);
}

/** A row with no clue squares in it, and its index. */
function freeRow(g: TracksState) {
  for (let y = 0; y < g.h; y++) {
    let ok = true;
    for (let x = 0; x < g.w; x++) if (g.square[y * g.w + x] & S_CLUE || g.track[y * g.w + x]) ok = false;
    if (ok) return y;
  }
  throw new Error("no free row");
}

describe("tracks", () => {
  test("the start state has the A and B ends", () => {
    const g = start().json<TracksState>();
    expect(g.square[g.rowA * g.w] & S_CLUE).toBe(S_CLUE);
    expect(g.track[g.rowA * g.w] & L).toBe(L);
    expect(g.track[(g.h - 1) * g.w + g.colB] & D).toBe(D);
    expect(g.clues).toHaveLength(g.w + g.h);
  });

  test("clicks flip edges and squares; clue squares refuse", () => {
    const s = start();
    const g = s.json<TracksState>();
    const y = freeRow(g);
    expect(clickMove(g, 0, y, R, false)).toBe(`TR0,${y}`);
    expect(s.apply(`TR0,${y}`)).toBe(true);
    const a = s.json<TracksState>();
    expect(a.track[y * a.w] & R).toBe(R);
    expect(a.track[y * a.w + 1] & L).toBe(L);
    expect(clickMove(a, 0, y, R, false)).toBe(`tR0,${y}`);
    // A cross on a laid edge is not allowed.
    expect(clickMove(a, 0, y, R, true)).toBeNull();
    expect(s.apply(`NR0,${y}`)).toBe(false);
    // Squares: a track mark, then a cross elsewhere.
    expect(s.apply(clickMove(a, 3, y, 0, false)!)).toBe(true);
    expect(s.json<TracksState>().square[y * a.w + 3] & S_TRACK).toBe(S_TRACK);
    expect(s.apply(clickMove(a, 5, y, 0, true)!)).toBe(true);
    expect(s.json<TracksState>().square[y * a.w + 5] & S_NOTRACK).toBe(S_NOTRACK);
    const clue = a.square.findIndex((f) => f & S_CLUE);
    expect(clickMove(a, clue % a.w, Math.floor(clue / a.w), 0, false)).toBeNull();
  });

  test("a drag lays track along its path and lifts it from laid track", () => {
    const s = start();
    let g = s.json<TracksState>();
    const y = freeRow(g);
    const path = extendPath(g, [y * g.w], 3, y);
    expect(path).toHaveLength(4);
    const ms = pathMoves(g, path);
    expect(ms).toEqual([`TR0,${y}`, `TR1,${y}`, `TR2,${y}`]);
    expect(s.apply(ms.join(";"))).toBe(true);
    g = s.json<TracksState>();
    expect(g.track[y * g.w + 1]).toBe(L | R);
    // A third track into a square that has two is refused.
    expect(s.apply(`TD1,${y}`)).toBe(false);
    expect(pathMoves(g, [y * g.w + 2, y * g.w + 1])).toEqual([`tL2,${y}`]);
  });

  test("a drag that leaves a fixed piece along its rail lays track", () => {
    const s = start();
    const g = s.json<TracksState>();
    const w = g.w;
    // A clue square whose rail leads to a free square, and a way on from there.
    for (let c = 0; c < w * g.h; c++) {
      if (!(g.square[c] & S_CLUE)) continue;
      for (const d of [R, L, D, 2]) {
        const nx = (c % w) + (d === R ? 1 : d === L ? -1 : 0), ny = Math.floor(c / w) + (d === D ? 1 : d === 2 ? -1 : 0);
        if (!(g.track[c] & d) || nx < 0 || ny < 0 || nx >= w || ny >= g.h) continue;
        const n = ny * w + nx;
        if (g.square[n] & S_CLUE) continue;
        for (const [d2, dx, dy] of [[R, 1, 0], [L, -1, 0], [D, 0, 1], [2, 0, -1]]) {
          const n2x = nx + dx, n2y = ny + dy;
          if (n2y * w + n2x === c || !(g.canEdge[n] & d2) || n2x < 0 || n2y < 0 || n2x >= w || n2y >= g.h) continue;
          const ms = pathMoves(g, [c, n, n2y * w + n2x]);
          expect(ms).toHaveLength(1);
          expect(ms[0]).toMatch(/^T/);
          expect(s.apply(ms[0])).toBe(true);
          return;
        }
      }
    }
    throw new Error("no clue square with a free neighbour");
  });

  test("a right-drag crosses out a row of squares, as upstream", () => {
    const s = start();
    const g = s.json<TracksState>();
    const y = freeRow(g);
    const m = squareLineMove(g, y * g.w, y * g.w + 2, true);
    expect(m).toBe(`NS0,${y};NS1,${y};NS2,${y}`);
    expect(s.apply(m)).toBe(true);
    const a = s.json<TracksState>();
    expect(squareLineMove(a, y * a.w, y * a.w + 2, true)).toBe(`nS0,${y};nS1,${y};nS2,${y}`);
  });

  test("rejects malformed moves", () => {
    const s = start();
    expect(s.apply("TX0,0")).toBe(false);
    expect(s.apply("TR99,0")).toBe(false);
  });

  test.each(core.presets().map((p) => p.params))("solves %s", (params) => {
    const s = start(params, "solve");
    const r = core.solve(s.state, s.state, s.saved.aux);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    const g = s.json<TracksState>();
    expect(g.completed).toBe(true);
    expect(g.clueErr.every((e) => e === 0)).toBe(true);
    expect(g.order.some((o) => o > 0)).toBe(true);
  });
});
