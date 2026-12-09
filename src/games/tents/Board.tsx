import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { JSX } from "preact";
import type { BoardProps } from "../types";

interface TentsState {
  w: number;
  h: number;
  completed: boolean;
  grid: number[];
  cols: number[];
  rows: number[];
  errors: number[];
  colErrors: number[];
  rowErrors: number[];
}

const C = 100;
const PAD = 10;
/** Room for the row clues (right) and column clues (bottom). */
const GUTTER = 70;
const BLANK = 0, TREE = 1, TENT = 2, GRASS = 3;
const OVERCOMMITTED = 1 << 12;
/** find_errors' adjacency bits, 1<<4 .. 1<<11, as offsets to the touching tent. */
const ADJ: [number, number][] = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const LETTER = ["B", "", "T", "N"];

interface Drag { x0: number; y0: number; x1: number; y1: number; secondary: boolean; ok: boolean }

export default function TentsBoard(p: BoardProps<TentsState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const key = useChangeKey(p.lastChange, p.state);
  const drag = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<Drag | null>(null);

  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - PAD) / C), cy = Math.floor((y - PAD) / C);
    return cx >= 0 && cy >= 0 && cx < w && cy < h ? { x: cx, y: cy } : null;
  };

  /** Upstream's single click: left sets blank to tent, right to grass; either clears. */
  function click(x: number, y: number, secondary: boolean) {
    const v = s.grid[y * w + x];
    if (v === TREE) return;
    const nv = v === BLANK ? (secondary ? GRASS : TENT) : BLANK;
    p.move(`${LETTER[nv]}${x},${y}`);
  }

  /** The cells a drag covers: upstream keeps a drag to the start row or column. */
  function span(d: Drag) {
    const out: number[] = [];
    for (let y = Math.min(d.y0, d.y1); y <= Math.max(d.y0, d.y1); y++)
      for (let x = Math.min(d.x0, d.x1); x <= Math.max(d.x0, d.x1); x++) out.push(y * w + x);
    return out;
  }

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      const c = cellAt(e.x, e.y);
      if (!c) return;
      cur.hide();
      cur.set(c.x, c.y);
      click(c.x, c.y, e.secondary || e.shift);
    },
    (e) => {
      if (p.locked) {
        drag.current = null;
        setPreview(null);
        return;
      }
      if (e.phase === "start") {
        const c = cellAt(e.x0, e.y0);
        drag.current = c ? { x0: c.x, y0: c.y, x1: c.x, y1: c.y, secondary: e.secondary, ok: true } : null;
        cur.hide();
      }
      const d = drag.current;
      if (!d) return;
      if (e.phase === "cancel") {
        drag.current = null;
        setPreview(null);
        return;
      }
      const c = cellAt(e.x, e.y);
      if (!c) d.ok = false;
      else {
        d.ok = true;
        if (Math.abs(c.x - d.x0) < Math.abs(c.y - d.y0)) { d.x1 = d.x0; d.y1 = c.y; }
        else { d.x1 = c.x; d.y1 = d.y0; }
      }
      if (e.phase !== "end") {
        setPreview({ ...d });
        return;
      }
      drag.current = null;
      setPreview(null);
      if (!d.ok) return; // released off the board: upstream cancels
      if (d.x1 === d.x0 && d.y1 === d.y0) return click(d.x0, d.y0, d.secondary);
      // A drag sets every blank square it covers to grass.
      const moves = span(d).filter((i) => s.grid[i] === BLANK).map((i) => `N${i % w},${Math.floor(i / w)}`);
      if (moves.length) p.move(moves.join(";"));
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];
    if (d && e.shiftKey && cur.visible && !p.locked) {
      // Upstream: Shift+arrow marks the squares it leaves and enters as grass.
      e.preventDefault();
      const a = cur.y * w + cur.x;
      const nx = Math.max(0, Math.min(w - 1, cur.x + d[0])), ny = Math.max(0, Math.min(h - 1, cur.y + d[1]));
      const b = ny * w + nx;
      cur.set(nx, ny);
      const moves = (a === b ? [a] : [a, b]).filter((i) => s.grid[i] === BLANK).map((i) => `N${i % w},${Math.floor(i / w)}`);
      if (moves.length) p.move(moves.join(";"));
      return;
    }
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const k = e.key.toLowerCase();
    if (k !== "enter" && k !== " " && k !== "t" && k !== "b" && k !== "g") return;
    e.preventDefault();
    if (!cur.visible) return cur.show();
    const v = s.grid[cur.y * w + cur.x];
    if (v === TREE) return;
    const at = `${cur.x},${cur.y}`;
    if (k === "enter") p.move(`${v === BLANK ? "T" : "B"}${at}`);
    else if (k === " ") p.move(`${v === BLANK ? "N" : "B"}${at}`);
    else {
      const want = k === "t" ? TENT : k === "g" ? GRASS : BLANK;
      if (v !== want) p.move(`${LETTER[want]}${at}`);
    }
  }

  const pv = new Set(preview && preview.ok ? span(preview) : []);
  const m = !p.reduceMotion && p.lastChange?.match(/^[TNB](\d+),(\d+)$/);
  const changed = m ? +m[2] * w + +m[1] : -1;

  const cells = [];
  const marks: JSX.Element[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = s.grid[i];
      const ghost = v === BLANK && pv.has(i);
      if (ghost) v = GRASS;
      const err = s.errors[i];
      const ox = PAD + x * C, oy = PAD + y * C;
      const cx = ox + C / 2, cy = oy + C / 2;
      const anim = i === changed;
      const cls = v === TREE ? "tree" : v === TENT ? "tent" : v === GRASS ? "grass" : "blank";
      cells.push(
        <g key={i} class={`tn-cell ${cls}${err & OVERCOMMITTED ? " bad" : ""}${ghost ? " ghost" : ""}`}>
          <rect class="tile-bg" x={ox + 4} y={oy + 4} width={C - 8} height={C - 8} rx={14} />
          <g key={anim ? key : "still"} class={anim ? "pop" : undefined}>
            {v === TREE && <Tree cx={cx} cy={cy} />}
            {v === TENT && <Tent cx={cx} cy={cy} />}
            {v === GRASS && <Grass cx={cx} cy={cy} />}
          </g>
        </g>,
      );
      ADJ.forEach(([dx, dy], b) => {
        if (err & (1 << (b + 4)))
          marks.push(<circle key={`${i}-${b}`} class="adj-err" cx={cx + (dx * C) / 2} cy={cy + (dy * C) / 2} r={9} />);
      });
    }
  }

  const clue = (n: number, bad: number, x: number, y: number, k: string) => (
    <text key={k} class={`clue${bad ? " bad" : ""}`} x={x} y={y} dy="0.35em">{n}</text>
  );

  return (
    <BoardFrame
      width={w * C + PAD * 2 + GUTTER}
      height={h * C + PAD * 2 + GUTTER}
      label={`Tents, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`tents${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="tn-frame" x={PAD - 4} y={PAD - 4} width={w * C + 8} height={h * C + 8} rx={18} />
      {cells}
      {marks}
      {s.rows.map((n, y) => clue(n, s.rowErrors[y], PAD + w * C + GUTTER / 2 + 4, PAD + y * C + C / 2, `r${y}`))}
      {s.cols.map((n, x) => clue(n, s.colErrors[x], PAD + x * C + C / 2, PAD + h * C + GUTTER / 2 + 4, `c${x}`))}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={16} />}
    </BoardFrame>
  );
}

function Tree({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g class="tree-icon">
      <rect class="trunk" x={cx - 5} y={cy + 6} width={10} height={30} rx={3} />
      <circle class="leaf" cx={cx} cy={cy - 6} r={24} />
      <circle class="leaf" cx={cx - 18} cy={cy + 6} r={15} />
      <circle class="leaf" cx={cx + 18} cy={cy + 6} r={15} />
      <circle class="leaf-shine" cx={cx - 8} cy={cy - 14} r={8} />
    </g>
  );
}

function Tent({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g class="tent-icon">
      <path class="canvas" d={`M${cx} ${cy - 30}L${cx + 34} ${cy + 28}H${cx - 34}Z`} />
      <path class="door" d={`M${cx} ${cy - 2}L${cx + 12} ${cy + 28}H${cx - 12}Z`} />
      <path class="pole" d={`M${cx} ${cy - 30}V${cy - 38}`} />
    </g>
  );
}

function Grass({ cx, cy }: { cx: number; cy: number }) {
  return (
    <path
      class="grass-icon"
      d={`M${cx - 14} ${cy + 10}q2 -12 -4 -20M${cx} ${cy + 10}q0 -16 3 -24M${cx + 14} ${cy + 10}q-1 -12 6 -18`}
    />
  );
}
