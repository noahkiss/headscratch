// Cube: rolls pick up and drop blue, the roll frames are exported, rolls off the grid are rejected.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("cube");

interface Face { f: number; pts: number[]; n: number[] }
interface CubeState {
  box: number[]; squares: number[][]; blue: number[]; current: number; cx: number; cy: number;
  shape: number; canMove: number[]; nfaces: number; faceColours: number[];
  faces: Face[]; roll: Face[][] | null; moves: number; completed: number;
}
const DIRS = ["L", "R", "U", "D"];

function start(params: string, seed = "cube-test") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "cube", params, desc, aux);
}

test("has no solver", () => {
  expect(core.canSolve).toBe(false);
});

test.each(core.presets())("$title: rolls and exports its pose", ({ params }) => {
  const s = start(params);
  const st = s.json<CubeState>();
  expect(st.roll).toBeNull();
  expect(st.faceColours).toHaveLength(st.nfaces);
  expect(st.faces.length).toBeGreaterThan(0);
  expect(st.blue.filter((b) => b).length).toBe(st.nfaces); // one blue square per face
  // Roll along every legal direction, and check off-grid directions are refused.
  for (let i = 0; i < 4; i++) {
    const ok = s.apply(DIRS[i]);
    expect(ok).toBe(st.canMove[i] === 1);
    if (ok) {
      const after = s.json<CubeState>();
      expect(after.current).not.toBe(st.current);
      expect(after.roll).toHaveLength(10);
      expect(after.moves).toBe(1);
      s.undo();
    }
  }
});

test("blue moves between the grid and the bottom face", () => {
  const s = start("c4x4");
  let st = s.json<CubeState>();
  const total = () => st.blue.filter((b) => b).length + st.faceColours.filter((b) => b).length;
  const n = total();
  for (let i = 0; i < 30; i++) {
    const d = DIRS.findIndex((_, k) => st.canMove[(k + i) % 4]) ;
    expect(s.apply(DIRS[(d + i) % 4])).toBe(true);
    st = s.json<CubeState>();
    expect(total()).toBe(n);
  }
  expect(s.apply("X")).toBe(false);
});

test.each(core.presets())("$title: the roll starts from the old resting pose", ({ params }) => {
  const s = start(params, "roll-pose");
  const before = s.json<CubeState>();
  const d = before.canMove.findIndex((c) => c);
  expect(s.apply(DIRS[d])).toBe(true);
  const first = s.json<CubeState>().roll![0];
  const byFace = (fs: Face[]) => [...fs].sort((a, b) => a.f - b.f);
  const a = byFace(before.faces), b = byFace(first);
  expect(b.map((f) => f.f)).toEqual(a.map((f) => f.f));
  b.forEach((f, i) => f.pts.forEach((v, k) => expect(v).toBeCloseTo(a[i].pts[k], 3)));
});
