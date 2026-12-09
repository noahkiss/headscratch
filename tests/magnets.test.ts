// Magnets through the core: magnet and neutral cycles, clue ticks, errors,
// a move that starts with a space, saves, and solving.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";
import { C, PAD, cellMove, tapMove, type MagnetsState } from "../src/games/magnets/input";

const core = await nodeCore("magnets");
const params = "6x5de";
const { desc, aux } = core.newDesc(params, "magnets-test");
/** The centre of grid cell (x, y); clues sit at -1 and w or h. */
const at = (x: number, y: number) => [PAD + (x + 1.5) * C, PAD + (y + 1.5) * C] as const;

test("a tap cycles a domino through +, - and empty", () => {
  const s = Session.start(core, "magnets", params, desc, aux);
  let st = s.json<MagnetsState>();
  const i = st.partner.findIndex((q) => q >= 0);
  const x = i % st.w, y = Math.floor(i / st.w), q = st.partner[i];
  const seen: string[] = [];
  for (let k = 0; k < 3; k++) {
    const m = tapMove(st, ...at(x, y), false)!;
    seen.push(m);
    expect(s.apply(m)).toBe(true);
    st = s.json<MagnetsState>();
    if (k === 0) expect([st.cells[i], st.cells[q]]).toEqual([1, 2]);
    if (k === 1) expect([st.cells[i], st.cells[q]]).toEqual([2, 1]);
  }
  expect(seen).toEqual([`+${x},${y}`, `-${x},${y}`, ` ${x},${y}`]);
  expect(st.cells[i]).toBe(0);
  expect(st.flags[i] & 2).toBe(0);
});

test("a long press cycles neutral, ? and empty, and a neutral domino takes no magnet", () => {
  const s = Session.start(core, "magnets", params, desc, aux);
  let st = s.json<MagnetsState>();
  const i = st.partner.findIndex((q) => q >= 0);
  const x = i % st.w, y = Math.floor(i / st.w);
  expect(s.apply(tapMove(st, ...at(x, y), true)!)).toBe(true);
  st = s.json<MagnetsState>();
  expect(st.flags[i] & 2).toBe(2);
  expect(cellMove(st, x, y, false)).toBeNull();
  expect(tapMove(st, ...at(x, y), true)).toBe(`?${x},${y}`);
  s.apply(`?${x},${y}`);
  st = s.json<MagnetsState>();
  expect(st.flags[i] & 16).toBe(16);
  expect(tapMove(st, ...at(x, y), true)).toBe(` ${x},${y}`);
  s.apply("+0,0");
  expect(cellMove(s.json<MagnetsState>(), 0, 0, true)).toBeNull(); // a magnet skips neutral
});

test("a move starting with a space survives a save and restore", () => {
  const s = Session.start(core, "magnets", params, desc, aux);
  s.apply("+0,0");
  s.apply(" 0,0");
  s.apply("+1,0");
  const r = Session.restore(core, s.snapshot());
  expect(r.saved.moves).toEqual(["+0,0", " 0,0", "+1,0"]);
  expect(r.json<MagnetsState>().cells).toEqual(s.json<MagnetsState>().cells);
});

test("clue taps tick a clue off; a crowded clue shows an error", () => {
  const s = Session.start(core, "magnets", params, desc, aux);
  const st = s.json<MagnetsState>();
  expect(tapMove(st, PAD + 0.5 * C, PAD + 1.5 * C, false)).toBe("D-1,0");
  expect(tapMove(st, PAD + 1.5 * C, PAD + (st.h + 1.5) * C, false)).toBe("D0,5");
  expect(tapMove(st, PAD + 0.5 * C, PAD + 0.5 * C, false)).toBeNull(); // the corner
  expect(s.apply("D-1,0")).toBe(true);
  expect(s.json<MagnetsState>().rowPlusLook[0]).toBe(2);
  // Fill a row with more + ends than its clue allows.
  const row = st.rowPlus.findIndex((n) => n === 0);
  if (row >= 0) {
    s.apply(`+0,${row}`);
    expect(s.json<MagnetsState>().rowPlusLook[row]).toBe(1);
  }
});

test("solving completes", () => {
  const s = Session.start(core, "magnets", params, desc, aux);
  s.apply("+0,0");
  const r = core.solve(Session.start(core, "magnets", params, desc, aux).state, s.state, aux) as { move: string };
  expect(s.apply(r.move)).toBe(true);
  expect(s.status()).toBe(1);
  expect(s.json<MagnetsState>().flags.every((f) => (f & 1) === 0)).toBe(true);
});
