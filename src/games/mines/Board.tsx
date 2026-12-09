import "./board.css";
import { useMemo, useRef, useState } from "preact/hooks";
import { BoardFrame, usePress } from "../shared/board";
import { gridGeometry, type GridJson } from "../shared/grid";
import type { BoardProps } from "../types";

interface MinesState {
  w: number;
  h: number;
  square: boolean;
  dead: boolean;
  won: boolean;
  started: boolean;
  mineCount: number;
  flags: number;
  startTile: number;
  board: number[];
  cursor?: { right: number[]; left: number[]; up: number[]; down: number[] };
  grid: GridJson;
}

const UNKNOWN = -2, FLAG = -1, QUESTION = -3, SHOWN = 64, HIT = 65, WRONG = 66;

export default function MinesBoard(p: BoardProps<MinesState>) {
  const s = p.state;
  const geo = useMemo(() => gridGeometry(s.grid), [s.grid]);
  const svg = useRef<SVGSVGElement>(null);
  const [cur, setCur] = useState<number | null>(null);
  const ts = s.grid.tilesize;

  const ref = (i: number) => (s.square ? `${i % s.w},${Math.floor(i / s.w)}` : `${i}`);

  function act(i: number, secondary: boolean) {
    const v = s.board[i];
    if (secondary) {
      if (v === UNKNOWN || v === FLAG) p.move(`F${ref(i)}`);
      else if (v === QUESTION) p.move(`PF${ref(i)}`);
      return;
    }
    if (v === UNKNOWN || v === QUESTION) p.move(`O${ref(i)}`);
    else if (v >= 0 && v < SHOWN) p.move(`C${ref(i)}`);
  }

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const i = geo.faceAt(e.x, e.y);
    if (i < 0) return;
    setCur(null);
    act(i, e.secondary || e.shift);
  });

  function onKeyDown(e: KeyboardEvent) {
    const n = s.board.length;
    const at = cur ?? (s.startTile >= 0 ? s.startTile : Math.floor(n / 2));
    const dir = ({ ArrowRight: "right", ArrowLeft: "left", ArrowUp: "up", ArrowDown: "down" } as const)[e.key];
    if (dir) {
      e.preventDefault();
      const next = s.cursor ? s.cursor[dir][at] : (at + (dir === "right" || dir === "down" ? 1 : n - 1)) % n;
      setCur(cur == null ? at : next >= 0 ? next : at);
      return;
    }
    if (p.locked || cur == null) return;
    const k = e.key.toLowerCase();
    if (k === "enter" || k === " ") { e.preventDefault(); act(cur, false); }
    else if (k === "f") { e.preventDefault(); act(cur, true); }
  }

  const [bx, by, bw, bh] = geo.box;
  const font = ts * 0.62;

  return (
    <BoardFrame
      x={bx} y={by} width={bw} height={bh}
      label={`Mines: ${s.mineCount - s.flags} mines left`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`mines${s.dead ? " dead" : ""}${p.status > 0 ? " solved" : ""}`}
    >
      <g style={{ "--ts": ts }}>
        {s.board.map((v, i) => {
          const c = geo.centres[i];
          const covered = v === UNKNOWN || v === FLAG || v === QUESTION;
          const cls = covered ? "covered" : v >= SHOWN ? "mine" : `open n${v}`;
          return (
            <g key={i} class={`mine-tile ${cls}${v === HIT ? " hit" : ""}${i === s.startTile && covered ? " start" : ""}`}>
              <polygon points={geo.points[i]} />
              {v > 0 && v < SHOWN && (
                <text x={c.x} y={c.y} font-size={font} dy="0.36em">{v}</text>
              )}
              {v === FLAG && <Flag x={c.x} y={c.y} r={ts * 0.3} />}
              {v === QUESTION && <text class="q" x={c.x} y={c.y} font-size={font} dy="0.36em">?</text>}
              {(v === SHOWN || v === HIT) && <Mine x={c.x} y={c.y} r={ts * 0.24} />}
              {v === WRONG && <><Mine x={c.x} y={c.y} r={ts * 0.24} /><path class="cross" d={`M${c.x - ts * 0.3} ${c.y - ts * 0.3}l${ts * 0.6} ${ts * 0.6}m0 ${-ts * 0.6}l${-ts * 0.6} ${ts * 0.6}`} /></>}
            </g>
          );
        })}
      </g>
      {cur != null && <polygon class="cursor-poly" points={geo.points[cur]} />}
    </BoardFrame>
  );
}

function Flag({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g class="flag">
      <path class="flag-pole" d={`M${x - r * 0.35} ${y + r}V${y - r}`} />
      <path class="flag-cloth" d={`M${x - r * 0.35} ${y - r}L${x + r * 0.9} ${y - r * 0.45}L${x - r * 0.35} ${y + r * 0.1}Z`} />
    </g>
  );
}

function Mine({ x, y, r }: { x: number; y: number; r: number }) {
  const spikes = [0, 45, 90, 135].map((a) => {
    const rad = (a * Math.PI) / 180;
    const dx = Math.cos(rad) * r * 1.45, dy = Math.sin(rad) * r * 1.45;
    return <path key={a} d={`M${x - dx} ${y - dy}L${x + dx} ${y + dy}`} />;
  });
  return (
    <g class="mine-icon">
      {spikes}
      <circle cx={x} cy={y} r={r} />
      <circle class="shine" cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.25} />
    </g>
  );
}
