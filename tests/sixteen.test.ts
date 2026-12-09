// Sixteen: row and column shifts wrap round, bad shifts are rejected, Solve finishes.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("sixteen");

interface SixteenState { w: number; h: number; tiles: number[]; home: number[]; moves: number; completed: number }

function start(params = "4x3") {
  const { desc, aux } = core.newDesc(params, "sixteen-test");
  return Session.start(core, "sixteen", params, desc, aux);
}

test("a row shift wraps the end tile round", () => {
  const s = start();
  const t0 = s.json<SixteenState>().tiles;
  expect(s.apply("R1,1")).toBe(true);
  const t1 = s.json<SixteenState>().tiles;
  expect(t1.slice(4, 8)).toEqual([t0[7], t0[4], t0[5], t0[6]]);
  expect(t1.slice(0, 4)).toEqual(t0.slice(0, 4));
  expect(s.apply("R1,-1")).toBe(true);
  expect(s.json<SixteenState>().tiles).toEqual(t0);
  expect(s.json<SixteenState>().moves).toBe(2);
});

test("a column shift by two places", () => {
  const s = start();
  const t0 = s.json<SixteenState>().tiles;
  expect(s.apply("C2,2")).toBe(true);
  const t1 = s.json<SixteenState>().tiles;
  // Column 2 of a 4x3 grid: rows move down by two, so row 0 takes row 1's tile.
  expect([t1[2], t1[6], t1[10]]).toEqual([t0[6], t0[10], t0[2]]);
});

test("rejects shifts off the grid", () => {
  const s = start();
  expect(s.apply("R3,1")).toBe(false);
  expect(s.apply("C4,1")).toBe(false);
  expect(s.apply("X0,1")).toBe(false);
});

test("Solve replaces the grid with the finished one", () => {
  const s = start();
  const r = core.solve(s.state, s.state);
  expect(r).toEqual({ move: "S" });
  expect(s.apply("S")).toBe(true);
  expect(s.status()).toBe(1);
  expect(s.json<SixteenState>().home.every((v) => v === 1)).toBe(true);
});
