import "./board.css";
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { BoardFrame, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import { digitLabel, EntryPad, PencilMarks, SelectionMark, useEntry } from "./entry";

interface SoloState {
  cr: number;
  c: number;
  r: number;
  xtype: boolean;
  killer: boolean;
  completed: boolean;
  grid: number[];
  immutable: number[];
  pencil: number[];
  block: number[];
  cage?: number[];
  cageSum?: number[];
  errors: number[];
}

const C = 100; // cell size
const PAD = 14;
const INSET = 9; // killer cage lines, from the cell edge

export default function SoloBoard(p: BoardProps<SoloState>) {
  const s = p.state;
  const n = s.cr;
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
  const at = (x: number, y: number) => y * n + x;
  const onDiag = (x: number, y: number) => s.xtype && (x === y || x + y === n - 1);
  const sameBlock = (a: number, b: number) => s.block[a] === s.block[b];
  const sameCage = (x: number, y: number, x2: number, y2: number) =>
    x2 >= 0 && y2 >= 0 && x2 < n && y2 < n && s.cage![at(x, y)] === s.cage![at(x2, y2)];

  const cells: JSX.Element[] = [];
  const thin: JSX.Element[] = [];
  const thick: JSX.Element[] = [];
  const cages: JSX.Element[] = [];
  const marks: JSX.Element[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = at(x, y);
      const ox = PAD + x * C, oy = PAD + y * C;
      const related = sel && (sel.x === x || sel.y === y || sameBlock(i, at(sel.x, sel.y)));
      cells.push(
        <rect key={i} class={`cell${s.immutable[i] ? " given" : ""}${onDiag(x, y) ? " diag" : ""}${related ? " related" : ""}`} x={ox} y={oy} width={C} height={C} />,
      );
      // Grid lines: right and bottom edges. Thick between blocks.
      if (x < n - 1) {
        const line = <line key={`v${i}`} x1={ox + C} y1={oy} x2={ox + C} y2={oy + C} />;
        (sameBlock(i, i + 1) ? thin : thick).push(line);
      }
      if (y < n - 1) {
        const line = <line key={`h${i}`} x1={ox} y1={oy + C} x2={ox + C} y2={oy + C} />;
        (sameBlock(i, i + n) ? thin : thick).push(line);
      }
      if (s.cage) cages.push(...cageLines(x, y, ox, oy, sameCage));

      const v = s.grid[i];
      const sum = s.cageSum?.[i] ?? 0;
      const err = s.errors[i];
      if (sum) {
        const tw = String(sum).length * C * 0.13 + 8;
        cages.push(
          <g key={`s${i}`} class={`cage-sum${err & 2 ? " error" : ""}`}>
            <rect x={ox + INSET - 3} y={oy + INSET - 3} width={tw} height={C * 0.24} rx={5} />
            <text x={ox + INSET + 1} y={oy + INSET - 1} dy="0.8em" font-size={C * 0.21}>{sum}</text>
          </g>,
        );
      }
      if (v) {
        const cls = s.immutable[i] ? "digit clue" : `digit user${err & 1 ? " error" : ""}`;
        marks.push(
          <text key={`d${i}`} class={cls} x={ox + C / 2} y={oy + C / 2 + (sum ? 4 : 0)} dy="0.36em" font-size={C * 0.58}>
            {digitLabel(v)}
          </text>,
        );
      } else if (s.pencil[i]) {
        marks.push(<PencilMarks key={`p${i}`} x={ox} y={oy} size={C} mask={s.pencil[i]} max={n} top={s.killer ? C * 0.16 : 0} />);
      }
    }
  }

  const size = n * C + PAD * 2;
  const kind = s.killer ? "Killer Sudoku" : s.r === 1 ? "Jigsaw Sudoku" : "Sudoku";
  return (
    <div class="board-with-pad">
      <BoardFrame
        width={size}
        height={size}
        label={`${kind}${s.xtype ? " with diagonals" : ""}, ${n} by ${n}`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`solo${done ? " solved" : ""}`}
      >
        <rect class="frame" x={PAD - 6} y={PAD - 6} width={n * C + 12} height={n * C + 12} rx={16} />
        <g class="cells">{cells}</g>
        {sel && <SelectionMark x={PAD + sel.x * C} y={PAD + sel.y * C} size={C} pencil={entry.pencil} />}
        <g class="thin">{thin}</g>
        <g class="cages">{cages}</g>
        <g class="thick">{thick}</g>
        <rect class="outline" x={PAD} y={PAD} width={n * C} height={n * C} rx={4} />
        <g class="digits">{marks}</g>
      </BoardFrame>
      <EntryPad entry={entry} max={n} disabled={p.locked} svg={svg} move={p.move} />
    </div>
  );
}

/** The inset dashed outline of a Killer cage, drawn per cell side. */
function cageLines(
  x: number, y: number, ox: number, oy: number,
  same: (x: number, y: number, x2: number, y2: number) => boolean,
) {
  const out: JSX.Element[] = [];
  const x0 = ox, y0 = oy, x1 = ox + C, y1 = oy + C;
  const end = (side: boolean, corner: boolean, edge: number, dir: number) =>
    !side ? edge - dir * INSET : corner ? edge + dir * INSET : edge;
  // dir: +1 for the far end of a side, -1 for the near end.
  if (!same(x, y, x, y - 1)) {
    const a = end(same(x, y, x - 1, y), same(x, y, x - 1, y - 1), x0, -1);
    const b = end(same(x, y, x + 1, y), same(x, y, x + 1, y - 1), x1, 1);
    out.push(<line key={`t${x},${y}`} x1={a} y1={y0 + INSET} x2={b} y2={y0 + INSET} />);
  }
  if (!same(x, y, x, y + 1)) {
    const a = end(same(x, y, x - 1, y), same(x, y, x - 1, y + 1), x0, -1);
    const b = end(same(x, y, x + 1, y), same(x, y, x + 1, y + 1), x1, 1);
    out.push(<line key={`b${x},${y}`} x1={a} y1={y1 - INSET} x2={b} y2={y1 - INSET} />);
  }
  if (!same(x, y, x - 1, y)) {
    const a = end(same(x, y, x, y - 1), same(x, y, x - 1, y - 1), y0, -1);
    const b = end(same(x, y, x, y + 1), same(x, y, x - 1, y + 1), y1, 1);
    out.push(<line key={`l${x},${y}`} x1={x0 + INSET} y1={a} x2={x0 + INSET} y2={b} />);
  }
  if (!same(x, y, x + 1, y)) {
    const a = end(same(x, y, x, y - 1), same(x, y, x + 1, y - 1), y0, -1);
    const b = end(same(x, y, x, y + 1), same(x, y, x + 1, y + 1), y1, 1);
    out.push(<line key={`r${x},${y}`} x1={x1 - INSET} y1={a} x2={x1 - INSET} y2={b} />);
  }
  return out;
}
