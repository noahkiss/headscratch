import "./board.css";
import { useMemo, useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import {
  C, PAD, SET, arrowOf, cellOf, dotIndex, dropMove, edgeMove, pickUp, removeMove, sp, tapMove,
  type Drag, type GalaxiesState,
} from "./input";

const HUES = 6;

/**
 * Give each valid region a colour that differs from its valid neighbours.
 * A region keeps its dot's own colour (dot index mod HUES) unless that
 * clashes, so colours rarely shift as regions come and go.
 */
function regionHues(s: GalaxiesState): Map<number, number> {
  const { w, h, owner } = s;
  const near = new Map<number, Set<number>>();
  const link = (a: number, b: number) => {
    if (a < 0 || b < 0 || a === b) return;
    if (!near.has(a)) near.set(a, new Set());
    if (!near.has(b)) near.set(b, new Set());
    near.get(a)!.add(b);
    near.get(b)!.add(a);
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = owner[y * w + x];
      if (x + 1 < w) link(o, owner[y * w + x + 1]);
      if (y + 1 < h) link(o, owner[(y + 1) * w + x]);
    }
  }
  const hue = new Map<number, number>();
  const ids = [...new Set(owner.filter((o) => o >= 0))].sort((a, b) => a - b);
  for (const id of ids) {
    const used = new Set([...(near.get(id) ?? [])].map((n) => hue.get(n)).filter((v) => v !== undefined));
    let c = id % HUES;
    for (let k = 0; k < HUES && used.has(c); k++) c = (c + 1) % HUES;
    hue.set(id, c);
  }
  return hue;
}

export default function GalaxiesBoard(p: BoardProps<GalaxiesState>) {
  const s = p.state;
  const { w, h } = s;
  const sx = 2 * w + 1, sy = 2 * h + 1;
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  // The keyboard cursor walks the inner doubled grid: cells, edges, vertices.
  const [cur, setCur] = useState({ x: 1, y: 1 });
  const [curOn, setCurOn] = useState(false);
  const hues = useMemo(() => regionHues(s), [s]);
  const isDot = (x2: number, y2: number) => dotIndex(s, x2, y2) >= 0;
  const send = (m: string | null) => m && p.move(m);

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      setCurOn(false);
      // A touch held on a dot is the start of an arrow drag, not a removal.
      const held = e.long ? pickUp(s, e.x, e.y) : null;
      if (held && dotIndex(s, held.sx, held.sy) >= 0) return;
      send(e.secondary || e.shift ? removeMove(s, e.x, e.y) : tapMove(s, e.x, e.y));
    },
    (e) => {
      if (p.locked) return setDrag(null);
      if (e.phase === "start") {
        setCurOn(false);
        setDrag(pickUp(s, e.x0, e.y0));
      } else if (e.phase === "move") {
        setDrag((d) => (d ? { ...d, x: e.x, y: e.y } : d));
      } else if (e.phase === "end") {
        if (drag) {
          const c = cellOf(s, e.x, e.y);
          setDrag(null);
          send(dropMove(s, drag, c.x2, c.y2, c.inside));
        }
      } else setDrag(null);
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) {
      e.preventDefault();
      setCurOn(true);
      const nx = Math.max(1, Math.min(sx - 2, cur.x + d[0])), ny = Math.max(1, Math.min(sy - 2, cur.y + d[1]));
      setCur({ x: nx, y: ny });
      if (drag) setDrag({ ...drag, x: sp(nx), y: sp(ny) });
      return;
    }
    if (e.key === "Escape" && drag) { e.preventDefault(); setDrag(null); return; }
    if (p.locked) return;
    const k = e.key.toLowerCase();
    if (k === "h") {
      e.preventDefault();
      send(s.hint);
      return;
    }
    if (k !== "enter" && k !== " ") return;
    e.preventDefault();
    if (!curOn) { setCurOn(true); return; }
    const { x, y } = cur;
    if (drag) {
      setDrag(null);
      send(dropMove(s, drag, x, y, x % 2 === 1 && y % 2 === 1));
      return;
    }
    const dot = dotIndex(s, x, y);
    if (dot >= 0) return setDrag({ dot, sx: x, sy: y, x: sp(x), y: sp(y) });
    if (x % 2 === 1 && y % 2 === 1) {
      const a = arrowOf(s, x, y);
      if (a >= 0) setDrag({ dot: a, sx: x, sy: y, x: sp(x), y: sp(y) });
      return;
    }
    send(edgeMove(s, x, y));
  }

  /** True for the cell an arrow is being dragged from, and its mirror (upstream hides both). */
  function liftedFrom(x2: number, y2: number) {
    if (!drag) return false;
    const [dx, dy] = s.dots[drag.dot];
    if (drag.sx === dx && drag.sy === dy) return false;
    return (x2 === drag.sx && y2 === drag.sy) || (x2 === 2 * dx - drag.sx && y2 === 2 * dy - drag.sy);
  }

  // Board layers.
  const cells = [];
  const arrows = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = s.owner[i];
      const hue = o >= 0 ? hues.get(o) : undefined;
      const black = o >= 0 && s.dots[o][2] === 1;
      cells.push(
        <rect
          key={i}
          class={`gx-cell${hue !== undefined ? ` done hue${hue}` : ""}${black ? " dark" : ""}`}
          x={PAD + x * C} y={PAD + y * C} width={C} height={C}
        />,
      );
      const a = s.arrow[i];
      if (a >= 0 && !liftedFrom(2 * x + 1, 2 * y + 1)) {
        arrows.push(<Arrow key={i} x={PAD + x * C + C / 2} y={PAD + y * C + C / 2} tx={sp(s.dots[a][0])} ty={sp(s.dots[a][1])} />);
      }
    }
  }

  const grid = [];
  const lines = [];
  for (let y = 0; y < h; y++) {
    for (let x = 1; x < w; x++) {
      const v = s.vEdges[y * (w + 1) + x];
      const X = PAD + x * C, Y = PAD + y * C;
      if (v & SET) lines.push(<line key={`v${x},${y}`} class="gx-edge" x1={X} y1={Y} x2={X} y2={Y + C} />);
      else grid.push(<line key={`v${x},${y}`} x1={X} y1={Y} x2={X} y2={Y + C} />);
    }
  }
  for (let y = 1; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = s.hEdges[y * w + x];
      const X = PAD + x * C, Y = PAD + y * C;
      if (v & SET) lines.push(<line key={`h${x},${y}`} class="gx-edge" x1={X} y1={Y} x2={X + C} y2={Y} />);
      else grid.push(<line key={`h${x},${y}`} x1={X} y1={Y} x2={X + C} y2={Y} />);
    }
  }

  const dots = s.dots.map(([x, y, black], i) => {
    const owned = s.owner.some((o) => o === i);
    const hue = hues.get(i);
    return (
      <g key={i} class={`gx-dot${black ? " dark" : ""}${owned ? ` done hue${hue}` : ""}`}>
        <circle class="halo" cx={sp(x)} cy={sp(y)} r={C * 0.2} />
        <circle class="core" cx={sp(x)} cy={sp(y)} r={C * 0.13} />
      </g>
    );
  });

  // The arrow being dragged, and its mirror image through the dot.
  let ghost = null;
  if (drag) {
    const [dx, dy] = s.dots[drag.dot];
    const tx = sp(dx), ty = sp(dy);
    const mx = 2 * tx - drag.x, my = 2 * ty - drag.y;
    ghost = (
      <g class="gx-ghost">
        <line class="gx-tether" x1={drag.x} y1={drag.y} x2={mx} y2={my} />
        <Arrow x={drag.x} y={drag.y} tx={tx} ty={ty} />
        <Arrow x={mx} y={my} tx={tx} ty={ty} />
      </g>
    );
  }

  let cursor = null;
  if (curOn) {
    const X = sp(cur.x), Y = sp(cur.y);
    if (isDot(cur.x, cur.y)) cursor = <circle class="cursor-ring" cx={X} cy={Y} r={C * 0.27} />;
    else if (cur.x % 2 === 1 && cur.y % 2 === 1) cursor = <CursorRing x={X - C / 2} y={Y - C / 2} w={C} h={C} r={14} />;
    else if (cur.x % 2 === 0 && cur.y % 2 === 0) cursor = <circle class="cursor-ring" cx={X} cy={Y} r={C * 0.12} />;
    else if (cur.x % 2 === 0) cursor = <rect class="cursor-ring" x={X - C * 0.12} y={Y - C * 0.42} width={C * 0.24} height={C * 0.84} rx={C * 0.12} />;
    else cursor = <rect class="cursor-ring" x={X - C * 0.42} y={Y - C * 0.12} width={C * 0.84} height={C * 0.24} rx={C * 0.12} />;
  }

  const W = w * C + PAD * 2, H = h * C + PAD * 2;
  return (
    <div class="board-with-pad">
      <BoardFrame
        width={W}
        height={H}
        label={`Galaxies, ${w} by ${h}`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`galaxies${p.status > 0 ? " solved" : ""}${drag ? " dragging" : ""}`}
      >
        <rect class="tile-bg" x={PAD} y={PAD} width={w * C} height={h * C} rx={10} />
        <g class="gx-cells">{cells}</g>
        <g class="gx-grid">{grid}</g>
        <g class="gx-arrows">{arrows}</g>
        <g class="gx-edges">{lines}</g>
        <rect class="gx-frame" x={PAD} y={PAD} width={w * C} height={h * C} rx={10} />
        <g class="gx-dots">{dots}</g>
        {ghost}
        {cursor}
      </BoardFrame>
      <div class="pad">
        <button
          class="pad-key gx-hint"
          disabled={p.locked || !s.hint}
          title="Place the arrows that follow directly from the dots (H)"
          onClick={() => s.hint && p.move(s.hint)}
        >
          Obvious arrows
        </button>
      </div>
    </div>
  );
}

/** A small arrow centred on (x, y), pointing at (tx, ty). */
function Arrow({ x, y, tx, ty }: { x: number; y: number; tx: number; ty: number }) {
  const len = Math.hypot(tx - x, ty - y);
  if (len < 1) return null;
  const ux = (tx - x) / len, uy = (ty - y) / len;
  const L = C * 0.26, hw = C * 0.13;
  const bx = x - ux * L, by = y - uy * L; // tail
  const fx = x + ux * L, fy = y + uy * L; // tip
  const nx = -uy, ny = ux;
  const hx = fx - ux * hw * 1.4, hy = fy - uy * hw * 1.4;
  return (
    <g class="gx-arrow">
      <line x1={bx} y1={by} x2={hx} y2={hy} />
      <path d={`M${fx} ${fy}L${hx + nx * hw} ${hy + ny * hw}L${hx - nx * hw} ${hy - ny * hw}Z`} />
    </g>
  );
}
