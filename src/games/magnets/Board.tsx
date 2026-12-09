import "./board.css";
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import { C, F_ERROR, F_NOTNEUTRAL, F_SET, NEGATIVE, PAD, POSITIVE, cellMove, tapMove, type MagnetsState } from "./input";

/** A plus, minus or cross centred on (x, y). */
function Sym({ x, y, which, r, cls }: { x: number; y: number; which: "+" | "-" | "x"; r: number; cls: string }) {
  const d =
    which === "+" ? `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`
    : which === "-" ? `M${x - r} ${y}H${x + r}`
    : `M${x - r * 0.7} ${y - r * 0.7}L${x + r * 0.7} ${y + r * 0.7}M${x + r * 0.7} ${y - r * 0.7}L${x - r * 0.7} ${y + r * 0.7}`;
  return <path class={cls} d={d} />;
}

export default function MagnetsBoard(p: BoardProps<MagnetsState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const send = (m: string | null) => m && p.move(m);

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    cur.hide();
    send(tapMove(s, e.x, e.y, e.secondary || e.shift));
  });

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const k = e.key.toLowerCase();
    if (k !== "enter" && k !== " ") return;
    e.preventDefault();
    if (!cur.visible) return cur.show();
    send(cellMove(s, cur.x, cur.y, k === " "));
  }

  // Grid cell (x, y) sits one cell in from the clue frame.
  const X = (x: number) => PAD + (x + 1) * C, Y = (y: number) => PAD + (y + 1) * C;

  const pieces: JSX.Element[] = [];
  const halves: JSX.Element[] = [];
  for (let i = 0; i < w * h; i++) {
    const x = i % w, y = Math.floor(i / w), q = s.partner[i];
    if (q < 0) {
      pieces.push(<rect key={`b${i}`} class="mg-blank" x={X(x) + 6} y={Y(y) + 6} width={C - 12} height={C - 12} rx={10} />);
      continue;
    }
    const f = s.flags[i], v = s.cells[i];
    if (q > i) {
      const qx = q % w, qy = Math.floor(q / w);
      const state = v !== 0 ? "magnet" : f & F_SET ? "neutral" : "empty";
      pieces.push(
        <rect key={`d${i}`} class={`mg-domino ${state}`} x={X(x) + 5} y={Y(y) + 5}
          width={(qx - x + 1) * C - 10} height={(qy - y + 1) * C - 10} rx={20} />,
      );
    }
    const cx = X(x) + C / 2, cy = Y(y) + C / 2;
    const err = f & F_ERROR ? " err" : "";
    if (v === POSITIVE || v === NEGATIVE) {
      halves.push(
        <g key={i} class={`mg-half ${v === POSITIVE ? "pos" : "neg"}${err}`}>
          <rect x={X(x) + 13} y={Y(y) + 13} width={C - 26} height={C - 26} rx={14} />
          <Sym x={cx} y={cy} which={v === POSITIVE ? "+" : "-"} r={C * 0.2} cls="mg-sym" />
        </g>,
      );
    } else if (f & F_SET) {
      halves.push(<Sym key={i} x={cx} y={cy} which="x" r={C * 0.16} cls="mg-neutral" />);
    } else if (f & F_NOTNEUTRAL) {
      halves.push(
        <text key={i} class="mg-q" x={cx} y={cy} dy="0.36em">?</text>,
      );
    }
  }

  const clues: JSX.Element[] = [];
  const clue = (key: string, x: number, y: number, n: number, look: number, sign: "+" | "-") => {
    if (n < 0) return;
    clues.push(
      <g key={key} class={`mg-clue ${sign === "+" ? "pos" : "neg"}${look === 1 ? " err" : look === 2 ? " done" : ""}`}>
        <rect x={X(x) + 10} y={Y(y) + 10} width={C - 20} height={C - 20} rx={C / 2} />
        <text x={X(x) + C / 2} y={Y(y) + C / 2} dy="0.36em">{n}</text>
      </g>,
    );
  };
  for (let x = 0; x < w; x++) {
    clue(`t${x}`, x, -1, s.colPlus[x], s.colPlusLook[x], "+");
    clue(`b${x}`, x, h, s.colMinus[x], s.colMinusLook[x], "-");
  }
  for (let y = 0; y < h; y++) {
    clue(`l${y}`, -1, y, s.rowPlus[y], s.rowPlusLook[y], "+");
    clue(`r${y}`, w, y, s.rowMinus[y], s.rowMinusLook[y], "-");
  }

  return (
    <BoardFrame
      width={(w + 2) * C + PAD * 2}
      height={(h + 2) * C + PAD * 2}
      label={`Magnets, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`magnets${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="mg-tray" x={X(0) - 4} y={Y(0) - 4} width={w * C + 8} height={h * C + 8} rx={24} />
      <Sym x={X(-1) + C / 2} y={Y(-1) + C / 2} which="+" r={C * 0.2} cls="mg-corner pos" />
      <Sym x={X(w) + C / 2} y={Y(h) + C / 2} which="-" r={C * 0.2} cls="mg-corner neg" />
      <g>{pieces}</g>
      <g>{halves}</g>
      <g>{clues}</g>
      {cur.visible && <CursorRing x={X(cur.x)} y={Y(cur.y)} w={C} h={C} r={18} />}
    </BoardFrame>
  );
}
