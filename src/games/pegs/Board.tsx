import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface PegsState {
  w: number;
  h: number;
  completed: boolean;
  grid: number[];
  jumps: number[][];
  pegs: number;
  stuck: boolean;
}

const C = 100;
const PAD = 14;
const PEG = 1, OFF = 2;
const R = 33;

export default function PegsBoard(p: BoardProps<PegsState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const key = useChangeKey(p.lastChange, s);
  const [pick0, setPick] = useState<{ i: number; st: unknown } | null>(null);
  const pick = pick0 && pick0.st === s && s.grid[pick0.i] === PEG ? pick0.i : -1;
  const [drag, setDrag] = useState<{ i: number; x: number; y: number } | null>(null);
  const first = s.grid.findIndex((v) => v !== OFF);
  const [cur, setCur] = useState({ i: first, visible: false });

  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - PAD) / C), cy = Math.floor((y - PAD) / C);
    return cx >= 0 && cy >= 0 && cx < w && cy < h && s.grid[cy * w + cx] !== OFF ? cy * w + cx : -1;
  };
  const jump = (from: number, to: number) => p.move(`${from % w},${Math.floor(from / w)}-${to % w},${Math.floor(to / w)}`);

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      const i = cellAt(e.x, e.y);
      setCur({ i: i >= 0 ? i : cur.i, visible: false });
      if (i < 0) return setPick(null);
      if (pick >= 0 && s.jumps[pick].includes(i)) {
        jump(pick, i);
        setPick(null);
      } else if (s.grid[i] === PEG && i !== pick) {
        setPick({ i, st: s });
      } else {
        setPick(null);
      }
    },
    (e) => {
      if (p.locked) return;
      if (e.phase === "start") {
        const i = cellAt(e.x0, e.y0);
        if (i >= 0 && s.grid[i] === PEG) {
          setDrag({ i, x: e.x, y: e.y });
          setPick({ i, st: s });
        }
      } else if (e.phase === "move") {
        if (drag) setDrag({ ...drag, x: e.x, y: e.y });
      } else if (drag) {
        setDrag(null);
        const t = e.phase === "end" ? cellAt(e.x, e.y) : -1;
        if (t >= 0 && s.jumps[drag.i].includes(t)) {
          jump(drag.i, t);
          setPick(null);
        }
      }
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];
    const x = cur.i % w, y = Math.floor(cur.i / w);
    if (d) {
      e.preventDefault();
      if (!cur.visible) return setCur({ ...cur, visible: true });
      if (pick >= 0 && !p.locked) {
        // Jumping: an arrow jumps the picked peg that way, if it can.
        const tx = x + 2 * d[0], ty = y + 2 * d[1];
        const t = ty * w + tx;
        setPick(null);
        if (tx >= 0 && ty >= 0 && tx < w && ty < h && s.jumps[pick].includes(t)) {
          jump(pick, t);
          setCur({ i: t, visible: true });
        }
        return;
      }
      const nx = Math.max(0, Math.min(w - 1, x + d[0])), ny = Math.max(0, Math.min(h - 1, y + d[1]));
      if (s.grid[ny * w + nx] !== OFF) setCur({ i: ny * w + nx, visible: true });
      return;
    }
    if (p.locked) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!cur.visible) return setCur({ ...cur, visible: true });
      if (pick >= 0) setPick(null);
      else if (s.grid[cur.i] === PEG) setPick({ i: cur.i, st: s });
    } else if (e.key === "Escape") {
      setPick(null);
    }
  }

  // The last jump: the peg slides in and the jumped peg fades away.
  const m = !p.reduceMotion && p.prev && p.lastChange?.match(/^(\d+),(\d+)-(\d+),(\d+)$/);
  const slide = m ? { from: +m[2] * w + +m[1], to: +m[4] * w + +m[3] } : null;
  const gone = m ? { x: (+m[1] + +m[3]) / 2, y: (+m[2] + +m[4]) / 2 } : null;

  const targets = new Set(pick >= 0 ? s.jumps[pick] : []);
  const centre = (i: number) => ({ x: PAD + (i % w) * C + C / 2, y: PAD + Math.floor(i / w) * C + C / 2 });

  const board = [];
  const holes = [];
  const pegs = [];
  for (let i = 0; i < w * h; i++) {
    if (s.grid[i] === OFF) continue;
    const x = i % w, y = Math.floor(i / w);
    const ox = PAD + x * C, oy = PAD + y * C;
    const { x: cx, y: cy } = centre(i);
    // The board is the union of its squares; bridges join neighbours into one slab.
    board.push(<rect key={`b${i}`} x={ox - 8} y={oy - 8} width={C + 16} height={C + 16} rx={34} />);
    const on = (dx: number, dy: number) => x + dx < w && y + dy < h && s.grid[(y + dy) * w + x + dx] !== OFF;
    if (on(1, 0)) board.push(<rect key={`r${i}`} x={ox + C / 2} y={oy - 8} width={C} height={C + 16} />);
    if (on(0, 1)) board.push(<rect key={`d${i}`} x={ox - 8} y={oy + C / 2} width={C + 16} height={C} />);
    if (on(1, 0) && on(0, 1) && on(1, 1)) board.push(<rect key={`g${i}`} x={ox + C / 2} y={oy + C / 2} width={C} height={C} />);
    holes.push(<circle key={`h${i}`} class={`pg-hole${targets.has(i) ? " target" : ""}`} cx={cx} cy={cy} r={R * 0.62} />);
    if (targets.has(i)) holes.push(<circle key={`t${i}`} class="pg-target" cx={cx} cy={cy} r={R + 4} />);
    if (s.grid[i] === PEG && !(drag && drag.i === i)) {
      const sl = slide && slide.to === i ? centre(slide.from) : null;
      const movable = s.jumps[i].length > 0;
      pegs.push(
        <g
          key={sl ? `p${i}:${key}` : `p${i}`}
          class={`pg-peg${i === pick ? " picked" : ""}${movable ? " movable" : ""}${sl ? " slid" : ""}`}
          style={sl ? { "--dx": `${sl.x - cx}px`, "--dy": `${sl.y - cy}px` } : undefined}
        >
          <Peg x={cx} y={cy} />
        </g>,
      );
    }
  }

  const note = s.completed ? "One peg left!" : s.stuck ? "No jumps left" : `${s.pegs} pegs`;

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Pegs, ${w} by ${h}: ${note}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`pegs${pick >= 0 ? " picking" : ""}${s.stuck ? " stuck" : ""}${p.status > 0 ? " solved" : ""}${p.reduceMotion ? " still" : ""}`}
    >
      <g class="pg-board">{board}</g>
      {holes}
      {gone && (
        <g key={`gone:${key}`} class="pg-peg gone">
          <Peg x={PAD + gone.x * C + C / 2} y={PAD + gone.y * C + C / 2} />
        </g>
      )}
      {pegs}
      {cur.visible && <CursorRing x={PAD + (cur.i % w) * C} y={PAD + Math.floor(cur.i / w) * C} w={C} h={C} r={30} />}
      {drag && (
        <g class="pg-peg picked dragging">
          <Peg x={drag.x} y={drag.y} />
        </g>
      )}
    </BoardFrame>
  );
}

function Peg({ x, y }: { x: number; y: number }) {
  return (
    <>
      <circle class="pg-body" cx={x} cy={y} r={R} />
      <circle class="pg-shine" cx={x - R * 0.32} cy={y - R * 0.34} r={R * 0.3} />
    </>
  );
}
