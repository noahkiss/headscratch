import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import { C, PAD, NOWALL, WALL, cursorMove, tapMove, type PalisadeState } from "./input";

export default function PalisadeBoard(p: BoardProps<PalisadeState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  // Upstream's half-grid cursor: odd coordinates are cell centres.
  const [cur, setCur] = useState({ x: 1, y: 1 });
  const [curOn, setCurOn] = useState(false);
  const send = (m: string | null) => m && p.move(m);

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    setCurOn(false);
    send(tapMove(s, e.x, e.y, e.secondary || e.shift));
  });

  function onKeyDown(e: KeyboardEvent) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) {
      e.preventDefault();
      setCurOn(true);
      setCur((c) => ({ x: Math.max(1, Math.min(2 * w - 1, c.x + d[0])), y: Math.max(1, Math.min(2 * h - 1, c.y + d[1])) }));
      return;
    }
    if (p.locked) return;
    const k = e.key.toLowerCase();
    if (k !== "enter" && k !== " " && k !== "x") return;
    e.preventDefault();
    if (!curOn) return setCurOn(true);
    send(cursorMove(s, cur.x, cur.y, k !== "enter"));
  }

  const X = (x: number) => PAD + x * C, Y = (y: number) => PAD + y * C;

  // Closed regions of the right size get a soft fill.
  const cells = [];
  const clues = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (s.closed[i]) cells.push(<rect key={i} class="pl-closed" x={X(x)} y={Y(y)} width={C} height={C} />);
      const c = s.clues[i];
      if (c >= 0) {
        clues.push(
          <text key={i} class={`pl-clue${s.errors[i] & 16 ? " err" : ""}`} x={X(x) + C / 2} y={Y(y) + C / 2} dy="0.36em">
            {c}
          </text>,
        );
      }
    }
  }

  // Inner edges: each one from the cell on its left or above.
  const edges = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, b = s.borders[i];
      const sides: [number, number, number, number, number, number][] = [];
      if (x + 1 < w) sides.push([1, i + 1, X(x + 1), Y(y), X(x + 1), Y(y + 1)]);
      if (y + 1 < h) sides.push([2, i + w, X(x), Y(y + 1), X(x + 1), Y(y + 1)]);
      for (const [dir, j, x1, y1, x2, y2] of sides) {
        const err = (s.errors[i] & WALL(dir)) || (s.errors[j] & WALL(dir ^ 2));
        const key = `${i}:${dir}`;
        if (b & WALL(dir)) {
          edges.push(<line key={key} class={`pl-wall${err ? " err" : ""}`} x1={x1} y1={y1} x2={x2} y2={y2} />);
        } else if (b & NOWALL(dir)) {
          if (s.closed[i] && s.closed[j] && !err) continue; // settled: keep closed regions clean
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, r = C * 0.08;
          edges.push(
            <path key={key} class={`pl-open${err ? " err" : ""}`}
              d={`M${mx - r} ${my - r}L${mx + r} ${my + r}M${mx + r} ${my - r}L${mx - r} ${my + r}`} />,
          );
        } else {
          edges.push(<line key={key} class={`pl-maybe${err ? " err" : ""}`} x1={x1} y1={y1} x2={x2} y2={y2} />);
        }
      }
    }
  }

  const posts = [];
  for (let y = 1; y < h; y++) {
    for (let x = 1; x < w; x++) posts.push(<circle key={`${x},${y}`} class="pl-post" cx={X(x)} cy={Y(y)} r={5} />);
  }

  let cursor = null;
  if (curOn) {
    const cx = PAD + (cur.x * C) / 2, cy = PAD + (cur.y * C) / 2;
    const vert = cur.x % 2 === 0, horiz = cur.y % 2 === 0;
    if (vert && !horiz) cursor = <rect class="cursor-ring" x={cx - 14} y={cy - C * 0.4} width={28} height={C * 0.8} rx={14} />;
    else if (horiz && !vert) cursor = <rect class="cursor-ring" x={cx - C * 0.4} y={cy - 14} width={C * 0.8} height={28} rx={14} />;
    else cursor = <circle class="cursor-ring" cx={cx} cy={cy} r={vert ? 14 : C * 0.3} />;
  }

  return (
    <div class="board-with-pad">
      <BoardFrame
        width={w * C + PAD * 2}
        height={h * C + PAD * 2}
        label={`Palisade, ${w} by ${h}, regions of ${s.k}`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`palisade${p.status > 0 ? " solved" : ""}`}
      >
        <rect class="tile-bg" x={PAD} y={PAD} width={w * C} height={h * C} rx={10} />
        <g class="pl-cells">{cells}</g>
        <g class="pl-clues">{clues}</g>
        <g class="pl-posts">{posts}</g>
        <g class="pl-edges">{edges}</g>
        <rect class="pl-frame" x={PAD} y={PAD} width={w * C} height={h * C} rx={10} />
        {cursor}
      </BoardFrame>
      <p class="palisade-size">
        Regions of <b>{s.k}</b> squares
      </p>
    </div>
  );
}
