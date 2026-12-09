// Runs generation and solving off the main thread.
import { loadCore } from "./modules";
import type { DistributiveOmit, WorkerRequest, WorkerResponse } from "./rpc";

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  const reply = (r: DistributiveOmit<WorkerResponse, "id">) =>
    (self as unknown as Worker).postMessage({ id: req.id, ...r });
  try {
    const core = await loadCore(req.game);
    if (req.op === "generate") {
      reply({ ok: true, value: core.newDesc(req.params, req.seed) });
    } else if (req.op === "solve") {
      const start = core.newGame(req.params, req.desc);
      if (!start) throw new Error("invalid game description");
      let cur = start;
      for (const m of req.moves) {
        const next = cur.move(m);
        if (!next) throw new Error(`move rejected: ${m}`);
        if (cur !== start) cur.free();
        cur = next;
      }
      const r = core.solve(start, cur, req.aux);
      if (cur !== start) cur.free();
      start.free();
      if ("error" in r) reply({ ok: false, error: r.error });
      else reply({ ok: true, value: r.move });
    }
  } catch (err) {
    reply({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
