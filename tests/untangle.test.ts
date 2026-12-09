// Untangle through the core: point moves in rational coordinates,
// crossing marks, rejects, and solving with the aux string.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("untangle");

interface UntangleState {
  n: number; size: number; x: number[]; y: number[]; edges: [number, number][];
  crossed: number[]; completed: boolean; cheated: boolean;
}

const params = "6";
const { desc, aux } = core.newDesc(params, "untangle-test");
const start = () => Session.start(core, "untangle", params, desc, aux);

describe("untangle", () => {
  test("exports points inside the board and crossed edges", () => {
    const st = start().json<UntangleState>();
    expect(st.x).toHaveLength(6);
    for (let i = 0; i < st.n; i++) {
      expect(st.x[i]).toBeGreaterThanOrEqual(0);
      expect(st.x[i]).toBeLessThan(st.size);
    }
    expect(st.crossed).toHaveLength(st.edges.length);
    expect(st.crossed.some(Boolean)).toBe(true);
    expect(st.completed).toBe(false);
  });

  test("moves a point to a rational position", () => {
    const s = start();
    expect(s.apply("P0:1250,2500/1000")).toBe(true);
    const st = s.json<UntangleState>();
    expect(st.x[0]).toBeCloseTo(1.25);
    expect(st.y[0]).toBeCloseTo(2.5);
  });

  test("rejects bad moves", () => {
    const s = start();
    expect(s.apply("P9:1,1/1")).toBe(false);
    expect(s.apply("P0:1,1/0")).toBe(false);
    expect(s.apply("Q0:1,1/1")).toBe(false);
  });

  test("moving points to the solution's places untangles it", () => {
    const s = start();
    // aux is "S;P0:x,y/d;..." with the generator's planar layout.
    expect(s.apply(aux!.replace(/^S;/, ""))).toBe(true);
    const st = s.json<UntangleState>();
    expect(st.crossed.every((c) => c === 0)).toBe(true);
    expect(s.status()).toBe(1);
    expect(st.cheated).toBe(false);
  });

  test("solves only with the aux string", () => {
    const s = start();
    expect("error" in core.solve(s.state, s.state, null)).toBe(true);
    const r = core.solve(s.state, s.state, aux) as { move: string };
    expect(s.apply(r.move)).toBe(true);
    expect(s.status()).toBe(1);
    expect(s.json<UntangleState>().cheated).toBe(true);
  });
});
