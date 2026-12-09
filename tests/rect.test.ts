// Rectangles through the core: drag boxes, erase, single lines, solving.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";
import { C, PAD, clickMove, coordRound, dragMove, halfAt, halfOfCell, type RectState } from "../src/games/rect/input";

const core = await nodeCore("rect");
const params = "7x7";
const { desc, aux } = core.newDesc(params, "rect-test");
/** A board point inside cell (x, y), at fraction (fx, fy) of the cell. */
const at = (x: number, y: number, fx = 0.5, fy = 0.5) => halfAt(PAD + (x + fx) * C, PAD + (y + fy) * C);

test("coord_round snaps to corners, centres and edges like upstream", () => {
  expect(coordRound(1.05, 2.95)).toEqual({ x: 2, y: 6 }); // a corner
  expect(coordRound(1.5, 2.4)).toEqual({ x: 3, y: 5 }); // a centre
  expect(coordRound(1.9, 2.5)).toEqual({ x: 4, y: 5 }); // a vertical edge
  expect(coordRound(1.5, 2.1)).toEqual({ x: 3, y: 4 }); // a horizontal edge
});

test("dragging from one centre to another draws a box and clears inside", () => {
  const s = Session.start(core, "rect", params, desc, aux);
  let st = s.json<RectState>();
  const m = dragMove(st, at(1, 1), at(2, 3), false);
  expect(m).toBe("R1,1,2,3");
  expect(s.apply(m!)).toBe(true);
  st = s.json<RectState>();
  expect(st.vEdges[1 * 7 + 1]).toBe(1); // left side of the box
  expect(st.hEdges[4 * 7 + 2]).toBe(1); // bottom side
  expect(st.vEdges[2 * 7 + 2]).toBe(0); // inside stays clear
  // Drawing the same box again changes nothing, so no move is made.
  expect(dragMove(st, at(1, 1), at(2, 3), false)).toBeNull();
  // A box over it, then erasing inside the larger box, keeps the outline.
  expect(s.apply(dragMove(st, at(0, 0), at(3, 3), false)!)).toBe(true);
  s.apply("V2,1"); // a stray line inside
  st = s.json<RectState>();
  const e = dragMove(st, at(0, 0), at(3, 3), true);
  expect(e).toBe("E0,0,4,4");
  expect(s.apply(e!)).toBe(true);
  st = s.json<RectState>();
  expect(st.vEdges[1 * 7 + 2]).toBe(0);
  expect(st.vEdges[0 * 7 + 4]).toBe(1); // outline kept
});

test("a tap toggles the single line it lands on", () => {
  const s = Session.start(core, "rect", params, desc, aux);
  const st = s.json<RectState>();
  expect(clickMove(st, at(2, 2, 0.95, 0.5))).toBe("V3,2");
  expect(clickMove(st, at(2, 2, 0.5, 0.05))).toBe("H2,2");
  expect(clickMove(st, at(2, 2))).toBeNull(); // a centre
  expect(clickMove(st, at(0, 0, 0.5, 0.05))).toBeNull(); // the frame
  expect(s.apply(clickMove(st, at(2, 2, 0.95, 0.5))!)).toBe(true);
  expect(s.json<RectState>().vEdges[2 * 7 + 3]).toBe(1);
  expect(s.apply("V0,0")).toBe(false);
});

test("keyboard boxes use cell centres", () => {
  const s = Session.start(core, "rect", params, desc, aux);
  const st = s.json<RectState>();
  expect(dragMove(st, halfOfCell(4, 4), halfOfCell(6, 5), false)).toBe("R4,4,3,2");
});

test("solving marks every cell correct, but upstream's Solve leaves the status at 0", () => {
  const s = Session.start(core, "rect", params, desc, aux);
  s.apply("R0,0,2,2");
  const r = core.solve(Session.start(core, "rect", params, desc, aux).state, s.state, aux) as { move: string };
  expect(s.apply(r.move)).toBe(true);
  const st = s.json<RectState>();
  expect(st.correct.every((c) => c === 1)).toBe(true);
  expect(st.cheated).toBe(true);
  expect(s.status()).toBe(0);
});

test("finishing by hand completes the puzzle", () => {
  const s = Session.start(core, "rect", params, desc, aux);
  const solved = s.state.move((core.solve(s.state, s.state, aux) as { move: string }).move)!;
  const target = solved.json<RectState>();
  // Toggle every line the solution has, one by one.
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      if (x > 0 && target.vEdges[y * 7 + x]) expect(s.apply(`V${x},${y}`)).toBe(true);
      if (y > 0 && target.hEdges[y * 7 + x]) expect(s.apply(`H${x},${y}`)).toBe(true);
    }
  }
  expect(s.status()).toBe(1);
  solved.free();
});
