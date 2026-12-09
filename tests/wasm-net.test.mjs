// Round-trip Net through the WebAssembly core: generate, validate,
// play a move, reject a bad move, solve, and reach the solved status.
// Needs build/wasm/net.mjs: run scripts/build-wasm.sh net first.
import assert from "node:assert/strict";
import { test } from "node:test";

import createPuzzleCore from "../build/wasm/net.mjs";
import { loadCore } from "../wasm/core.mjs";

const core = await loadCore(createPuzzleCore);

test("names the game and lists presets", () => {
  assert.equal(core.name, "Net");
  assert.ok(core.canSolve);
  const presets = core.presets();
  assert.ok(presets.length >= 8);
  for (const { params } of presets) assert.equal(core.validateParams(params), null);
});

test("rejects bad params and descriptions", () => {
  assert.match(core.validateParams("1x1"), /./);
  assert.match(core.validateDesc("5x5", "zzz"), /./);
  assert.equal(core.newGame("5x5", "zzz"), null);
});

test("generation is deterministic for a seed", () => {
  const a = core.newDesc("5x5", "headscratch");
  const b = core.newDesc("5x5", "headscratch");
  assert.equal(a.desc, b.desc);
  assert.notEqual(core.newDesc("5x5", "other").desc, a.desc);
});

for (const { title, params } of core.presets()) {
  test(`round-trips preset ${title}`, () => {
    const { desc, aux } = core.newDesc(params, `seed-${title}`);
    assert.equal(core.validateDesc(params, desc), null);

    const start = core.newGame(params, desc);
    assert.ok(start);
    assert.equal(start.status(), 0);

    // A legal rotation of tile (0,0), and a move off the board.
    const rotated = start.move("A0,0");
    assert.ok(rotated);
    assert.equal(start.move("A99,99"), null);

    // Solve from the moved state, with and without aux.
    for (const a of [aux, null]) {
      const { move, error } = core.solve(start, rotated, a);
      assert.equal(error, undefined);
      const solved = rotated.move(move);
      assert.ok(solved, `solve move applies: ${move.slice(0, 40)}`);
      assert.equal(solved.status(), 1);
      solved.free();
    }
    rotated.free();
    start.free();
  });
}
