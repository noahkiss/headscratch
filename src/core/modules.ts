// Lazy loaders for the per-game WebAssembly modules in build/wasm/.
import { PuzzleCore, type CoreFactory } from "./core";

const factories = import.meta.glob<CoreFactory>("../../build/wasm/*.mjs", {
  import: "default",
});

export function coreIds(): string[] {
  return Object.keys(factories).map((k) => k.replace(/^.*\/(\w+)\.mjs$/, "$1"));
}

const cache = new Map<string, Promise<PuzzleCore>>();

/** One core per game per thread, loaded on first use. */
export function loadCore(id: string): Promise<PuzzleCore> {
  let p = cache.get(id);
  if (!p) {
    const f = factories[`../../build/wasm/${id}.mjs`];
    if (!f) return Promise.reject(new Error(`no WebAssembly module for ${id}`));
    p = f().then((factory) => PuzzleCore.load(factory));
    cache.set(id, p);
  }
  return p;
}
