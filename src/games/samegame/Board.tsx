import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface SameGameState {
  w: number;
  h: number;
  nColours: number;
  score: number;
  complete: boolean;
  impossible: boolean;
  tiles: number[];
  group: number[];
  groups: { size: number; points: number }[];
}

const C = 100;
const PAD = 10;
const INSET = 5;

/**
 * Where each tile of the new state came from, for the falling animation.
 * Upstream drops tiles down and closes empty columns to the left.
 */
function falls(prev: SameGameState, move: string): Map<number, { dx: number; dy: number }> {
  const { w, h } = prev;
  const gone = new Set(move.slice(1).split(",").map(Number));
  const out = new Map<number, { dx: number; dy: number }>();
  let nx = 0;
  for (let x = 0; x < w; x++) {
    let k = 0;
    for (let y = h - 1; y >= 0; y--) {
      const i = y * w + x;
      if (!prev.tiles[i] || gone.has(i)) continue;
      const ny = h - 1 - k++;
      if (nx !== x || ny !== y) out.set(ny * w + nx, { dx: (x - nx) * C, dy: (y - ny) * C });
    }
    if (k) nx++;
  }
  return out;
}

export default function SameGameBoard(p: BoardProps<SameGameState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h, { x: 0, y: h - 1 }, true);
  const key = useChangeKey(p.lastChange, s);
  const [sel0, setSel] = useState<{ g: number; st: unknown } | null>(null);
  const sel = sel0 && sel0.st === s ? sel0.g : -1;

  function act(x: number, y: number, cancel: boolean) {
    const i = y * w + x;
    const g = s.group[i];
    if (cancel) return setSel(null);
    if (g < 0) return;
    if (g === sel) {
      const cells = s.group.flatMap((v, j) => (v === g ? [j] : []));
      p.move(`M${cells.join(",")}`);
      setSel(null);
    } else {
      setSel(s.groups[g].size > 1 ? { g, st: s } : null);
    }
  }

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const x = Math.floor((e.x - PAD) / C), y = Math.floor((e.y - PAD - 84 * Math.max(1, w / 6)) / C);
    if (x < 0 || y < 0 || x >= w || y >= h) return setSel(null);
    cur.hide();
    cur.set(x, y);
    act(x, y, e.secondary);
  });

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const k = e.key;
    if (k === "Enter" || k === " ") {
      e.preventDefault();
      cur.show();
      act(cur.x, cur.y, false);
    } else if (k === "Escape" || k === "Backspace") {
      e.preventDefault();
      act(cur.x, cur.y, true);
    }
  }

  const anim = !p.reduceMotion && p.prev && p.lastChange?.startsWith("M") ? falls(p.prev, p.lastChange) : null;
  // The score strip grows with the board, so it stays readable when scaled down.
  const u = Math.max(1, w / 6);
  const HEAD = 84 * u;
  const top = PAD + HEAD;

  const tiles = [];
  const joins = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const c = s.tiles[i];
      if (!c) continue;
      const ox = PAD + x * C, oy = top + y * C;
      const g = s.group[i];
      const cls = `sg-c c${c}${g === sel ? " sel" : ""}`;
      const right = x + 1 < w && s.group[i + 1] === g;
      const down = y + 1 < h && s.group[i + w] === g;
      const diag = right && down && s.group[i + w + 1] === g;
      const f = anim?.get(i);
      const style = f ? { "--dx": `${f.dx}px`, "--dy": `${f.dy}px` } : undefined;
      const k = f ? `${i}:${key}` : `${i}`;
      tiles.push(
        <g key={k} class={`${cls}${f ? " fall" : ""}`} style={style}>
          <rect class="sg-tile" x={ox + INSET} y={oy + INSET} width={C - 2 * INSET} height={C - 2 * INSET} rx={20} />
          <Glyph c={c} x={ox + C / 2} y={oy + C / 2} />
        </g>,
      );
      {
        const jc = `${cls}${anim ? " late" : ""}`;
        if (right) joins.push(<rect key={`r${i}:${key}`} class={jc} x={ox + C / 2} y={oy + INSET} width={C} height={C - 2 * INSET} />);
        if (down) joins.push(<rect key={`d${i}:${key}`} class={jc} x={ox + INSET} y={oy + C / 2} width={C - 2 * INSET} height={C} />);
        if (diag) joins.push(<rect key={`g${i}:${key}`} class={jc} x={ox + C / 2} y={oy + C / 2} width={C} height={C} />);
      }
    }
  }

  const g = sel >= 0 ? s.groups[sel] : null;
  const note = s.complete ? "Board cleared!" : s.impossible ? "No moves left" : g ? `${g.size} tiles · +${g.points}` : "Tap a group";
  const width = w * C + PAD * 2;

  return (
    <BoardFrame
      width={width}
      height={h * C + HEAD + PAD * 2}
      label={`Same Game, ${w} by ${h}: score ${s.score}. ${note}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`samegame${sel >= 0 ? " selecting" : ""}${s.impossible ? " stuck" : ""}${p.status > 0 ? " solved" : ""}${p.reduceMotion ? " still" : ""}`}
    >
      <g class="sg-head">
        <text class="sg-score-label" x={PAD + 6} y={PAD + 30 * u} font-size={24 * u}>SCORE</text>
        <text class="sg-score" x={PAD + 6} y={PAD + 70 * u} font-size={44 * u}>{s.score}</text>
        <text class={`sg-note${g ? " live" : ""}`} x={width - PAD - 6} y={PAD + 62 * u} font-size={36 * u}>{note}</text>
      </g>
      <rect class="sg-well" x={PAD} y={top} width={w * C} height={h * C} rx={24} />
      <g class="sg-pieces">
        <g class="sg-joins">{joins}</g>
        {tiles}
      </g>
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={top + cur.y * C} w={C} h={C} r={22} />}
    </BoardFrame>
  );
}

/** A small mark per colour, so colours never rely on hue alone. */
function Glyph({ c, x, y }: { c: number; x: number; y: number }) {
  const r = 13;
  switch (c) {
    case 1: return <circle class="sg-glyph" cx={x} cy={y} r={r} />;
    case 2: return <path class="sg-glyph" d={`M${x} ${y - r * 1.3}L${x + r * 1.3} ${y}L${x} ${y + r * 1.3}L${x - r * 1.3} ${y}Z`} />;
    case 3: return <path class="sg-glyph" d={`M${x} ${y - r * 1.3}L${x + r * 1.25} ${y + r}L${x - r * 1.25} ${y + r}Z`} />;
    case 4: return <rect class="sg-glyph" x={x - r} y={y - r} width={2 * r} height={2 * r} rx={3} />;
    case 5: return <path class="sg-glyph line" d={`M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}`} />;
    case 6: return <circle class="sg-glyph line" cx={x} cy={y} r={r} />;
    case 7: return <path class="sg-glyph line" d={`M${x - r} ${y - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}`} />;
    case 8: return <path class="sg-glyph" d={`M${x - r * 1.25} ${y - r}L${x + r * 1.25} ${y - r}L${x} ${y + r * 1.3}Z`} />;
    default: return <path class="sg-glyph line" d={`M${x - r} ${y - r * 0.5}h${2 * r}M${x - r} ${y + r * 0.5}h${2 * r}`} />;
  }
}
