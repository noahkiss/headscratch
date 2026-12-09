import "./board.css";
import { useEffect, useRef, useState } from "preact/hooks";
import { BoardFrame, useChangeKey, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface Face { f: number; pts: number[]; n: number[] }
interface CubeState {
  box: number[];
  squares: number[][];
  blue: number[];
  current: number;
  cx: number;
  cy: number;
  shape: number;
  canMove: number[];
  nfaces: number;
  faceColours: number[];
  faces: Face[];
  roll: Face[][] | null;
  moves: number;
  completed: number;
}

const S = 100; // SVG units per grid unit
const ROLL_MS = 220;
const MOVES = ["L", "R", "U", "D"] as const;
/** Light from the top left, towards the viewer. */
const LIGHT = (() => {
  const v = [-0.45, -0.55, 0.7];
  const l = Math.hypot(...v);
  return v.map((c) => c / l);
})();

const pts = (a: number[]) => {
  let out = "";
  for (let i = 0; i < a.length; i += 2) out += `${(a[i] * S).toFixed(1)},${(a[i + 1] * S).toFixed(1)} `;
  return out;
};

/** Upstream's direction for a click at angle `a` from the solid's square (y down). */
function direction(a: number, shape: number): number {
  const PI = Math.PI;
  if (shape === 4) {
    if (Math.abs(a) > (3 * PI) / 4) return 0;
    if (Math.abs(a) < PI / 4) return 1;
    return a > 0 ? 3 : 2;
  }
  if (shape === 3) {
    // Up-pointing triangle: left, right or down.
    if (a < -PI / 2 || a > (5 * PI) / 6) return 0;
    if (a > PI / 6) return 3;
    return 1;
  }
  // Down-pointing triangle: left, right or up.
  if (a > PI / 2 || a < (-5 * PI) / 6) return 0;
  if (a < -PI / 6) return 2;
  return 1;
}

interface Roll { key: string; start: number; frames: Face[][]; reverse: boolean; colours: number[]; blue: number[] }

export default function CubeBoard(p: BoardProps<CubeState>) {
  const s = p.state;
  const svg = useRef<SVGSVGElement>(null);
  const key = useChangeKey(p.lastChange, s);
  const roll = useRef<Roll | null>(null);
  const [, setTick] = useState(0);

  // Start a roll when the state changes by one roll: forwards for a move or
  // redo, backwards for an undo. Frames come from the later state, colours
  // from the earlier one, as upstream draws it.
  if (roll.current?.key !== key) {
    roll.current = null;
    const c = p.lastChange;
    if (!p.reduceMotion && p.prev && c && (c === "undo" || c === "redo" || MOVES.includes(c as never))) {
      const later = c === "undo" ? p.prev : s, earlier = c === "undo" ? s : p.prev;
      if (later.roll && later.moves === earlier.moves + 1) {
        roll.current = {
          key, start: performance.now(), frames: later.roll, reverse: c === "undo",
          colours: earlier.faceColours, blue: earlier.blue,
        };
      }
    }
  }

  useEffect(() => {
    if (!roll.current) return;
    let id = 0;
    const step = () => {
      const r = roll.current;
      if (!r || r.key !== key) return;
      setTick((t) => t + 1);
      if (performance.now() - r.start < ROLL_MS) id = requestAnimationFrame(step);
      else roll.current = null;
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [key]);

  // The pose to draw now.
  let faces = s.faces, colours = s.faceColours, blue = s.blue;
  const r = roll.current;
  if (r) {
    const t = Math.min(1, (performance.now() - r.start) / ROLL_MS);
    const e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); // ease in and out
    const u = r.reverse ? 1 - e : e;
    const n = r.frames.length;
    const i = Math.floor(u * n);
    if (t < 1 && i < n) {
      faces = r.frames[Math.max(0, i)];
      colours = r.colours;
      blue = r.blue;
    }
  }

  function roll1(d: number) {
    if (s.canMove[d]) p.move(MOVES[d]);
  }
  const toward = (x: number, y: number) => {
    const dx = x - s.cx * S, dy = y - s.cy * S;
    if (dx === 0 && dy === 0) return;
    roll1(direction(Math.atan2(dy, dx), s.shape));
  };

  const handlers = usePress(
    svg,
    (e) => {
      if (!p.locked) toward(e.x, e.y);
    },
    (e) => {
      if (p.locked || e.phase !== "end") return;
      // A swipe rolls the way it points, wherever it starts.
      roll1(direction(Math.atan2(e.y - e.y0, e.x - e.x0), s.shape));
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // the page owns these shortcuts
    const d = ({ ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3 } as Record<string, number>)[e.key];
    if (d === undefined) return;
    e.preventDefault();
    if (!p.locked) roll1(d);
  }

  const [bx, by, bw, bh] = s.box.map((v) => v * S);
  const blueCount = colours.filter((c) => c).length;
  const names: Record<number, string> = { 4: "tetrahedron", 6: "cube", 8: "octahedron", 20: "icosahedron" };

  return (
    <BoardFrame
      x={bx} y={by} width={bw} height={bh}
      label={`Cube: a ${names[s.nfaces] ?? "solid"} with ${blueCount} of ${s.nfaces} faces blue`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`cube${p.status > 0 ? " solved" : ""}`}
    >
      <g class="cb-grid">
        {s.squares.map((sq, i) => (
          <polygon key={i} class={`cb-sq${blue[i] ? " blue" : ""}`} points={pts(sq)} />
        ))}
      </g>
      <polygon class="cb-shadow" points={pts(s.squares[r ? -1 : s.current] ?? [])} />
      <g class="cb-solid">
        {faces.map((f) => {
          const light = Math.max(0, f.n[0] * LIGHT[0] + f.n[1] * LIGHT[1] + f.n[2] * LIGHT[2]);
          return (
            <g key={f.f}>
              <polygon class={`cb-face${colours[f.f] ? " blue" : ""}`} points={pts(f.pts)} />
              <polygon class="cb-shade" points={pts(f.pts)} style={{ opacity: ((1 - light) * 0.34).toFixed(3) }} />
              {light > 0.85 && <polygon class="cb-gloss" points={pts(f.pts)} style={{ opacity: ((light - 0.85) * 1.6).toFixed(3) }} />}
            </g>
          );
        })}
      </g>
    </BoardFrame>
  );
}
