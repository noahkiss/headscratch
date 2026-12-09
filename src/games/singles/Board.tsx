import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface SinglesState {
  w: number;
  h: number;
  completed: boolean;
  impossible: boolean;
  nums: number[];
  /** 1 black, 2 circled, 4 error. */
  flags: number[];
}

const C = 100;
const PAD = 10;
const BLACK = 1, CIRCLE = 2, ERROR = 4;

export default function SinglesBoard(p: BoardProps<SinglesState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h, undefined, true);
  const key = useChangeKey(p.lastChange, p.state);

  /** Upstream's click: a marked square clears; a plain one is shaded (left) or circled (right). */
  function click(x: number, y: number, circle: boolean) {
    const f = s.flags[y * w + x];
    const c = f & (BLACK | CIRCLE) ? "E" : circle ? "C" : "B";
    p.move(`${c}${x},${y}`);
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
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!cur.visible) return cur.show();
    click(cur.x, cur.y, e.key === " ");
  }

  const m = !p.reduceMotion && p.lastChange?.match(/^[BCE](\d+),(\d+)$/);
  const changed = m ? +m[2] * w + +m[1] : -1;

  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const f = s.flags[i];
      const n = s.nums[i];
      const ox = PAD + x * C, oy = PAD + y * C;
      const cx = ox + C / 2, cy = oy + C / 2;
      const anim = i === changed;
      const cls = f & BLACK ? "black" : f & CIRCLE ? "circled" : "plain";
      cells.push(
        <g key={i} class={`sg-cell ${cls}${f & ERROR ? " bad" : ""}`}>
          <rect
            key={anim ? key : "still"}
            class={`sg-bg${anim ? " pop" : ""}`}
            x={ox + 4} y={oy + 4} width={C - 8} height={C - 8} rx={14}
          />
          {f & CIRCLE ? <circle class="ring" cx={cx} cy={cy} r={37} /> : null}
          <text class={n > 9 ? "wide" : undefined} x={cx} y={cy} dy="0.35em">{n}</text>
        </g>,
      );
    }
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Singles, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`singles${s.impossible ? " impossible" : ""}${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="sg-frame" x={PAD - 4} y={PAD - 4} width={w * C + 8} height={h * C + 8} rx={18} />
      {cells}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={16} />}
    </BoardFrame>
  );
}
