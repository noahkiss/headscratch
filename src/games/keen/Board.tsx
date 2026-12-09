import "./board.css";
import type { JSX } from "preact";
import { useMemo, useRef } from "preact/hooks";
import { BoardFrame, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import { EntryPad, PencilMarks, SelectionMark, useEntry } from "./entry";

interface KeenState {
  w: number;
  multOnly: boolean;
  completed: boolean;
  grid: number[];
  immutable: number[];
  pencil: number[];
  cage: number[];
  clue: string[];
  errors: number[];
}

const C = 100; // cell size
const PAD = 14;

export default function KeenBoard(p: BoardProps<KeenState>) {
  const s = p.state;
  const n = s.w;
  const svg = useRef<SVGSVGElement>(null);
  const entry = useEntry({ w: n, h: n, max: n, grid: s.grid, pencil: s.pencil, immutable: s.immutable }, p.move, p.locked);
  const done = p.status > 0;

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const x = Math.floor((e.x - PAD) / C), y = Math.floor((e.y - PAD) / C);
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    entry.tap(x, y, e.secondary);
  });

  function onKeyDown(e: KeyboardEvent) {
    if (entry.key(e)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  const sel = done ? null : entry.sel;
  // A cage whose clue is wrong once full: upstream marks its first cell.
  const badCage = new Set(s.cage.filter((c, i) => c === i && s.errors[i] & 2));
  const tint = useMemo(() => cageTints(s.cage, n), [s.cage.join(","), n]);

  const cells: JSX.Element[] = [];
  const thin: JSX.Element[] = [];
  const thick: JSX.Element[] = [];
  const text: JSX.Element[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const ox = PAD + x * C, oy = PAD + y * C;
      const related = sel && (sel.x === x || sel.y === y);
      cells.push(
        <rect key={i} class={`cell t${tint.get(s.cage[i])}${related ? " related" : ""}${badCage.has(s.cage[i]) ? " bad" : ""}`}
          x={ox} y={oy} width={C} height={C} />,
      );
      if (x < n - 1) {
        const line = <line key={`v${i}`} x1={ox + C} y1={oy} x2={ox + C} y2={oy + C} />;
        (s.cage[i] === s.cage[i + 1] ? thin : thick).push(line);
      }
      if (y < n - 1) {
        const line = <line key={`h${i}`} x1={ox} y1={oy + C} x2={ox + C} y2={oy + C} />;
        (s.cage[i] === s.cage[i + n] ? thin : thick).push(line);
      }
      if (s.clue[i]) {
        text.push(
          <text key={`c${i}`} class={`clue${s.errors[i] & 2 ? " error" : ""}`} x={ox + 10} y={oy + 8} dy="0.8em" font-size={C * 0.24}>
            {s.clue[i]}
          </text>,
        );
      }
      const v = s.grid[i];
      if (v) {
        text.push(
          <text key={`d${i}`} class={`digit${s.errors[i] & 1 ? " error" : ""}`} x={ox + C / 2} y={oy + C / 2 + 8} dy="0.36em" font-size={C * 0.52}>
            {v}
          </text>,
        );
      } else if (s.pencil[i]) {
        text.push(<PencilMarks key={`p${i}`} x={ox} y={oy} size={C} mask={s.pencil[i]} max={n} top={C * 0.2} />);
      }
    }
  }

  const size = n * C + PAD * 2;
  return (
    <div class="board-with-pad">
      <BoardFrame
        width={size}
        height={size}
        label={`Keen, ${n} by ${n}${s.multOnly ? ", multiplication only" : ""}`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`keen${done ? " solved" : ""}`}
      >
        <rect class="frame" x={PAD - 6} y={PAD - 6} width={n * C + 12} height={n * C + 12} rx={16} />
        <g class="cells">{cells}</g>
        {sel && <SelectionMark x={PAD + sel.x * C} y={PAD + sel.y * C} size={C} pencil={entry.pencil} />}
        <g class="thin">{thin}</g>
        <g class="thick">{thick}</g>
        <rect class="outline" x={PAD} y={PAD} width={n * C} height={n * C} rx={4} />
        <g class="text">{text}</g>
      </BoardFrame>
      <EntryPad entry={entry} max={n} disabled={p.locked} svg={svg} move={p.move} />
    </div>
  );
}

/** A tint (0-3) per cage, so that touching cages differ: greedy colouring. */
function cageTints(cage: number[], n: number): Map<number, number> {
  const near = new Map<number, Set<number>>();
  for (let i = 0; i < n * n; i++) {
    for (const j of [i % n < n - 1 ? i + 1 : -1, i + n < n * n ? i + n : -1]) {
      if (j < 0 || cage[i] === cage[j]) continue;
      for (const [a, b] of [[cage[i], cage[j]], [cage[j], cage[i]]]) {
        if (!near.has(a)) near.set(a, new Set());
        near.get(a)!.add(b);
      }
    }
  }
  const tint = new Map<number, number>();
  for (const c of [...new Set(cage)].sort((a, b) => a - b)) {
    const used = new Set([...(near.get(c) ?? [])].map((o) => tint.get(o)));
    let t = 0;
    while (used.has(t) && t < 3) t++;
    tint.set(c, t);
  }
  return tint;
}
