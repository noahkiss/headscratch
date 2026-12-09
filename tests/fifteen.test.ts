// Fifteen: slides of one or several tiles, a rejected move, the hint move, Solve.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("fifteen");

interface FifteenState { w: number; h: number; tiles: number[]; gap: number; home: number[]; hintX: number; hintY: number; moves: number; completed: number }

function start() {
  const params = "4x4";
  const { desc, aux } = core.newDesc(params, "fifteen-test");
  return Session.start(core, "fifteen", params, desc, aux);
}

test("a tap slides a whole line of tiles into the gap", () => {
  const s = start();
  const st = s.json<FifteenState>();
  const gx = st.gap % 4, gy = Math.floor(st.gap / 4);
  const fx = gx < 2 ? 3 : 0; // the far end of the gap's row
  const line = [];
  for (let x = Math.min(gx, fx); x <= Math.max(gx, fx); x++) line.push(st.tiles[gy * 4 + x]);
  expect(s.apply(`M${fx},${gy}`)).toBe(true);
  const after = s.json<FifteenState>();
  expect(after.gap).toBe(gy * 4 + fx);
  expect(after.moves).toBe(Math.abs(fx - gx));
  // The same tiles stay in the row, shifted by one.
  const row = after.tiles.slice(gy * 4, gy * 4 + 4).filter((t) => t).sort();
  expect(row).toEqual(st.tiles.slice(gy * 4, gy * 4 + 4).filter((t) => t).sort());
});

test("rejects a diagonal move and the gap itself", () => {
  const s = start();
  const st = s.json<FifteenState>();
  const gx = st.gap % 4, gy = Math.floor(st.gap / 4);
  expect(s.apply(`M${gx},${gy}`)).toBe(false);
  expect(s.apply(`M${(gx + 1) % 4},${(gy + 1) % 4}`)).toBe(false);
});

test("the hint is always a legal move, and Solve finishes", () => {
  const s = start();
  for (let i = 0; i < 20; i++) {
    const st = s.json<FifteenState>();
    expect(st.hintX).toBeGreaterThanOrEqual(0);
    expect(s.apply(`M${st.hintX},${st.hintY}`)).toBe(true);
  }
  const r = core.solve(s.state, s.state);
  expect(r).toEqual({ move: "S" });
  expect(s.apply("S")).toBe(true);
  expect(s.status()).toBe(1);
  const st = s.json<FifteenState>();
  expect(st.tiles).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0]);
  expect(st.home.every((v, i) => v === (i < 15 ? 1 : 0))).toBe(true);
  expect(st.hintX).toBe(-1);
});
