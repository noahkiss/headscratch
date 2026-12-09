// Inertia: rolls collect gems, mines kill (status stays 0, the player undoes),
// and Solve installs a hint path rather than solving: the status stays 0 until
// the player follows the arrows to the last gem.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("inertia");

interface InertiaState { w: number; h: number; cells: number[]; px: number; py: number; dead: boolean; gems: number; distance: number; hint: number; cheated: boolean }

function start(params = "10x8", seed = "inertia-test") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "inertia", params, desc, aux);
}

test("a roll moves the ball until something stops it", () => {
  const s = start();
  const st = s.json<InertiaState>();
  expect(st.hint).toBe(-1);
  let moved = false;
  for (let d = 0; d < 8 && !moved; d++) {
    if (!s.apply(`${d}`)) continue;
    moved = true;
    const a = s.json<InertiaState>();
    expect(a.distance).toBeGreaterThan(0);
    expect(Math.max(Math.abs(a.px - st.px), Math.abs(a.py - st.py))).toBe(a.distance);
    expect(a.gems).toBeLessThanOrEqual(st.gems);
  }
  expect(moved).toBe(true);
  expect(s.apply("8")).toBe(false);
  expect(s.apply("-1")).toBe(false);
});

test("a mine kills the ball; no move is accepted until undo", () => {
  // Search a few boards for a fatal first move.
  for (let k = 0; k < 20; k++) {
    const s = start("10x8", `mine-${k}`);
    for (let d = 0; d < 8; d++) {
      if (!s.apply(`${d}`)) continue;
      if (s.json<InertiaState>().dead) {
        expect(s.status()).toBe(0);
        for (let e = 0; e < 8; e++) expect(s.apply(`${e}`)).toBe(false);
        s.undo();
        expect(s.json<InertiaState>().dead).toBe(false);
        return;
      }
      s.undo();
    }
  }
  throw new Error("no fatal move found");
});

test("Solve shows the way; following the arrows collects every gem", () => {
  const s = start();
  const r = core.solve(s.state, s.state);
  expect("move" in r).toBe(true);
  const m = (r as { move: string }).move;
  expect(m).toMatch(/^S[0-7]+$/);
  expect(s.apply(m)).toBe(true);
  expect(s.status()).toBe(0); // a hint path, not a solved grid
  let st = s.json<InertiaState>();
  expect(st.cheated).toBe(true);
  for (let i = 0; i < 500 && st.hint >= 0; i++) {
    expect(s.apply(`${st.hint}`)).toBe(true);
    st = s.json<InertiaState>();
  }
  expect(st.gems).toBe(0);
  expect(s.status()).toBe(1);
});
