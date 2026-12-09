import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface NetslideState {
  w: number;
  h: number;
  wrapping: boolean;
  cx: number;
  cy: number;
  tiles: number[];
  barriers: number[];
  active: number[];
  moveCount: number;
  moveTarget: number;
  completed: number;
  usedSolve: boolean;
}

const C = 100; // cell size
const B = 74; // border for the slide arrows
const TOP = 56; // move counter
const R = 1, U = 2, L = 4, D = 8;
const DIRS: [number, number, number][] = [[R, 1, 0], [U, 0, -1], [L, -1, 0], [D, 0, 1]];

// Upstream's moves: "R<row>,1" slides a row left, "R<row>,-1" right;
// "C<col>,1" slides a column up, "C<col>,-1" down.
type Slide = { m: "R" | "C"; at: number; d: 1 | -1 };
const moveOf = (s: Slide) => `${s.m}${s.at},${s.d}`;

export default function NetslideBoard(p: BoardProps<NetslideState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h, { x: s.cx === 0 ? 1 : 0, y: s.cy === 0 ? 1 : 0 });
  const key = useChangeKey(p.lastChange, s);

  const ox = B, oy = TOP + B; // grid origin
  const width = w * C + 2 * B, height = TOP + h * C + 2 * B;

  /** The arrow (if any) under a point: which slide it makes. */
  function arrowAt(x: number, y: number): Slide | null {
    const gx = Math.floor((x - ox) / C), gy = Math.floor((y - oy) / C);
    const inX = gx >= 0 && gx < w, inY = gy >= 0 && gy < h;
    if (inY && gy !== s.cy && x < ox && x > ox - B) return { m: "R", at: gy, d: 1 };
    if (inY && gy !== s.cy && x > ox + w * C && x < ox + w * C + B) return { m: "R", at: gy, d: -1 };
    if (inX && gx !== s.cx && y < oy && y > oy - B) return { m: "C", at: gx, d: 1 };
    if (inX && gx !== s.cx && y > oy + h * C && y < oy + h * C + B) return { m: "C", at: gx, d: -1 };
    return null;
  }

  function slide(sl: Slide, times = 1) {
    for (let k = 0; k < times; k++) if (!p.move(moveOf(sl))) break;
  }

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      const a = arrowAt(e.x, e.y);
      if (!a) return;
      cur.hide();
      slide(e.secondary ? { ...a, d: a.d === 1 ? -1 : 1 } : a);
    },
    (e) => {
      if (p.locked || e.phase !== "end") return;
      const gx = Math.floor((e.x0 - ox) / C), gy = Math.floor((e.y0 - oy) / C);
      if (gx < 0 || gy < 0 || gx >= w || gy >= h) return;
      const dx = e.x - e.x0, dy = e.y - e.y0;
      const steps = (v: number) => Math.max(1, Math.round(Math.abs(v) / C));
      cur.hide();
      if (Math.abs(dx) > Math.abs(dy)) {
        if (gy === s.cy || Math.abs(dx) < C * 0.35) return;
        slide({ m: "R", at: gy, d: dx < 0 ? 1 : -1 }, steps(dx));
      } else {
        if (gx === s.cx || Math.abs(dy) < C * 0.35) return;
        slide({ m: "C", at: gx, d: dy < 0 ? 1 : -1 }, steps(dy));
      }
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    if (e.shiftKey && !p.locked) {
      const sl: Slide | null =
        e.key === "ArrowLeft" ? { m: "R", at: cur.y, d: 1 } :
        e.key === "ArrowRight" ? { m: "R", at: cur.y, d: -1 } :
        e.key === "ArrowUp" ? { m: "C", at: cur.x, d: 1 } :
        e.key === "ArrowDown" ? { m: "C", at: cur.x, d: -1 } : null;
      if (sl) {
        e.preventDefault();
        cur.show();
        if ((sl.m === "R" && sl.at === s.cy) || (sl.m === "C" && sl.at === s.cx)) return;
        if (p.move(moveOf(sl))) {
          // Keep the cursor on the tile it was on.
          if (sl.m === "R") cur.set((cur.x - sl.d + w) % w, cur.y);
          else cur.set(cur.x, (cur.y - sl.d + h) % h);
        }
        return;
      }
    }
    if (cur.arrow(e)) e.preventDefault();
  }

  // Animate the row or column the last move slid.
  const last = !p.reduceMotion && p.lastChange?.match(/^([RC])(\d+),(-?\d+)$/);
  const animRow = last && last[1] === "R" ? +last[2] : -1;
  const animCol = last && last[1] === "C" ? +last[2] : -1;
  const animD = last ? +last[3] : 0;

  const tiles = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const t = s.tiles[i];
      const tx = ox + x * C, ty = oy + y * C;
      const active = s.active[i] === 1;
      const links = DIRS.filter(([d]) => t & d);
      const isSource = x === s.cx && y === s.cy;
      const moving = y === animRow || x === animCol;
      const from = moving ? (y === animRow ? `${animD * C}px 0` : `0 ${animD * C}px`) : undefined;
      tiles.push(
        <g
          key={moving ? `${i}:${key}` : i}
          class={`ns-tile${active ? " active" : ""}${isSource ? " source-tile" : ""}${moving ? " slide" : ""}`}
          style={from ? { "--from": from } : undefined}
        >
          <rect class="tile-bg" x={tx + 4} y={ty + 4} width={C - 8} height={C - 8} rx={16} />
          {links.map(([d, dx, dy]) => (
            <line key={d} class="pipe" x1={tx + C / 2} y1={ty + C / 2} x2={tx + C / 2 + (dx * C) / 2} y2={ty + C / 2 + (dy * C) / 2} />
          ))}
          {links.map(([d, dx, dy]) => (
            <line key={`c${d}`} class="pipe-core" x1={tx + C / 2} y1={ty + C / 2} x2={tx + C / 2 + (dx * C) / 2} y2={ty + C / 2 + (dy * C) / 2} />
          ))}
          {isSource ? (
            <rect class="source" x={tx + C / 2 - 17} y={ty + C / 2 - 17} width={34} height={34} rx={6}
              transform={`rotate(45 ${tx + C / 2} ${ty + C / 2})`} />
          ) : links.length === 1 ? (
            <circle class="terminal" cx={tx + C / 2} cy={ty + C / 2} r={17} />
          ) : null}
        </g>,
      );
    }
  }

  const barriers = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const b = s.barriers[y * w + x];
      const tx = ox + x * C, ty = oy + y * C;
      if (b & R) barriers.push(<line key={`r${x},${y}`} class="barrier" x1={tx + C} y1={ty + 2} x2={tx + C} y2={ty + C - 2} />);
      if (b & D) barriers.push(<line key={`d${x},${y}`} class="barrier" x1={tx + 2} y1={ty + C} x2={tx + C - 2} y2={ty + C} />);
      if (x === 0 && b & L) barriers.push(<line key={`l${y}`} class="barrier" x1={tx} y1={ty + 2} x2={tx} y2={ty + C - 2} />);
      if (y === 0 && b & U) barriers.push(<line key={`u${x}`} class="barrier" x1={tx + 2} y1={ty} x2={tx + C - 2} y2={ty} />);
    }
  }

  const arrows = [];
  const arrow = (k: string, cx: number, cy: number, rot: number, onCursor: boolean) => (
    <g key={k} class={`ns-arrow${onCursor ? " cur" : ""}`} transform={`translate(${cx} ${cy}) rotate(${rot})`}>
      <circle r={28} />
      <path d="M-9 -12 L7 0 L-9 12" />
    </g>
  );
  for (let y = 0; y < h; y++) {
    if (y === s.cy) continue;
    const cy = oy + y * C + C / 2, on = cur.visible && cur.y === y;
    arrows.push(arrow(`l${y}`, ox - B / 2, cy, 180, on));
    arrows.push(arrow(`r${y}`, ox + w * C + B / 2, cy, 0, on));
  }
  for (let x = 0; x < w; x++) {
    if (x === s.cx) continue;
    const cx = ox + x * C + C / 2, on = cur.visible && cur.x === x;
    arrows.push(arrow(`u${x}`, cx, oy - B / 2, -90, on));
    arrows.push(arrow(`d${x}`, cx, oy + h * C + B / 2, 90, on));
  }

  const done = s.completed > 0;
  return (
    <BoardFrame
      width={width}
      height={height}
      label={`Netslide, ${w} by ${h}, ${s.moveCount} moves`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`netslide${p.status > 0 ? " solved" : ""}`}
    >
      <defs>
        <clipPath id="ns-clip">
          <rect x={ox} y={oy} width={w * C} height={h * C} />
        </clipPath>
      </defs>
      <text class="ns-moves" x={width / 2} y={TOP / 2 + 6}>
        {s.usedSolve ? "Solved" : done ? `Solved in ${s.completed} ${s.completed === 1 ? "move" : "moves"}` : `${s.moveCount} ${s.moveCount === 1 ? "move" : "moves"}`}
        {s.moveTarget > 0 && !done ? ` of ${s.moveTarget}` : ""}
      </text>
      <rect class="ns-tray" x={ox - 6} y={oy - 6} width={w * C + 12} height={h * C + 12} rx={20} />
      <g clip-path="url(#ns-clip)">{tiles}</g>
      {barriers}
      {arrows}
      {cur.visible && <CursorRing x={ox + cur.x * C} y={oy + cur.y * C} w={C} h={C} r={18} />}
    </BoardFrame>
  );
}
