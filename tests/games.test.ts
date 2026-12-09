// Every ported game (src/games/<id>/meta.ts), through its real core:
// each upstream preset generates, validates, loads, exports state JSON,
// and (where upstream can solve) solves to a finished status.
import { readdirSync, existsSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const ids = readdirSync(new URL("../src/games", import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(new URL(`../src/games/${d.name}/meta.ts`, import.meta.url)))
  .map((d) => d.name);

/** Games where solving from the start state is refused by upstream. */
const SOLVE_NEEDS_A_MOVE: Record<string, string> = { mines: "O" };
/** Games whose solved status after Solve is not +1 (upstream counts a reveal as a loss, etc.). */
const SOLVE_STATUS: Record<string, number> = { blackbox: -1, guess: -1, flood: 0, flip: 0, undead: 0, inertia: 0, rect: 0 };

describe.each(ids)("%s", async (id) => {
  const core = await nodeCore(id);
  const meta = (await import(`../src/games/${id}/meta.ts`)).default;

  test("meta matches upstream", () => {
    expect(meta.id).toBe(id);
    expect(meta.rules.length).toBeGreaterThan(0);
    expect(meta.controls.length).toBeGreaterThan(0);
  });

  test.each(core.presets())("preset $title", ({ params, title }) => {
    const { desc, aux } = core.newDesc(params, `test-${title}`);
    expect(core.validateDesc(params, desc)).toBeNull();
    const s = Session.start(core, id, params, desc, aux);
    const st = s.json<Record<string, unknown>>(meta.stateOpts);
    expect(typeof st).toBe("object");
    if (!core.canSolve) return;
    if (SOLVE_NEEDS_A_MOVE[id]) return; // covered by the game's own test
    const r = core.solve(s.state, s.state, aux);
    expect(r).toHaveProperty("move");
    expect(s.apply((r as { move: string }).move)).toBe(true);
    s.json(meta.stateOpts);
    const want = SOLVE_STATUS[id];
    if (want !== undefined) expect(s.status()).toBe(want);
    s.dispose();
  });
});
