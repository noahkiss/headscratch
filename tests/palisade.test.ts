// Palisade through the core: walls, "no wall" marks, errors and solving.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";
import { C, PAD, cursorMove, edgeMove, tapMove, type PalisadeState } from "../src/games/palisade/input";

const core = await nodeCore("palisade");
const params = "5x5n5";
const { desc, aux } = core.newDesc(params, "palisade-test");

test("a tap near a line draws a wall on both sides, and a second tap erases it", () => {
  const s = Session.start(core, "palisade", params, desc, aux);
  const st = s.json<PalisadeState>();
  expect(st.borders[0] & 1).toBe(1); // the frame is a wall
  // Just inside cell (1,1), near its right side.
  const m = tapMove(st, PAD + C + C - 6, PAD + C + C / 2, false);
  expect(m).toBe("F1,1,2F2,1,8");
  expect(s.apply(m!)).toBe(true);
  let now = s.json<PalisadeState>();
  expect(now.borders[6] & 2).toBe(2);
  expect(now.borders[7] & 8).toBe(8);
  // Tapping it again (either action) clears it.
  expect(tapMove(now, PAD + 2 * C + 6, PAD + C + C / 2, true)).toBe("F2,1,8F1,1,2");
  expect(s.apply(tapMove(now, PAD + 2 * C + 6, PAD + C + C / 2, true)!)).toBe(true);
  now = s.json<PalisadeState>();
  expect(now.borders[6] & 2).toBe(0);
});

test("a long press marks a line open; the frame does nothing", () => {
  const s = Session.start(core, "palisade", params, desc, aux);
  const st = s.json<PalisadeState>();
  const m = tapMove(st, PAD + C / 2, PAD + C - 6, true);
  expect(m).toBe("F0,0,64F0,1,16");
  expect(s.apply(m!)).toBe(true);
  expect(s.json<PalisadeState>().borders[0] & 64).toBe(64);
  expect(tapMove(st, PAD + 6, PAD + C / 2, false)).toBeNull(); // the left frame
  expect(edgeMove(st, 4, 0, 1, false)).toBeNull();
  expect(s.apply("F0,0,1")).toBe(false); // upstream refuses frame changes
});

test("the keyboard cursor acts on edge midpoints only", () => {
  const s = Session.start(core, "palisade", params, desc, aux);
  const st = s.json<PalisadeState>();
  expect(cursorMove(st, 2, 1, false)).toBe("F1,0,8F0,0,2");
  expect(cursorMove(st, 1, 2, true)).toBe("F0,1,16F0,0,64");
  expect(cursorMove(st, 1, 1, false)).toBeNull();
  expect(cursorMove(st, 2, 2, false)).toBeNull();
  expect(s.apply(cursorMove(st, 2, 1, false)!)).toBe(true);
});

test("a small closed region shows errors, and solving completes", () => {
  const s = Session.start(core, "palisade", params, desc, aux);
  // Wall off the top-left cell alone: a region of 1 is too small.
  s.apply("F0,0,2F1,0,8");
  s.apply("F0,0,4F0,1,1");
  const st = s.json<PalisadeState>();
  expect(st.errors[0] & (2 | 4)).toBeTruthy();
  expect(st.closed[0]).toBe(0);
  const r = core.solve(Session.start(core, "palisade", params, desc, aux).state, s.state, aux) as { move: string };
  expect(s.apply(r.move)).toBe(true);
  expect(s.status()).toBe(1);
  const done = s.json<PalisadeState>();
  expect(done.closed.every((c) => c === 1)).toBe(true);
  expect(done.errors.every((e) => e === 0)).toBe(true);
});
