// Bridges through the core: drag targets and counts from upstream's
// update_drag_dst, crosses, finished marks, gaps, keyboard steps, solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { MARKED, dirOf, dragMove, dragTarget, gapPair, island, islandCount, stepIsland, type BridgesState } from "../src/games/bridges/input";
import { nodeCore } from "./helpers";

const core = await nodeCore("bridges");

function start(params = core.presets()[0].params, seed = "t") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "bridges", params, desc, aux);
}

/** The first island with a target in some direction, and that direction. */
function firstLink(s: BridgesState) {
  for (let i = 0; i < islandCount(s); i++) for (let d = 0; d < 4; d++) if (dragTarget(s, i, d, false) >= 0) return { i, d };
  throw new Error("no link");
}

describe("bridges", () => {
  test("drags cycle one, two, then no bridges", () => {
    const s = start();
    const { i, d } = firstLink(s.json<BridgesState>());
    const t = dragTarget(s.json<BridgesState>(), i, d, false);
    const a = island(s.json<BridgesState>(), i), b = island(s.json<BridgesState>(), t);
    const base = `L${a.x},${a.y},${b.x},${b.y}`;
    expect(dragMove(s.json<BridgesState>(), i, d, false)).toBe(`${base},1`);
    expect(s.apply(`${base},1`)).toBe(true);
    expect(dragMove(s.json<BridgesState>(), i, d, false)).toBe(`${base},2`);
    expect(s.apply(`${base},2`)).toBe(true);
    const st = s.json<BridgesState>();
    const k = (a.y + Math.sign(b.y - a.y)) * st.w + a.x + Math.sign(b.x - a.x);
    expect(Math.max(st.lineH[k], st.lineV[k])).toBe(2);
    expect(dragMove(st, i, d, false)).toBe(`${base},0`);
    // The reverse drag from the other island names the same bridge.
    expect(dragTarget(st, t, (d + 2) % 4, false)).toBe(i);
  });

  test("a cross blocks bridges; a mark locks an island", () => {
    const s = start();
    const { i, d } = firstLink(s.json<BridgesState>());
    expect(s.apply(dragMove(s.json<BridgesState>(), i, d, true)!)).toBe(true);
    expect(dragTarget(s.json<BridgesState>(), i, d, false)).toBe(-1);
    expect(s.apply(dragMove(s.json<BridgesState>(), i, d, true)!)).toBe(true); // cross toggles off
    const a = island(s.json<BridgesState>(), i);
    expect(s.apply(`M${a.x},${a.y}`)).toBe(true);
    const st = s.json<BridgesState>();
    expect(island(st, i).flags & MARKED).toBe(MARKED);
    expect(dragTarget(st, i, d, false)).toBe(-1);
  });

  test("rejects malformed moves", () => {
    const s = start();
    expect(s.apply("L0,0,1,1,1")).toBe(false);
    expect(s.apply("M99,99")).toBe(false);
    expect(s.apply("")).toBe(false);
  });

  test("gaps find their islands; direction and steps follow upstream", () => {
    const st = start().json<BridgesState>();
    const { i, d } = firstLink(st);
    const t = dragTarget(st, i, d, false);
    const a = island(st, i), b = island(st, t);
    const gx = a.x + Math.sign(b.x - a.x), gy = a.y + Math.sign(b.y - a.y);
    const pair = gapPair(st, gx, gy, a.y === b.y)!;
    expect([pair[0], dragTarget(st, pair[0], pair[1], false)].sort()).toEqual([i, t].sort());
    expect(dirOf(10, 3)).toBe(0);
    expect(dirOf(-2, -9)).toBe(1);
    expect(stepIsland(st, i, Math.sign(b.x - a.x), Math.sign(b.y - a.y))).toBe(t);
  });

  test.each(core.presets().map((p) => p.params))("solves %s", (params) => {
    const s = start(params, "solve");
    const r = core.solve(s.state, s.state, s.saved.aux);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    expect(s.json<BridgesState>().completed).toBe(true);
  });
});
