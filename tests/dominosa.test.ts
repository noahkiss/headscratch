// Dominosa through the core: dominoes, lines, clashes, highlights, solving.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";
import { C, PAD, cursorMove, tapAt, toggleHighlight, type DominosaState } from "../src/games/dominosa/input";

const core = await nodeCore("dominosa");
const params = "3dt";
const { desc, aux } = core.newDesc(params, "dominosa-test");
/** A point inside cell (x, y), at fraction (fx, fy). */
const pt = (x: number, y: number, fx: number, fy: number) => [PAD + (x + fx) * C, PAD + (y + fy) * C] as const;

test("a tap near a cell's side places a domino over the pair, and lifts it again", () => {
  const s = Session.start(core, "dominosa", params, desc, aux);
  const st = s.json<DominosaState>();
  expect(st.w).toBe(5);
  const t = tapAt(st, ...pt(0, 0, 0.9, 0.5), false);
  expect(t).toEqual({ move: "D0,1" });
  expect(s.apply("D0,1")).toBe(true);
  let now = s.json<DominosaState>();
  expect(now.partner[0]).toBe(1);
  expect(now.partner[1]).toBe(0);
  // Tapping the other half of the same domino lifts it.
  expect(tapAt(now, ...pt(1, 0, 0.1, 0.5), false)).toEqual({ move: "D0,1" });
  // A vertical one replaces the overlapping domino.
  expect(tapAt(now, ...pt(0, 0, 0.5, 0.9), false)).toEqual({ move: "D0,5" });
  expect(s.apply("D0,5")).toBe(true);
  now = s.json<DominosaState>();
  expect(now.partner[1]).toBe(-1);
  expect(now.partner[5]).toBe(0);
});

test("lines go only between free cells; a long press on a number highlights it", () => {
  const s = Session.start(core, "dominosa", params, desc, aux);
  const st = s.json<DominosaState>();
  const t = tapAt(st, ...pt(1, 1, 0.9, 0.5), true);
  expect(t).toEqual({ move: "E6,7" });
  expect(s.apply("E6,7")).toBe(true);
  expect(s.json<DominosaState>().edges[6]).toBe(2);
  s.apply("D7,8");
  expect(tapAt(s.json<DominosaState>(), ...pt(1, 1, 0.9, 0.5), true)).toBeNull();
  expect(s.json<DominosaState>().edges[6]).toBe(0); // the domino cleared the line
  expect(s.apply("E7,8")).toBe(false);
  expect(tapAt(st, ...pt(2, 2, 0.5, 0.5), true)).toEqual({ highlight: st.numbers[12] });
  expect(toggleHighlight([-1, -1], 3)).toEqual([3, -1]);
  expect(toggleHighlight([3, -1], 2)).toEqual([3, 2]);
  expect(toggleHighlight([3, 2], 3)).toEqual([-1, 2]);
});

test("the keyboard cursor acts on gaps", () => {
  const s = Session.start(core, "dominosa", params, desc, aux);
  const st = s.json<DominosaState>();
  expect(cursorMove(st, 1, 0, false)).toBe("D0,1");
  expect(cursorMove(st, 0, 1, true)).toBe("E0,5");
  expect(cursorMove(st, 0, 0, false)).toBeNull();
  expect(cursorMove(st, 1, 1, false)).toBeNull();
});

test("a repeated pair clashes, and solving completes", () => {
  const s = Session.start(core, "dominosa", params, desc, aux);
  const st = s.json<DominosaState>();
  // Find two separate horizontal pairs with the same numbers.
  const pairs = new Map<string, number>();
  let clash: [number, number] | null = null;
  for (let i = 0; i + 1 < st.w * st.h && !clash; i++) {
    if ((i + 1) % st.w === 0) continue;
    const a = st.numbers[i], b = st.numbers[i + 1];
    const k = `${Math.min(a, b)}-${Math.max(a, b)}`;
    const j = pairs.get(k);
    if (j !== undefined && j + 1 < i) clash = [j, i];
    else if (j === undefined) pairs.set(k, i);
  }
  if (clash) {
    s.apply(`D${clash[0]},${clash[0] + 1}`);
    s.apply(`D${clash[1]},${clash[1] + 1}`);
    expect(s.json<DominosaState>().clash[clash[0]]).toBe(1);
  }
  const r = core.solve(Session.start(core, "dominosa", params, desc, aux).state, s.state, aux) as { move: string };
  expect(s.apply(r.move)).toBe(true);
  expect(s.status()).toBe(1);
  const done = s.json<DominosaState>();
  expect(done.partner.every((q) => q >= 0)).toBe(true);
  expect(done.clash.every((c) => c === 0)).toBe(true);
});
