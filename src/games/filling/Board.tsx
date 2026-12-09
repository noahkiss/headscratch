import "./board.css";
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, useCursor, usePress } from "../shared/board";
import { Pad } from "../shared/pad";
import type { BoardProps } from "../types";

interface FillingState {
  w: number;
  h: number;
  completed: boolean;
  board: number[];
  clue: number[];
  size: number[];
  shade: number[];
  border: number[];
}

const C = 100; // cell size
const PAD = 12;

export default function FillingBoard(p: BoardProps<FillingState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [sweep, setSweep] = useState(false); // keyboard multi-select while moving
  const max = w === 2 && h === 2 ? 3 : Math.min(9, Math.max(w, h));
  const done = p.status > 0;

  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - PAD) / C), cy = Math.floor((y - PAD) / C);
    return cx >= 0 && cy >= 0 && cx < w && cy < h ? cy * w + cx : -1;
  };
  const add = (set: Set<number>, i: number) => {
    if (i < 0 || s.clue[i] || set.has(i)) return set;
    const n = new Set(set);
    n.add(i);
    return n;
  };

  /** Fill the selection (or the keyboard cursor's cell) with n, as upstream does. */
  function fill(n: number) {
    if (p.locked) return;
    const cells = sel.size ? [...sel] : cur.visible ? [cur.y * w + cur.x] : [];
    const change = cells.filter((i) => !s.clue[i] && s.board[i] !== n).sort((a, b) => a - b);
    setSel(new Set());
    setSweep(false);
    if (change.length) p.move(`${change.join(",")}_${n}`);
  }

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      const i = cellAt(e.x, e.y);
      cur.hide();
      setSweep(false);
      if (i < 0) return setSel(new Set());
      if (e.secondary || e.shift) {
        // Long-press, right click or Shift-click: add or remove one cell.
        if (s.clue[i]) return;
        const n = new Set(sel);
        if (n.has(i)) n.delete(i);
        else n.add(i);
        return setSel(n);
      }
      // A tap selects just this cell; tapping the lone selected cell clears it.
      if (sel.size === 1 && sel.has(i)) return setSel(new Set());
      setSel(add(new Set(), i));
    },
    (e) => {
      if (p.locked) return;
      if (e.phase === "start") {
        cur.hide();
        setSel(add(new Set(), cellAt(e.x0, e.y0)));
      } else if (e.phase === "move") {
        const i = cellAt(e.x, e.y);
        setSel((old) => add(old, i));
      }
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (cur.arrow(e)) {
      e.preventDefault();
      if (sweep) {
        // The cursor moves after this render; select the cell it lands on.
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]!;
        const x = Math.max(0, Math.min(w - 1, cur.x + d[0])), y = Math.max(0, Math.min(h - 1, cur.y + d[1]));
        setSel((old) => add(old, y * w + x));
      }
      return;
    }
    if (p.locked) return;
    const k = e.key;
    let used = true;
    if (k === "Enter") {
      // Upstream's select key: start or stop selecting as the cursor moves.
      if (!cur.visible) cur.show();
      else if (sweep) setSweep(false);
      else { setSweep(true); setSel((old) => add(old, cur.y * w + cur.x)); }
    } else if (k === " ") {
      // Upstream's second select key: toggle the cursor's cell.
      if (!cur.visible) cur.show();
      else {
        const i = cur.y * w + cur.x;
        setSweep(false);
        if (!s.clue[i]) setSel((old) => { const n = new Set(old); if (n.has(i)) n.delete(i); else n.add(i); return n; });
      }
    } else if (k === "Escape") {
      setSel(new Set());
      setSweep(false);
    } else if (k === "Backspace" || k === "Delete") fill(0);
    else if (k.length === 1 && k >= "0" && k <= "9" && +k <= max) fill(+k);
    else used = false;
    if (used) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  const cells: JSX.Element[] = [];
  const thin: JSX.Element[] = [];
  const thick: JSX.Element[] = [];
  const digits: JSX.Element[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const ox = PAD + x * C, oy = PAD + y * C;
      const v = s.board[i];
      const shade = done ? "" : sel.has(i) ? " selected" : s.shade[i] === 1 ? " correct" : s.shade[i] === 2 ? " error" : "";
      cells.push(<rect key={i} class={`cell${v ? "" : " empty"}${shade}`} x={ox} y={oy} width={C} height={C} />);
      if (x < w - 1) {
        const line = <line key={`v${i}`} x1={ox + C} y1={oy} x2={ox + C} y2={oy + C} />;
        (s.border[i] & 1 ? thick : thin).push(line);
      }
      if (y < h - 1) {
        const line = <line key={`h${i}`} x1={ox} y1={oy + C} x2={ox + C} y2={oy + C} />;
        (s.border[i] & 2 ? thick : thin).push(line);
      }
      if (v) {
        digits.push(
          <text key={`d${i}`} class={s.clue[i] ? "clue" : "user"} x={ox + C / 2} y={oy + C / 2} dy="0.36em" font-size={C * 0.56}>
            {v}
          </text>,
        );
      }
    }
  }

  return (
    <div class="board-with-pad">
      <BoardFrame
        width={w * C + PAD * 2}
        height={h * C + PAD * 2}
        label={`Filling, ${w} by ${h}`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`filling${done ? " solved" : ""}`}
      >
        <rect class="frame" x={PAD - 6} y={PAD - 6} width={w * C + 12} height={h * C + 12} rx={16} />
        <g class="cells">{cells}</g>
        <g class="thin">{thin}</g>
        <g class="thick">{thick}</g>
        <rect class="outline" x={PAD} y={PAD} width={w * C} height={h * C} rx={4} />
        <g class="digits">{digits}</g>
        {cur.visible && !done && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={14} />}
      </BoardFrame>
      <Pad
        labels={Array.from({ length: max }, (_, i) => String(i + 1))}
        disabled={p.locked}
        onKey={(l) => {
          fill(l === "" ? 0 : +l);
          svg.current?.focus({ preventScroll: true });
        }}
      />
    </div>
  );
}
