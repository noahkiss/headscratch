// One game in play: the upstream states, the move history, undo and redo.
// Moves go through upstream's execute_move; the board reads state JSON.
import type { PuzzleCore, State } from "../core/core";

export interface SavedGame {
  game: string;
  params: string;
  /** The description play started from (Mines replaces it after the first click). */
  desc: string;
  aux: string | null;
  moves: string[];
  /** How many of `moves` are applied; the rest are redo. */
  pos: number;
  elapsedMs: number;
  usedSolve: boolean;
  /** Set once the puzzle reached a solved status. */
  finished: boolean;
  savedAt: number;
}

export class Session {
  private states: State[];
  private constructor(
    readonly core: PuzzleCore,
    readonly saved: SavedGame,
    start: State,
  ) {
    this.states = [start];
  }

  static start(core: PuzzleCore, game: string, params: string, desc: string, aux: string | null): Session {
    const st = core.newGame(params, desc);
    if (!st) throw new Error(core.validateDesc(params, desc) ?? "invalid game");
    return new Session(core, {
      game, params, desc, aux, moves: [], pos: 0, elapsedMs: 0,
      usedSolve: false, finished: false, savedAt: Date.now(),
    }, st);
  }

  /** Rebuild a saved game by replaying its moves. Throws if it no longer applies. */
  static restore(core: PuzzleCore, saved: SavedGame): Session {
    const s = Session.start(core, saved.game, saved.params, saved.desc, saved.aux);
    Object.assign(s.saved, saved, { moves: [], pos: 0 });
    for (const m of saved.moves) if (!s.apply(m)) throw new Error(`saved move rejected: ${m}`);
    while (s.saved.pos > saved.pos) s.undo();
    return s;
  }

  get state(): State {
    return this.states[this.saved.pos];
  }
  get params(): string {
    return this.saved.params;
  }
  status(): number {
    return this.state.status();
  }
  json<T>(opts = ""): T {
    return this.state.json<T>(opts);
  }
  canUndo(): boolean {
    return this.saved.pos > 0;
  }
  canRedo(): boolean {
    return this.saved.pos < this.saved.moves.length;
  }

  /** Apply a move. Returns false (and changes nothing) if upstream rejects it. */
  apply(move: string): boolean {
    const next = this.state.move(move);
    if (!next) return false;
    const superseded = this.core.takeSupersededDesc();
    if (superseded && this.saved.pos === 0) this.saved.desc = superseded;
    for (const st of this.states.splice(this.saved.pos + 1)) st.free();
    this.saved.moves.splice(this.saved.pos);
    this.states.push(next);
    this.saved.moves.push(move);
    this.saved.pos++;
    if (next.status() > 0) this.saved.finished = true;
    return true;
  }

  undo(): boolean {
    if (!this.canUndo()) return false;
    this.saved.pos--;
    return true;
  }

  redo(): boolean {
    if (!this.canRedo()) return false;
    this.saved.pos++;
    return true;
  }

  /** Back to the start, keeping the moves as redo. */
  restart(): void {
    this.saved.pos = 0;
  }

  /** The applied moves, for the solver. */
  appliedMoves(): string[] {
    return this.saved.moves.slice(0, this.saved.pos);
  }

  snapshot(): SavedGame {
    return { ...this.saved, moves: [...this.saved.moves], savedAt: Date.now() };
  }

  dispose(): void {
    for (const st of this.states) st.free();
    this.states = [];
  }
}
