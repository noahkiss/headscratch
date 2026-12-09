import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface FlipState {
  w: number;
  h: number;
  moves: number;
  completed: boolean;
  cheated: boolean;
  lit: number[];
  hint: number[];
  affects: number[][];
}

const C = 100;
const PAD = 10;

export default function FlipBoard(p: BoardProps<FlipState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h, { x: Math.floor(w / 2), y: Math.floor(h / 2) });
  const key = useChangeKey(p.lastChange, s);

  const u = Math.max(1, w / 4);
  const head = 76 * u;
  const top = PAD + head;
  const width = w * C + PAD * 2;

  function flip(x: number, y: number) {
    // Upstream sends no move for a square that flips nothing.
    if (s.affects[y * w + x].length) p.move(`M${x},${y}`);
  }

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const x = Math.floor((e.x - PAD) / C), y = Math.floor((e.y - top) / C);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    cur.hide();
    cur.set(x, y);
    flip(x, y);
  });

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      cur.show();
      flip(cur.x, cur.y);
    }
  }

  // Squares the last flip turned over ripple out from the tapped square.
  const m = !p.reduceMotion && p.prev && p.lastChange?.match(/^M(\d+),(\d+)$/);
  const from = m ? { x: +m[1], y: +m[2] } : null;

  const tiles = [];
  const lit = s.lit.filter(Boolean).length;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const ox = PAD + x * C, oy = top + y * C;
      const cx = ox + C / 2, cy = oy + C / 2;
      const turned = from && p.prev!.lit[i] !== s.lit[i];
      const td = 9;
      tiles.push(
        <g
          key={turned ? `${i}:${key}` : i}
          class={`fp-sq${s.lit[i] ? " lit" : " dark"}${turned ? " turned" : ""}${s.hint[i] ? " hint" : ""}`}
          style={turned ? { animationDelay: `${(Math.abs(x - from.x) + Math.abs(y - from.y)) * 45}ms` } : undefined}
        >
          <rect class="fp-face" x={ox + 6} y={oy + 6} width={C - 12} height={C - 12} rx={18} />
          <g class="fp-map">
            {s.affects[i].map((k) => {
              const dx = (k % w) - x, dy = Math.floor(k / w) - y;
              const qx = cx + (2 * dx - 1) * td, qy = cy + (2 * dy - 1) * td;
              return <rect key={k} class={k === i ? "self" : "other"} x={qx + 1.5} y={qy + 1.5} width={2 * td - 3} height={2 * td - 3} rx={3} />;
            })}
          </g>
          {s.hint[i] ? <rect class="fp-hint" x={ox + 14} y={oy + 14} width={C - 28} height={C - 28} rx={12} /> : null}
        </g>,
      );
    }
  }

  const note = s.completed ? "All lit!" : s.hint.some(Boolean) ? "Tap the marked squares" : `${lit} of ${w * h} lit`;

  return (
    <BoardFrame
      width={width}
      height={top + h * C + PAD}
      label={`Flip, ${w} by ${h}: ${s.moves} moves. ${note}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`flip${p.status > 0 ? " solved" : ""}${p.reduceMotion ? " still" : ""}`}
    >
      <g class="fp-head">
        <text class="fp-label" x={PAD + 6} y={PAD + 24 * u} font-size={20 * u}>MOVES</text>
        <text class="fp-moves" x={PAD + 6} y={PAD + 62 * u} font-size={40 * u}>{s.moves}</text>
        <text class={`fp-note${s.hint.some(Boolean) ? " hinting" : ""}`} x={width - PAD - 6} y={PAD + 56 * u} font-size={28 * u}>{note}</text>
      </g>
      {tiles}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={top + cur.y * C} w={C} h={C} r={20} />}
    </BoardFrame>
  );
}
