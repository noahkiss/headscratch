// A JavaScript API over one game's WebAssembly module (see wasm/shim.c).
//
//   const core = await loadCore(createPuzzleCore);
//   const { desc, aux } = core.newDesc(core.defaultParams(), "seed");
//   const state = core.newGame(params, desc);
//
// A State owns C memory: call free() when done with it.

export async function loadCore(factory, options = {}) {
  return new PuzzleCore(await factory(options));
}

export class State {
  constructor(core, ptr) {
    this.core = core;
    this.ptr = ptr;
  }
  status() {
    return this.core.m._hs_status(this.ptr);
  }
  move(move) {
    return this.core.withStrings([move], ([m]) => {
      const ptr = this.core.m._hs_execute_move(this.ptr, m);
      return ptr ? new State(this.core, ptr) : null;
    });
  }
  free() {
    if (this.ptr) this.core.m._hs_free_game(this.ptr);
    this.ptr = 0;
  }
}

export class PuzzleCore {
  constructor(module) {
    this.m = module;
  }

  // Read a C string the caller owns, then free it. 0 becomes null.
  take(ptr) {
    if (!ptr) return null;
    const s = this.m.UTF8ToString(ptr);
    this.m._hs_free(ptr);
    return s;
  }

  // Pass JS strings (or null) to fn as C strings, freed afterwards.
  withStrings(strings, fn) {
    const ptrs = strings.map((s) => (s == null ? 0 : this.m.stringToNewUTF8(s)));
    try {
      return fn(ptrs);
    } finally {
      for (const p of ptrs) if (p) this.m._free(p);
    }
  }

  // Call fn with a pointer to a char* out-slot; returns [result, outString].
  withOut(fn) {
    const slot = this.m._malloc(4);
    this.m.setValue(slot, 0, "*");
    try {
      const result = fn(slot);
      return [result, this.take(this.m.getValue(slot, "*"))];
    } finally {
      this.m._free(slot);
    }
  }

  get name() {
    return this.m.UTF8ToString(this.m._hs_game_name());
  }
  get canSolve() {
    return this.m._hs_can_solve() !== 0;
  }
  defaultParams() {
    return this.take(this.m._hs_default_params());
  }
  presets() {
    const text = this.take(this.m._hs_presets()) ?? "";
    return text
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [title, params] = line.split("\t");
        return { title, params };
      });
  }
  // Returns null when valid, else an error message.
  validateParams(params, full = true) {
    return this.withStrings([params], ([p]) =>
      this.take(this.m._hs_validate_params(p, full ? 1 : 0)),
    );
  }
  canonicalParams(params, full = true) {
    return this.withStrings([params], ([p]) =>
      this.take(this.m._hs_canonical_params(p, full ? 1 : 0)),
    );
  }
  // Generate a puzzle. aux is upstream's private solution data, for solve().
  newDesc(params, seed) {
    return this.withStrings([params, seed], ([p, s]) => {
      const [descPtr, aux] = this.withOut((slot) => this.m._hs_new_desc(p, s, slot));
      const desc = this.take(descPtr);
      if (desc == null) throw new Error(`invalid params: ${params}`);
      return { desc, aux };
    });
  }
  // Returns null when valid, else an error message.
  validateDesc(params, desc) {
    return this.withStrings([params, desc], ([p, d]) =>
      this.take(this.m._hs_validate_desc(p, d)),
    );
  }
  newGame(params, desc) {
    return this.withStrings([params, desc], ([p, d]) => {
      const ptr = this.m._hs_new_game(p, d);
      return ptr ? new State(this, ptr) : null;
    });
  }
  // Returns { move } or { error }. Apply the move with State.move().
  solve(orig, curr, aux = null) {
    return this.withStrings([aux], ([a]) => {
      const [movePtr, error] = this.withOut((slot) =>
        this.m._hs_solve(orig.ptr, curr.ptr, a, slot),
      );
      const move = this.take(movePtr);
      return move != null ? { move } : { error };
    });
  }
  textFormat(params, state) {
    return this.withStrings([params], ([p]) =>
      this.take(this.m._hs_text_format(p, state.ptr)),
    );
  }
}
