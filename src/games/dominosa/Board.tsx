import "./board.css";
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import { C, EDGE_B, EDGE_R, PAD, cursorMove, tapAt, toggleHighlight, type DominosaState } from "./input";

export default function DominosaBoard(p: BoardProps<DominosaState>) {
  const s = p.state;
  const { w, h, n } = s;
  const svg = useRef<SVGSVGElement>(null);
  const [hl, setHl] = useState<[number, number]>([-1, -1]);
  // Doubled-grid cursor: even/even is a cell, one odd coordinate a gap.
  const [cur, setCur] = useState({ x: 0, y: 0 });
  const [curOn, setCurOn] = useState(false);
  const send = (m: string | null) => m && p.move(m);

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    setCurOn(false);
    const t = tapAt(s, e.x, e.y, e.secondary || e.shift);
    if (!t) return;
    if ("highlight" in t) setHl((v) => toggleHighlight(v, t.highlight));
    else send(t.move);
  });

  function onKeyDown(e: KeyboardEvent) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) {
      e.preventDefault();
      setCurOn(true);
      setCur((c) => ({ x: Math.max(0, Math.min(2 * w - 2, c.x + d[0])), y: Math.max(0, Math.min(2 * h - 2, c.y + d[1])) }));
      return;
    }
    if (/^[0-9]$/.test(e.key) && +e.key <= n) {
      e.preventDefault();
      setHl((v) => toggleHighlight(v, +e.key));
      return;
    }
    if (p.locked) return;
    const k = e.key.toLowerCase();
    if (k !== "enter" && k !== " ") return;
    e.preventDefault();
    if (!curOn) return setCurOn(true);
    send(cursorMove(s, cur.x, cur.y, k === " "));
  }

  const X = (x: number) => PAD + x * C, Y = (y: number) => PAD + y * C;

  const grid: JSX.Element[] = [];
  const dominoes: JSX.Element[] = [];
  const lines: JSX.Element[] = [];
  const labels: JSX.Element[] = [];
  for (let i = 0; i < w * h; i++) {
    const x = i % w, y = Math.floor(i / w);
    const q = s.partner[i];
    if (q < 0) grid.push(<rect key={i} class="dm-cell" x={X(x) + 6} y={Y(y) + 6} width={C - 12} height={C - 12} rx={12} />);
    if (q > i) {
      const qx = q % w, qy = Math.floor(q / w);
      const across = qx > x;
      dominoes.push(
        <g key={i} class={`dm-domino${s.clash[i] ? " clash" : ""}`}>
          <rect x={X(x) + 5} y={Y(y) + 5} width={(qx - x + 1) * C - 10} height={(qy - y + 1) * C - 10} rx={18} />
          {across
            ? <line x1={X(qx)} y1={Y(y) + 22} x2={X(qx)} y2={Y(y + 1) - 22} />
            : <line x1={X(x) + 22} y1={Y(qy)} x2={X(x + 1) - 22} y2={Y(qy)} />}
        </g>,
      );
    }
    if (s.edges[i] & EDGE_R) lines.push(<line key={`r${i}`} class="dm-line" x1={X(x + 1)} y1={Y(y) + 16} x2={X(x + 1)} y2={Y(y + 1) - 16} />);
    if (s.edges[i] & EDGE_B) lines.push(<line key={`b${i}`} class="dm-line" x1={X(x) + 16} y1={Y(y + 1)} x2={X(x + 1) - 16} y2={Y(y + 1)} />);
    const num = s.numbers[i];
    const mark = num === hl[0] ? " hl1" : num === hl[1] ? " hl2" : "";
    labels.push(
      <g key={i} class={`dm-num${q >= 0 ? " on" : ""}${mark}`}>
        {mark && <circle cx={X(x) + C / 2} cy={Y(y) + C / 2} r={C * 0.3} />}
        <text x={X(x) + C / 2} y={Y(y) + C / 2} dy="0.36em">{num}</text>
      </g>,
    );
  }

  let cursor = null;
  if (curOn) {
    const cx = X(cur.x / 2) + C / 2, cy = Y(cur.y / 2) + C / 2;
    if (cur.x % 2 === 0 && cur.y % 2 === 0) cursor = <CursorRing x={cx - C / 2} y={cy - C / 2} w={C} h={C} r={16} />;
    else if (cur.x % 2 === 1 && cur.y % 2 === 1) cursor = <circle class="cursor-ring" cx={cx} cy={cy} r={12} />;
    else if (cur.x % 2 === 1) cursor = <rect class="cursor-ring" x={cx - 16} y={cy - C * 0.36} width={32} height={C * 0.72} rx={16} />;
    else cursor = <rect class="cursor-ring" x={cx - C * 0.36} y={cy - 16} width={C * 0.72} height={32} rx={16} />;
  }

  const total = ((n + 1) * (n + 2)) / 2;
  const distinct = s.placed.filter((c) => c > 0).length;

  return (
    <div class="board-with-pad">
      <BoardFrame
        width={w * C + PAD * 2}
        height={h * C + PAD * 2}
        label={`Dominosa, numbers 0 to ${n}`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`dominosa${p.status > 0 ? " solved" : ""}`}
      >
        <rect class="dm-board" x={PAD} y={PAD} width={w * C} height={h * C} rx={14} />
        <g>{grid}</g>
        <g>{lines}</g>
        <g>{dominoes}</g>
        <g>{labels}</g>
        {cursor}
      </BoardFrame>
      <p class="dominosa-count">
        <b>{distinct}</b> of {total} dominoes placed
      </p>
    </div>
  );
}
