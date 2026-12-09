import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, useChangeKey, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface FifteenState {
  w: number;
  h: number;
  tiles: number[];
  gap: number;
  home: number[];
  hintX: number;
  hintY: number;
  moves: number;
  completed: number;
  usedSolve: boolean;
}

const C = 100; // cell size
const PAD = 14;
/** A tile's colour follows the row it belongs in. */
const HUES = ["teal", "coral", "gold", "plum", "sky", "moss", "rose"];

export default function FifteenBoard(p: BoardProps<FifteenState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const key = useChangeKey(p.lastChange, s);
  const gx = s.gap % w, gy = Math.floor(s.gap / w);

  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - PAD) / C), cy = Math.floor((y - PAD) / C);
    return cx >= 0 && cy >= 0 && cx < w && cy < h ? { cx, cy } : null;
  };
  /** Slide the tile at (x, y), and any between it and the gap, into the gap. */
  const slide = (x: number, y: number) => {
    if ((x === gx) !== (y === gy)) p.move(`M${x},${y}`);
  };
  const hint = () => {
    if (s.hintX >= 0) p.move(`M${s.hintX},${s.hintY}`);
  };

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      if (e.secondary) return hint();
      const c = cellAt(e.x, e.y);
      if (c) slide(c.cx, c.cy);
    },
    (e) => {
      if (p.locked || e.phase !== "end") return;
      const c = cellAt(e.x0, e.y0);
      if (!c) return;
      // A swipe moves the tile it started on, if it points at the gap.
      const dx = e.x - e.x0, dy = e.y - e.y0;
      if ((gx - c.cx) * dx + (gy - c.cy) * dy > 0) slide(c.cx, c.cy);
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // the page owns these shortcuts
    if (p.locked) return;
    // An arrow moves a tile in that direction: the one on the far side of the gap.
    const d = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (d) {
      e.preventDefault();
      const x = gx + d[0], y = gy + d[1];
      if (x >= 0 && y >= 0 && x < w && y < h) slide(x, y);
      return;
    }
    if (e.key.toLowerCase() === "h") {
      e.preventDefault();
      hint();
    }
  }

  // Where each tile was before the last change, to slide it from there.
  const before = new Map<number, number>();
  if (p.prev && !p.reduceMotion && p.prev.tiles.length === s.tiles.length) {
    p.prev.tiles.forEach((t, i) => before.set(t, i));
  }

  const tiles = [];
  for (let i = 0; i < w * h; i++) {
    const t = s.tiles[i];
    if (!t) continue;
    const x = i % w, y = Math.floor(i / w);
    const hue = HUES[Math.floor((t - 1) / w) % HUES.length];
    const was = before.get(t);
    const moved = was !== undefined && was !== i;
    const style = moved
      ? { "--dx": `${((was % w) - x) * C}px`, "--dy": `${(Math.floor(was / w) - y) * C}px` }
      : undefined;
    tiles.push(
      <g key={t} transform={`translate(${PAD + x * C} ${PAD + y * C})`}>
        <g key={moved ? key : "still"} class={`ft-tile${s.home[i] ? " home" : ""}${moved ? " slide" : ""}`}
          style={{ "--hue": `var(--${hue})`, ...style }}>
          <rect class="tile-bg" x={5} y={5} width={C - 10} height={C - 10} rx={16} />
          <rect class="ft-band" x={18} y={C - 22} width={C - 36} height={6} rx={3} />
          <text x={C / 2} y={C / 2 - 3} dy="0.36em">{t}</text>
        </g>
      </g>,
    );
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Fifteen, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`fifteen${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="ft-tray" x={2} y={2} width={w * C + PAD * 2 - 4} height={h * C + PAD * 2 - 4} rx={24} />
      <rect class="ft-hole" x={PAD + gx * C + 8} y={PAD + gy * C + 8} width={C - 16} height={C - 16} rx={14} />
      {tiles}
    </BoardFrame>
  );
}
