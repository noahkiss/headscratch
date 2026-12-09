// Signpost through the core: links, lettered chains, cuts, rejects, solve.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("signpost");

interface SignpostState {
  w: number; n: number; completed: boolean; nums: number[]; set: number[]; labels: string[];
  fixed: number[]; errors: number[]; next: number[]; prev: number[]; targets: number[][]; dirs: number[];
}

const params = "4x4c";
const { desc, aux } = core.newDesc(params, "signpost-test");
const xy = (i: number, w: number) => `${i % w},${Math.floor(i / w)}`;

/** Two blank cells where the first may link to the second. */
function blankPair(st: SignpostState): [number, number] {
  for (let i = 0; i < st.n; i++) {
    if (st.fixed[i]) continue;
    const t = st.targets[i].find((j) => !st.fixed[j]);
    if (t !== undefined) return [i, t];
  }
  throw new Error("no blank pair");
}

describe("signpost", () => {
  test("the start has 1 and n given, corner start", () => {
    const s = Session.start(core, "signpost", params, desc, aux);
    const st = s.json<SignpostState>();
    expect(st.n).toBe(16);
    expect(st.nums[0]).toBe(1);
    expect(st.nums[15]).toBe(16);
    expect(st.fixed[0]).toBe(1);
    expect(st.targets[15]).toEqual([]); // the last number points nowhere
  });

  test("linking two blanks makes a lettered chain; cutting removes it", () => {
    const s = Session.start(core, "signpost", params, desc, aux);
    const st = s.json<SignpostState>();
    const [a, b] = blankPair(st);
    expect(s.apply(`L${xy(a, 4)}-${xy(b, 4)}`)).toBe(true);
    const after = s.json<SignpostState>();
    expect(after.next[a]).toBe(b);
    expect(after.prev[b]).toBe(a);
    expect(after.set[a]).toBeGreaterThan(0);
    expect(after.labels[a]).toBe("a");
    expect(after.labels[b]).toBe("a+1");
    expect(s.apply(`C${xy(a, 4)}`)).toBe(true);
    const cut = s.json<SignpostState>();
    expect(cut.next[a]).toBe(-1);
    expect(cut.labels[a]).toBe("");
  });

  test("X breaks a whole lettered chain", () => {
    const s = Session.start(core, "signpost", params, desc, aux);
    const st = s.json<SignpostState>();
    const [a, b] = blankPair(st);
    s.apply(`L${xy(a, 4)}-${xy(b, 4)}`);
    const mid = s.json<SignpostState>();
    const c = mid.targets[b].find((j) => !mid.fixed[j] && j !== a);
    if (c !== undefined) s.apply(`L${xy(b, 4)}-${xy(c, 4)}`);
    expect(s.apply(`X${xy(b, 4)}`)).toBe(true);
    const out = s.json<SignpostState>();
    expect(out.next.every((v) => v === -1)).toBe(true);
  });

  test("rejects links off the arrow's line, from the last number, and cuts of lone cells", () => {
    const s = Session.start(core, "signpost", params, desc, aux);
    const st = s.json<SignpostState>();
    const off = [...Array(16).keys()].find((t) => t !== 1 && !st.targets[1].includes(t))!;
    expect(s.apply(`L1,0-${xy(off, 4)}`)).toBe(false);
    expect(s.apply("L3,3-0,0")).toBe(false);
    expect(s.apply("C2,2")).toBe(false);
    expect(s.saved.moves).toEqual([]);
  });

  test("solving completes the chain", () => {
    const s = Session.start(core, "signpost", params, desc, aux);
    const r = core.solve(s.state, s.state, aux);
    expect("move" in r).toBe(true);
    expect(s.apply((r as { move: string }).move)).toBe(true);
    expect(s.status()).toBe(1);
    const st = s.json<SignpostState>();
    expect(st.completed).toBe(true);
    expect([...st.nums].sort((x, y) => x - y)).toEqual([...Array(16).keys()].map((k) => k + 1));
  });
});
