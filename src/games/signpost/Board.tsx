import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface SignpostState {
  w: number;
  h: number;
  n: number;
  completed: boolean;
  impossible: boolean;
  dirs: number[];
  nums: number[];
  set: number[];
  labels: string[];
  fixed: number[];
  errors: number[];
  next: number[];
  prev: number[];
  targets: number[][];
}

const C = 100; // cell size
const PAD = 14;
const SET_COLOURS = 6; // board.css defines .set1 ... .set6; chains cycle through them

/** A pick waiting for its other end: `from` true links pick -> target. */
interface Pick {
  cell: number;
  from: boolean;
}

export default function SignpostBoard(p: BoardProps<SignpostState>) {
  const s = p.state;
  const { w, h, n } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const key = useChangeKey(p.lastChange, s);
  const [pick, setPick] = useState<Pick | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);

  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - PAD) / C), cy = Math.floor((y - PAD) / C);
    return cx >= 0 && cy >= 0 && cx < w && cy < h ? cy * w + cx : -1;
  };
  const xy = (i: number) => `${i % w},${Math.floor(i / w)}`;
  const centre = (i: number) => ({ x: PAD + (i % w) * C + C / 2 + 8, y: PAD + Math.floor(i / w) * C + C / 2 + 10 });
  const isLast = (i: number) => s.fixed[i] === 1 && s.nums[i] === n;
  const isFirst = (i: number) => s.fixed[i] === 1 && s.nums[i] === 1;
  const linked = (i: number) => s.next[i] !== -1 || s.prev[i] !== -1;

  /** Can the pick link with cell t (in the pick's direction)? */
  const valid = (pk: Pick, t: number) =>
    pk.from ? s.targets[pk.cell].includes(t) : s.targets[t].includes(pk.cell);

  function link(pk: Pick, t: number): boolean {
    if (t < 0 || t === pk.cell || !valid(pk, t)) return false;
    return p.move(pk.from ? `L${xy(pk.cell)}-${xy(t)}` : `L${xy(t)}-${xy(pk.cell)}`);
  }

  /** Upstream's C (one cell) or X (the cell's whole lettered chain). */
  function cut(i: number, chain: boolean) {
    if (!linked(i)) return;
    p.move(`${chain ? "X" : "C"}${xy(i)}`);
  }

  /** Start a pick at cell i, unless upstream forbids that end. */
  function startPick(i: number, from: boolean): Pick | null {
    if (from && isLast(i)) return null;
    if (!from && isFirst(i)) return null;
    return { cell: i, from };
  }

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      const i = cellAt(e.x, e.y);
      cur.hide();
      if (i < 0) return setPick(null);
      cur.set(i % w, Math.floor(i / w));
      if (e.secondary) {
        cut(i, pick?.cell === i || e.shift);
        return setPick(null);
      }
      if (pick && pick.cell === i) return setPick(null);
      if (pick && link(pick, i)) return setPick(null);
      setPick(startPick(i, true));
    },
    (e) => {
      if (p.locked) return;
      if (e.phase === "start") {
        const i = cellAt(e.x0, e.y0);
        const pk = i < 0 ? null : startPick(i, !e.secondary);
        setPick(pk);
        setDrag(pk ? { x: e.x, y: e.y } : null);
        cur.hide();
      } else if (e.phase === "move") {
        if (pick) setDrag({ x: e.x, y: e.y });
      } else {
        const pk = pick;
        setPick(null);
        setDrag(null);
        if (!pk || e.phase === "cancel") return;
        const t = cellAt(e.x, e.y);
        if (t < 0) cut(pk.cell, !pk.from);
        else link(pk, t);
      }
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) return e.preventDefault();
    if (e.key === "Escape") return setPick(null);
    if (p.locked) return;
    const i = cur.y * w + cur.x;
    const k = e.key;
    if (k === "Enter" || k === " ") {
      e.preventDefault();
      cur.show();
      if (!pick) return setPick(startPick(i, !e.shiftKey));
      if (pick.cell !== i) link(pick, i);
      setPick(null);
    } else if (k === "x" || k === "X") {
      e.preventDefault();
      cur.show();
      cut(i, k === "X");
      setPick(null);
    }
  }

  // The live pick: its end follows the pointer while dragging.
  const hover = drag ? cellAt(drag.x, drag.y) : -1;
  const hoverOk = pick && hover >= 0 && hover !== pick.cell && valid(pick, hover);
  const justLinked = !p.reduceMotion && p.lastChange?.match(/^L(\d+),(\d+)-(\d+),(\d+)$/);
  const newLink = justLinked ? +justLinked[2] * w + +justLinked[1] : -1;

  const bgs = [];
  const tiles = [];
  const links = [];
  const marks = [];
  for (let i = 0; i < n; i++) {
    const x = i % w, y = Math.floor(i / w);
    const ox = PAD + x * C, oy = PAD + y * C;
    const set = s.set[i];
    const label = s.labels[i];
    const dim = pick && i !== pick.cell && !valid(pick, i);
    const target = pick && i !== pick.cell && valid(pick, i);
    const cls = [
      "sp-cell",
      set ? `set${((set - 1) % SET_COLOURS) + 1}` : label ? "set0" : "empty",
      s.fixed[i] ? "fixed" : "",
      s.errors[i] ? "error" : "",
      s.next[i] !== -1 ? "out" : "",
      dim ? "dim" : "",
      target ? "target" : "",
      pick?.cell === i ? "picked" : "",
      hoverOk && hover === i ? "hover" : "",
    ].filter(Boolean).join(" ");
    const len = label.length;
    bgs.push(
      <g key={i} class={cls} style={set === 0 && label ? { "--t": Math.max(0, s.nums[i]) / n } : undefined}>
        <rect class="tile-bg" x={ox + 4} y={oy + 4} width={C - 8} height={C - 8} rx={14} />
      </g>,
    );
    tiles.push(
      <g key={i} class={cls}>
        {isLast(i) ? (
          <Star x={ox + C / 2 + 8} y={oy + C / 2 + 10} r={24} />
        ) : (
          <Arrow x={ox + C / 2 + 8} y={oy + C / 2 + 10} r={23} dir={s.dirs[i]} />
        )}
        {s.prev[i] === -1 && s.nums[i] !== 1 && <circle class="needs" cx={ox + 20} cy={oy + C - 20} r={5.5} />}
        {label && (
          <text class="num" x={ox + 15} y={oy + 34} font-size={len <= 2 ? 30 : Math.max(16, 66 / len)}>
            {label}
          </text>
        )}
      </g>,
    );
    const nx = s.next[i];
    if (nx !== -1) {
      const a = centre(i), b = centre(nx);
      links.push(
        <g key={i === newLink ? `l${i}:${key}` : `l${i}`} class={`sp-link ${set ? `set${((set - 1) % SET_COLOURS) + 1}` : "set0"}${i === newLink ? " fresh" : ""}`}>
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} pathLength={100} />
        </g>,
      );
    }
    if (s.errors[i]) marks.push(<rect key={`e${i}`} class="sp-error" x={ox + 6} y={oy + 6} width={C - 12} height={C - 12} rx={12} />);
  }

  let ghost = null;
  if (pick && drag) {
    const a = centre(pick.cell);
    const b = hoverOk ? centre(hover) : drag;
    ghost = <line class={`sp-ghost${hoverOk ? " ok" : ""}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Signpost, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`signpost${p.status > 0 ? " solved" : ""}${p.reduceMotion ? "" : " anim"}${pick ? " picking" : ""}`}
    >
      <rect class="sp-tray" x={PAD - 6} y={PAD - 6} width={w * C + 12} height={h * C + 12} rx={20} />
      {bgs}
      <g class="sp-links">{links}</g>
      {tiles}
      {marks}
      {ghost}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={16} />}
    </BoardFrame>
  );
}

/** An arrow centred on (x, y), pointing dir (0 = up, clockwise in eighths). */
function Arrow({ x, y, r, dir }: { x: number; y: number; r: number; dir: number }) {
  // Pointing up, then rotated: a head and a shaft.
  const d = `M0 ${-r} L${r * 0.78} ${-r * 0.12} L${r * 0.3} ${-r * 0.12} L${r * 0.3} ${r} L${-r * 0.3} ${r} L${-r * 0.3} ${-r * 0.12} L${-r * 0.78} ${-r * 0.12} Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${dir * 45})`}>
      <path class="arrow" d={d} />
    </g>
  );
}

function Star({ x, y, r }: { x: number; y: number; r: number }) {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = (Math.PI * k) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    pts.push(`${(Math.sin(a) * rr).toFixed(2)},${(-Math.cos(a) * rr).toFixed(2)}`);
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <polygon class="arrow star" points={pts.join(" ")} />
    </g>
  );
}
