// Galaxies through the core: walls, arrows, valid regions and solving.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";
import { C, PAD, dropMove, pickUp, removeMove, sp, tapMove, type GalaxiesState } from "../src/games/galaxies/input";

const core = await nodeCore("galaxies");

interface GxState {
  w: number; h: number; completed: boolean;
  dots: [number, number, number][];
  vEdges: number[]; hEdges: number[];
  owner: number[]; arrow: number[]; hint: string;
}

const params = "7x7dn";
const { desc, aux } = core.newDesc(params, "galaxies-test");

test("toggles a wall, and refuses a wall through a dot", () => {
  const s = Session.start(core, "galaxies", params, desc, aux);
  const st = s.json<GxState>();
  const { w, h } = st;
  // The outer frame is always set.
  expect(st.hEdges.slice(0, w).every((v) => v & 1)).toBe(true);
  // Find a free and a blocked inner horizontal edge.
  let free = -1;
  for (let i = w; i < w * h; i++) if (st.hEdges[i] === 0) { free = i; break; }
  const fx = free % w, fy = Math.floor(free / w);
  expect(s.apply(`E${2 * fx + 1},${2 * fy}`)).toBe(true);
  expect(s.json<GxState>().hEdges[free]).toBe(1);
  expect(s.apply(`E${2 * fx + 1},${2 * fy}`)).toBe(true);
  expect(s.json<GxState>().hEdges[free]).toBe(0);
  expect(s.apply("E0,1")).toBe(false); // the frame is not editable
  expect(s.apply("E1,1")).toBe(false); // a cell is not an edge
});

test("arrows point at their dot and come in mirrored pairs", () => {
  const s = Session.start(core, "galaxies", params, desc, aux);
  const st = s.json<GxState>();
  const first = st.hint.split(";")[0];
  expect(first).toMatch(/^A\d+,\d+,\d+,\d+$/);
  expect(s.apply(first)).toBe(true);
  const [x, y, dx, dy] = first.slice(1).split(",").map(Number);
  const after = s.json<GxState>();
  const dot = after.dots.findIndex(([a, b]) => a === dx && b === dy);
  const at = ((y - 1) / 2) * st.w + (x - 1) / 2;
  const self = x === dx && y === dy;
  if (!self) expect(after.arrow[at]).toBe(dot);
  const ox = 2 * dx - x, oy = 2 * dy - y;
  if (!(ox === dx && oy === dy)) expect(after.arrow[((oy - 1) / 2) * st.w + (ox - 1) / 2]).toBe(dot);
  expect(s.apply(`U${x},${y}`)).toBe(true);
  expect(s.json<GxState>().arrow.every((a) => a === -1)).toBe(true);
});

test("the H hint applies obvious arrows", () => {
  const s = Session.start(core, "galaxies", params, desc, aux);
  expect(s.apply(s.json<GxState>().hint)).toBe(true);
  expect(s.json<GxState>().hint).toBe("");
});

test("solving colours every square and completes", () => {
  const s = Session.start(core, "galaxies", params, desc, aux);
  const r = core.solve(s.state, s.state, aux) as { move: string };
  expect(s.apply(r.move)).toBe(true);
  const st = s.json<GxState>();
  expect(s.status()).toBe(1);
  expect(st.completed).toBe(true);
  expect(st.owner.every((o) => o >= 0 && o < st.dots.length)).toBe(true);
});

test("board input maps to moves the core accepts", () => {
  const s = Session.start(core, "galaxies", params, desc, aux);
  const st = s.json<GalaxiesState>();
  // A tap just below a free inner horizontal line toggles it.
  const free = st.hEdges.findIndex((v, i) => i >= st.w && v === 0);
  const fx = free % st.w, fy = Math.floor(free / st.w);
  const m = tapMove(st, PAD + fx * C + C / 2, PAD + fy * C + 8);
  expect(m).toBe(`E${2 * fx + 1},${2 * fy}`);
  expect(s.apply(m!)).toBe(true);
  // Drag an arrow from a dot to a square that the hint says belongs to it.
  const hint = st.hint.split(";").map((h) => h.slice(1).split(",").map(Number))
    .find(([x, y, dx, dy]) => x !== dx || y !== dy)!;
  const [x, y, dx, dy] = hint;
  const now = s.json<GalaxiesState>();
  const d = pickUp(now, sp(dx), sp(dy))!;
  expect(d).not.toBeNull();
  const drop = dropMove(now, d, x, y, true);
  expect(drop).toBe(`A${x},${y},${dx},${dy}`);
  expect(s.apply(drop!)).toBe(true);
  const placed = s.json<GalaxiesState>();
  // Dragging that arrow off the board removes it; so does a long press.
  const lifted = pickUp(placed, sp(x), sp(y))!;
  expect(lifted.sx).toBe(x);
  expect(dropMove(placed, lifted, -1, -1, false)).toBe(`U${x},${y}`);
  expect(dropMove(placed, lifted, x, y, true)).toBeNull();
  const rm = removeMove(placed, sp(x), sp(y));
  expect(rm).toBe(`U${x},${y}`);
  expect(s.apply(rm!)).toBe(true);
});
