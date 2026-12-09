import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface SlantState {
  w: number;
  h: number;
  completed: boolean;
  cells: number[];
  clues: number[];
  clueErr: number[];
  clueDone: number[];
  loopErr: number[];
  grounded: number[];
}

const C = 100;
const PAD = 40;

/** Upstream's cycle: primary goes blank, \, /; secondary goes blank, /, \. */
export function cycleMove(v: number, x: number, y: number, secondary: boolean): string {
  const n = secondary ? (v === 1 ? -1 : v + 1) : (v === -1 ? 1 : v - 1);
  return `${n === -1 ? "\\" : n === 1 ? "/" : "C"}${x},${y}`;
}

export default function SlantBoard(p: BoardProps<SlantState>) {
  const { w, h, cells } = p.state;
  const W = w + 1;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const key = useChangeKey(p.lastChange, p.state);

  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - PAD) / C), cy = Math.floor((y - PAD) / C);
    return cx >= 0 && cy >= 0 && cx < w && cy < h ? { cx, cy } : null;
  };
  function press(x: number, y: number, secondary: boolean) {
    const c = cellAt(x, y);
    if (!c) return;
    cur.hide();
    cur.set(c.cx, c.cy);
    p.move(cycleMove(cells[c.cy * w + c.cx], c.cx, c.cy, secondary));
  }

  const handlers = usePress(
    svg,
    (e) => { if (!p.locked) press(e.x, e.y, e.secondary || e.shift); },
    (e) => {
      // A short drag that stays in its square is still a tap.
      if (p.locked || e.phase !== "end") return;
      const a = cellAt(e.x0, e.y0), b = cellAt(e.x, e.y);
      if (a && b && a.cx === b.cx && a.cy === b.cy) press(e.x0, e.y0, e.secondary);
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const v = cells[cur.y * w + cur.x];
    const at = `${cur.x},${cur.y}`;
    let m: string | null = null;
    if (e.key === "Enter") m = cycleMove(v, cur.x, cur.y, false);
    else if (e.key === " ") m = cycleMove(v, cur.x, cur.y, true);
    else if (e.key === "\\" && v !== -1) m = `\\${at}`;
    else if (e.key === "/" && v !== 1) m = `/${at}`;
    else if ((e.key === "Backspace" || e.key === "Delete") && v !== 0) m = `C${at}`;
    if (m == null) return;
    e.preventDefault();
    cur.show();
    p.move(m);
  }

  const fresh = !p.reduceMotion && p.lastChange?.match(/^[\\/](\d+),(\d+)$/);
  const freshAt = fresh ? +fresh[2] * w + +fresh[1] : -1;

  const grid = [];
  for (let x = 1; x < w; x++) grid.push(<line key={`gx${x}`} class="grid" x1={PAD + x * C} y1={PAD} x2={PAD + x * C} y2={PAD + h * C} />);
  for (let y = 1; y < h; y++) grid.push(<line key={`gy${y}`} class="grid" x1={PAD} y1={PAD + y * C} x2={PAD + w * C} y2={PAD + y * C} />);

  const slashes = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, v = cells[i];
      if (!v) continue;
      const ox = PAD + x * C, oy = PAD + y * C;
      const anim = i === freshAt;
      slashes.push(
        <line
          key={anim ? `s${i}:${key}` : `s${i}`}
          class={`slash${p.state.loopErr[i] ? " err" : ""}${anim ? " ink-in" : ""}`}
          pathLength={anim ? 1 : undefined}
          x1={v < 0 ? ox : ox + C} y1={oy} x2={v < 0 ? ox + C : ox} y2={oy + C}
        />,
      );
    }
  }

  const clues = [];
  for (let y = 0; y <= h; y++) {
    for (let x = 0; x <= w; x++) {
      const i = y * W + x, c = p.state.clues[i];
      if (c < 0) continue;
      const cx = PAD + x * C, cy = PAD + y * C;
      clues.push(
        <g key={`c${i}`} class={`clue${p.state.clueErr[i] ? " err" : p.state.clueDone[i] ? " done" : ""}`}>
          <circle cx={cx} cy={cy} r={27} />
          <text x={cx} y={cy} dy="0.36em">{c}</text>
        </g>,
      );
    }
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Slant, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`slant${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="slant-sheet" x={PAD - 6} y={PAD - 6} width={w * C + 12} height={h * C + 12} rx={14} />
      {grid}
      <rect class="frame" x={PAD} y={PAD} width={w * C} height={h * C} rx={4} />
      {slashes}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={14} />}
      {clues}
    </BoardFrame>
  );
}
