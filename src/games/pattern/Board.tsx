import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface PatternState {
  w: number;
  h: number;
  completed: boolean;
  grid: number[];
  fixed: number[];
  cols: number[][];
  rows: number[][];
  colErr: number[];
  rowErr: number[];
  colDone: number[];
  rowDone: number[];
}

const EMPTY = 0, FULL = 1, UNKNOWN = 2;
const C = 40; // cell size
const G = 4; // extra gap between blocks of five
const PAD = 8;
const CLUE_H = 24; // column clue line height
const DIGIT = 15, CLUE_GAP = 11; // row clue widths

type Pen = "fill" | "dot";
const letter = (v: number) => (v === FULL ? "F" : v === EMPTY ? "E" : "U");
/** What a pen does to a square: fill (or dot) it, or clear it if it already is. */
const penValue = (pen: Pen, cur: number) =>
  pen === "fill" ? (cur === FULL ? UNKNOWN : FULL) : cur === EMPTY ? UNKNOWN : EMPTY;

const pos = (i: number) => i * C + Math.floor(i / 5) * G;
const span = (n: number) => pos(n - 1) + C;
function index(u: number, n: number) {
  if (u < 0) return -1;
  const block = 5 * C + G;
  const i = Math.floor(u / block) * 5 + Math.min(4, Math.floor((u % block) / C));
  return i < n ? i : -1;
}
const clueWidth = (r: number[]) =>
  r.length ? r.reduce((a, v) => a + String(v).length * DIGIT + CLUE_GAP, 0) : DIGIT + CLUE_GAP;

interface Drag {
  x0: number; y0: number; x1: number; y1: number; v: number;
}

export default function PatternBoard(p: BoardProps<PatternState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const [pen, setPen] = useState<Pen>("fill");
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);

  const colH = Math.max(1, ...s.cols.map((c) => c.length)) * CLUE_H + 10;
  const rowW = Math.max(...s.rows.map(clueWidth)) + 6;
  const GX = PAD + rowW, GY = PAD + colH;
  const width = GX + span(w) + PAD, height = GY + span(h) + PAD;

  const cellAt = (x: number, y: number) => {
    const cx = index(x - GX, w), cy = index(y - GY, h);
    return cx >= 0 && cy >= 0 ? { x: cx, y: cy } : null;
  };
  /** The nearest square, for drags that leave the grid. */
  const clampIndex = (u: number, n: number) => (u < 0 ? 0 : index(u, n) < 0 ? n - 1 : index(u, n));
  const clampCell = (x: number, y: number) => ({ x: clampIndex(x - GX, w), y: clampIndex(y - GY, h) });

  /** Send a rectangle move if it changes any square. */
  function paint(x0: number, y0: number, x1: number, y1: number, v: number) {
    const xa = Math.min(x0, x1), xb = Math.max(x0, x1), ya = Math.min(y0, y1), yb = Math.max(y0, y1);
    let needed = false;
    for (let y = ya; y <= yb; y++)
      for (let x = xa; x <= xb; x++) if (!s.fixed[y * w + x] && s.grid[y * w + x] !== v) needed = true;
    if (needed) p.move(`${letter(v)}${xa},${ya},${xb - xa + 1},${yb - ya + 1}`);
  }

  const other = (pn: Pen): Pen => (pn === "fill" ? "dot" : "fill");

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      const c = cellAt(e.x, e.y);
      if (!c) return;
      cur.hide();
      cur.set(c.x, c.y);
      const i = c.y * w + c.x;
      paint(c.x, c.y, c.x, c.y, penValue(e.secondary ? other(pen) : pen, s.grid[i]));
    },
    (e) => {
      if (p.locked) return setDrag(null);
      if (e.phase === "start") {
        const c = cellAt(e.x0, e.y0);
        if (!c) return setDrag(null);
        cur.hide();
        const v = penValue(e.secondary ? other(pen) : pen, s.grid[c.y * w + c.x]);
        setDrag({ x0: c.x, y0: c.y, x1: c.x, y1: c.y, v });
      } else if (e.phase === "move") {
        if (!drag) return;
        const c = clampCell(e.x, e.y);
        // Fills and dots snap to the start's row or column, as upstream
        // does; clearing takes a free rectangle.
        if (drag.v !== UNKNOWN) {
          if (Math.abs(c.x - drag.x0) > Math.abs(c.y - drag.y0)) c.y = drag.y0;
          else c.x = drag.x0;
        }
        if (c.x !== drag.x1 || c.y !== drag.y1) setDrag({ ...drag, x1: c.x, y1: c.y });
      } else {
        const d = drag;
        setDrag(null);
        if (d && e.phase === "end") paint(d.x0, d.y0, d.x1, d.y1, d.v);
      }
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    const was = { x: cur.x, y: cur.y };
    if (cur.arrow(e)) {
      e.preventDefault();
      if (e.shiftKey && !p.locked) {
        const v = s.grid[was.y * w + was.x];
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]!;
        const nx = Math.max(0, Math.min(w - 1, was.x + d[0])), ny = Math.max(0, Math.min(h - 1, was.y + d[1]));
        if (v !== UNKNOWN) paint(was.x, was.y, nx, ny, v);
      }
      return;
    }
    if (p.locked) return;
    const i = cur.y * w + cur.x;
    const k = e.key;
    let v: number | null = null;
    if (k === "Enter" || k === " ") {
      const c = s.grid[i];
      v = c === UNKNOWN ? FULL : c === FULL ? EMPTY : UNKNOWN;
    } else if (k === "f" || k === "F") v = FULL;
    else if (k === "e" || k === "E" || k === ".") v = EMPTY;
    else if (k === "Backspace" || k === "Delete") v = UNKNOWN;
    if (v == null) return;
    e.preventDefault();
    cur.show();
    paint(cur.x, cur.y, cur.x, cur.y, v);
  }

  const inDrag = (x: number, y: number) =>
    drag && x >= Math.min(drag.x0, drag.x1) && x <= Math.max(drag.x0, drag.x1) &&
    y >= Math.min(drag.y0, drag.y1) && y <= Math.max(drag.y0, drag.y1);

  const focus = cur.visible ? { x: cur.x, y: cur.y } : hover;

  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = inDrag(x, y) && !s.fixed[i] ? drag!.v : s.grid[i];
      const ox = GX + pos(x), oy = GY + pos(y);
      cells.push(
        <g key={i} class={`pt-cell ${v === FULL ? "full" : v === EMPTY ? "empty" : "unknown"}${s.fixed[i] ? " fixed" : ""}${inDrag(x, y) ? " preview" : ""}`}>
          <rect class="pt-sq" x={ox + 1.5} y={oy + 1.5} width={C - 3} height={C - 3} rx={6} />
          {v === EMPTY && <circle class="pt-dot" cx={ox + C / 2} cy={oy + C / 2} r={4} />}
          {s.fixed[i] ? <path class="pt-pin" d={`M${ox + C - 13} ${oy + 5}h8v8`} /> : null}
        </g>,
      );
    }
  }

  const colClues = s.cols.map((c, x) => {
    const cx = GX + pos(x) + C / 2;
    const list = c.length ? c : [0];
    const cls = `pt-clue${s.colErr[x] ? " err" : s.colDone[x] ? " done" : ""}${focus?.x === x ? " focus" : ""}`;
    return (
      <g key={`c${x}`} class={cls}>
        <rect class="pt-strip" x={GX + pos(x) + 2} y={PAD} width={C - 4} height={colH - 6} rx={8} />
        {list.map((v, k) => (
          <text key={k} x={cx} y={GY - 10 - (list.length - 1 - k) * CLUE_H} font-size={v >= 10 ? 17 : 21}>{v}</text>
        ))}
      </g>
    );
  });

  const rowClues = s.rows.map((r, y) => {
    const cy = GY + pos(y) + C / 2;
    const list = r.length ? r : [0];
    let x = GX - 10;
    const texts = [];
    for (let k = list.length - 1; k >= 0; k--) {
      texts.push(<text key={k} x={x} y={cy} font-size={21}>{list[k]}</text>);
      x -= String(list[k]).length * DIGIT + CLUE_GAP;
    }
    const cls = `pt-clue row${s.rowErr[y] ? " err" : s.rowDone[y] ? " done" : ""}${focus?.y === y ? " focus" : ""}`;
    return (
      <g key={`r${y}`} class={cls}>
        <rect class="pt-strip" x={PAD} y={GY + pos(y) + 2} width={rowW - 6} height={C - 4} rx={8} />
        {texts}
      </g>
    );
  });

  const toggle = (pn: Pen) => () => setPen(pn);

  return (
    <div class="board-with-pad pattern-wrap">
      <BoardFrame
        width={width}
        height={height}
        label={`Pattern, ${w} by ${h}`}
        svgRef={svg}
        handlers={{
          ...handlers,
          onPointerMove: (e) => {
            handlers.onPointerMove(e);
            if (e.pointerType === "mouse" && svg.current) {
              const r = svg.current.getScreenCTM();
              if (!r) return;
              const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(r.inverse());
              const c = cellAt(pt.x, pt.y);
              if (c?.x !== hover?.x || c?.y !== hover?.y) setHover(c);
            }
          },
        }}
        onKeyDown={onKeyDown}
        class={`pattern${p.status > 0 ? " solved" : ""}${p.reduceMotion ? "" : " anim"}`}
      >
        <rect class="pt-tray" x={GX - 5} y={GY - 5} width={span(w) + 10} height={span(h) + 10} rx={12} />
        {colClues}
        {rowClues}
        {cells}
        {cur.visible && <CursorRing x={GX + pos(cur.x) - 2} y={GY + pos(cur.y) - 2} w={C + 4} h={C + 4} r={9} />}
      </BoardFrame>
      <div class="pt-pens" role="radiogroup" aria-label="Pen">
        <button class={`pad-key pt-pen${pen === "fill" ? " on" : ""}`} role="radio" aria-checked={pen === "fill"} onClick={toggle("fill")}>
          <svg viewBox="0 0 20 20" class="pt-pen-icon"><rect x="3" y="3" width="14" height="14" rx="3" class="pen-fill" /></svg>Fill
        </button>
        <button class={`pad-key pt-pen${pen === "dot" ? " on" : ""}`} role="radio" aria-checked={pen === "dot"} onClick={toggle("dot")}>
          <svg viewBox="0 0 20 20" class="pt-pen-icon"><circle cx="10" cy="10" r="3.5" class="pen-dot" /></svg>Dot
        </button>
      </div>
    </div>
  );
}
