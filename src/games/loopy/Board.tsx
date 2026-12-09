import "./board.css";
import { useMemo, useRef, useState } from "preact/hooks";
import { BoardFrame, useChangeKey, usePress } from "../shared/board";
import { gridGeometry, type GridJson } from "../shared/grid";
import type { BoardProps } from "../types";
import { UNKNOWN, YES, clickMove, dragMove, edgeIndex } from "./edges";

interface LoopyState {
  gridType: number;
  solved: boolean;
  cheated: boolean;
  exactlyOneLoop: boolean;
  lines: number[];
  errors: number[];
  clues: number[];
  clueState: number[];
  incentres: number[];
  grid: GridJson;
}

const GRID_NAMES = [
  "squares", "triangles", "honeycomb", "snub squares", "Cairo", "great hexagons", "octagons",
  "kites", "florets", "dodecagons", "great dodecagons", "Penrose kites and darts", "Penrose rhombs",
  "great-great dodecagons", "Kagome", "compass dodecagons", "hats", "spectres",
];

export default function LoopyBoard(p: BoardProps<LoopyState>) {
  const s = p.state;
  const g = s.grid;
  const ts = g.tilesize;
  const geo = useMemo(() => gridGeometry(g, ts * 0.45), [g]);
  const ei = useMemo(() => edgeIndex(g), [g]);
  const svg = useRef<SVGSVGElement>(null);
  const [cur, setCur] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ secondary: boolean; dots: number[] } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;
  const key = useChangeKey(p.lastChange, s);

  const [bx, by, bw, bh] = geo.box;
  const d = g.dots;

  function tap(x: number, y: number, secondary: boolean) {
    const e = ei.nearestEdge(x, y, ts * 0.75);
    if (e < 0) return;
    setCur(null);
    p.move(clickMove(s.lines, e, secondary));
  }

  const pathEdges = (dots: number[]) => {
    const out: number[] = [];
    for (let i = 1; i < dots.length; i++) out.push(ei.edgeBetween(dots[i - 1], dots[i]));
    return out;
  };

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      tap(e.x, e.y, e.secondary || e.shift);
    },
    (e) => {
      if (p.locked) return setDrag(null);
      const cur = dragRef.current;
      if (e.phase === "start") {
        const dot = ei.nearestDot(e.x0, e.y0, ts * 0.8);
        const next = dot < 0 ? null : { secondary: e.secondary, dots: [dot] };
        dragRef.current = next;
        setDrag(next);
        return;
      }
      if (e.phase === "cancel") return setDrag(null);
      if (e.phase === "move") {
        if (!cur) return;
        const dot = ei.nearestDot(e.x, e.y, ts * 0.38);
        const last = cur.dots[cur.dots.length - 1];
        if (dot < 0 || dot === last) return;
        let dots: number[] | null = null;
        if (cur.dots.length >= 2 && dot === cur.dots[cur.dots.length - 2]) dots = cur.dots.slice(0, -1);
        else if (ei.edgeBetween(last, dot) >= 0) dots = [...cur.dots, dot];
        if (dots) {
          const next = { ...cur, dots };
          dragRef.current = next;
          setDrag(next);
        }
        return;
      }
      // end
      setDrag(null);
      dragRef.current = null;
      setCur(null);
      if (!cur || cur.dots.length < 2) return tap(e.x0, e.y0, e.secondary);
      const m = dragMove(s.lines, pathEdges(cur.dots), cur.secondary);
      if (m) p.move(m);
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    const dir = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as const)[e.key];
    if (dir) {
      e.preventDefault();
      if (cur == null) {
        setCur(ei.nearestEdge(bx + bw / 2, by + bh / 2, Infinity));
        return;
      }
      const n = ei.step(cur, dir[0], dir[1]);
      if (n >= 0) setCur(n);
      return;
    }
    if (p.locked || cur == null) return;
    const k = e.key.toLowerCase();
    let m: string | null = null;
    if (k === "enter" || k === " ") m = clickMove(s.lines, cur, false);
    else if (k === "x") m = clickMove(s.lines, cur, true);
    else if (k === "backspace" || k === "delete") m = s.lines[cur] === UNKNOWN ? null : `${cur}u`;
    if (m == null) return;
    e.preventDefault();
    p.move(m);
  }

  // Lines the last move drew, to ink them in.
  const fresh = new Set<number>();
  if (!p.reduceMotion && p.lastChange && /^(\d+y)+$/.test(p.lastChange)) {
    for (const m of p.lastChange.matchAll(/(\d+)y/g)) fresh.add(+m[1]);
  }

  const pending = drag ? pathEdges(drag.dots) : [];
  const line = (i: number) => {
    const [a, b] = g.edges[i];
    return { x1: d[2 * a], y1: d[2 * a + 1], x2: d[2 * b], y2: d[2 * b + 1] };
  };
  const cross = ts * 0.09;

  const m = p.params.match(/^(\d+)x(\d+)/);
  const label = `Loopy, ${m ? `${m[1]} by ${m[2]}` : ""} ${GRID_NAMES[s.gridType] ?? "grid"}`;

  return (
    <BoardFrame
      x={bx} y={by} width={bw} height={bh}
      label={label}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`loopy${p.status > 0 ? " solved" : ""}`}
    >
      <g style={{ "--ts": ts }}>
        <rect class="loopy-sheet" x={bx + ts * 0.1} y={by + ts * 0.1} width={bw - ts * 0.2} height={bh - ts * 0.2} rx={ts * 0.5} />
        {s.clueState.map((c, i) =>
          c === 1 ? <polygon key={`f${i}`} class="face-err" points={geo.points[i]} /> : null,
        )}
        {g.edges.map((_, i) => {
          const v = s.lines[i];
          if (v === YES) return null;
          const l = line(i);
          if (v === UNKNOWN) return <line key={`u${i}`} class="ln-open" {...l} />;
          const c = ei.mid[i];
          return (
            <g key={`n${i}`} class="ln-no">
              <line {...l} />
              <path d={`M${c.x - cross} ${c.y - cross}l${2 * cross} ${2 * cross}m0 ${-2 * cross}l${-2 * cross} ${2 * cross}`} />
            </g>
          );
        })}
        {g.edges.map((_, i) => {
          if (s.lines[i] !== YES) return null;
          const anim = fresh.has(i);
          return (
            <line
              key={anim ? `y${i}:${key}` : `y${i}`}
              class={`ln-yes${s.errors[i] ? " err" : ""}${anim ? " ink-in" : ""}`}
              pathLength={anim ? 1 : undefined}
              {...line(i)}
            />
          );
        })}
        {pending.map((i, k) => (i >= 0 ? <line key={`p${k}`} class={`ln-pending${drag!.secondary ? " no" : ""}`} {...line(i)} /> : null))}
        {Array.from({ length: d.length / 2 }, (_, i) => (
          <circle key={`d${i}`} class="dot" cx={d[2 * i]} cy={d[2 * i + 1]} r={ts * 0.085} />
        ))}
        {s.clues.map((c, i) =>
          c < 0 ? null : (
            <text
              key={`c${i}`}
              class={`clue${s.clueState[i] === 1 ? " err" : s.clueState[i] === 2 ? " done" : ""}`}
              x={s.incentres[2 * i]} y={s.incentres[2 * i + 1]}
              font-size={ts * 0.62} dy="0.36em"
            >
              {c}
            </text>
          ),
        )}
        {cur != null && <line class="ln-cursor" {...line(cur)} />}
      </g>
    </BoardFrame>
  );
}
