// Net through the WebAssembly core and the Session: generate, validate,
// move, reject a bad move, undo, redo, solve, restore from a save.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("net");

interface NetState { w: number; h: number; tiles: number[]; active: number[]; completed: boolean }

describe("net core", () => {
  test("names the game and lists valid presets", () => {
    expect(core.name).toBe("Net");
    expect(core.canSolve).toBe(true);
    const presets = core.presets();
    expect(presets.length).toBeGreaterThanOrEqual(8);
    for (const { params } of presets) expect(core.validateParams(params)).toBeNull();
  });

  test("rejects bad params and descriptions", () => {
    expect(core.validateParams("1x1")).toBeTruthy();
    expect(core.validateDesc("5x5", "zzz")).toBeTruthy();
    expect(core.newGame("5x5", "zzz")).toBeNull();
  });

  test("generation is deterministic for a seed", () => {
    expect(core.newDesc("5x5", "a").desc).toBe(core.newDesc("5x5", "a").desc);
    expect(core.newDesc("5x5", "a").desc).not.toBe(core.newDesc("5x5", "b").desc);
  });

  test.each(core.presets())("solves preset $title", ({ params, title }) => {
    const { desc, aux } = core.newDesc(params, `seed-${title}`);
    expect(core.validateDesc(params, desc)).toBeNull();
    const start = core.newGame(params, desc)!;
    const moved = start.move("A0,0")!;
    expect(moved).toBeTruthy();
    expect(start.move("A99,99")).toBeNull();
    const r = core.solve(start, moved, aux);
    expect("move" in r).toBe(true);
    const solved = moved.move((r as { move: string }).move)!;
    expect(solved.status()).toBe(1);
    expect(solved.json<NetState>().completed).toBe(true);
  });
});

describe("net session", () => {
  const params = "5x5";
  const { desc, aux } = core.newDesc(params, "session");

  test("exports state the board can draw", () => {
    const s = Session.start(core, "net", params, desc, aux);
    const st = s.json<NetState>();
    expect(st.w).toBe(5);
    expect(st.tiles).toHaveLength(25);
    expect(st.active[2 * 5 + 2]).toBe(1); // the source is always active
  });

  test("undo, redo and a new move that drops the redo", () => {
    const s = Session.start(core, "net", params, desc, aux);
    const t0 = s.json<NetState>().tiles[0];
    expect(s.apply("C0,0")).toBe(true);
    expect(s.json<NetState>().tiles[0]).not.toBe(t0);
    expect(s.apply("bogus")).toBe(false);
    expect(s.saved.moves).toEqual(["C0,0"]);
    s.undo();
    expect(s.json<NetState>().tiles[0]).toBe(t0);
    expect(s.canRedo()).toBe(true);
    s.redo();
    expect(s.saved.pos).toBe(1);
    s.undo();
    s.apply("A1,1");
    expect(s.saved.moves).toEqual(["A1,1"]);
    expect(s.canRedo()).toBe(false);
  });

  test("restores a save, including its redo", () => {
    const s = Session.start(core, "net", params, desc, aux);
    s.apply("C0,0");
    s.apply("C1,0");
    s.undo();
    const r = Session.restore(core, s.snapshot());
    expect(r.saved.pos).toBe(1);
    expect(r.canRedo()).toBe(true);
    expect(r.json<NetState>().tiles).toEqual(s.json<NetState>().tiles);
  });

  test("restart keeps the moves as redo", () => {
    const s = Session.start(core, "net", params, desc, aux);
    s.apply("C0,0");
    s.restart();
    expect(s.saved.pos).toBe(0);
    expect(s.canRedo()).toBe(true);
  });
});
