import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, useChangeKey, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface InertiaState {
  w: number;
  h: number;
  cells: number[];
  px: number;
  py: number;
  dead: boolean;
  gems: number;
  distance: number;
  hint: number;
  cheated: boolean;
}

const C = 100; // cell size
const PAD = 10;
const GEM = 1, MINE = 2, STOP = 3, WALL = 4;
const SECONDS_PER_SQRT_CELL = 0.13;

/** The direction (0..7) of a vector, by octant, as upstream reads a click. */
function octant(dx: number, dy: number) {
  const a = Math.atan2(dx, -dy);
  return (Math.round(a / (Math.PI / 4)) + 16) & 7;
}

export default function InertiaBoard(p: BoardProps<InertiaState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const key = useChangeKey(p.lastChange, s);
  const centre = (x: number) => PAD + x * C + C / 2;

  const roll = (d: number) => {
    if (d >= 0) p.move(`${d}`);
  };

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      const cx = Math.floor((e.x - PAD) / C), cy = Math.floor((e.y - PAD) / C);
      if (cx === s.px && cy === s.py) return roll(s.hint);
      roll(octant(e.x - centre(s.px), e.y - centre(s.py)));
    },
    (e) => {
      if (p.locked || e.phase !== "end") return;
      roll(octant(e.x - e.x0, e.y - e.y0));
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // the page owns these shortcuts
    const d = ({
      ArrowUp: 0, ArrowRight: 2, ArrowDown: 4, ArrowLeft: 6,
      "8": 0, "9": 1, "6": 2, "3": 3, "2": 4, "1": 5, "4": 6, "7": 7,
      PageUp: 1, PageDown: 3, End: 5, Home: 7,
      e: 1, c: 3, z: 5, q: 7, E: 1, C: 3, Z: 5, Q: 7,
    } as Record<string, number>)[e.key];
    if (d !== undefined) {
      e.preventDefault();
      if (!p.locked) roll(d);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!p.locked) roll(s.hint);
    }
  }

  // Animate the roll: from the previous ball position, over a time that
  // grows with the distance (as upstream's sqrt(distance) * 0.1 s).
  const prev = p.prev;
  const animate = !p.reduceMotion && !!prev && p.lastChange !== "restart" && prev.cells.length === s.cells.length
    && (prev.px !== s.px || prev.py !== s.py);
  const dist = animate ? (p.lastChange === "undo" ? prev!.distance : s.distance) : 0;
  const dur = animate ? SECONDS_PER_SQRT_CELL * Math.sqrt(Math.max(1, dist)) : 0;
  /** Seconds into the roll at which the ball reaches cell i. */
  const reach = (i: number) => {
    if (!animate) return 0;
    const d = Math.max(Math.abs((i % w) - prev!.px), Math.abs(Math.floor(i / w) - prev!.py));
    return (dur * Math.min(d, dist)) / Math.max(1, dist);
  };

  const floor = [], things = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x, v = s.cells[i];
      const ox = PAD + x * C, oy = PAD + y * C;
      if (v === WALL) {
        floor.push(<rect key={`w${i}`} class="in-wall" x={ox + 3} y={oy + 3} width={C - 6} height={C - 6} rx={14} />);
        continue;
      }
      floor.push(<rect key={`f${i}`} class="in-floor" x={ox + 2} y={oy + 2} width={C - 4} height={C - 4} rx={10} />);
      if (v === STOP) things.push(<Stop key={`s${i}`} x={ox + C / 2} y={oy + C / 2} />);
      const was = animate ? prev!.cells[i] : v;
      if (v === GEM || was === GEM) {
        // A gem taken on this roll vanishes as the ball passes; one put back by undo reappears.
        const cls = v === GEM && was !== GEM ? " back" : v !== GEM ? " taken" : "";
        things.push(<Gem key={`g${i}:${cls ? key : ""}`} x={ox + C / 2} y={oy + C / 2} cls={cls} delay={reach(i)} />);
      }
      if (v === MINE) {
        const under = s.dead && x === s.px && y === s.py;
        if (under && !animate) continue; // upstream erases the mine the dead ball sits on
        things.push(<Mine key={`m${i}:${under ? key : ""}`} x={ox + C / 2} y={oy + C / 2} cls={under ? " boom" : ""} delay={dur} />);
      }
    }

  const bx = centre(s.px), by = centre(s.py);
  const moveStyle = animate
    ? { "--dx": `${(prev!.px - s.px) * C}px`, "--dy": `${(prev!.py - s.py) * C}px`, "--dur": `${dur}s` }
    : undefined;

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Inertia, ${w} by ${h}: ${s.gems} gem${s.gems === 1 ? "" : "s"} left${s.dead ? ", the ball hit a mine" : ""}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`inertia${s.dead ? " dead" : ""}${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="in-tray" x={0} y={0} width={w * C + PAD * 2} height={h * C + PAD * 2} rx={22} />
      {floor}
      {things}
      {!(s.dead && !animate) && <g key={key} class={`in-ball${animate ? " rolling" : ""}${s.dead ? " gone" : ""}`} style={moveStyle}>
        <circle class="in-ball-body" cx={bx} cy={by} r={C * 0.32} />
        <circle class="in-ball-shine" cx={bx - C * 0.1} cy={by - C * 0.11} r={C * 0.09} />
        {!s.dead && s.hint >= 0 && <Arrow x={bx} y={by} d={s.hint} />}
      </g>}
      {s.dead && <Burst key={`b${key}`} x={bx} y={by} delay={dur} pop={animate} />}
    </BoardFrame>
  );
}

function Gem({ x, y, cls, delay }: { x: number; y: number; cls: string; delay: number }) {
  const r = 30;
  return (
    <g class={`in-gem${cls}`} style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px ${y}px` }}>
      <path class="in-gem-body" d={`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`} />
      <path class="in-gem-facet" d={`M${x - r} ${y}L${x + r} ${y}M${x} ${y - r}L${x - r * 0.45} ${y}L${x} ${y + r}L${x + r * 0.45} ${y}Z`} />
    </g>
  );
}

function Mine({ x, y, cls, delay }: { x: number; y: number; cls: string; delay: number }) {
  const r = 22;
  const spikes = [0, 45, 90, 135].map((a) => {
    const rad = (a * Math.PI) / 180, dx = Math.cos(rad) * r * 1.5, dy = Math.sin(rad) * r * 1.5;
    return <path key={a} d={`M${x - dx} ${y - dy}L${x + dx} ${y + dy}`} />;
  });
  return (
    <g class={`in-mine${cls}`} style={{ animationDelay: `${delay}s` }}>
      {spikes}
      <circle cx={x} cy={y} r={r} />
      <circle class="in-mine-shine" cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.28} />
    </g>
  );
}

function Stop({ x, y }: { x: number; y: number }) {
  return (
    <g class="in-stop">
      <circle cx={x} cy={y} r={38} />
      <circle class="in-stop-core" cx={x} cy={y} r={7} />
    </g>
  );
}

function Arrow({ x, y, d }: { x: number; y: number; d: number }) {
  const deg = d * 45;
  return (
    <path class="in-hint" transform={`translate(${x} ${y}) rotate(${deg})`}
      d="M-6 0 L-6 -30 L-17 -30 L0 -54 L17 -30 L6 -30 L6 0 Z" />
  );
}

function Burst({ x, y, delay, pop }: { x: number; y: number; delay: number; pop: boolean }) {
  // Upstream's dead ball: an eight-pointed star.
  let d = "";
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8 - Math.PI / 2, r = k % 2 ? 16 : 42;
    d += `${k ? "L" : "M"}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
  }
  return <path class={`in-burst${pop ? " pop" : ""}`} d={`${d}Z`} style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px ${y}px` }} />;
}
