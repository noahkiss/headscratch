import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import {
  D, DIRS, DX, DY, L, R, S_CLUE, S_ERROR, S_NOTRACK, S_TRACK, U,
  clickMove, extendPath, pathMoves, pathPreview, squareLineMove, type TracksGrid,
} from "./drag";

interface TracksState extends TracksGrid {
  completed: boolean;
  rowA: number;
  colB: number;
  clues: number[];
  clueErr: number[];
  order: number[];
}

const C = 100;
const M = 60; // margin for clues and the A and B ends

/** Apply as much of a run of moves as upstream accepts, as one move. */
function applyLongest(move: (m: string) => boolean, ms: string[]) {
  for (let k = ms.length; k > 0; k--) if (move(ms.slice(0, k).join(";"))) return;
}

export default function TracksBoard(p: BoardProps<TracksState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<{ cross: boolean; path: number[]; end: number } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;
  // Keyboard cursor on upstream's half grid: odd,odd is a square, even x or y an edge.
  const [cur, setCur] = useState({ x: 1, y: 1, on: false });

  const update = (d: typeof drag) => {
    dragRef.current = d;
    setDrag(d);
  };
  const cellOf = (x: number, y: number) => ({ gx: Math.floor((x - M) / C), gy: Math.floor((y - M) / C) });
  const inGrid = (gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < w && gy < h;

  function click(x: number, y: number, cross: boolean) {
    const { gx, gy } = cellOf(x, y);
    if (!inGrid(gx, gy)) return;
    const cx = M + gx * C + C / 2, cy = M + gy * C + C / 2;
    const dir = Math.max(Math.abs(x - cx), Math.abs(y - cy)) < C / 4 ? 0
      : Math.abs(x - cx) < Math.abs(y - cy) ? (y < cy ? U : D) : x < cx ? L : R;
    const m = clickMove(s, gx, gy, dir, cross);
    if (m) p.move(m);
  }

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      setCur((c) => ({ ...c, on: false }));
      click(e.x, e.y, e.secondary || e.shift);
    },
    (e) => {
      if (p.locked) return update(null);
      if (e.phase === "start") {
        const { gx, gy } = cellOf(e.x0, e.y0);
        const i = gy * w + gx;
        update(inGrid(gx, gy) ? { cross: e.secondary, path: [i], end: i } : null);
        return;
      }
      const d = dragRef.current;
      if (e.phase === "cancel") return update(null);
      const { gx, gy } = cellOf(e.x, e.y);
      if (e.phase === "move") {
        if (!d) return;
        if (d.cross) {
          // Upstream's straight line of crosses: stays in the start row or column.
          const sx = d.path[0] % w, sy = Math.floor(d.path[0] / w);
          const cx = Math.max(0, Math.min(w - 1, gx)), cy = Math.max(0, Math.min(h - 1, gy));
          const end = cy === sy ? sy * w + cx : cx === sx ? cy * w + sx : d.path[0];
          if (end !== d.end) update({ ...d, end });
        } else {
          const path = extendPath(s, d.path, gx, gy);
          if (path !== d.path) update({ ...d, path });
        }
        return;
      }
      update(null);
      if (!d) return click(e.x0, e.y0, e.secondary);
      if (d.cross) {
        if (d.end === d.path[0]) return click(e.x0, e.y0, true);
        const m = squareLineMove(s, d.path[0], d.end, true);
        if (m) p.move(m);
        return;
      }
      if (d.path.length < 2) return click(e.x0, e.y0, false);
      applyLongest(p.move, pathMoves(s, d.path));
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    const dir = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as const)[e.key];
    if (dir) {
      e.preventDefault();
      setCur((c) => {
        if (!c.on) return { ...c, on: true };
        let x = c.x + dir[0], y = c.y + dir[1];
        if (x % 2 === 0 && y % 2 === 0) { x += dir[0]; y += dir[1]; }
        return { x: Math.min(Math.max(x, 1), 2 * w - 1), y: Math.min(Math.max(y, 1), 2 * h - 1), on: true };
      });
      return;
    }
    if (p.locked) return;
    const k = e.key;
    if (k !== "Enter" && k !== " ") return;
    e.preventDefault();
    if (!cur.on) return setCur({ ...cur, on: true });
    const gx = Math.floor(cur.x / 2), gy = Math.floor(cur.y / 2);
    const d = cur.x % 2 === 0 ? L : cur.y % 2 === 0 ? U : 0;
    const m = clickMove(s, gx, gy, d, k === " ");
    if (m) p.move(m);
  }

  // What a drag in progress would change.
  const dragMoves = drag && !drag.cross ? pathMoves(s, drag.path) : [];
  const flip = dragMoves.length ? pathPreview(s, dragMoves) : null;
  const lineSet = new Set<number>();
  if (drag?.cross && drag.end !== drag.path[0]) {
    for (const m of squareLineMove(s, drag.path[0], drag.end, true).split(";")) {
      const r = /(\d+),(\d+)$/.exec(m);
      if (r) lineSet.add(+r[2] * w + +r[1]);
    }
  }

  const tiles = [];
  const rails = [];
  const marks = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, sq = s.square[i];
      const ox = M + x * C, oy = M + y * C;
      const flipped = flip ? flip[i] : 0;
      const dirs = s.track[i] ^ flipped;
      const known = sq & S_TRACK || dirs;
      tiles.push(<rect key={`t${i}`} class={`sq${known ? " known" : ""}${sq & S_CLUE ? " clue" : ""}`} x={ox + 3} y={oy + 3} width={C - 6} height={C - 6} rx={8} />);
      const tone = flipped ? (dirs & flipped ? "adding" : "lifting") : sq & S_ERROR ? "err" : sq & S_CLUE ? "fixed" : "laid";
      if (dirs || (flipped && s.track[i])) {
        const shown = flipped && !(dirs & flipped) ? s.track[i] : dirs;
        rails.push(
          <g key={`r${i}`} class={`rail ${tone}`} style={s.order[i] ? { "--order": s.order[i] / 255 } : undefined}>
            <Rails ox={ox} oy={oy} dirs={shown} />
          </g>,
        );
      }
      if (sq & S_NOTRACK || lineSet.has(i)) {
        const c = C / 2, r = C / 4;
        marks.push(<path key={`x${i}`} class={`cross big${lineSet.has(i) ? " pending" : ""}`} d={`M${ox + c - r} ${oy + c - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}`} />);
      }
      for (const d of DIRS) {
        if (!(s.noTrack[i] & d)) continue;
        const nx = x + DX(d), ny = y + DY(d);
        if ((d === L || d === U) && nx >= 0 && ny >= 0) continue; // drawn from the other side
        const ex = ox + C / 2 + (DX(d) * C) / 2, ey = oy + C / 2 + (DY(d) * C) / 2, r = 11;
        marks.push(<path key={`e${i}-${d}`} class="cross" d={`M${ex - r} ${ey - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}`} />);
      }
    }
  }

  const clues = s.clues.map((n, i) => {
    const col = i < w;
    const cx = col ? M + i * C + C / 2 : M + w * C + M / 2;
    const cy = col ? M / 2 : M + (i - w) * C + C / 2;
    return (
      <g key={`c${i}`} class={`count${s.clueErr[i] ? " err" : ""}`}>
        <circle cx={cx} cy={cy} r={25} />
        <text x={cx} y={cy} dy="0.36em">{n}</text>
      </g>
    );
  });

  const ay = M + s.rowA * C, bx = M + s.colB * C;
  const cursor = (() => {
    if (!cur.on) return null;
    const px = M + (cur.x * C) / 2, py = M + (cur.y * C) / 2;
    if (cur.x % 2 === 0) return <rect class="tracks-cursor" x={px - 9} y={py - C / 2 + 8} width={18} height={C - 16} rx={9} />;
    if (cur.y % 2 === 0) return <rect class="tracks-cursor" x={px - C / 2 + 8} y={py - 9} width={C - 16} height={18} rx={9} />;
    return <rect class="tracks-cursor" x={px - C / 2 + 6} y={py - C / 2 + 6} width={C - 12} height={C - 12} rx={12} />;
  })();

  return (
    <BoardFrame
      width={w * C + 2 * M}
      height={h * C + 2 * M}
      label={`Tracks, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`tracks${p.status > 0 ? " solved" : ""}${p.reduceMotion ? " still" : ""}`}
    >
      <rect class="tracks-sheet" x={M - 8} y={M - 8} width={w * C + 16} height={h * C + 16} rx={16} />
      {tiles}
      <g class="rail fixed ends">
        <Rails ox={M - C} oy={ay} dirs={R} stub={0.55} />
        <Rails ox={bx} oy={M + h * C} dirs={U} stub={0.55} />
      </g>
      <text class="end-label" x={M / 2 - 8} y={ay + 6} dy="0.36em">A</text>
      <text class="end-label" x={bx + C / 2 + 34} y={M + h * C + M / 2} dy="0.36em">B</text>
      {rails}
      {marks}
      {clues}
      {cursor}
    </BoardFrame>
  );
}

/**
 * Two rails on wooden sleepers. Two directions make a straight or a curve;
 * other counts draw a stub from each edge towards the centre.
 */
function Rails({ ox, oy, dirs, stub = 0.26 }: { ox: number; oy: number; dirs: number; stub?: number }) {
  const t3 = C / 3, t6 = C / 6;
  if (dirs === (L | R) || dirs === (U | D)) {
    const hz = dirs === (L | R);
    const sleepers = [1, 3, 5, 7].map((k) => {
      const a = (C / 8) * k;
      return hz
        ? <line key={k} class="sleeper" x1={ox + a} y1={oy + t6} x2={ox + a} y2={oy + 5 * t6} />
        : <line key={k} class="sleeper" x1={ox + t6} y1={oy + a} x2={ox + 5 * t6} y2={oy + a} />;
    });
    return (
      <>
        {sleepers}
        {[t3, 2 * t3].map((o) => (hz
          ? <line key={o} class="steel" x1={ox} y1={oy + o} x2={ox + C} y2={oy + o} />
          : <line key={o} class="steel" x1={ox + o} y1={oy} x2={ox + o} y2={oy + C} />))}
      </>
    );
  }
  const corner = [U | L, U | R, D | L, D | R].includes(dirs);
  if (corner) {
    const cx = dirs & L ? ox : ox + C, cy = dirs & U ? oy : oy + C;
    // Angles (in SVG's y-down frame) from the corner into the square.
    const a0 = Math.atan2(oy + C / 2 - cy, 0), b0 = Math.atan2(0, ox + C / 2 - cx);
    const from = Math.min(a0, b0), to = Math.max(a0, b0);
    const sweep = to - from > Math.PI ? [to, from + 2 * Math.PI] : [from, to];
    const pt = (r: number, a: number) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
    const arc = (r: number) => `M${pt(r, sweep[0])}A${r} ${r} 0 0 1 ${pt(r, sweep[1])}`;
    const sleepers = [0.15, 0.5, 0.85].map((f) => {
      const a = sweep[0] + (sweep[1] - sweep[0]) * f;
      return <path key={f} class="sleeper" d={`M${pt(t6, a)}L${pt(5 * t6, a)}`} />;
    });
    return (
      <>
        {sleepers}
        <path class="steel" d={arc(t3)} />
        <path class="steel" d={arc(2 * t3)} />
      </>
    );
  }
  const len = C * stub;
  return (
    <>
      {DIRS.filter((d) => dirs & d).map((d) => {
        const hz = d === L || d === R;
        const x0 = d === R ? ox + C - len : ox, y0 = d === D ? oy + C - len : oy;
        return hz ? (
          <g key={d}>
            <line class="sleeper" x1={x0 + len / 2} y1={oy + t6} x2={x0 + len / 2} y2={oy + 5 * t6} />
            <line class="steel" x1={x0} y1={oy + t3} x2={x0 + len} y2={oy + t3} />
            <line class="steel" x1={x0} y1={oy + 2 * t3} x2={x0 + len} y2={oy + 2 * t3} />
          </g>
        ) : (
          <g key={d}>
            <line class="sleeper" x1={ox + t6} y1={y0 + len / 2} x2={ox + 5 * t6} y2={y0 + len / 2} />
            <line class="steel" x1={ox + t3} y1={y0} x2={ox + t3} y2={y0 + len} />
            <line class="steel" x1={ox + 2 * t3} y1={y0} x2={ox + 2 * t3} y2={y0 + len} />
          </g>
        );
      })}
    </>
  );
}

