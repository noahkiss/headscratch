// Promise wrapper around the core worker (src/core/worker.ts).
export type WorkerRequest = { id: number; game: string } & (
  | { op: "generate"; params: string; seed: string }
  | { op: "solve"; params: string; desc: string; aux: string | null; moves: string[] }
);
export type WorkerResponse = { id: number } & (
  | { ok: true; value: unknown }
  | { ok: false; error: string }
);
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, { resolve(v: unknown): void; reject(e: Error): void }>();

function call<T>(req: DistributiveOmit<WorkerRequest, "id">): Promise<T> {
  if (!worker) {
    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.ok) p.resolve(e.data.value);
      else p.reject(new Error(e.data.error));
    };
  }
  const id = nextId++;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    worker!.postMessage({ id, ...req });
  });
}

export function generate(game: string, params: string, seed: string) {
  return call<{ desc: string; aux: string | null }>({ op: "generate", game, params, seed });
}

export function solve(game: string, params: string, desc: string, aux: string | null, moves: string[]) {
  return call<string>({ op: "solve", game, params, desc, aux, moves });
}
