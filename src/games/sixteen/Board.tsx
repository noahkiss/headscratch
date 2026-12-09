import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface SixteenState {
  w: number;
  h: number;
  tiles: number[];
  home: number[];
  moves: number;
  movetarget: number;
  completed: number;
  usedSolve: boolean;
}

const C = 100; // cell size
const M = 66; // margin for the arrows
const HUES = ["teal", "coral", "gold", "plum", "sky", "moss", "rose"];

/** One shifted line: a row ("R") or column ("C"), and the shift in cells. */
interface Shift { axis: "R" | "C"; idx: number; k: number }

/** Normalise a shift of k places on a line of n to the shortest way round. */
function shortest(k: number, n: number) {
  k = ((k % n) + n) % n;
  return k > n / 2 ? k - n : k;
}

/** The single row or column shift that turns a into b, if there is one. */
function findShift(a: number[], b: number[], w: number, h: number): Shift | null {
  const rows = [], cols = [];
  for (let y = 0; y < h; y++) if ([...Array(w).keys()].some((x) => a[y * w + x] !== b[y * w + x])) rows.push(y);
  for (let x = 0; x < w; x++) if ([...Array(h).keys()].some((y) => a[y * w + x] !== b[y * w + x])) cols.push(x);
  if (rows.length === 1) {
    const y = rows[0];
    for (let k = 1; k < w; k++)
      if ([...Array(w).keys()].every((x) => b[y * w + x] === a[y * w + ((x - k + w) % w)])) return { axis: "R", idx: y, k: shortest(k, w) };
  } else if (cols.length === 1) {
    const x = cols[0];
    for (let k = 1; k < h; k++)
      if ([...Array(h).keys()].every((y) => b[y * w + x] === a[((y - k + h) % h) * w + x])) return { axis: "C", idx: x, k: shortest(k, h) };
  }
  return null;
}

export default function SixteenBoard(p: BoardProps<SixteenState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const key = useChangeKey(p.lastChange, s);
  const cur = useCursor(w, h);
  const [drag, setDrag] = useState<{ axis: "R" | "C" | null; cx: number; cy: number; off: number } | null>(null);
  const dragged = useRef<{ move: string; from: number; key?: string } | null>(null);
  /** The change key when the last drag began: its slide must not replay when the drag is dropped. */
  const dragKey = useRef<string | null>(null);

  /** Slide a row (axis R, index y) or column by k places (+ is right or down). */
  function shift(axis: "R" | "C", idx: number, k: number) {
    const n = axis === "R" ? w : h;
    k = shortest(k, n);
    if (k === 0) return false;
    // Upstream accepts -h..w for rows and -h..h for columns.
    if (k < -h) k += n;
    return p.move(`${axis}${idx},${k}`);
  }

  /** Which edge arrow is at (x, y), as a shift of one place. */
  function arrowAt(x: number, y: number): Shift | null {
    const gx = Math.floor((x - M) / C), gy = Math.floor((y - M) / C);
    if (gy >= 0 && gy < h && x < M && x > 0) return { axis: "R", idx: gy, k: -1 };
    if (gy >= 0 && gy < h && x > M + w * C && x < M * 2 + w * C) return { axis: "R", idx: gy, k: 1 };
    if (gx >= 0 && gx < w && y < M && y > 0) return { axis: "C", idx: gx, k: -1 };
    if (gx >= 0 && gx < w && y > M + h * C && y < M * 2 + h * C) return { axis: "C", idx: gx, k: 1 };
    return null;
  }
  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - M) / C), cy = Math.floor((y - M) / C);
    return cx >= 0 && cy >= 0 && cx < w && cy < h ? { cx, cy } : null;
  };

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      const a = arrowAt(e.x, e.y);
      if (!a) return;
      cur.hide();
      shift(a.axis, a.idx, e.secondary ? -a.k : a.k);
    },
    (e) => {
      if (p.locked) return void setDrag(null);
      if (e.phase === "start") {
        dragKey.current = key;
        const c = cellAt(e.x0, e.y0);
        setDrag(c ? { axis: null, cx: c.cx, cy: c.cy, off: 0 } : null);
        return;
      }
      if (!drag) return;
      const dx = e.x - e.x0, dy = e.y - e.y0;
      const axis = drag.axis ?? (Math.abs(dx) >= Math.abs(dy) ? "R" : "C");
      const off = axis === "R" ? dx : dy;
      if (e.phase === "move") return setDrag({ ...drag, axis, off });
      setDrag(null);
      if (e.phase !== "end") return;
      const n = axis === "R" ? w : h;
      const k = shortest(Math.round(off / C), n);
      const idx = axis === "R" ? drag.cy : drag.cx;
      if (k === 0) return;
      const moveStr = `${axis}${idx},${k < -h ? k + n : k}`;
      // Slide on from where the finger let go, not from a whole cell away.
      const rest = off - Math.round(off / C) * C;
      cur.hide();
      if (shift(axis, idx, k)) dragged.current = { move: moveStr, from: rest };
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // the page owns these shortcuts
    if (e.shiftKey && !p.locked) {
      const d = ({ ArrowLeft: ["R", -1], ArrowRight: ["R", 1], ArrowUp: ["C", -1], ArrowDown: ["C", 1] } as const)[e.key];
      if (d) {
        e.preventDefault();
        cur.show();
        const [axis, k] = d;
        if (shift(axis, axis === "R" ? cur.y : cur.x, k)) {
          // The cursor rides along with its tile.
          if (axis === "R") cur.set((cur.x + k + w) % w, cur.y);
          else cur.set(cur.x, (cur.y + k + h) % h);
        }
        return;
      }
    }
    if (cur.arrow(e)) e.preventDefault();
  }

  // The shift to animate: the move string itself, or a comparison for undo and redo.
  let anim: { axis: "R" | "C"; idx: number; from: number } | null = null;
  if (!p.reduceMotion && p.prev && p.lastChange && p.lastChange !== "restart" && dragKey.current !== key) {
    const m = p.lastChange.match(/^([RC])(\d+),([-+]?\d+)$/);
    const sh = m ? { axis: m[1] as "R" | "C", idx: +m[2], k: +m[3] } : findShift(p.prev.tiles, s.tiles, w, h);
    if (sh) {
      const d = dragged.current;
      if (d && d.move === p.lastChange && d.key === undefined) d.key = key;
      anim = { axis: sh.axis, idx: sh.idx, from: d && d.key === key ? d.from : -sh.k * C };
    }
  }

  const tile = (i: number, x: number, y: number, k: string) => {
    const t = s.tiles[i];
    const hue = HUES[Math.floor((t - 1) / w) % HUES.length];
    return (
      <g key={k} class={`sx-tile${s.home[i] ? " home" : ""}`} transform={`translate(${M + x * C} ${M + y * C})`} style={{ "--hue": `var(--${hue})` }}>
        <rect class="tile-bg" x={5} y={5} width={C - 10} height={C - 10} rx={16} />
        <rect class="sx-band" x={18} y={C - 22} width={C - 36} height={6} rx={3} />
        <text x={C / 2} y={C / 2 - 3} dy="0.36em">{t}</text>
      </g>
    );
  };

  /** A whole row or column, offset by `off`, with wrapped copies, clipped to the grid. */
  const line = (axis: "R" | "C", idx: number, off: number, cls: string, k: string) => {
    const n = axis === "R" ? w : h;
    const copies = [];
    for (let j = 0; j < n; j++) {
      const i = axis === "R" ? idx * w + j : j * w + idx;
      for (const c of [-n, 0, n]) {
        const x = axis === "R" ? j + c : idx, y = axis === "R" ? idx : j + c;
        copies.push(tile(i, x, y, `${j}:${c}`));
      }
    }
    const clip = axis === "R"
      ? { x: M, y: M + idx * C, width: w * C, height: C }
      : { x: M + idx * C, y: M, width: C, height: h * C };
    const style = axis === "R" ? { "--dx": `${off}px`, "--dy": "0px" } : { "--dx": "0px", "--dy": `${off}px` };
    return (
      <svg key={k} {...clip} viewBox={`${clip.x} ${clip.y} ${clip.width} ${clip.height}`} class="sx-clip">
        <g class={cls} style={style}>{copies}</g>
      </svg>
    );
  };

  const moving = drag?.axis ? { axis: drag.axis, idx: drag.axis === "R" ? drag.cy : drag.cx } : anim;
  const tiles = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (moving && (moving.axis === "R" ? y === moving.idx : x === moving.idx)) continue;
      tiles.push(tile(y * w + x, x, y, `t${s.tiles[y * w + x]}`));
    }

  const arrows = [];
  const arrow = (cx: number, cy: number, rot: number, k: string) => (
    <g key={k} class="sx-arrow" transform={`translate(${cx} ${cy}) rotate(${rot})`}>
      <circle r={22} />
      <path d="M-9 5 L0 -6 L9 5" />
    </g>
  );
  for (let y = 0; y < h; y++) {
    arrows.push(arrow(M / 2, M + y * C + C / 2, -90, `l${y}`));
    arrows.push(arrow(M * 1.5 + w * C, M + y * C + C / 2, 90, `r${y}`));
  }
  for (let x = 0; x < w; x++) {
    arrows.push(arrow(M + x * C + C / 2, M / 2, 0, `u${x}`));
    arrows.push(arrow(M + x * C + C / 2, M * 1.5 + h * C, 180, `d${x}`));
  }

  return (
    <BoardFrame
      width={w * C + M * 2}
      height={h * C + M * 2}
      label={`Sixteen, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`sixteen${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="sx-tray" x={M - 10} y={M - 10} width={w * C + 20} height={h * C + 20} rx={24} />
      {arrows}
      {tiles}
      {drag?.axis
        ? line(drag.axis, drag.axis === "R" ? drag.cy : drag.cx, drag.off % ((drag.axis === "R" ? w : h) * C), "sx-line", "drag")
        : anim && line(anim.axis, anim.idx, anim.from, "sx-line slide", key)}
      {cur.visible && <CursorRing x={M + cur.x * C} y={M + cur.y * C} w={C} h={C} r={18} />}
    </BoardFrame>
  );
}
