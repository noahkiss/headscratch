import "./board.css";
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { BoardFrame, CursorRing, useChangeKey, useCursor, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface UnrulyState {
  w: number;
  h: number;
  unique: boolean;
  completed: boolean;
  /** Upstream's tile bits; see wasm/games/unruly-state.c. */
  tiles: number[];
}

const C = 100;
const PAD = 10;
const HOR_RIGHT = 0x1, HOR_LEFT = 0x2, VER_DOWN = 0x4, VER_UP = 0x8;
const COUNT = 0x10, ROW_MATCH = 0x20, COL_MATCH = 0x40;
const ONE = 0x80, ZERO = 0x100, GIVEN = 0x1000;

export default function UnrulyBoard(p: BoardProps<UnrulyState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const key = useChangeKey(p.lastChange, p.state);

  /** Send upstream's "P<c>,x,y" unless the square is given or already holds c. */
  function place(x: number, y: number, c: "0" | "1" | "-") {
    const t = s.tiles[y * w + x];
    if (t & GIVEN) return;
    const now = t & ONE ? "1" : t & ZERO ? "0" : "-";
    if (now !== c) p.move(`P${c},${x},${y}`);
  }

  /** Upstream's click: left goes empty → 1 → 0 → empty, right empty → 0 → 1 → empty. */
  function click(x: number, y: number, right: boolean) {
    const t = s.tiles[y * w + x];
    if (right) place(x, y, t & ONE ? "-" : t & ZERO ? "1" : "0");
    else place(x, y, t & ZERO ? "-" : t & ONE ? "0" : "1");
  }

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const x = Math.floor((e.x - PAD) / C), y = Math.floor((e.y - PAD) / C);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    cur.hide();
    cur.set(x, y);
    click(x, y, e.secondary || e.shift);
  });

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) return e.preventDefault();
    if (p.locked) return;
    const k = e.key;
    if (!["Enter", " ", "0", "1", "2", "Backspace", "Delete"].includes(k)) return;
    e.preventDefault();
    if (!cur.visible) return cur.show();
    if (k === "Enter" || k === " ") click(cur.x, cur.y, k === " ");
    else place(cur.x, cur.y, k === "1" ? "1" : k === "0" || k === "2" ? "0" : "-");
  }

  const m = !p.reduceMotion && p.lastChange?.match(/^P.,(\d+),(\d+)$/);
  const changed = m ? +m[2] * w + +m[1] : -1;

  const cells = [];
  const errs: JSX.Element[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const t = s.tiles[i];
      const ox = PAD + x * C, oy = PAD + y * C;
      const cx = ox + C / 2, cy = oy + C / 2;
      const cls = t & ONE ? "one" : t & ZERO ? "zero" : "empty";
      const anim = i === changed;
      cells.push(
        <g key={i} class={`ur-cell ${cls}${t & GIVEN ? " given" : ""}`}>
          <rect
            key={anim ? key : "still"}
            class={`ur-bg${anim ? " pop" : ""}`}
            x={ox + 4} y={oy + 4} width={C - 8} height={C - 8} rx={14}
          />
          {t & GIVEN && t & (ONE | ZERO) ? <rect class="inset" x={ox + 22} y={oy + 22} width={C - 44} height={C - 44} rx={8} /> : null}
        </g>,
      );
      // Three in a row: a band through the centres of the run.
      if (t & (HOR_RIGHT | HOR_LEFT))
        errs.push(<line key={`h${i}`} class="run" x1={t & HOR_LEFT ? ox : cx} y1={cy} x2={t & HOR_RIGHT ? ox + C : cx} y2={cy} />);
      if (t & (VER_DOWN | VER_UP))
        errs.push(<line key={`v${i}`} class="run" x1={cx} y1={t & VER_UP ? oy : cy} x2={cx} y2={t & VER_DOWN ? oy + C : cy} />);
      if (t & ROW_MATCH) errs.push(<line key={`r${i}`} class="match" x1={ox} y1={cy} x2={ox + C} y2={cy} />);
      if (t & COL_MATCH) errs.push(<line key={`c${i}`} class="match" x1={cx} y1={oy} x2={cx} y2={oy + C} />);
      if (t & COUNT)
        errs.push(
          <g key={`n${i}`} class="count">
            <circle cx={ox + C - 22} cy={oy + 22} r={15} />
            <text x={ox + C - 22} y={oy + 22} dy="0.35em">!</text>
          </g>,
        );
    }
  }

  return (
    <BoardFrame
      width={w * C + PAD * 2}
      height={h * C + PAD * 2}
      label={`Unruly, ${w} by ${h}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`unruly${p.status > 0 ? " solved" : ""}`}
    >
      <rect class="ur-frame" x={PAD - 4} y={PAD - 4} width={w * C + 8} height={h * C + 8} rx={18} />
      {cells}
      {errs}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={16} />}
    </BoardFrame>
  );
}
