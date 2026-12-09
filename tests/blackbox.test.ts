// Black Box hides its balls: the exporter must not show them until upstream
// reveals them, and upstream's Solve reveals them as a loss.
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("blackbox");

interface Laser { x: number; y: number; kind: number; n: number; exit: number; wrong: boolean; omitted: boolean }
interface BB {
  w: number; h: number; guesses: number; canReveal: boolean; reveal: boolean; justWrong: boolean;
  nRight: number; nWrong: number; nMissed: number; arena: number[]; lasers: Laser[];
}

const params = "w8h8m5M5";

function start(seed = "bb") {
  const { desc, aux } = core.newDesc(params, seed);
  return Session.start(core, "blackbox", params, desc, aux);
}

/** The real balls, read from a revealed copy of the game. */
function answer(s: Session): number[] {
  const r = s.state.move("S")!;
  const st = r.json<BB>();
  r.free();
  return st.arena.flatMap((v, i) => (v & 1 ? [i] : []));
}

describe("blackbox", () => {
  test("hides the balls until reveal", () => {
    const s = start();
    const st = s.json<BB>();
    expect(st.arena.every((v) => (v & 1) === 0)).toBe(true);
    expect(st.lasers.length).toBe(2 * (st.w + st.h));
    expect(st.lasers.every((l) => l.kind === 0)).toBe(true);
    expect(answer(s).length).toBe(5);
  });

  test("fires lasers and pairs their ends", () => {
    const s = start();
    for (let i = 0; i < 32; i++) {
      if (s.json<BB>().lasers[i].kind === 0) expect(s.apply(`F${i}`)).toBe(true);
    }
    const st = s.json<BB>();
    expect(st.lasers.every((l) => l.kind > 0)).toBe(true);
    for (const [i, l] of st.lasers.entries()) {
      if (l.kind === 1) {
        expect(st.lasers[l.exit].exit).toBe(i);
        expect(st.lasers[l.exit].n).toBe(l.n);
      } else expect(l.exit).toBe(-1);
    }
    expect(s.apply("F0")).toBe(false); // already fired
    expect(s.apply("F99")).toBe(false);
  });

  test("marks, locks, and locks a row or column", () => {
    const s = start();
    expect(s.apply("T1,1")).toBe(true);
    expect(s.json<BB>().arena[0] & 2).toBe(2);
    expect(s.json<BB>().guesses).toBe(1);
    expect(s.apply("LB2,1")).toBe(true);
    expect(s.json<BB>().arena[1] & 4).toBe(4);
    expect(s.apply("LC3")).toBe(true);
    const st = s.json<BB>();
    for (let y = 0; y < 8; y++) expect(st.arena[y * 8 + 2] & 4).toBe(4);
    expect(s.apply("LR2")).toBe(true);
    expect(s.apply("T0,0")).toBe(false);
    expect(s.apply("R")).toBe(false); // too few balls marked
  });

  test("a wrong check marks a laser and keeps the balls hidden", () => {
    const s = start();
    const real = new Set(answer(s));
    let marked = 0;
    for (let i = 0; marked < 5; i++) {
      if (!real.has(i)) { s.apply(`T${(i % 8) + 1},${Math.floor(i / 8) + 1}`); marked++; }
    }
    expect(s.json<BB>().canReveal).toBe(true);
    expect(s.apply("R")).toBe(true);
    const st = s.json<BB>();
    expect(st.justWrong).toBe(true);
    expect(st.reveal).toBe(false);
    expect(st.lasers.some((l) => l.wrong || l.omitted)).toBe(true);
    expect(st.arena.every((v) => (v & 1) === 0)).toBe(true);
    expect(s.status()).toBe(0);
    // The next move clears the marks.
    s.apply("LB1,1");
    expect(s.json<BB>().justWrong).toBe(false);
  });

  test("the right balls win", () => {
    const s = start();
    for (const i of answer(s)) expect(s.apply(`T${(i % 8) + 1},${Math.floor(i / 8) + 1}`)).toBe(true);
    expect(s.apply("R")).toBe(true);
    const st = s.json<BB>();
    expect(st.reveal).toBe(true);
    expect(st.nRight).toBe(5);
    expect(s.status()).toBe(1);
  });

  test("Solve reveals the answer and counts as a loss", () => {
    const s = start();
    const r = core.solve(s.state, s.state, s.saved.aux);
    expect(r).toEqual({ move: "S" });
    expect(s.apply("S")).toBe(true);
    const st = s.json<BB>();
    expect(st.reveal).toBe(true);
    expect(st.nMissed).toBe(5);
    expect(st.arena.filter((v) => v & 1).length).toBe(5);
    expect(s.status()).toBe(-1);
    expect(s.apply("T1,1")).toBe(false);
  });
});
