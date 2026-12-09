import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface NetState {
  w: number;
  h: number;
  wrapping: boolean;
  completed: boolean;
  cx: number;
  cy: number;
  tiles: number[];
  barriers: number[];
  active: number[];
  loops: number[];
}

const C = 100; // cell size
const PAD = 12;
const R = 1, U = 2, L = 4, D = 8, LOCKED = 0x10;
const DIRS: [number, number, number][] = [[R, 1, 0], [U, 0, -1], [L, -1, 0], [D, 0, 1]];

export default function NetBoard(p: BoardProps<NetState>) {
  const { w, h } = p.state;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h, { x: p.state.cx, y: p.state.cy }, p.state.wrapping);
  const key = useChangeKey(p.lastChange, p.state);

  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - PAD) / C), cy = Math.floor((y - PAD) / C);
    return cx >= 0 && cy >= 0 && cx < w && cy < h ? { cx, cy } : null;
  };

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const c = cellAt(e.x, e.y);
    if (!c) return;
    cur.hide();
    cur.set(c.cx, c.cy);
    if (e.long || e.shift) p.move(`L${c.cx},${c.cy}`);
    else if (e.secondary) p.move(`A${c.cx},${c.cy}`);
    else p.move(`C${c.cx},${c.cy}`);
  });

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const at = `${cur.x},${cur.y}`;
    const k = e.key.toLowerCase();
    const m = k === "enter" || k === " " || k === "d" ? "C" : k === "a" ? "A" : k === "f" ? "F" : k === "s" || k === "l" ? "L" : null;
    if (!m) return;
    e.preventDefault();
    cur.show();
    p.move(`${m}${at}`);
  }

  // Animate the tile the last move turned.
  const spin = !p.reduceMotion && p.lastChange?.match(/^([ACF])(\d+),(\d+)$/);
  const spinAt = spin ? +spin[3] * w + +spin[2] : -1;
  const spinClass = spin ? { A: "spin-ccw", C: "spin-cw", F: "spin-half" }[spin[1]] : "";

  const tiles = [];
  const barriers = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const t = p.state.tiles[i];
      const ox = PAD + x * C, oy = PAD + y * C;
      const active = p.state.active[i] === 1;
      const links = DIRS.filter(([d]) => t & d);
      const isSource = x === p.state.cx && y === p.state.cy;
      const animate = i === spinAt;
      tiles.push(
        <g key={i} class={`net-tile${t & LOCKED ? " locked" : ""}${active ? " active" : ""}`}>
          <rect class="tile-bg" x={ox + 4} y={oy + 4} width={C - 8} height={C - 8} rx={16} />
          <g
            key={animate ? key : "still"}
            class={animate ? spinClass : undefined}
            style={{ transformOrigin: `${ox + C / 2}px ${oy + C / 2}px` }}
          >
            {links.map(([d, dx, dy]) => (
              <line
                key={d}
                class={`pipe${p.state.loops[i] & d ? " loop" : ""}`}
                x1={ox + C / 2} y1={oy + C / 2}
                x2={ox + C / 2 + (dx * C) / 2} y2={oy + C / 2 + (dy * C) / 2}
              />
            ))}
            {links.map(([d, dx, dy]) => (
              <line
                key={`c${d}`}
                class="pipe-core"
                x1={ox + C / 2} y1={oy + C / 2}
                x2={ox + C / 2 + (dx * C) / 2} y2={oy + C / 2 + (dy * C) / 2}
              />
            ))}
            {isSource ? (
              <rect class="source" x={ox + C / 2 - 17} y={oy + C / 2 - 17} width={34} height={34} rx={6}
                transform={`rotate(45 ${ox + C / 2} ${oy + C / 2})`} />
            ) : links.length === 1 ? (
              <circle class="terminal" cx={ox + C / 2} cy={oy + C / 2} r={17} />
            ) : null}
          </g>
        </g>,
      );
      const b = p.state.barriers[i];
      const edge = (on: boolean) => (on && !p.state.wrapping ? "barrier edge" : "barrier");
      if (b & R) barriers.push(<line key={`r${i}`} class={edge(x === w - 1)} x1={ox + C} y1={oy + 2} x2={ox + C} y2={oy + C - 2} />);
      if (b & D) barriers.push(<line key={`d${i}`} class={edge(y === h - 1)} x1={ox + 2} y1={oy + C} x2={ox + C - 2} y2={oy + C} />);
      if (x === 0 && b & L) barriers.push(<line key={`l${i}`} class={edge(true)} x1={ox} y1={oy + 2} x2={ox} y2={oy + C - 2} />);
      if (y === 0 && b & U) barriers.push(<line key={`u${i}`} class={edge(true)} x1={ox + 2} y1={oy} x2={ox + C - 2} y2={oy} />);
    }
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Net, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`net${p.state.wrapping ? " wrapping" : ""}${p.status > 0 ? " solved" : ""}`}
    >
      {tiles}
      {barriers}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={18} />}
    </BoardFrame>
  );
}
