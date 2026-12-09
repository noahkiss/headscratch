// Guess hides its code: the exporter must not show it until the game ends.
// Upstream's Solve reveals the code and counts as a loss (status -1).
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("guess");

interface G {
  nColours: number; nPegs: number; nGuesses: number; nextGo: number; solved: number;
  rows: { pegs: number[]; place: number; colour: number }[];
  holds: boolean[]; solution?: number[]; hint?: number[];
}

const params = "c6p4g10Bm";

function start(seed = "g") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "guess", params, desc, aux);
}

function code(s: Session): number[] {
  const r = s.state.move("S")!;
  const c = r.json<G>().solution!;
  r.free();
  return c;
}

describe("guess", () => {
  test("hides the code while playing", () => {
    const s = start();
    const st = s.json<G>();
    expect(st.solution).toBeUndefined();
    expect(st.rows).toEqual([]);
    expect(st.hint).toEqual([1, 1, 1, 1]);
    expect(code(s)).toHaveLength(4);
  });

  test("marks a guess and carries holds", () => {
    const s = start();
    const c = code(s);
    expect(s.apply(`G${c[0]}_,${c[1]},${c[2] % 6 + 1},${c[3] % 6 + 1}`)).toBe(true);
    const st = s.json<G>();
    expect(st.nextGo).toBe(1);
    expect(st.rows[0].place).toBeGreaterThanOrEqual(2);
    expect(st.rows[0].place + st.rows[0].colour).toBeLessThanOrEqual(4);
    expect(st.holds).toEqual([true, false, false, false]);
    expect(st.solution).toBeUndefined();
    expect(st.hint).toBeDefined();
  });

  test("rejects bad guesses", () => {
    const s = start();
    expect(s.apply("G0,1,1,1")).toBe(false); // blanks not allowed here
    expect(s.apply("G7,1,1,1")).toBe(false);
    expect(s.apply("X")).toBe(false);
  });

  test("the right code wins and shows the code", () => {
    const s = start();
    expect(s.apply(`G${code(s).join(",")}`)).toBe(true);
    const st = s.json<G>();
    expect(st.solved).toBe(1);
    expect(st.rows[0].place).toBe(4);
    expect(st.solution).toEqual(code(start()));
    expect(s.status()).toBe(1);
    expect(s.apply("G1,1,1,1")).toBe(false);
  });

  test("running out of rows loses and shows the code", () => {
    const s = start("lose");
    const c = code(s);
    const wrong = c.map((v) => (v % 6) + 1).join(",");
    for (let i = 0; i < 10; i++) expect(s.apply(`G${wrong}`)).toBe(true);
    expect(s.status()).toBe(-1);
    expect(s.json<G>().solution).toEqual(c);
  });

  test("following the hint stays consistent and finds the code", () => {
    const s = start("hint");
    for (let i = 0; i < 10 && s.status() === 0; i++) {
      const h = s.json<G>().hint!;
      expect(s.apply(`G${h.join(",")}`)).toBe(true);
    }
    expect(s.status()).toBe(1);
  });

  test("Solve reveals the code as a loss", () => {
    const s = start();
    expect(core.solve(s.state, s.state, s.saved.aux)).toEqual({ move: "S" });
    expect(s.apply("S")).toBe(true);
    expect(s.status()).toBe(-1);
    expect(s.json<G>().solution).toHaveLength(4);
  });
});
