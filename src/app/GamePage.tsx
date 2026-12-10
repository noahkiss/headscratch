// The play screen: loads a game's core and board, restores or starts a
// game, and runs the toolbar (new, size, undo, redo, restart, solve).
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { PuzzleCore, Preset } from "../core/core";
import { loadCore } from "../core/modules";
import * as rpc from "../core/rpc";
import { gameInfo, loadBoard } from "../games/registry";
import type { Board } from "../games/types";
import { Session } from "../play/session";
import { deleteSave, getRecord, loadSave, updateRecord, writeSave } from "../store/progress";
import { reduceMotion, useSettings } from "./settings";
import { Example } from "./Example";
import { Icon, Sheet } from "./Sheet";

function seed() {
  const a = new Uint32Array(2);
  crypto.getRandomValues(a);
  return `${a[0].toString(36)}${a[1].toString(36)}`;
}

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m % 60)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

export function GamePage({ id }: { id: string }) {
  const info = gameInfo(id);
  const [settings] = useSettings();
  const [core, setCore] = useState<PuzzleCore | null>(null);
  const [BoardC, setBoard] = useState<Board | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [, setVersion] = useState(0);
  const [busy, setBusy] = useState<string | null>("Loading…");
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"size" | "rules" | null>(null);
  const [lastChange, setLastChange] = useState<string | null>(null);
  const [prev, setPrev] = useState<unknown>(null);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef(0);
  function flash(msg: string) {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3000);
  }
  const sessionRef = useRef<Session | null>(null);
  sessionRef.current = session;

  const presets: Preset[] = useMemo(() => core?.presets() ?? [], [core]);
  const presetName = (params: string) =>
    presets.find((p) => core?.canonicalParams(p.params) === core?.canonicalParams(params))?.title ?? "Custom";

  // Load the core and the board, then restore or start a game.
  useEffect(() => {
    if (!info) return;
    let dead = false;
    setBusy("Loading…");
    Promise.all([loadCore(id), loadBoard(id)])
      .then(async ([c, b]) => {
        if (dead) return;
        setCore(c);
        setBoard(() => b);
        const save = await loadSave(id);
        if (save && !save.finished) {
          try {
            const s = Session.restore(c, save);
            setElapsed(save.elapsedMs);
            setSession(s);
            setBusy(null);
            return;
          } catch {
            await deleteSave(id);
          }
        }
        const rec = await getRecord(id);
        const ps = c.presets();
        const params = rec.lastParams ?? ps[info.defaultPreset ?? 0]?.params ?? c.defaultParams();
        await startNew(c, params);
      })
      .catch((e) => setError(String(e?.message ?? e)));
    return () => {
      dead = true;
      sessionRef.current?.dispose();
    };
  }, [id]);

  async function startNew(c: PuzzleCore, params: string) {
    setBusy("Making a new puzzle…");
    setSheet(null);
    try {
      const { desc, aux } = await rpc.generate(id, params, seed());
      sessionRef.current?.dispose();
      const s = Session.start(c, id, params, desc, aux);
      setSession(s);
      setPrev(null);
      setLastChange(null);
      setElapsed(0);
      await writeSave(s.snapshot());
      await updateRecord(id, (r) => {
        r.played++;
        r.lastParams = params;
      });
    } catch (e) {
      setError(String((e as Error).message ?? e));
    }
    setBusy(null);
  }

  // Best time for the current size.
  useEffect(() => {
    if (session) void getRecord(id).then((r) => setBest(r.best[session.params] ?? null));
  }, [session]);

  const status = session?.status() ?? 0;
  const finished = status !== 0;

  // The timer runs while the page is visible and the game is unfinished.
  // Using Solve also stops it (some games stay at status 0 after a solve).
  const solveUsed = !!session?.saved.usedSolve;
  useEffect(() => {
    if (!session || finished || solveUsed) return;
    let last = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      if (document.visibilityState === "visible") {
        session.saved.elapsedMs += now - last;
        setElapsed(session.saved.elapsedMs);
      }
      last = now;
    }, 1000);
    return () => clearInterval(t);
  }, [session, finished, solveUsed]);

  function changed(s: Session, what: string, before: unknown) {
    setPrev(before);
    setLastChange(what);
    setVersion((v) => v + 1);
    void writeSave(s.snapshot());
  }

  /** A player's own move solved the puzzle: count the win and the time. */
  function won(s: Session) {
    const ms = Math.round(s.saved.elapsedMs);
    void updateRecord(id, (r) => {
      r.won++;
      const b = r.best[s.params];
      if (b == null || ms < b) r.best[s.params] = ms;
    }).then((r) => setBest(r.best[s.params] ?? null));
  }

  const stateJson = useMemo(() => (session ? session.json(info?.stateOpts) : null), [session, session?.saved.pos, lastChange]);

  function move(m: string): boolean {
    const s = sessionRef.current;
    // Upstream decides what a lost game still accepts (Flood plays on); a won game is done.
    if (!s || s.status() > 0) return false;
    const before = stateJson;
    if (!s.apply(m)) return false;
    changed(s, m, before);
    if (s.status() > 0 && !s.saved.usedSolve) won(s);
    return true;
  }
  function undo() {
    const s = sessionRef.current;
    if (s?.undo()) changed(s, "undo", stateJson);
  }
  function redo() {
    const s = sessionRef.current;
    if (s?.redo()) changed(s, "redo", stateJson);
  }
  function restart() {
    const s = sessionRef.current;
    if (!s || !s.canUndo()) return;
    s.restart();
    changed(s, "restart", stateJson);
  }
  async function solve() {
    const s = sessionRef.current;
    if (!s || !core?.canSolve || finished) return;
    setBusy("Solving…");
    try {
      const m = await rpc.solve(id, s.params, s.saved.desc, s.saved.aux, s.appliedMoves());
      const before = stateJson;
      if (s.apply(m)) {
        s.saved.usedSolve = true;
        changed(s, m, before);
      }
    } catch (e) {
      flash((e as Error).message);
    }
    setBusy(null);
  }

  // Keyboard shortcuts for the toolbar.
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (sheet || (e.target as HTMLElement).closest("input, textarea, select")) return;
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if ((e.metaKey || e.ctrlKey) && k === "y") { e.preventDefault(); redo(); }
      else if (e.metaKey || e.ctrlKey || e.altKey) return;
      else if (k === "u") undo();
      else if (k === "r") redo();
      else if (k === "n" && core && session) void startNew(core, session.params);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  });

  if (!info) return <Missing />;

  return (
    <div class="play">
      <header class="topbar">
        <a class="icon-btn" href="/" aria-label="All puzzles"><Icon name="back" /></a>
        <div class="topbar-title">
          <h1>{info.name}</h1>
          {session && (
            <button class="chip" onClick={() => setSheet("size")}>{presetName(session.params)}</button>
          )}
        </div>
        <button class="icon-btn" aria-label="How to play" onClick={() => setSheet("rules")}><Icon name="help" /></button>
      </header>

      <main class="stage">
        {error ? (
          <p class="error">Something went wrong: {error}</p>
        ) : session && BoardC && stateJson ? (
          <div class={`board-wrap${busy ? " busy" : ""}`}>
            <BoardC
              key={session.saved.desc + session.params}
              state={stateJson}
              prev={prev}
              lastChange={lastChange}
              params={session.params}
              status={status}
              move={move}
              locked={!!busy || !!sheet || status > 0}
              reduceMotion={reduceMotion(settings)}
            />
          </div>
        ) : null}
        {busy && <div class="busy-note" role="status"><span class="spinner" />{busy}</div>}
        {toast && !busy && <div class="busy-note toast" role="status">{toast}</div>}
        {session && finished && (
          <div class={`result ${status > 0 ? "won" : "lost"}`} role="status">
            <strong>{status > 0 ? (session.saved.usedSolve ? "Solved for you" : "Solved!") : "Out of luck"}</strong>
            {status > 0 && !session.saved.usedSolve && <span>{formatTime(session.saved.elapsedMs)}{best != null && best >= session.saved.elapsedMs - 1 ? " · best time" : ""}</span>}
            <button class="btn primary" onClick={() => core && startNew(core, session.params)}>New puzzle</button>
          </div>
        )}
      </main>

      <footer class="toolbar">
        <div class="status-line">
          {settings.showTimer && session && <span class="timer">{formatTime(elapsed)}</span>}
          {best != null && settings.showTimer && <span class="best">best {formatTime(best)}</span>}
        </div>
        <div class="tools">
          <button class="tool" onClick={undo} disabled={!session?.canUndo()}><Icon name="undo" /><span>Undo</span></button>
          <button class="tool" onClick={redo} disabled={!session?.canRedo()}><Icon name="redo" /><span>Redo</span></button>
          <button class="tool" onClick={restart} disabled={!session?.canUndo()}><Icon name="restart" /><span>Restart</span></button>
          {core?.canSolve && (
            <button class="tool" onClick={solve} disabled={!session || finished || solveUsed || !!busy}><Icon name="solve" /><span>Solve</span></button>
          )}
          <button class="tool accent" onClick={() => core && session && startNew(core, session.params)} disabled={!!busy && !error}>
            <Icon name="new" /><span>New</span>
          </button>
        </div>
      </footer>

      <Sheet open={sheet === "size"} title="Puzzle size" onClose={() => setSheet(null)}>
        <ul class="preset-list">
          {presets.map((p) => (
            <li key={p.params}>
              <button
                class={`preset${session && core?.canonicalParams(p.params) === core?.canonicalParams(session.params) ? " current" : ""}`}
                onClick={() => core && startNew(core, p.params)}
              >
                {p.title}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
      <Sheet open={sheet === "rules"} title={`How to play ${info.name}`} onClose={() => setSheet(null)}>
        <p class="objective">{info.objective}</p>
        <h3>Rules</h3>
        <ul class="rules">{info.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        {sheet === "rules" && core && BoardC && <Example core={core} info={info} Board={BoardC} />}
        {info.tips && info.tips.length > 0 && (
          <>
            <h3>Getting started</h3>
            <ul class="rules">{info.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
        <h3>Controls</h3>
        <ul class="rules">{info.controls.map((r) => <li key={r}>{r}</li>)}</ul>
        <p class="muted small">U undoes, R redoes and N starts a new puzzle.</p>
      </Sheet>
    </div>
  );
}

export function Missing() {
  return (
    <div class="page narrow">
      <h1>Not found</h1>
      <p>That page does not exist. <a href="/">Back to the puzzles</a>.</p>
    </div>
  );
}
