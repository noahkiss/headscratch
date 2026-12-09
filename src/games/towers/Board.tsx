import "./board.css";
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { BoardFrame, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import { EntryPad, PencilMarks, SelectionMark, useEntry } from "./entry";

interface TowersState {
  w: number;
  completed: boolean;
  grid: number[];
  immutable: number[];
  pencil: number[];
  clues: number[];
  done: number[];
  errors: number[];
  clueErrors: number[];
}

const C = 100; // cell size
const PAD = 8;

/** Where clue i sits, in cell coordinates (-1 and w are outside the grid). */
function cluePos(i: number, w: number): [number, number] {
  if (i < w) return [i, -1];
  if (i < 2 * w) return [i - w, w];
  if (i < 3 * w) return [-1, i - 2 * w];
  return [w, i - 3 * w];
}

export default function TowersBoard(p: BoardProps<TowersState>) {
  const s = p.state;
  const n = s.w;
  const svg = useRef<SVGSVGElement>(null);
  const entry = useEntry({ w: n, h: n, max: n, grid: s.grid, pencil: s.pencil, immutable: s.immutable }, p.move, p.locked);
  const done = p.status > 0;
  // Cell (x, y) is drawn at PAD + (x + 1) * C, leaving a ring of clue cells.
  const ox = (x: number) => PAD + (x + 1) * C;

  const clueAt = (x: number, y: number) => {
    for (let i = 0; i < 4 * n; i++) {
      const [cx, cy] = cluePos(i, n);
      if (cx === x && cy === y) return s.clues[i] ? i : -1;
    }
    return -1;
  };

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const x = Math.floor((e.x - PAD) / C) - 1, y = Math.floor((e.y - PAD) / C) - 1;
    if (x >= 0 && y >= 0 && x < n && y < n) return entry.tap(x, y, e.secondary);
    if (clueAt(x, y) >= 0) p.move(`D${x},${y}`);
  });

  function onKeyDown(e: KeyboardEvent) {
    if (e.shiftKey && entry.sel && !p.locked) {
      // Shift+arrow ticks off the clue at that end of the row or column.
      const { x, y } = entry.sel;
      const to = ({ ArrowLeft: [-1, y], ArrowRight: [n, y], ArrowUp: [x, -1], ArrowDown: [x, n] } as const)[e.key];
      if (to) {
        e.preventDefault();
        if (clueAt(to[0], to[1]) >= 0) p.move(`D${to[0]},${to[1]}`);
        return;
      }
    }
    if (entry.key(e)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  const sel = done ? null : entry.sel;
  const cells: JSX.Element[] = [];
  const text: JSX.Element[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const v = s.grid[i];
      const related = sel && (sel.x === x || sel.y === y);
      cells.push(
        <rect key={i} class={`cell${related ? " related" : ""}`}
          x={ox(x)} y={ox(y)} width={C} height={C} />,
      );
      if (v) {
        // A tower: a fill that rises with the height.
        const bh = (v / n) * (C - 8);
        text.push(
          <g key={`d${i}`} class={`tower${s.immutable[i] ? " given" : ""}${s.errors[i] ? " error" : ""}`}>
            <rect class="block" x={ox(x) + 4} y={ox(y) + C - 4 - bh} width={C - 8} height={bh} rx={8} />
            <text x={ox(x) + C / 2} y={ox(y) + C / 2} dy="0.36em" font-size={C * 0.5}>{v}</text>
          </g>,
        );
      } else if (s.pencil[i]) {
        text.push(<PencilMarks key={`p${i}`} x={ox(x)} y={ox(y)} size={C} mask={s.pencil[i]} max={n} />);
      }
    }
  }

  const clues = s.clues.map((v, i) => {
    if (!v) return null;
    const [x, y] = cluePos(i, n);
    const cx = ox(x) + C / 2, cy = ox(y) + C / 2;
    return (
      <g key={`c${i}`} class={`clue${s.done[i] ? " done" : ""}${s.clueErrors[i] ? " error" : ""}`}>
        <circle cx={cx} cy={cy} r={30} />
        <text x={cx} y={cy} dy="0.36em" font-size={C * 0.4}>{v}</text>
      </g>
    );
  });

  const lines: JSX.Element[] = [];
  for (let k = 1; k < n; k++) {
    lines.push(<line key={`v${k}`} x1={ox(k)} y1={ox(0)} x2={ox(k)} y2={ox(n)} />);
    lines.push(<line key={`h${k}`} x1={ox(0)} y1={ox(k)} x2={ox(n)} y2={ox(k)} />);
  }

  const size = (n + 2) * C + PAD * 2;
  return (
    <div class="board-with-pad">
      <BoardFrame
        width={size}
        height={size}
        label={`Towers, ${n} by ${n}`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`towers${done ? " solved" : ""}`}
      >
        <rect class="frame" x={ox(0) - 6} y={ox(0) - 6} width={n * C + 12} height={n * C + 12} rx={16} />
        <g class="cells">{cells}</g>
        {sel && <SelectionMark x={ox(sel.x)} y={ox(sel.y)} size={C} pencil={entry.pencil} />}
        <g class="lines">{lines}</g>
        <rect class="outline" x={ox(0)} y={ox(0)} width={n * C} height={n * C} rx={4} />
        <g class="text">{text}</g>
        <g class="clues">{clues}</g>
      </BoardFrame>
      <EntryPad entry={entry} max={n} disabled={p.locked} svg={svg} move={p.move} />
    </div>
  );
}
