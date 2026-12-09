import "./board.css";
import type * as preact from "preact";
import { useRef } from "preact/hooks";
import { BoardFrame, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface TwiddleState {
  w: number;
  h: number;
  n: number;
  orientable: boolean;
  tiles: number[];
  orient: number[];
  home: number[];
  lastX: number;
  lastY: number;
  lastDir: number;
  moves: number;
  completed: number;
  usedSolve: boolean;
}

const C = 100; // cell size
const PAD = 14;
const HUES = ["teal", "coral", "gold", "plum", "sky", "moss", "rose"];

export default function TwiddleBoard(p: BoardProps<TwiddleState>) {
  const s = p.state;
  const { w, h, n } = s;
  const svg = useRef<SVGSVGElement>(null);
  const key = useChangeKey(p.lastChange, s);
  const cur = useCursor(w - n + 1, h - n + 1);
  const rowsOnly = Math.max(...s.tiles) < w * h;

  /** Turn the block with top-left corner (x, y): +1 anticlockwise, -1 clockwise. */
  const turn = (x: number, y: number, dir: number) => p.move(`M${x},${y},${dir}`);

  /** The block whose centre is nearest (x, y), clamped onto the grid. */
  const blockAt = (x: number, y: number) => {
    const clamp = (v: number, m: number) => Math.max(0, Math.min(m, v));
    return {
      bx: clamp(Math.round((x - PAD) / C - n / 2), w - n),
      by: clamp(Math.round((y - PAD) / C - n / 2), h - n),
    };
  };
  const inside = (x: number, y: number) => x >= PAD && y >= PAD && x < PAD + w * C && y < PAD + h * C;

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked || !inside(e.x, e.y)) return;
      const b = blockAt(e.x, e.y);
      cur.hide();
      cur.set(b.bx, b.by);
      turn(b.bx, b.by, e.secondary ? -1 : 1);
    },
    (e) => {
      if (p.locked || e.phase !== "end" || !inside(e.x0, e.y0)) return;
      const b = blockAt(e.x0, e.y0);
      const ox = PAD + (b.bx + n / 2) * C, oy = PAD + (b.by + n / 2) * C;
      // Screen y points down, so a positive cross product is a clockwise drag.
      const cross = (e.x0 - ox) * (e.y - e.y0) - (e.y0 - oy) * (e.x - e.x0);
      if (Math.abs(cross) < 600) return;
      cur.hide();
      cur.set(b.bx, b.by);
      turn(b.bx, b.by, cross > 0 ? -1 : 1);
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // the page owns these shortcuts
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const corner = { a: [0, 0], b: [w - n, 0], c: [0, h - n], d: [w - n, h - n] }[e.key.toLowerCase()];
    if (corner) {
      e.preventDefault();
      turn(corner[0], corner[1], e.shiftKey ? -1 : 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      cur.show();
      turn(cur.x, cur.y, e.key === "Enter" ? 1 : -1);
    }
  }

  // The turn to animate: this move, a redo of it, or an undo turning back.
  let spin: { x: number; y: number; dir: number } | null = null;
  if (!p.reduceMotion && p.prev && p.prev.usedSolve === s.usedSolve) {
    const m = p.lastChange?.match(/^M(\d+),(\d+),(-?\d+)$/);
    if (m) spin = { x: +m[1], y: +m[2], dir: Math.sign(+m[3]) };
    else if (p.lastChange === "redo" && s.lastDir) spin = { x: s.lastX, y: s.lastY, dir: Math.sign(s.lastDir) };
    else if (p.lastChange === "undo" && p.prev.lastDir) spin = { x: p.prev.lastX, y: p.prev.lastY, dir: -Math.sign(p.prev.lastDir) };
  }
  const inSpin = (x: number, y: number) => !!spin && x >= spin.x && y >= spin.y && x < spin.x + n && y < spin.y + n;

  const tile = (i: number) => {
    const x = i % w, y = Math.floor(i / w), t = s.tiles[i];
    const hue = HUES[(rowsOnly ? t - 1 : Math.floor((t - 1) / w)) % HUES.length];
    return (
      <g key={i} class={`tw-tile${s.home[i] ? " home" : ""}`} transform={`translate(${PAD + x * C} ${PAD + y * C})`} style={{ "--hue": `var(--${hue})` }}>
        <rect class="tile-bg" x={5} y={5} width={C - 10} height={C - 10} rx={16} />
        {s.orientable ? (
          <path class="tw-notch" d="M50 9 L61 22 L39 22 Z" transform={`rotate(${-90 * s.orient[i]} 50 50)`} />
        ) : null}
        {/* The number and band stay upright while the block turns. */}
        <g class="tw-upright">
          <rect class="tw-box" width={C} height={C} />
          {!s.orientable && <rect class="tw-band" x={18} y={C - 22} width={C - 36} height={6} rx={3} />}
          <text x={C / 2} y={C / 2 + (s.orientable ? 0 : -3)} class={s.orientable ? "small" : undefined} dy="0.36em">{t}</text>
        </g>
      </g>
    );
  };

  const still: preact.JSX.Element[] = [], turning: preact.JSX.Element[] = [];
  for (let i = 0; i < w * h; i++) (inSpin(i % w, Math.floor(i / w)) ? turning : still).push(tile(i));

  // Pivots: where to tap. For even blocks they sit where tiles meet.
  const pivots = [];
  if (n % 2 === 0)
    for (let by = 0; by <= h - n; by++)
      for (let bx = 0; bx <= w - n; bx++)
        pivots.push(<circle key={`${bx},${by}`} class="tw-pivot" cx={PAD + (bx + n / 2) * C} cy={PAD + (by + n / 2) * C} r={7} />);

  const dur = 0.2 * Math.sqrt(n - 1);
  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Twiddle, ${w} by ${h}, turning ${n} by ${n} blocks`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`twiddle${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="tw-tray" x={2} y={2} width={w * C + PAD * 2 - 4} height={h * C + PAD * 2 - 4} rx={24} />
      {spin && (
        <rect key={`well${key}`} class="tw-well" style={{ "--spin-dur": `${dur}s` }} x={PAD + spin.x * C} y={PAD + spin.y * C} width={n * C} height={n * C} rx={18} />
      )}
      {still}
      {spin && (
        <g key={key} class={spin.dir > 0 ? "tw-spin-ccw" : "tw-spin-cw"}
          style={{ transformOrigin: `${PAD + (spin.x + n / 2) * C}px ${PAD + (spin.y + n / 2) * C}px`, "--spin-dur": `${dur}s` }}>
          {turning}
        </g>
      )}
      {pivots}
      {cur.visible && (
        <rect class="cursor-ring" x={PAD + cur.x * C + 3} y={PAD + cur.y * C + 3} width={n * C - 6} height={n * C - 6} rx={18} />
      )}
    </BoardFrame>
  );
}
