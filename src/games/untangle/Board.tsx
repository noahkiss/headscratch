import "./board.css";
import type { TargetedPointerEvent } from "preact";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, svgPoint } from "../shared/board";
import type { BoardProps } from "../types";

interface UntangleState {
  n: number;
  size: number;
  x: number[];
  y: number[];
  edges: [number, number][];
  crossed: number[];
  completed: boolean;
}

const U = 100; // SVG units per board unit
const PAD = 30;
const DEN = 1000; // move string denominator

/** A point being moved: by pointer or keyboard, in board units. */
interface Held {
  i: number;
  x: number;
  y: number;
}

export default function UntangleBoard(p: BoardProps<UntangleState>) {
  const s = p.state;
  const svg = useRef<SVGSVGElement>(null);
  const [held, setHeld] = useState<Held | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const [keyHeld, setKeyHeld] = useState(false);

  const span = s.size * U;
  const r = 9 + s.size * 1.6; // dot radius
  const hit = Math.max(55, r * 3); // grab radius

  const px = (i: number) => (held?.i === i ? held.x : s.x[i]);
  const py = (i: number) => (held?.i === i ? held.y : s.y[i]);

  /** The nearest dot within grab range of an SVG point. */
  function dotAt(x: number, y: number) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < s.n; i++) {
      const d = Math.hypot(s.x[i] * U - x, s.y[i] * U - y);
      if (d < bd) { bd = d; best = i; }
    }
    return bd <= hit ? best : -1;
  }

  /** Keep a point inside the board, as upstream requires. */
  const clamp = (v: number) => Math.max(0, Math.min(s.size - 1 / DEN, v));

  function drop(h: Held) {
    const x = Math.round(clamp(h.x) * DEN), y = Math.round(clamp(h.y) * DEN);
    if (x === Math.round(s.x[h.i] * DEN) && y === Math.round(s.y[h.i] * DEN)) return;
    p.move(`P${h.i}:${x},${y}/${DEN}`);
  }

  // Own pointer handling: a dot is grabbed the moment it is pressed, and a
  // still finger never turns into a long press that drops it.
  const grab = useRef<{ id: number; i: number; x0: number; y0: number } | null>(null);
  const at = (e: { clientX: number; clientY: number }) => svgPoint(e, svg.current!);
  const follow = (g: { i: number; x0: number; y0: number }, x: number, y: number): Held => ({
    i: g.i, x: clamp(s.x[g.i] + (x - g.x0) / U), y: clamp(s.y[g.i] + (y - g.y0) / U),
  });
  const handlers = {
    onPointerDown(e: TargetedPointerEvent<SVGSVGElement>) {
      if (p.locked || grab.current || !svg.current) return;
      if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 2) return;
      const pt = at(e);
      const i = dotAt(pt.x, pt.y);
      if (i < 0) return;
      grab.current = { id: e.pointerId, i, x0: pt.x, y0: pt.y };
      e.currentTarget.setPointerCapture(e.pointerId);
      setKeyHeld(false);
      setCursor(null);
      setHeld({ i, x: s.x[i], y: s.y[i] });
    },
    onPointerMove(e: TargetedPointerEvent<SVGSVGElement>) {
      const g = grab.current;
      if (!g || g.id !== e.pointerId) return;
      const pt = at(e);
      setHeld(follow(g, pt.x, pt.y));
    },
    onPointerUp(e: TargetedPointerEvent<SVGSVGElement>) {
      const g = grab.current;
      if (!g || g.id !== e.pointerId) return;
      grab.current = null;
      setHeld(null);
      const pt = at(e);
      if (!p.locked) drop(follow(g, pt.x, pt.y));
    },
    onPointerCancel(e: TargetedPointerEvent<SVGSVGElement>) {
      if (grab.current?.id !== e.pointerId) return;
      grab.current = null;
      setHeld(null);
    },
    onContextMenu(e: Event) {
      e.preventDefault();
    },
  };

  /** Upstream's keyboard pick: the nearest dot in the arrow's quarter. */
  function nearestToward(from: number, key: string) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < s.n; i++) {
      if (i === from) continue;
      const dx = s.x[i] - s.x[from], dy = s.y[i] - s.y[from];
      if (dx === 0 && dy === 0) continue;
      const ok =
        key === "ArrowUp" ? dy <= -dx && dy <= dx :
        key === "ArrowDown" ? dy >= -dx && dy >= dx :
        key === "ArrowLeft" ? dy >= dx && dy <= -dx :
        dy <= dx && dy >= -dx;
      const d = dx * dx + dy * dy;
      if (ok && d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function onKeyDown(e: KeyboardEvent) {
    const arrows = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
    if (arrows.includes(e.key)) {
      e.preventDefault();
      if (keyHeld && held) {
        const step = 0.5;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        setHeld({ i: held.i, x: clamp(held.x + dx), y: clamp(held.y + dy) });
        return;
      }
      if (cursor == null) return setCursor(0);
      const next = nearestToward(cursor, e.key);
      if (next >= 0) setCursor(next);
      return;
    }
    if (e.key === " ") {
      e.preventDefault();
      if (keyHeld) return;
      setCursor(cursor == null ? 0 : (cursor + (e.shiftKey ? -1 : 1) + s.n) % s.n);
      return;
    }
    if (e.key === "Escape") {
      setKeyHeld(false);
      setHeld(null);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (p.locked) return;
      if (keyHeld && held) {
        setKeyHeld(false);
        setHeld(null);
        drop(held);
        setCursor(held.i);
      } else if (cursor != null) {
        setKeyHeld(true);
        setHeld({ i: cursor, x: s.x[cursor], y: s.y[cursor] });
      } else {
        setCursor(0);
      }
    }
  }

  const neighbours = new Set<number>();
  if (held) for (const [a, b] of s.edges) {
    if (a === held.i) neighbours.add(b);
    if (b === held.i) neighbours.add(a);
  }

  const solved = p.status > 0;
  // Grid dots in the background, one per board unit, for a sense of place.
  const grid = [];
  for (let gy = 0; gy <= s.size; gy++)
    for (let gx = 0; gx <= s.size; gx++) grid.push(<circle key={`${gx},${gy}`} cx={gx * U} cy={gy * U} r={3} />);

  return (
    <BoardFrame
      x={-PAD}
      y={-PAD}
      width={span + PAD * 2}
      height={span + PAD * 2}
      label={`Untangle, ${s.n} points, ${s.crossed.filter(Boolean).length} lines crossing`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`untangle${solved ? " solved" : ""}${held ? " holding" : ""}${p.reduceMotion ? "" : " anim"}`}
    >
      <rect class="ut-paper" x={-PAD + 4} y={-PAD + 4} width={span + PAD * 2 - 8} height={span + PAD * 2 - 8} rx={28} />
      <g class="ut-grid">{grid}</g>
      <g class="ut-edges">
        {s.edges.map(([a, b], k) => {
          const moving = held && (a === held.i || b === held.i);
          return (
            <line
              key={k}
              class={`ut-edge${s.crossed[k] && !moving ? " crossed" : ""}${moving ? " moving" : ""}`}
              x1={px(a) * U} y1={py(a) * U} x2={px(b) * U} y2={py(b) * U}
            />
          );
        })}
      </g>
      <g class="ut-dots">
        {Array.from({ length: s.n }, (_, i) => (
          <g key={i} class={`ut-dot${held?.i === i ? " held" : ""}${neighbours.has(i) ? " near" : ""}${cursor === i ? " cur" : ""}`}>
            {cursor === i && <circle class="ut-ring" cx={px(i) * U} cy={py(i) * U} r={r + 12} />}
            <circle class="ut-shadow" cx={px(i) * U} cy={py(i) * U + 3} r={r} />
            <circle class="ut-body" cx={px(i) * U} cy={py(i) * U} r={r} />
            <circle class="ut-shine" cx={px(i) * U - r * 0.3} cy={py(i) * U - r * 0.3} r={r * 0.32} />
          </g>
        ))}
      </g>
    </BoardFrame>
  );
}
