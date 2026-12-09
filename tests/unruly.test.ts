// Unruly through the WebAssembly core and the Session: placing and clearing,
// three-in-a-row errors, given squares, rejected moves, solving.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("unruly");

interface UnrulyState { w: number; h: number; tiles: number[]; completed: boolean; unique: boolean }
const ONE = 0x80, ZERO = 0x100, GIVEN = 0x1000, RUN = 0x3;

const params = "8x8dt";
const { desc, aux } = core.newDesc(params, "unruly-test");

/** Three empty squares side by side. */
function emptyRun(st: UnrulyState): [number, number] {
  for (let y = 0; y < st.h; y++)
    for (let x = 0; x + 2 < st.w; x++)
      if ([0, 1, 2].every((d) => !(st.tiles[y * st.w + x + d] & (ONE | ZERO)))) return [x, y];
  throw new Error("no empty run");
}

describe("unruly", () => {
  test("exports given squares", () => {
    const st = Session.start(core, "unruly", params, desc, aux).json<UnrulyState>();
    expect(st.tiles).toHaveLength(64);
    expect(st.tiles.some((t) => t & GIVEN)).toBe(true);
    st.tiles.forEach((t) => {
      if (t & GIVEN) expect(t & (ONE | ZERO)).toBeTruthy();
    });
  });

  test("place, clear and three in a row", () => {
    const s = Session.start(core, "unruly", params, desc, aux);
    const [x, y] = emptyRun(s.json<UnrulyState>());
    const i = y * 8 + x;
    expect(s.apply(`P1,${x},${y}`)).toBe(true);
    expect(s.json<UnrulyState>().tiles[i] & ONE).toBeTruthy();
    s.apply(`P1,${x + 1},${y}`);
    s.apply(`P1,${x + 2},${y}`);
    const st = s.json<UnrulyState>();
    expect(st.tiles[i] & RUN).toBeTruthy();
    expect(st.tiles[i + 1] & RUN).toBe(RUN);
    expect(s.apply(`P-,${x},${y}`)).toBe(true);
    expect(s.json<UnrulyState>().tiles[i] & (ONE | ZERO)).toBe(0);
  });

  test("rejects given squares, off-board and malformed moves", () => {
    const s = Session.start(core, "unruly", params, desc, aux);
    const g = s.json<UnrulyState>().tiles.findIndex((t) => t & GIVEN);
    expect(s.apply(`P-,${g % 8},${Math.floor(g / 8)}`)).toBe(false);
    expect(s.apply("P1,8,0")).toBe(false);
    expect(s.apply("P3,0,0")).toBe(false);
    expect(s.saved.moves).toEqual([]);
  });

  test("solves to +1", () => {
    const s = Session.start(core, "unruly", params, desc, aux);
    const r = core.solve(s.state, s.state, aux) as { move: string };
    expect(s.apply(r.move)).toBe(true);
    expect(s.status()).toBe(1);
    expect(s.json<UnrulyState>().tiles.every((t) => (t & 0x7f) === 0)).toBe(true);
  });
});
