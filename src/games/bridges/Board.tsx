import "./board.css";
import { useMemo, useRef, useState } from "preact/hooks";
import { BoardFrame, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import {
  DIRS, FULL, MARKED, WARN, dirOf, dragMove, dragTarget, gapPair, island, islandCount, islandMap, stepIsland,
  type BridgesState,
} from "./input";

const C = 100;
const PAD = 12;
const R = 37;

export default function BridgesBoard(p: BoardProps<BridgesState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const map = useMemo(() => islandMap(s), [s]);
  const [drag, setDrag] = useState<{ from: number; dir: number; cross: boolean; left?: boolean } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;
  const [cur, setCur] = useState<{ i: number; on: boolean; armed: boolean }>({ i: 0, on: false, armed: false });
  const [hints, setHints] = useState(false);

  const update = (d: typeof drag) => {
    dragRef.current = d;
    setDrag(d);
  };
  const cellOf = (x: number, y: number) => ({ gx: Math.floor((x - PAD) / C), gy: Math.floor((y - PAD) / C) });
  const inGrid = (gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < w && gy < h;
  const centre = (i: number) => {
    const is = island(s, i);
    return { x: PAD + is.x * C + C / 2, y: PAD + is.y * C + C / 2 };
  };

  /** A tap: on an island marks it finished; on a gap adds a bridge (or, secondary, a cross). */
  function tap(x: number, y: number, secondary: boolean) {
    const { gx, gy } = cellOf(x, y);
    if (!inGrid(gx, gy)) return;
    const i = map[gy * w + gx];
    if (i >= 0) {
      setCur({ i, on: false, armed: false });
      p.move(`M${gx},${gy}`);
      return;
    }
    // A gap between two islands. Prefer the way that already has something in it.
    const hz = gapPair(s, gx, gy, true), vt = gapPair(s, gx, gy, false);
    const k = gy * w + gx;
    const pick = hz && vt ? (s.lineV[k] && !s.lineH[k] ? vt : hz) : hz ?? vt;
    if (!pick) return;
    const m = dragMove(s, pick[0], pick[1], secondary);
    if (m) p.move(m);
  }

  const handlers = usePress(
    svg,
    (e) => { if (!p.locked) tap(e.x, e.y, e.secondary || e.shift); },
    (e) => {
      if (p.locked) return update(null);
      if (e.phase === "start") {
        const { gx, gy } = cellOf(e.x0, e.y0);
        const i = inGrid(gx, gy) ? map[gy * w + gx] : -1;
        update(i >= 0 ? { from: i, dir: -1, cross: e.secondary } : null);
        return;
      }
      const d = dragRef.current;
      if (e.phase === "cancel") return update(null);
      if (e.phase === "move") {
        if (!d) return;
        // Like upstream: back inside the island cancels; elsewhere the larger axis picks the way.
        const c = centre(d.from);
        const inside = Math.abs(e.x - c.x) < C / 2 && Math.abs(e.y - c.y) < C / 2;
        const dir = inside ? -1 : dirOf(e.x - c.x, e.y - c.y);
        if (dir !== d.dir || (!inside && !d.left)) update({ ...d, dir, left: d.left || !inside });
        return;
      }
      update(null);
      if (!d) return tap(e.x0, e.y0, e.secondary);
      // Never left the island: a tap. Left and came back: cancelled, as upstream.
      if (!d.left) return tap(e.x0, e.y0, e.secondary);
      if (d.dir < 0) return;
      const m = dragMove(s, d.from, d.dir, d.cross);
      if (m) p.move(m);
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    const dir = ({ ArrowRight: 0, ArrowUp: 1, ArrowLeft: 2, ArrowDown: 3 } as Record<string, number>)[e.key];
    if (dir !== undefined) {
      e.preventDefault();
      if (!cur.on) return setCur({ ...cur, on: true });
      const line = e.ctrlKey || e.altKey || cur.armed, cross = e.shiftKey && !line;
      if ((line || cross) && !p.locked) {
        setCur({ ...cur, armed: false });
        const m = dragMove(s, cur.i, dir, cross);
        if (m) p.move(m);
        return;
      }
      setCur({ ...cur, i: stepIsland(s, cur.i, DIRS[dir][0], DIRS[dir][1]) });
      return;
    }
    const k = e.key.toLowerCase();
    if (k === "g") { e.preventDefault(); setHints(!hints); return; }
    if (/^[0-9a-f]$/.test(k) && cur.on) {
      // Jump to the nearest island with that number.
      e.preventDefault();
      const want = k === "0" ? 16 : parseInt(k, 16);
      const at = island(s, cur.i);
      let best = -1, bd = Infinity;
      for (let i = 0; i < islandCount(s); i++) {
        const is = island(s, i);
        const dd = (is.x - at.x) ** 2 + (is.y - at.y) ** 2;
        if (is.count === want && i !== cur.i && dd < bd) { bd = dd; best = i; }
      }
      if (best >= 0) setCur({ ...cur, i: best });
      return;
    }
    if (p.locked) return;
    if (k === "enter" || k === " ") {
      e.preventDefault();
      if (!cur.on) return setCur({ ...cur, on: true });
      if (k === "enter" && !cur.armed) return setCur({ ...cur, armed: true });
      setCur({ ...cur, armed: false });
      const is = island(s, cur.i);
      p.move(`M${is.x},${is.y}`);
    } else if (k === "escape" && cur.armed) {
      setCur({ ...cur, armed: false });
    }
  }

  // The drag preview: the bridge it would lay, and the island it reaches.
  const target = drag && drag.dir >= 0 ? dragTarget(s, drag.from, drag.dir, drag.cross) : -1;

  const dots = [];
  for (let k = 0; k < w * h; k++) {
    if (map[k] >= 0) continue;
    dots.push(<circle key={`d${k}`} class="pin" cx={PAD + (k % w) * C + C / 2} cy={PAD + Math.floor(k / w) * C + C / 2} r={3.5} />);
  }
  // Each span between two islands, drawn once from the left or upper island.
  const spans = [];
  for (let i = 0; i < islandCount(s); i++) {
    const is = island(s, i), a = centre(i);
    for (const hz of [true, false]) {
      const [dx, dy] = hz ? [1, 0] : [0, 1];
      let x = is.x + dx, y = is.y + dy;
      while (x < w && y < h && map[y * w + x] < 0) { x += dx; y += dy; }
      if (x >= w || y >= h || (x === is.x + dx && y === is.y + dy)) continue;
      const k = (is.y + dy) * w + is.x + dx, f = s.cell[k];
      const n = hz ? s.lineH[k] : s.lineV[k];
      const b = centre(map[y * w + x]);
      if (n > 0) {
        const cls = `span${f & 4 ? " warn" : ""}${f & (hz ? 1 : 2) ? " locked" : ""}`;
        for (let j = 0; j < n; j++) {
          const off = (j - (n - 1) / 2) * 17;
          spans.push(<line key={`s${i}${hz}${j}`} class={cls}
            x1={a.x + (hz ? 0 : off)} y1={a.y + (hz ? off : 0)} x2={b.x + (hz ? 0 : off)} y2={b.y + (hz ? off : 0)} />);
        }
      } else if (n < 0) {
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, r = 10;
        spans.push(<path key={`x${i}${hz}`} class="nob" d={`M${mx - r} ${my - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}`} />);
      } else if (hints && f & (hz ? 8 : 16)) {
        spans.push(<line key={`g${i}${hz}`} class="hint" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />);
      }
    }
  }

  let preview = null;
  if (drag && target >= 0) {
    const a = centre(drag.from), b = centre(target);
    preview = <line class={`pending${drag.cross ? " cross" : ""}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
  }

  const islands = [];
  for (let i = 0; i < islandCount(s); i++) {
    const is = island(s, i), c = centre(i);
    const cls = `isle${is.flags & WARN ? " warn" : is.flags & FULL ? " full" : ""}${is.flags & MARKED ? " marked" : ""}` +
      `${drag && (i === drag.from || i === target) ? " picked" : ""}${cur.on && i === cur.i ? " cursor" : ""}${cur.on && cur.armed && i === cur.i ? " armed" : ""}`;
    islands.push(
      <g key={`i${i}`} class={cls}>
        <circle cx={c.x} cy={c.y} r={R} />
        <text x={c.x} y={c.y} dy="0.36em">{is.count}</text>
      </g>,
    );
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Bridges, ${w} by ${h}, ${islandCount(s)} islands`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`bridges${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="bridges-sheet" x={PAD - 4} y={PAD - 4} width={w * C + 8} height={h * C + 8} rx={18} />
      {dots}
      {spans}
      {preview}
      {islands}
    </BoardFrame>
  );
}
