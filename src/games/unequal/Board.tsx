import "./board.css";
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { BoardFrame, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import { EntryPad, PencilMarks, SelectionMark, useEntry } from "./entry";

interface UnequalState {
  order: number;
  adjacent: boolean;
  completed: boolean;
  grid: number[];
  immutable: number[];
  pencil: number[];
  adj: number[];
  errDir: number[];
  spent: number[];
  errors: number[];
}

const C = 100; // cell size
const G = 40; // gap between cells, where the clues sit
const P = C + G; // cell pitch
const PAD = 10;
const REACH = 16; // a tap this close to a clue's gap counts as the gap
// Direction bits (up, right, down, left), steps, and upstream's F_SPENT flag.
const DIRS = [
  { bit: 1, dx: 0, dy: -1, spent: 1024 },
  { bit: 2, dx: 1, dy: 0, spent: 2048 },
  { bit: 4, dx: 0, dy: 1, spent: 4096 },
  { bit: 8, dx: -1, dy: 0, spent: 8192 },
];
const UP = 0, RIGHT = 1, DOWN = 2, LEFT = 3;

export default function UnequalBoard(p: BoardProps<UnequalState>) {
  const s = p.state;
  const n = s.order;
  const svg = useRef<SVGSVGElement>(null);
  const entry = useEntry(
    { w: n, h: n, max: n, grid: s.grid, pencil: s.pencil, immutable: s.immutable }, p.move, p.locked,
    [{ label: "All ✎", key: "m", move: "M" }, { label: "Hint", key: "h", move: "H" }],
  );
  const done = p.status > 0;

  // Upstream's H can fill the whole grid without marking it complete; its
  // completion check runs only when a digit is entered. Re-enter one digit
  // so that a grid Hint finished counts as solved.
  useEffect(() => {
    if (p.lastChange !== "H" || p.status !== 0 || p.locked) return;
    if (s.grid.some((v) => !v) || s.errors.some((e) => e) || s.errDir.some((e) => e)) return;
    const i = s.immutable.findIndex((v) => !v);
    if (i >= 0) p.move(`R${i % n},${Math.floor(i / n)},${s.grid[i]}`);
  }, [s, p.lastChange]);

  const at = (x: number, y: number) => y * n + x;
  const has = (x: number, y: number, d: number) => x >= 0 && y >= 0 && x < n && y < n && !!(s.adj[at(x, y)] & DIRS[d].bit);

  /** The F move for the clue on side d of cell (x, y), or null: upstream's rule for which cell owns it. */
  function spentMove(x: number, y: number, d: number): string | null {
    const { dx, dy } = DIRS[d];
    const nx = x + dx, ny = y + dy, back = (d + 2) % 4;
    if (nx < 0 || ny < 0 || nx >= n || ny >= n) return null;
    if (!has(x, y, d) && !has(nx, ny, back)) return null;
    const self = s.adjacent ? dx >= 0 && dy >= 0 : has(x, y, d);
    return self ? `F${x},${y},${DIRS[d].spent}` : `F${nx},${ny},${DIRS[back].spent}`;
  }

  /** Split a coordinate into a cell index and whether it lies in the gap after it. */
  function axis(v: number): { i: number; gap: boolean; near: -1 | 0 | 1 } {
    const r = v - PAD, i = Math.floor(r / P), off = r - i * P;
    if (off >= C) return { i, gap: true, near: 0 };
    return { i, gap: false, near: off < REACH ? -1 : off > C - REACH ? 1 : 0 };
  }

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const ax = axis(e.x), ay = axis(e.y);
    if (ax.gap && ay.gap) return;
    if (ay.gap && ax.i >= 0 && ax.i < n) {
      const m = spentMove(ax.i, ay.i, DOWN);
      if (m) p.move(m);
      return;
    }
    if (ax.gap && ay.i >= 0 && ay.i < n) {
      const m = spentMove(ax.i, ay.i, RIGHT);
      if (m) p.move(m);
      return;
    }
    if (ax.i < 0 || ay.i < 0 || ax.i >= n || ay.i >= n) return;
    // Near a cell edge with a clue on it: treat it as a tap on the clue.
    const edge = ay.near ? (ay.near < 0 ? UP : DOWN) : ax.near ? (ax.near < 0 ? LEFT : RIGHT) : -1;
    if (edge >= 0 && !e.secondary) {
      const m = spentMove(ax.i, ay.i, edge);
      if (m) return void p.move(m);
    }
    entry.tap(ax.i, ay.i, e.secondary);
  });

  function onKeyDown(e: KeyboardEvent) {
    if (e.shiftKey && entry.sel && !p.locked) {
      // Shift+arrow ticks off the clue on that side of the cursor.
      const d = ({ ArrowUp: UP, ArrowRight: RIGHT, ArrowDown: DOWN, ArrowLeft: LEFT } as const)[e.key];
      if (d !== undefined) {
        e.preventDefault();
        const m = spentMove(entry.sel.x, entry.sel.y, d);
        if (m) p.move(m);
        return;
      }
    }
    if (entry.key(e)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  const sel = done ? null : entry.sel;
  const ox = (x: number) => PAD + x * P;
  const cells: JSX.Element[] = [];
  const text: JSX.Element[] = [];
  const clues: JSX.Element[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = at(x, y);
      const related = sel && (sel.x === x || sel.y === y);
      cells.push(
        <rect key={i} class={`tile-bg cell${s.immutable[i] ? " given" : ""}${related ? " related" : ""}`}
          x={ox(x)} y={ox(y)} width={C} height={C} rx={16} />,
      );
      const v = s.grid[i];
      if (v) {
        text.push(
          <text key={`d${i}`} class={`digit${s.immutable[i] ? " clue" : ""}${s.errors[i] ? " error" : ""}`}
            x={ox(x) + C / 2} y={ox(y) + C / 2} dy="0.36em" font-size={C * 0.56}>{v}</text>,
        );
      } else if (s.pencil[i]) {
        text.push(<PencilMarks key={`p${i}`} x={ox(x)} y={ox(y)} size={C} mask={s.pencil[i]} max={n} />);
      }
      for (let d = 0; d < 4; d++) {
        const { bit, dx, dy } = DIRS[d];
        const state = `${s.errDir[i] & bit ? " error" : s.spent[i] & bit ? " spent" : ""}`;
        // The centre of the gap on side d.
        const cx = ox(x) + C / 2 + dx * (C + G) / 2, cy = ox(y) + C / 2 + dy * (C + G) / 2;
        if (s.adjacent) {
          if (d !== RIGHT && d !== DOWN) continue;
          if (!(s.adj[i] & bit) && !(s.errDir[i] & bit)) continue;
          const len = C * 0.62, th = 12;
          clues.push(
            <rect key={`a${i}-${d}`} class={`bar${s.adj[i] & bit ? "" : " missing"}${state}`}
              x={cx - (dx ? th : len) / 2} y={cy - (dx ? len : th) / 2} width={dx ? th : len} height={dx ? len : th} rx={th / 2} />,
          );
        } else if (s.adj[i] & bit) {
          // This cell is greater: the sign points at the neighbour.
          const k = 11, w = 15;
          const tip = `${cx + dx * k},${cy + dy * k}`;
          const a1 = `${cx - dx * k + dy * w},${cy - dy * k + dx * w}`;
          const a2 = `${cx - dx * k - dy * w},${cy - dy * k - dx * w}`;
          clues.push(<polyline key={`g${i}-${d}`} class={`gt${state}`} points={`${a1} ${tip} ${a2}`} />);
        }
      }
    }
  }

  const size = n * P - G + PAD * 2;
  return (
    <div class="board-with-pad">
      <BoardFrame
        width={size}
        height={size}
        label={`${s.adjacent ? "Adjacent" : "Unequal"}, ${n} by ${n}`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`unequal${s.adjacent ? " adjacent" : ""}${done ? " solved" : ""}`}
      >
        <g class="cells">{cells}</g>
        {sel && <SelectionMark x={ox(sel.x)} y={ox(sel.y)} size={C} pencil={entry.pencil} />}
        <g class="clues">{clues}</g>
        <g class="text">{text}</g>
      </BoardFrame>
      <EntryPad entry={entry} max={n} disabled={p.locked} svg={svg} move={p.move} />
    </div>
  );
}
