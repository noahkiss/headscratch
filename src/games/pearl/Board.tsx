import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import { D, DIRS, DX, DY, L, R, U, edgeMove, extendPath, pathMove, pathPreview } from "./drag";

interface PearlState {
  w: number;
  h: number;
  completed: boolean;
  clues: number[];
  lines: number[];
  marks: number[];
  errors: number[];
}

const C = 100;
const PAD = 16;
const ERROR_CLUE = 16;

export default function PearlBoard(p: BoardProps<PearlState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const [path, setPath] = useState<number[] | null>(null);
  const pathRef = useRef(path);
  pathRef.current = path;

  const cellOf = (x: number, y: number) => ({ gx: Math.floor((x - PAD) / C), gy: Math.floor((y - PAD) / C) });
  const inGrid = (gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < w && gy < h;
  const update = (next: number[] | null) => {
    pathRef.current = next;
    setPath(next);
  };

  /** A click: near a side of a cell flips that line, or its cross for a secondary click. */
  function click(x: number, y: number, secondary: boolean) {
    const { gx, gy } = cellOf(x, y);
    if (!inGrid(gx, gy)) return;
    const cx = PAD + gx * C + C / 2, cy = PAD + gy * C + C / 2;
    if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) < C / 4) return;
    const dir = Math.abs(x - cx) < Math.abs(y - cy) ? (y < cy ? U : D) : x < cx ? L : R;
    const m = edgeMove(s, gx, gy, dir, !secondary);
    if (m) p.move(m);
  }

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      cur.hide();
      click(e.x, e.y, e.secondary || e.shift);
    },
    (e) => {
      if (p.locked) return update(null);
      if (e.phase === "start") {
        cur.hide();
        const { gx, gy } = cellOf(e.x0, e.y0);
        update(!e.secondary && inGrid(gx, gy) ? [gy * w + gx] : null);
        return;
      }
      const cp = pathRef.current;
      if (e.phase === "cancel") return update(null);
      if (e.phase === "move") {
        if (!cp) return;
        const { gx, gy } = cellOf(e.x, e.y);
        const next = extendPath(s, cp, gx, gy);
        if (next !== cp) update(next);
        return;
      }
      update(null);
      if (!cp || cp.length < 2) return click(e.x0, e.y0, e.secondary);
      const m = pathMove(s, cp);
      if (m) p.move(m);
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    const dir = ({ ArrowRight: R, ArrowLeft: L, ArrowUp: U, ArrowDown: D } as Record<string, number>)[e.key];
    if (dir) {
      e.preventDefault();
      if (!cur.visible) return cur.show();
      const nx = Math.max(0, Math.min(w - 1, cur.x + DX(dir))), ny = Math.max(0, Math.min(h - 1, cur.y + DY(dir)));
      if ((e.ctrlKey || e.altKey || e.shiftKey) && !p.locked) {
        // Ctrl or Alt: flip the line that way and move along it. Shift: flip the cross.
        if (path && path.length > 1) return;
        update(null);
        const line = (e.ctrlKey || e.altKey) && !e.shiftKey;
        const m = edgeMove(s, cur.x, cur.y, dir, line);
        if (m && p.move(m) && line) cur.set(nx, ny);
        return;
      }
      cur.arrow(e);
      if (path) {
        const next = extendPath(s, path, nx, ny);
        if (next !== path) update(next);
      }
      return;
    }
    if (p.locked) return;
    const k = e.key.toLowerCase();
    if (k === "enter") {
      e.preventDefault();
      if (!cur.visible) return cur.show();
      if (!path) return update([cur.y * w + cur.x]);
      update(null);
      const m = path.length > 1 ? pathMove(s, path) : "";
      if (m) p.move(m);
    } else if (k === " " || k === "escape" || k === "backspace") {
      if (path) { e.preventDefault(); update(null); }
      else if (k === " ") { e.preventDefault(); cur.show(); }
    } else if (k === "h") {
      e.preventDefault();
      p.move("H");
    }
  }

  const preview = path && path.length > 1 ? pathPreview(s, path) : null;

  const cells = [];
  const segs = [];
  const marks = [];
  const pearls = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const ox = PAD + x * C, oy = PAD + y * C, cx = ox + C / 2, cy = oy + C / 2;
      cells.push(<rect key={`b${i}`} class="cell" x={ox} y={oy} width={C} height={C} />);
      for (const d of DIRS) {
        const ex = cx + (DX(d) * C) / 2, ey = cy + (DY(d) * C) / 2;
        const on = s.lines[i] & d;
        const flip = preview ? preview[i] & d : 0;
        if (on || flip) {
          const cls = flip ? (on ? "seg lifting" : "seg adding") : `seg${s.errors[i] & d ? " err" : ""}`;
          segs.push(<line key={`s${i}-${d}`} class={cls} x1={cx} y1={cy} x2={ex} y2={ey} />);
        }
        // Each cross is stored on both sides; draw it once, from the cell right or below.
        if ((d === R || d === D) && s.marks[i] & d) {
          const m = 9;
          marks.push(<path key={`m${i}-${d}`} class="mark" d={`M${ex - m} ${ey - m}l${2 * m} ${2 * m}m0 ${-2 * m}l${-2 * m} ${2 * m}`} />);
        }
      }
      const c = s.clues[i];
      if (c) {
        pearls.push(
          <g key={`p${i}`} class={`pearl ${c === 1 ? "black" : "white"}${s.errors[i] & ERROR_CLUE ? " err" : ""}`}>
            {s.errors[i] & ERROR_CLUE ? <circle class="halo" cx={cx} cy={cy} r={38} /> : null}
            <circle class="bead" cx={cx} cy={cy} r={24} />
            <circle class="shine" cx={cx - 8} cy={cy - 8} r={6} />
          </g>,
        );
      }
    }
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Pearl, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`pearl-board${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="pearl-sheet" x={PAD - 6} y={PAD - 6} width={w * C + 12} height={h * C + 12} rx={16} />
      {cells}
      {marks}
      {segs}
      {pearls}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={14} />}
      {path && cur.visible && path.length > 0 && (
        <circle class="kbd-anchor" cx={PAD + (path[0] % w) * C + C / 2} cy={PAD + Math.floor(path[0] / w) * C + C / 2} r={12} />
      )}
    </BoardFrame>
  );
}
