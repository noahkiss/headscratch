// Map through the core: hit testing, colour drags, pencil marks, errors, solving.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";
import { C, PAD, cursorRegion, dropMove, pickUp, regionAt, type MapState } from "../src/games/map/input";

const core = await nodeCore("map");
const params = core.presets()[0].params;
const { desc, aux } = core.newDesc(params, "map-test");

/** Neighbouring region pairs, from the exported map's cell triangles. */
function neighbours(st: MapState): [number, number][] {
  const { w, h, map } = st, wh = w * h, out = new Set<string>();
  const add = (a: number, b: number) => a !== b && out.add(`${Math.min(a, b)},${Math.max(a, b)}`);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (x + 1 < w) add(map[3 * wh + i], map[2 * wh + i + 1]);
    if (y + 1 < h) add(map[1 * wh + i], map[i + w]);
  }
  return [...out].map((p) => p.split(",").map(Number) as [number, number]);
}

test("hit testing finds the region under a point", () => {
  const s = Session.start(core, "map", params, desc, aux);
  const st = s.json<MapState>();
  const wh = st.w * st.h;
  // The centre of a cell lands in its bottom triangle, like upstream.
  expect(regionAt(st, PAD + C / 2, PAD + C / 2)).toBe(st.map[1 * wh]);
  expect(regionAt(st, PAD + C / 2, PAD + 4)).toBe(st.map[0]);
  expect(regionAt(st, PAD - 5, PAD + 5)).toBe(-1);
  expect(cursorRegion(st, 0, 0, "ArrowLeft")).toBe(st.map[2 * wh]);
});

test("dragging a colour paints a region; the right button pencils it", () => {
  const s = Session.start(core, "map", params, desc, aux);
  const st = s.json<MapState>();
  const from = st.fixed.findIndex((f) => f === 1);
  const to = st.fixed.findIndex((f, r) => f === 0 && st.colour[r] < 0);
  const paint = pickUp(st, from);
  expect(paint.colour).toBe(st.colour[from]);
  const m = dropMove(st, to, paint, false);
  expect(m).toBe(`${paint.colour}:${to}`);
  expect(s.apply(m!)).toBe(true);
  expect(s.json<MapState>().colour[to]).toBe(paint.colour);
  // Dropping the same colour again changes nothing.
  expect(dropMove(s.json<MapState>(), to, paint, false)).toBeNull();
  // Dragging from a blank region clears it.
  const blank = st.fixed.findIndex((f, r) => f === 0 && st.colour[r] < 0 && r !== to);
  const clear = dropMove(s.json<MapState>(), to, pickUp(s.json<MapState>(), blank), false);
  expect(clear).toBe(`C:${to}`);
  expect(s.apply(clear!)).toBe(true);
  // A right-drag of a colour onto a blank region toggles a pencil mark.
  const pm = dropMove(s.json<MapState>(), to, paint, true);
  expect(pm).toBe(`p${paint.colour}:${to}`);
  expect(s.apply(pm!)).toBe(true);
  expect(s.json<MapState>().pencil[to]).toBe(1 << paint.colour);
  // Fixed regions never change.
  expect(dropMove(st, from, { colour: -1, pencil: 0 }, false)).toBeNull();
  expect(s.apply("C:99999")).toBe(false);
});

test("two touching regions of one colour are flagged", () => {
  const s = Session.start(core, "map", params, desc, aux);
  const st = s.json<MapState>();
  const [a, b] = neighbours(st).find(([a, b]) => !st.fixed[a] && !st.fixed[b])!;
  s.apply(`2:${a}`);
  s.apply(`2:${b}`);
  expect(s.json<MapState>().errors.length).toBeGreaterThan(0);
});

test("solving colours every region and completes", () => {
  const s = Session.start(core, "map", params, desc, aux);
  const r = core.solve(s.state, s.state, aux) as { move: string };
  expect(s.apply(r.move)).toBe(true);
  expect(s.status()).toBe(1);
  const st = s.json<MapState>();
  expect(st.colour.every((c) => c >= 0)).toBe(true);
  expect(st.errors).toHaveLength(0);
});
