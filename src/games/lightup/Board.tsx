import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface LightUpState {
  w: number;
  h: number;
  completed: boolean;
  /** Upstream's tile_flags per cell; see wasm/games/lightup-state.c. */
  cells: number[];
  clues: number[];
  done: number[];
}

const C = 100;
const PAD = 10;
const BLACK = 1, LIT = 4, LIGHT = 8, OVERLAP = 16, NUMBERWRONG = 64, IMPOSSIBLE = 256;

export default function LightUpBoard(p: BoardProps<LightUpState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const key = useChangeKey(p.lastChange, p.state);

  /** Upstream's interpret_move: a bulb never replaces a mark, nor a mark a bulb. */
  function act(x: number, y: number, mark: boolean) {
    const f = s.cells[y * w + x];
    if (f & BLACK) return;
    if (mark ? f & LIGHT : f & IMPOSSIBLE) return;
    p.move(`${mark ? "I" : "L"}${x},${y}`);
  }

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const x = Math.floor((e.x - PAD) / C), y = Math.floor((e.y - PAD) / C);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    cur.hide();
    cur.set(x, y);
    act(x, y, e.secondary || e.shift);
  });

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const k = e.key.toLowerCase();
    const mark = k === " " || k === "i";
    if (!mark && k !== "enter") return;
    e.preventDefault();
    if (!cur.visible) return cur.show();
    act(cur.x, cur.y, mark);
  }

  // The square the last move touched, to animate its bulb or mark.
  const m = !p.reduceMotion && p.lastChange?.match(/^[LI](\d+),(\d+)$/);
  const changed = m ? +m[2] * w + +m[1] : -1;

  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const f = s.cells[i];
      const ox = PAD + x * C, oy = PAD + y * C;
      const cx = ox + C / 2, cy = oy + C / 2;
      if (f & BLACK) {
        const clue = s.clues[i];
        cells.push(
          <g key={i} class={`lu-wall${f & NUMBERWRONG ? " wrong" : ""}${s.done[i] ? " met" : ""}`}>
            <rect class="wall-bg" x={ox + 3} y={oy + 3} width={C - 6} height={C - 6} rx={12} />
            {clue >= 0 && <text x={cx} y={cy} dy="0.35em">{clue}</text>}
          </g>,
        );
        continue;
      }
      const anim = i === changed;
      cells.push(
        <g key={i} class={`lu-cell${f & LIT ? " lit" : ""}`}>
          <rect class="tile-bg" x={ox + 4} y={oy + 4} width={C - 8} height={C - 8} rx={14} />
          {f & LIGHT ? (
            <g key={anim ? key : "still"} class={`bulb${f & OVERLAP ? " clash" : ""}${anim ? " pop" : ""}`}>
              <circle class="halo" cx={cx} cy={cy} r={36} />
              <circle class="glass" cx={cx} cy={cy - 4} r={22} />
              <path class="base" d={`M${cx - 10} ${cy + 18}h20v8a4 4 0 0 1-4 4h-12a4 4 0 0 1-4-4z`} />
              <circle class="shine" cx={cx - 8} cy={cy - 12} r={6} />
            </g>
          ) : f & IMPOSSIBLE ? (
            <circle key={anim ? key : "still"} class={`mark${anim ? " pop" : ""}`} cx={cx} cy={cy} r={8} />
          ) : null}
        </g>,
      );
    }
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Light Up, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`lightup${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="lu-frame" x={PAD - 4} y={PAD - 4} width={w * C + 8} height={h * C + 8} rx={18} />
      {cells}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={16} />}
    </BoardFrame>
  );
}
