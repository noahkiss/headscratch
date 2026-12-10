// The worked example in "How to play": the game's own board, drawn small
// and inert, for a fixed puzzle and (when upstream can solve it) its
// solution. The meta's caption explains what the example shows.
import { useMemo } from "preact/hooks";
import type { PuzzleCore } from "../core/core";
import type { GameInfo } from "../games/registry";
import type { Board } from "../games/types";

interface Built {
  params: string;
  start: unknown;
  solved: unknown | null;
}

function build(core: PuzzleCore, info: GameInfo): Built | null {
  const ex = info.example ?? {};
  const presets = core.presets();
  const params = ex.params ?? presets[ex.preset ?? 0]?.params ?? core.defaultParams();
  try {
    const { desc, aux } = core.newDesc(params, ex.seed ?? "example");
    const start = core.newGame(params, desc);
    if (!start) return null;
    const startJson = start.json(info.stateOpts);
    let solved: unknown = null;
    if (core.canSolve) {
      const r = core.solve(start, start, aux);
      if ("move" in r) {
        const done = start.move(r.move);
        if (done && done.status() > 0) solved = done.json(info.stateOpts);
        done?.free();
      }
    }
    start.free();
    return { params, start: startJson, solved };
  } catch {
    return null;
  }
}

export function Example({ core, info, Board }: { core: PuzzleCore; info: GameInfo; Board: Board }) {
  const ex = useMemo(() => build(core, info), [core, info]);
  if (!ex) return null;
  const panel = (state: unknown, status: number, label: string) => (
    <figure class="example-panel">
      <div class="example-board board-wrap" inert>
        <Board state={state} prev={null} lastChange={null} params={ex.params} status={status}
          move={() => false} locked reduceMotion />
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
  return (
    <section class="example">
      <h3>Example</h3>
      <div class="example-row">
        {panel(ex.start, 0, "A puzzle")}
        {ex.solved != null && panel(ex.solved, 1, "Its solution")}
      </div>
      {info.example?.caption && (
        <ul class="rules">{info.example.caption.map((c) => <li key={c}>{c}</li>)}</ul>
      )}
    </section>
  );
}
