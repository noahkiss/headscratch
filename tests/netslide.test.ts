// Netslide through the core: row and column slides, rejects, and solving
// with the aux string from generation.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("netslide");

interface NetslideState {
  w: number; h: number; cx: number; cy: number; tiles: number[]; active: number[];
  moveCount: number; completed: number; usedSolve: boolean; lastRow: number; lastCol: number; lastDir: number;
}

const params = "4x4";
const { desc, aux } = core.newDesc(params, "netslide-test");
const start = () => Session.start(core, "netslide", params, desc, aux);
const row = (st: NetslideState, y: number) => st.tiles.slice(y * st.w, y * st.w + st.w);

describe("netslide", () => {
  test("R<row>,1 slides a row left and R<row>,-1 slides it back", () => {
    const s = start();
    const st = s.json<NetslideState>();
    const y = st.cy === 0 ? 1 : 0;
    const before = row(st, y);
    expect(s.apply(`R${y},1`)).toBe(true);
    const after = s.json<NetslideState>();
    expect(row(after, y)).toEqual([...before.slice(1), before[0]]);
    expect(after.moveCount).toBe(1);
    expect(after.lastRow).toBe(y);
    expect(after.lastDir).toBe(1);
    s.apply(`R${y},-1`);
    expect(row(s.json<NetslideState>(), y)).toEqual(before);
  });

  test("C<col>,1 slides a column up", () => {
    const s = start();
    const st = s.json<NetslideState>();
    const x = st.cx === 0 ? 1 : 0;
    const col = (t: NetslideState) => Array.from({ length: t.h }, (_, k) => t.tiles[k * t.w + x]);
    const before = col(st);
    s.apply(`C${x},1`);
    expect(col(s.json<NetslideState>())).toEqual([...before.slice(1), before[0]]);
  });

  test("rejects bad moves", () => {
    const s = start();
    expect(s.apply("R9,1")).toBe(false);
    expect(s.apply("R0,0")).toBe(false);
    expect(s.apply("X0,1")).toBe(false);
  });

  test("solves only with the aux string", () => {
    const s = start();
    s.apply("R0,1");
    expect("error" in core.solve(s.state, s.state, null)).toBe(true);
    const r = core.solve(s.state, s.state, aux) as { move: string };
    expect(s.apply(r.move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<NetslideState>();
    expect(st.usedSolve).toBe(true);
    expect(st.active.every((a) => a === 1)).toBe(true);
  });
});
