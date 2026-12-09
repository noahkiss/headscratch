import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface RangeState {
  w: number;
  h: number;
  solved: boolean;
  cheated: boolean;
  /** -2 black, -1 dotted, 0 undecided, > 0 a clue. */
  grid: number[];
  errors: number[];
  /** Upstream's next deduction as a move, or null. */
  hint: string | null;
}

const C = 100;
const PAD = 10;
const BLACK = -2, WHITE = -1, EMPTY = 0;

export default function RangeBoard(p: BoardProps<RangeState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const key = useChangeKey(p.lastChange, p.state);

  /**
   * Upstream's click. Moves name the row first: "B,<row>,<col>".
   * Left (tap) goes empty → black → dot → empty; right goes the other way.
   */
  function click(x: number, y: number, forwards: boolean) {
    const v = s.grid[y * w + x];
    if (v > 0) return; // clue squares never change (execute_move does not check)
    const next = forwards
      ? v === EMPTY ? "W" : v === WHITE ? "B" : "E"
      : v === EMPTY ? "B" : v === BLACK ? "W" : "E";
    p.move(`${next},${y},${x}`);
  }

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const x = Math.floor((e.x - PAD) / C), y = Math.floor((e.y - PAD) / C);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    cur.hide();
    cur.set(x, y);
    click(x, y, e.secondary || e.shift);
  });

  function onKeyDown(e: KeyboardEvent) {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];
    if (d && e.shiftKey && cur.visible && !p.locked) {
      // Upstream: Shift+arrow dots the undecided squares it leaves and enters.
      e.preventDefault();
      const nx = cur.x + d[0], ny = cur.y + d[1];
      const inside = nx >= 0 && ny >= 0 && nx < w && ny < h;
      let m = s.grid[cur.y * w + cur.x] === EMPTY ? `W,${cur.y},${cur.x}` : "";
      if (inside) {
        cur.set(nx, ny);
        if (s.grid[ny * w + nx] === EMPTY) m += `W,${ny},${nx}`;
      }
      if (m) p.move(m);
      return;
    }
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const k = e.key.toLowerCase();
    if (k === "h") {
      e.preventDefault();
      if (s.hint) p.move(s.hint);
      return;
    }
    if (k !== "enter" && k !== " ") return;
    e.preventDefault();
    if (!cur.visible) return cur.show();
    click(cur.x, cur.y, k === " ");
  }

  const m = !p.reduceMotion && p.lastChange?.match(/^[BWE],(\d+),(\d+)$/);
  const changed = m ? +m[1] * w + +m[2] : -1;

  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = s.grid[i];
      const ox = PAD + x * C, oy = PAD + y * C;
      const cls = v > 0 ? "clue" : v === BLACK ? "black" : v === WHITE ? "dotted" : "empty";
      const anim = i === changed;
      cells.push(
        <g key={i} class={`rg-cell ${cls}${s.errors[i] ? " bad" : ""}`}>
          <rect
            key={anim ? key : "still"}
            class={`rg-bg${anim ? " pop" : ""}`}
            x={ox + 4} y={oy + 4} width={C - 8} height={C - 8} rx={14}
          />
          {v > 0 && <text class={v > 9 ? "wide" : undefined} x={ox + C / 2} y={oy + C / 2} dy="0.35em">{v}</text>}
          {v === WHITE && <circle class="dot" cx={ox + C / 2} cy={oy + C / 2} r={9} />}
        </g>,
      );
    }
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Range, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`range${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="rg-frame" x={PAD - 4} y={PAD - 4} width={w * C + 8} height={h * C + 8} rx={18} />
      {cells}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={16} />}
    </BoardFrame>
  );
}
