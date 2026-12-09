import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface MosaicState {
  w: number;
  h: number;
  cluesLeft: number;
  cheated: boolean;
  /** Upstream's cells_contents bits; see wasm/games/mosaic-state.c. */
  cells: number[];
  clues: number[];
}

const C = 100;
const PAD = 10;
const MARKED = 1, BLANK = 2, SOLVED = 4, ERROR = 8;

interface Drag { lx: number; ly: number; state: number; painted: Set<number> }

export default function MosaicBoard(p: BoardProps<MosaicState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const key = useChangeKey(p.lastChange, p.state);
  const drag = useRef<Drag | null>(null);

  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - PAD) / C), cy = Math.floor((y - PAD) / C);
    return cx >= 0 && cy >= 0 && cx < w && cy < h ? { x: cx, y: cy } : null;
  };

  /** Upstream's click: 't' steps unmarked → filled → empty, 'T' the other way. */
  function click(x: number, y: number, back: boolean) {
    p.move(`${back ? "T" : "t"}${x},${y}`);
  }

  /**
   * One straight drag segment, as upstream's 'd' move: it paints the drag's
   * mark over unmarked squares from (x, y) back towards (but not on) the
   * last square. Sent only when it changes something.
   */
  function segment(d: Drag, x: number, y: number) {
    if (x === d.lx && y === d.ly) return;
    const dx = Math.sign(d.lx - x), dy = Math.sign(d.ly - y);
    const n = Math.max(Math.abs(d.lx - x), Math.abs(d.ly - y));
    let change = false;
    for (let k = 0; k < n; k++) {
      const i = (y + dy * k) * w + x + dx * k;
      if ((s.cells[i] & 3) === 0 && !d.painted.has(i)) change = true;
      d.painted.add(i);
    }
    if (change && d.state > 0) p.move(`d${x},${y},${d.lx},${d.ly},${d.state}`);
    d.lx = x;
    d.ly = y;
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
      if (e.phase === "start") {
        drag.current = null;
        const c = p.locked ? null : cellAt(e.x0, e.y0);
        if (!c) return;
        cur.hide();
        const steps = e.secondary ? 2 : 1;
        const state = ((s.cells[c.y * w + c.x] & 3) + steps) % 3;
        drag.current = { lx: c.x, ly: c.y, state, painted: new Set([c.y * w + c.x]) };
        click(c.x, c.y, e.secondary);
        return;
      }
      const d = drag.current;
      if (!d) return;
      if (e.phase === "end" || e.phase === "cancel") drag.current = null;
      if (e.phase === "cancel") return;
      const c = cellAt(e.x, e.y);
      if (!c) return;
      // Upstream only follows straight lines; turn a diagonal step into two.
      if (c.x !== d.lx && c.y !== d.ly) segment(d, c.x, d.ly);
      segment(d, c.x, c.y);
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const k = e.key;
    if (k !== "Enter" && k !== " ") return;
    e.preventDefault();
    if (!cur.visible) return cur.show();
    click(cur.x, cur.y, k === " ");
  }

  const m = !p.reduceMotion && p.lastChange?.match(/^[tT](\d+),(\d+)$/);
  const changed = m ? +m[2] * w + +m[1] : -1;
  const big = w > 15;

  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = s.cells[i];
      const mark = v & 3;
      const clue = s.clues[i];
      const ox = PAD + x * C, oy = PAD + y * C;
      const cls = mark === MARKED ? "filled" : mark === BLANK ? "empty" : "unmarked";
      const anim = i === changed;
      cells.push(
        <g key={i} class={`ms-cell ${cls}${v & ERROR ? " bad" : v & SOLVED ? " met" : ""}`}>
          <rect
            key={anim ? key : "still"}
            class={`ms-bg${anim ? " pop" : ""}`}
            x={ox + 4} y={oy + 4} width={C - 8} height={C - 8} rx={14}
          />
          {clue >= 0 ? (
            <text x={ox + C / 2} y={oy + C / 2} dy="0.35em">{clue}</text>
          ) : mark === BLANK ? (
            <circle class="dot" cx={ox + C / 2} cy={oy + C / 2} r={7} />
          ) : null}
        </g>,
      );
    }
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Mosaic, ${w} by ${h}, ${s.cluesLeft} clues left`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`mosaic${big ? " big" : ""}${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="ms-frame" x={PAD - 4} y={PAD - 4} width={w * C + 8} height={h * C + 8} rx={18} />
      {cells}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={16} />}
    </BoardFrame>
  );
}
