// Load a game's WebAssembly core in Node for tests.
import { PuzzleCore, type CoreFactory } from "../src/core/core";

export async function nodeCore(id: string): Promise<PuzzleCore> {
  const mod = (await import(`../build/wasm/${id}.mjs`)) as { default: CoreFactory };
  return PuzzleCore.load(mod.default);
}
