// Twiddle: a turn moves four tiles round, orientation turns with them, bad turns are rejected.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("twiddle");

interface TwiddleState { w: number; tiles: number[]; orient: number[]; home: number[]; lastX: number; lastY: number; lastDir: number; moves: number }

function start(params: string) {
  const { desc, aux } = core.newDesc(params, "twiddle-test");
  return Session.start(core, "twiddle", params, desc, aux);
}

test("M x,y,1 turns the block anticlockwise", () => {
  const s = start("3x3n2");
  const t = s.json<TwiddleState>().tiles;
  expect(s.apply("M1,0,1")).toBe(true);
  const a = s.json<TwiddleState>();
  // Block cells: (1,0)=1 (2,0)=2 (1,1)=4 (2,1)=5. Anticlockwise: the top right tile moves to the top left.
  expect([a.tiles[1], a.tiles[2], a.tiles[5], a.tiles[4]]).toEqual([t[2], t[5], t[4], t[1]]);
  expect([a.lastX, a.lastY, a.lastDir, a.moves]).toEqual([1, 0, 1, 1]);
  expect(s.apply("M1,0,-1")).toBe(true);
  expect(s.json<TwiddleState>().tiles).toEqual(t);
});

test("orientation turns with the tiles", () => {
  const s = start("3x3n2o");
  const before = s.json<TwiddleState>();
  expect(s.apply("M0,0,1")).toBe(true);
  const after = s.json<TwiddleState>();
  // The tile now at the top left came from the top right, turned a quarter anticlockwise.
  expect(after.orient[0]).toBe((before.orient[1] + 1) & 3);
});

test("rejects a block that does not fit", () => {
  const s = start("3x3n2");
  expect(s.apply("M2,0,1")).toBe(false);
  expect(s.apply("M0,2,1")).toBe(false);
  expect(s.apply("X")).toBe(false);
});

test("Solve sorts the grid", () => {
  const s = start("4x4n2o");
  expect(core.solve(s.state, s.state)).toEqual({ move: "S" });
  expect(s.apply("S")).toBe(true);
  expect(s.status()).toBe(1);
  const st = s.json<TwiddleState>();
  expect(st.tiles).toEqual([...Array(16).keys()].map((i) => i + 1));
  expect(st.orient.every((o) => o === 0)).toBe(true);
  expect(st.home.every((v) => v === 1)).toBe(true);
});
