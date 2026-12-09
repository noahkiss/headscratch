import "./board.css";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface FloodState {
  w: number;
  h: number;
  nColours: number;
  moves: number;
  moveLimit: number;
  complete: boolean;
  cheated: boolean;
  grid: number[];
  region: number[];
  solnNext: number;
  solnLeft?: number;
  solnCells?: number[];
}

const C = 100;
const PAD = 10;

export default function FloodBoard(p: BoardProps<FloodState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const key = useChangeKey(p.lastChange, s);

  // Header and tray scale with the board so they stay readable and tappable.
  const u = Math.max(1, w / 6);
  const head = 80 * u;
  const top = PAD + head;
  const width = w * C + PAD * 2;
  const trayTop = top + h * C + 30;
  const pitch = Math.min(width / s.nColours, 220);
  const btnR = Math.min(pitch * 0.42, 78);
  const trayH = btnR * 2 + 30;
  const trayX = (c: number) => width / 2 + (c - (s.nColours - 1) / 2) * pitch;
  const trayY = trayTop + trayH / 2 - 10;
  const here = s.grid[0];

  function paint(c: number) {
    if (c >= 0 && c !== here && !s.complete) p.move(`M${c}`);
  }

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    if (e.y >= trayTop) {
      const c = Math.round((e.x - width / 2) / pitch + (s.nColours - 1) / 2);
      if (c >= 0 && c < s.nColours && Math.abs(e.x - trayX(c)) < pitch / 2) paint(c);
      return;
    }
    const x = Math.floor((e.x - PAD) / C), y = Math.floor((e.y - top) / C);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    cur.hide();
    cur.set(x, y);
    paint(s.grid[y * w + x]);
  });

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const k = e.key;
    if (k === "Enter") {
      e.preventDefault();
      cur.show();
      paint(s.grid[cur.y * w + cur.x]);
    } else if (k === " ") {
      e.preventDefault();
      paint(s.solnNext);
    } else if (/^[0-9]$/.test(k)) {
      const c = k === "0" ? 9 : +k - 1;
      if (c < s.nColours) { e.preventDefault(); paint(c); }
    }
  }

  // Cells that joined the flood with the last move ripple out from the corner.
  const grew = !p.reduceMotion && p.prev && p.lastChange?.startsWith("M") ? p.prev.region : null;

  const cells = [];
  const seams = [];
  const rim = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const c = s.grid[i];
      const ox = PAD + x * C, oy = top + y * C;
      const joined = grew && s.region[i] && !grew[i];
      const hint = s.solnCells?.[i];
      cells.push(
        <rect
          key={joined ? `${i}:${key}` : i}
          class={`fl-cell c${c}${joined ? " joined" : ""}`}
          style={joined ? { animationDelay: `${(x + y) * 18}ms` } : undefined}
          x={ox} y={oy} width={C + 0.5} height={C + 0.5}
        />,
      );
      if (hint) seams.push(<circle key={`h${i}`} class="fl-hint" cx={ox + C / 2} cy={oy + C / 2} r={18} />);
      // Thin seams between colours; a bold rim around the flood.
      if (x + 1 < w && s.grid[i + 1] !== c) seams.push(<path key={`r${i}`} class="fl-seam" d={`M${ox + C} ${oy}v${C}`} />);
      if (y + 1 < h && s.grid[i + w] !== c) seams.push(<path key={`d${i}`} class="fl-seam" d={`M${ox} ${oy + C}h${C}`} />);
      if (s.region[i]) {
        if (x + 1 < w && !s.region[i + 1]) rim.push(`M${ox + C} ${oy}v${C}`);
        if (y + 1 < h && !s.region[i + w]) rim.push(`M${ox} ${oy + C}h${C}`);
        if (x > 0 && !s.region[i - 1]) rim.push(`M${ox} ${oy}v${C}`);
        if (y > 0 && !s.region[i - w]) rim.push(`M${ox} ${oy}h${C}`);
      }
    }
  }

  const left = s.moveLimit - s.moves;
  const note = s.complete
    ? s.moves <= s.moveLimit ? "Filled!" : "Filled, too late"
    : left <= 0 ? "Out of moves"
    : s.solnNext >= 0 ? `Solution: ${s.solnLeft} to go`
    : `${left} left`;

  return (
    <BoardFrame
      width={width}
      height={trayTop + trayH + PAD}
      label={`Flood, ${w} by ${h}: ${s.moves} of ${s.moveLimit} moves. ${note}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`flood${s.solnNext >= 0 ? " hinting" : ""}${p.status > 0 ? " solved" : ""}${p.status < 0 ? " failed" : ""}${p.reduceMotion ? " still" : ""}`}
    >
      <g class="fl-head">
        <text class="fl-label" x={PAD + 6} y={PAD + 26 * u} font-size={22 * u}>MOVES</text>
        <text class="fl-moves" x={PAD + 6} y={PAD + 66 * u} font-size={42 * u}>
          {s.moves}<tspan class="fl-limit" font-size={28 * u}> / {s.moveLimit}</tspan>
        </text>
        <text class="fl-note" x={width - PAD - 6} y={PAD + 60 * u} font-size={34 * u}>{note}</text>
      </g>
      <clipPath id="fl-clip"><rect x={PAD} y={top} width={w * C} height={h * C} rx={24} /></clipPath>
      <g clip-path="url(#fl-clip)" class="fl-grid">
        {cells}
        {seams}
        <path class="fl-rim" d={rim.join("")} />
      </g>
      <rect class="fl-frame" x={PAD} y={top} width={w * C} height={h * C} rx={24} />
      <circle class="fl-source" cx={PAD + C / 2} cy={top + C / 2} r={14} />
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={top + cur.y * C} w={C} h={C} r={14} />}
      <g class="fl-tray">
        {Array.from({ length: s.nColours }, (_, c) => (
          <g key={c} class={`fl-btn c${c}${c === here ? " here" : ""}${c === s.solnNext ? " next" : ""}`}>
            {c === s.solnNext && <circle class="fl-next-ring" cx={trayX(c)} cy={trayY} r={btnR + 12} />}
            <circle class="fl-swatch" cx={trayX(c)} cy={trayY} r={btnR} />
            <text x={trayX(c)} y={trayY} dy="0.36em" font-size={btnR * 0.7}>{(c + 1) % 10}</text>
          </g>
        ))}
      </g>
    </BoardFrame>
  );
}
