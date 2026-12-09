import "./board.css";
import type { JSX } from "preact";
import { useMemo, useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import { C, PAD, clickMove, dragBox, dragMove, halfAt, halfOfCell, type Half, type RectState } from "./input";

const HUES = 6;

interface Drag {
  start: Half;
  end: Half;
  /** Upstream's ui->dragged: the end point has moved at least once. */
  dragged: boolean;
  erasing: boolean;
  keyboard: boolean;
}

/** Finished rectangles: bounding boxes of connected correct cells, each with a colour. */
function finished(s: RectState) {
  const { w, h } = s;
  const seen = new Array(w * h).fill(false);
  const boxes: { x1: number; y1: number; x2: number; y2: number; cells: number[] }[] = [];
  const owner = new Array(w * h).fill(-1);
  for (let i = 0; i < w * h; i++) {
    if (!s.correct[i] || seen[i]) continue;
    const stack = [i], cells: number[] = [];
    seen[i] = true;
    while (stack.length) {
      const c = stack.pop()!;
      cells.push(c);
      owner[c] = boxes.length;
      const x = c % w, y = Math.floor(c / w);
      const next: [boolean, number][] = [
        [x + 1 < w && !s.vEdges[y * w + x + 1], c + 1],
        [x > 0 && !s.vEdges[y * w + x], c - 1],
        [y + 1 < h && !s.hEdges[(y + 1) * w + x], c + w],
        [y > 0 && !s.hEdges[y * w + x], c - w],
      ];
      for (const [ok, n] of next) if (ok && s.correct[n] && !seen[n]) { seen[n] = true; stack.push(n); }
    }
    const xs = cells.map((c) => c % w), ys = cells.map((c) => Math.floor(c / w));
    boxes.push({ x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs) + 1, y2: Math.max(...ys) + 1, cells });
  }
  // Colour so that touching rectangles differ.
  const hue: number[] = [];
  boxes.forEach((b, k) => {
    const used = new Set<number>();
    for (const c of b.cells) {
      const x = c % w, y = Math.floor(c / w);
      for (const n of [x > 0 ? c - 1 : -1, x + 1 < w ? c + 1 : -1, y > 0 ? c - w : -1, y + 1 < h ? c + w : -1]) {
        if (n >= 0 && owner[n] >= 0 && owner[n] < k) used.add(hue[owner[n]]);
      }
    }
    let v = (b.x1 * 7 + b.y1 * 3) % HUES;
    for (let t = 0; t < HUES && used.has(v); t++) v = (v + 1) % HUES;
    hue.push(v);
  });
  return boxes.map((b, k) => ({ ...b, hue: hue[k] }));
}

export default function RectBoard(p: BoardProps<RectState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [eraseMode, setEraseMode] = useState(false);
  const [cur, setCur] = useState({ x: 0, y: 0 });
  const [curOn, setCurOn] = useState(false);
  const boxes = useMemo(() => finished(s), [s]);
  const send = (m: string | null) => m && p.move(m);

  /** Move a drag's end point (upstream marks it dragged once the end changes). */
  const extend = (d: Drag, end: Half): Drag =>
    end.x === d.end.x && end.y === d.end.y ? d : { ...d, end, dragged: true };

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      setCurOn(false);
      setDrag(null);
      // A touch held still is a drag that has not started yet: upstream has no long-press action.
      if (e.long) return;
      send(clickMove(s, halfAt(e.x, e.y)));
    },
    (e) => {
      if (p.locked) return setDrag(null);
      if (e.phase === "start") {
        setCurOn(false);
        const a = halfAt(e.x0, e.y0);
        setDrag({ start: a, end: a, dragged: false, erasing: eraseMode || e.secondary, keyboard: false });
      } else if (e.phase === "move") {
        setDrag((d) => (d && !d.keyboard ? extend(d, halfAt(e.x, e.y)) : d));
      } else if (e.phase === "end") {
        if (!drag || drag.keyboard) return;
        const d = extend(drag, halfAt(e.x, e.y));
        setDrag(null);
        send(d.dragged ? dragMove(s, d.start, d.end, d.erasing) : clickMove(s, d.end));
      } else setDrag(null);
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (dir) {
      e.preventDefault();
      setCurOn(true);
      const n = { x: Math.max(0, Math.min(w - 1, cur.x + dir[0])), y: Math.max(0, Math.min(h - 1, cur.y + dir[1])) };
      setCur(n);
      if (drag?.keyboard) setDrag(extend(drag, halfOfCell(n.x, n.y)));
      return;
    }
    if ((e.key === "Escape" || e.key === "Backspace") && drag) {
      e.preventDefault();
      setDrag(null);
      return;
    }
    if (p.locked) return;
    const k = e.key.toLowerCase();
    if (k !== "enter" && k !== " ") return;
    e.preventDefault();
    if (!curOn) return setCurOn(true);
    const erasing = k === " ";
    const at = halfOfCell(cur.x, cur.y);
    if (!drag) {
      setDrag({ start: at, end: at, dragged: false, erasing, keyboard: true });
      return;
    }
    setDrag(null);
    if (drag.dragged && drag.erasing === erasing) send(dragMove(s, drag.start, drag.end, erasing));
  }

  const X = (x: number) => PAD + x * C, Y = (y: number) => PAD + y * C;

  const lines: JSX.Element[] = [];
  const grid: JSX.Element[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x > 0) {
        const el = <line key={`v${x},${y}`} x1={X(x)} y1={Y(y)} x2={X(x)} y2={Y(y + 1)} />;
        (s.vEdges[y * w + x] ? lines : grid).push(el);
      }
      if (y > 0) {
        const el = <line key={`h${x},${y}`} x1={X(x)} y1={Y(y)} x2={X(x + 1)} y2={Y(y)} />;
        (s.hEdges[y * w + x] ? lines : grid).push(el);
      }
    }
  }

  const numbers = [];
  for (let i = 0; i < w * h; i++) {
    const n = s.numbers[i];
    if (!n) continue;
    const x = i % w, y = Math.floor(i / w);
    numbers.push(
      <text key={i} class={`rc-num${s.correct[i] ? " done" : ""}`} x={X(x) + C / 2} y={Y(y) + C / 2} dy="0.36em">
        {n}
      </text>,
    );
  }

  let preview = null;
  const box = drag && drag.dragged ? dragBox(s, drag.start, drag.end) : null;
  if (box) {
    const bw = box.x2 - box.x1, bh = box.y2 - box.y1;
    preview = (
      <g class={`rc-preview${drag!.erasing ? " erasing" : ""}`}>
        <rect x={X(box.x1)} y={Y(box.y1)} width={bw * C} height={bh * C} rx={8} />
        {bw > 0 && bh > 0 && (
          <g class="rc-size">
            <rect x={(X(box.x1) + X(box.x2)) / 2 - 48} y={(Y(box.y1) + Y(box.y2)) / 2 - 24} width={96} height={48} rx={24} />
            <text x={(X(box.x1) + X(box.x2)) / 2} y={(Y(box.y1) + Y(box.y2)) / 2} dy="0.36em">{`${bw}×${bh}`}</text>
          </g>
        )}
      </g>
    );
  }

  return (
    <div class="board-with-pad">
      <BoardFrame
        width={w * C + PAD * 2}
        height={h * C + PAD * 2}
        label={`Rectangles, ${w} by ${h}`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`rect${p.status > 0 ? " solved" : ""}${p.reduceMotion ? " still" : ""}`}
      >
        <rect class="tile-bg" x={PAD} y={PAD} width={w * C} height={h * C} rx={10} />
        <g class="rc-grid">{grid}</g>
        <g class="rc-done">
          {boxes.map((b) => (
            <rect
              key={`${b.x1},${b.y1}`}
              class={`hue${b.hue}`}
              x={X(b.x1) + 7} y={Y(b.y1) + 7}
              width={(b.x2 - b.x1) * C - 14} height={(b.y2 - b.y1) * C - 14}
              rx={16}
            />
          ))}
        </g>
        <g class="rc-lines">{lines}</g>
        <rect class="rc-frame" x={PAD} y={PAD} width={w * C} height={h * C} rx={10} />
        <g class="rc-nums">{numbers}</g>
        {preview}
        {curOn && <CursorRing x={X(cur.x)} y={Y(cur.y)} w={C} h={C} r={14} />}
      </BoardFrame>
      <div class="pad rc-modes" role="group" aria-label="Drag action">
        <button class={`pad-key${!eraseMode ? " on" : ""}`} aria-pressed={!eraseMode} onClick={() => setEraseMode(false)}>
          Draw boxes
        </button>
        <button class={`pad-key${eraseMode ? " on" : ""}`} aria-pressed={eraseMode} onClick={() => setEraseMode(true)}>
          Erase inside
        </button>
      </div>
    </div>
  );
}
