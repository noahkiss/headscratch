// A typed API over one game's WebAssembly module (see wasm/shim.c).
// A State owns C memory: call free() when done with it.

export interface CoreModule {
  _malloc(n: number): number;
  _free(p: number): void;
  UTF8ToString(p: number): string;
  stringToNewUTF8(s: string): number;
  getValue(p: number, type: string): number;
  setValue(p: number, v: number, type: string): void;
  [name: `_hs_${string}`]: (...args: number[]) => number;
}

export type CoreFactory = (options?: object) => Promise<CoreModule>;

export interface Preset {
  title: string;
  params: string;
}

export class State {
  constructor(
    readonly core: PuzzleCore,
    public ptr: number,
  ) {}
  /** +1 solved, 0 in progress, -1 lost. */
  status(): number {
    return this.core.m._hs_status(this.ptr);
  }
  /** Apply an upstream move string; null if upstream rejects it. */
  move(move: string): State | null {
    return this.core.withStrings([move], ([m]) => {
      const ptr = this.core.m._hs_execute_move(this.ptr, m);
      return ptr ? new State(this.core, ptr) : null;
    });
  }
  /** The game's exporter output (wasm/games/<id>-state.c). */
  json<T = unknown>(opts = ""): T {
    const text = this.core.withStrings([opts], ([o]) =>
      this.core.take(this.core.m._hs_state_json(this.ptr, o)),
    );
    if (text == null) throw new Error(`${this.core.name} has no state exporter`);
    return JSON.parse(text) as T;
  }
  free(): void {
    if (this.ptr) this.core.m._hs_free_game(this.ptr);
    this.ptr = 0;
  }
}

export class PuzzleCore {
  constructor(readonly m: CoreModule) {}

  static async load(factory: CoreFactory): Promise<PuzzleCore> {
    return new PuzzleCore(await factory());
  }

  /** Read a C string the caller owns, then free it. 0 becomes null. */
  take(ptr: number): string | null {
    if (!ptr) return null;
    const s = this.m.UTF8ToString(ptr);
    this.m._hs_free(ptr);
    return s;
  }

  /** Pass JS strings (or null) to fn as C strings, freed afterwards. */
  withStrings<T>(strings: (string | null | undefined)[], fn: (ptrs: number[]) => T): T {
    const ptrs = strings.map((s) => (s == null ? 0 : this.m.stringToNewUTF8(s)));
    try {
      return fn(ptrs);
    } finally {
      for (const p of ptrs) if (p) this.m._free(p);
    }
  }

  /** Call fn with a char** out-slot; returns [result, the string put there]. */
  withOut<T>(fn: (slot: number) => T): [T, string | null] {
    const slot = this.m._malloc(4);
    this.m.setValue(slot, 0, "*");
    try {
      const result = fn(slot);
      return [result, this.take(this.m.getValue(slot, "*"))];
    } finally {
      this.m._free(slot);
    }
  }

  get name(): string {
    return this.m.UTF8ToString(this.m._hs_game_name());
  }
  get canSolve(): boolean {
    return this.m._hs_can_solve() !== 0;
  }
  defaultParams(): string {
    return this.take(this.m._hs_default_params())!;
  }
  presets(): Preset[] {
    const text = this.take(this.m._hs_presets()) ?? "";
    return text
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [title, params] = line.split("\t");
        return { title, params };
      });
  }
  /** null when valid, else upstream's error message. */
  validateParams(params: string, full = true): string | null {
    return this.withStrings([params], ([p]) =>
      this.take(this.m._hs_validate_params(p, full ? 1 : 0)),
    );
  }
  canonicalParams(params: string, full = true): string | null {
    return this.withStrings([params], ([p]) =>
      this.take(this.m._hs_canonical_params(p, full ? 1 : 0)),
    );
  }
  /** Generate a puzzle. aux is upstream's private solution data, for solve(). */
  newDesc(params: string, seed: string): { desc: string; aux: string | null } {
    return this.withStrings([params, seed], ([p, s]) => {
      const [descPtr, aux] = this.withOut((slot) => this.m._hs_new_desc(p, s, slot));
      const desc = this.take(descPtr);
      if (desc == null) throw new Error(`invalid params: ${params}`);
      return { desc, aux };
    });
  }
  /** null when valid, else upstream's error message. */
  validateDesc(params: string, desc: string): string | null {
    return this.withStrings([params, desc], ([p, d]) =>
      this.take(this.m._hs_validate_desc(p, d)),
    );
  }
  newGame(params: string, desc: string): State | null {
    return this.withStrings([params, desc], ([p, d]) => {
      const ptr = this.m._hs_new_game(p, d);
      return ptr ? new State(this, ptr) : null;
    });
  }
  solve(orig: State, curr: State, aux: string | null = null): { move: string } | { error: string } {
    return this.withStrings([aux], ([a]) => {
      const [movePtr, error] = this.withOut((slot) =>
        this.m._hs_solve(orig.ptr, curr.ptr, a, slot),
      );
      const move = this.take(movePtr);
      return move != null ? { move } : { error: error ?? "Unable to solve" };
    });
  }
  textFormat(params: string, state: State): string | null {
    return this.withStrings([params], ([p]) =>
      this.take(this.m._hs_text_format(p, state.ptr)),
    );
  }
  /** The description the last move superseded (Mines' first click), or null. */
  takeSupersededDesc(): string | null {
    return this.take(this.m._hs_take_superseded_desc(0));
  }
}
