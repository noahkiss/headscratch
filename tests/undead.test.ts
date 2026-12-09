// Undead through the core: placing, pencil marks, clue ticks, rejects, solve.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("undead");

interface Side { v: number[]; err: boolean[]; done: boolean[] }
interface UndeadState {
  w: number; h: number; solved: boolean; cheated: boolean; kind: number[]; slot: number[];
  monster: number[]; pencil: number[]; fixed: number[]; errors: number[];
  top: Side; bottom: Side; left: Side; right: Side; totals: number[]; placed: number[]; countErr: boolean[];
}

const params = "4x4dn";
const { desc, aux } = core.newDesc(params, "undead-test");
const start = () => Session.start(core, "undead", params, desc, aux);
const cellOf = (st: UndeadState, slot: number) => st.slot.indexOf(slot);

describe("undead", () => {
  test("exports mirrors, slots and clues", () => {
    const st = start().json<UndeadState>();
    expect(st.kind).toHaveLength(16);
    const slots = st.slot.filter((v) => v >= 0);
    expect(slots).toEqual([...slots.keys()]);
    expect(st.kind.every((k, i) => (k === 0) === (st.slot[i] >= 0))).toBe(true);
    expect(st.top.v).toHaveLength(4);
    expect(st.right.v).toHaveLength(4);
    expect(st.totals.reduce((a, b) => a + b)).toBe(slots.length);
  });

  test("places, replaces and clears monsters", () => {
    const s = start();
    expect(s.apply("G0")).toBe(true);
    let st = s.json<UndeadState>();
    expect(st.monster[cellOf(st, 0)]).toBe(1);
    expect(st.placed).toEqual([1, 0, 0]);
    s.apply("Z0");
    st = s.json<UndeadState>();
    expect(st.monster[cellOf(st, 0)]).toBe(4);
    s.apply("E0");
    expect(s.json<UndeadState>().monster[cellOf(st, 0)]).toBe(0);
  });

  test("pencil marks toggle, and M marks every empty square", () => {
    const s = start();
    s.apply("g1;v1");
    let st = s.json<UndeadState>();
    expect(st.pencil[cellOf(st, 1)]).toBe(3);
    s.apply("g1");
    expect(s.json<UndeadState>().pencil[cellOf(st, 1)]).toBe(2);
    s.apply("M");
    st = s.json<UndeadState>();
    for (let i = 0; i < 16; i++) if (st.slot[i] >= 0 && !st.monster[i]) expect(st.pencil[i]).toBe(7);
  });

  test("a clue can be ticked off and back", () => {
    const s = start();
    expect(s.apply("D1,0")).toBe(true);
    expect(s.json<UndeadState>().top.done[0]).toBe(true);
    expect(s.apply("D0,1")).toBe(true);
    expect(s.json<UndeadState>().left.done[0]).toBe(true);
    s.apply("D1,0");
    expect(s.json<UndeadState>().top.done[0]).toBe(false);
  });

  test("too many of one monster flags the count", () => {
    const s = start();
    const st = s.json<UndeadState>();
    const n = st.totals[0] + 1;
    s.apply(Array.from({ length: n }, (_, k) => `G${k}`).join(";"));
    expect(s.json<UndeadState>().countErr[0]).toBe(true);
  });

  test("rejects bad slots and moves", () => {
    const s = start();
    expect(s.apply("G99")).toBe(false);
    expect(s.apply("Q0")).toBe(false);
    expect(s.apply("D1,1")).toBe(false); // not an edge clue
  });

  test("solving fills every square; upstream does not count it as a win", () => {
    const s = start();
    const r = core.solve(s.state, s.state, aux);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    const st = s.json<UndeadState>();
    expect(st.cheated).toBe(true);
    expect(st.placed).toEqual(st.totals);
    expect(s.status()).toBe(0);
  });

  test("playing the solution yourself solves it", () => {
    const s = start();
    const r = core.solve(s.state, s.state, aux) as { move: string };
    expect(s.apply(r.move.replace(/^S;/, ""))).toBe(true);
    expect(s.status()).toBe(1);
    expect(s.json<UndeadState>().solved).toBe(true);
  });
});
