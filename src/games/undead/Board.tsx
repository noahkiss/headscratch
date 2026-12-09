import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, useCursor, usePress } from "../shared/board";
import { Pad } from "../shared/pad";
import type { BoardProps } from "../types";

interface Side {
  v: number[];
  err: boolean[];
  done: boolean[];
}

interface UndeadState {
  w: number;
  h: number;
  solved: boolean;
  kind: number[];
  slot: number[];
  monster: number[];
  pencil: number[];
  fixed: number[];
  errors: number[];
  top: Side;
  bottom: Side;
  left: Side;
  right: Side;
  totals: number[];
  placed: number[];
  countErr: boolean[];
}

const C = 100; // cell size
const PAD = 10;
const TOP = 104; // height of the totals row
const GHOST = 1, VAMPIRE = 2, ZOMBIE = 4;
const TYPES = [GHOST, VAMPIRE, ZOMBIE];
const LETTER: Record<number, string> = { [GHOST]: "G", [VAMPIRE]: "V", [ZOMBIE]: "Z" };
const NAMES = ["Ghost", "Vampire", "Zombie"];
const MARK_ALL = "Mark all";

export default function UndeadBoard(p: BoardProps<UndeadState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const cur = useCursor(w, h);
  const [sel, setSel] = useState<number | null>(null);
  // The pencil: the pad's sticky toggle, or one right-click / long-press.
  const [pencilMode, setPencilMode] = useState(false);
  const [onePencil, setOnePencil] = useState(false);
  const pencil = pencilMode || onePencil;

  const width = (w + 2) * C + PAD * 2, height = TOP + (h + 2) * C + PAD * 2;
  const gx = (x: number) => PAD + (x + 1) * C; // inner column x
  const gy = (y: number) => PAD + TOP + (y + 1) * C;
  const countX = (k: number) => width / 2 + (k - 1) * 200;

  const open = (i: number) => s.slot[i] >= 0 && !s.fixed[i];

  /** Apply a monster (or 0 to clear) to cell i, as a placement or pencil mark. */
  function place(i: number, m: number, asPencil: boolean) {
    if (!open(i)) return;
    const slot = s.slot[i];
    if (m === 0) {
      if (s.monster[i] || s.pencil[i]) p.move(`E${slot}`);
    } else if (asPencil) {
      if (!s.monster[i]) p.move(`${LETTER[m].toLowerCase()}${slot}`);
    } else if (s.monster[i] === m) {
      p.move(`E${slot}`); // tapping the same monster again removes it
    } else {
      p.move(`${LETTER[m]}${slot}`);
    }
  }

  const target = () => (cur.visible ? cur.y * w + cur.x : sel);

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    // The totals row: with a square selected, place that monster.
    if (e.y < PAD + TOP) {
      const k = [0, 1, 2].find((k) => Math.abs(e.x - countX(k)) < 90 && !e.secondary);
      const t = target();
      if (k !== undefined && t != null) place(t, TYPES[k], pencil);
      return;
    }
    const x = Math.floor((e.x - PAD) / C) - 1, y = Math.floor((e.y - PAD - TOP) / C) - 1;
    const inner = x >= 0 && y >= 0 && x < w && y < h;
    // An edge clue: tick it off.
    const edge = (x === -1 || x === w) !== (y === -1 || y === h);
    if (!inner) {
      if (edge && !e.secondary && (x >= -1 && x <= w && y >= -1 && y <= h)) p.move(`D${x + 1},${y + 1}`);
      else setSel(null);
      return;
    }
    const i = y * w + x;
    cur.hide();
    cur.set(x, y);
    if (!open(i)) return setSel(null);
    if (e.secondary) {
      if (s.monster[i]) return;
      setOnePencil(!(sel === i && onePencil));
      setSel(sel === i && onePencil ? null : i);
      return;
    }
    setOnePencil(false);
    setSel(sel === i && !onePencil ? null : i);
  });

  function onKeyDown(e: KeyboardEvent) {
    if (cur.arrow(e)) {
      setSel(null);
      return e.preventDefault();
    }
    if (p.locked) return;
    const k = e.key.toLowerCase();
    if (k === "m") {
      e.preventDefault();
      return void p.move("M");
    }
    if (k === "enter" || k === " ") {
      e.preventDefault();
      cur.show();
      setOnePencil(false);
      return setPencilMode(!pencil);
    }
    const t = target();
    const m = ({ g: GHOST, "1": GHOST, v: VAMPIRE, "2": VAMPIRE, z: ZOMBIE, "3": ZOMBIE } as Record<string, number>)[k];
    const clear = k === "e" || k === "0" || k === "backspace" || k === "delete";
    if (t == null || (m === undefined && !clear)) return;
    e.preventDefault();
    if (sel == null) cur.show();
    place(t, clear ? 0 : m, pencil);
  }

  function onPad(label: string) {
    if (p.locked) return;
    if (label === MARK_ALL) return void p.move("M");
    const t = target();
    if (t == null) return;
    place(t, label === "" ? 0 : TYPES[NAMES.indexOf(label)], pencil);
  }

  // Edge clues.
  const clues = [];
  const side = (sd: Side, key: string, at: (k: number) => [number, number]) =>
    sd.v.map((v, k) => {
      const [x, y] = at(k);
      const cx = PAD + (x + 1) * C + C / 2, cy = PAD + TOP + (y + 1) * C + C / 2;
      return (
        <g key={`${key}${k}`} class={`ud-clue${sd.err[k] ? " err" : ""}${sd.done[k] ? " done" : ""}`}>
          <circle cx={cx} cy={cy} r={32} />
          <text x={cx} y={cy}>{v}</text>
        </g>
      );
    });
  clues.push(side(s.top, "t", (k) => [k, -1]));
  clues.push(side(s.bottom, "b", (k) => [k, h]));
  clues.push(side(s.left, "l", (k) => [-1, k]));
  clues.push(side(s.right, "r", (k) => [w, k]));

  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const ox = gx(x), oy = gy(y);
      const kind = s.kind[i];
      const cls = `ud-cell${kind ? " mirror" : ""}${s.fixed[i] ? " fixed" : ""}${s.errors[i] ? " err" : ""}${sel === i ? (pencil ? " sel pencil" : " sel") : ""}`;
      cells.push(
        <g key={i} class={cls}>
          <rect class="tile-bg" x={ox + 4} y={oy + 4} width={C - 8} height={C - 8} rx={14} />
          {kind === 1 && <Mirror x={ox} y={oy} flip={false} />}
          {kind === 2 && <Mirror x={ox} y={oy} flip={true} />}
          {s.monster[i] ? <Monster m={s.monster[i]} x={ox + C / 2} y={oy + C / 2} r={34} /> : null}
          {!s.monster[i] && s.pencil[i]
            ? TYPES.filter((m) => s.pencil[i] & m).map((m) => (
                <Monster key={m} m={m} x={ox + 24 + TYPES.indexOf(m) * 26} y={oy + 26} r={12} mini />
              ))
            : null}
        </g>,
      );
    }
  }

  const counts = TYPES.map((m, k) => {
    const cx = countX(k), cy = PAD + TOP / 2 - 4;
    const over = s.placed[k] > s.totals[k];
    const cls = `ud-count${s.countErr[k] || over ? " err" : s.placed[k] === s.totals[k] ? " full" : ""}`;
    return (
      <g key={m} class={cls}>
        <rect class="ud-count-bg" x={cx - 84} y={cy - 38} width={168} height={76} rx={38} />
        <Monster m={m} x={cx - 40} y={cy} r={28} />
        <text x={cx + 12} y={cy}>
          <tspan class="ud-placed">{s.placed[k]}</tspan>
          <tspan class="ud-of">/{s.totals[k]}</tspan>
        </text>
      </g>
    );
  });

  const ringAt = cur.visible ? { x: cur.x, y: cur.y } : null;

  return (
    <div class="board-with-pad undead-wrap">
      <BoardFrame
        width={width}
        height={height}
        label={`Undead, ${w} by ${h}: ${s.totals[0]} ghosts, ${s.totals[1]} vampires, ${s.totals[2]} zombies`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`undead${p.status > 0 ? " solved" : ""}${p.reduceMotion ? "" : " anim"}`}
      >
        {counts}
        <rect class="ud-tray" x={PAD + C - 8} y={PAD + TOP + C - 8} width={w * C + 16} height={h * C + 16} rx={22} />
        {clues}
        {cells}
        {ringAt && <CursorRing x={gx(ringAt.x)} y={gy(ringAt.y)} w={C} h={C} r={16} />}
      </BoardFrame>
      <Pad
        labels={[...NAMES, MARK_ALL]}
        onKey={onPad}
        pencil={pencil}
        onPencil={() => {
          setOnePencil(false);
          setPencilMode(!pencil);
        }}
        disabled={p.locked}
      />
    </div>
  );
}

function Mirror({ x, y, flip }: { x: number; y: number; flip: boolean }) {
  // A backslash mirror, or "/" when flipped; the shine sits just off the glass.
  const a = 20, b = 100 - 20;
  const [x1, y1, x2, y2] = flip ? [a, b, b, a] : [a, a, b, b];
  const ox = 4, oy = flip ? 4 : -4;
  return (
    <g class="ud-mirror" transform={`translate(${x} ${y})`}>
      <line class="glass" x1={x1} y1={y1} x2={x2} y2={y2} />
      <line class="shine" x1={x1 + ox + 6} y1={y1 + oy + (flip ? -6 : 6)} x2={x2 + ox - 6} y2={y2 + oy - (flip ? -6 : 6)} />
    </g>
  );
}

/** Monster pictures, drawn in a box of radius r around (x, y). */
export function Monster({ m, x, y, r, mini }: { m: number; x: number; y: number; r: number; mini?: boolean }) {
  const k = r / 34;
  const t = `translate(${x} ${y}) scale(${k})`;
  if (m === GHOST)
    return (
      <g class={`ud-monster ghost${mini ? " mini" : ""}`} transform={t}>
        <path class="body" d="M-26 30 V-4 A26 26 0 0 1 26 -4 V30 L17 22 L8 30 L0 22 L-8 30 L-17 22 Z" />
        <ellipse class="eye" cx={-9} cy={-4} rx={5} ry={7} />
        <ellipse class="eye" cx={9} cy={-4} rx={5} ry={7} />
        {!mini && <ellipse class="eye" cx={0} cy={11} rx={4} ry={5} />}
      </g>
    );
  if (m === VAMPIRE)
    return (
      <g class={`ud-monster vampire${mini ? " mini" : ""}`} transform={t}>
        <path class="cape" d="M-32 32 L-20 6 L0 20 L20 6 L32 32 Z" />
        <ellipse class="face" cx={0} cy={-2} rx={21} ry={25} />
        <path class="hair" d="M-22 -6 C-24 -26 -8 -30 0 -28 C8 -30 24 -26 22 -6 C16 -16 8 -18 0 -8 C-8 -18 -16 -16 -22 -6 Z" />
        <ellipse class="eye" cx={-8} cy={-2} rx={3.5} ry={4} />
        <ellipse class="eye" cx={8} cy={-2} rx={3.5} ry={4} />
        <path class="mouth" d="M-9 10 Q0 15 9 10" />
        <path class="fang" d="M-6 11 L-4 18 L-2 12 Z M6 11 L4 18 L2 12 Z" />
      </g>
    );
  return (
    <g class={`ud-monster zombie${mini ? " mini" : ""}`} transform={t}>
      <path class="face" d="M-22 -24 Q0 -32 22 -22 L24 18 Q12 30 -2 28 Q-20 28 -24 16 Z" />
      <path class="scar" d="M-14 -22 L-4 -12 M-12 -14 L-8 -18 M-9 -11 L-5 -15" />
      <circle class="eye" cx={-9} cy={-2} r={5} />
      <path class="eye-x" d="M5 -7 L15 3 M15 -7 L5 3" />
      <path class="mouth" d="M-12 14 H12 M-7 10 V18 M0 10 V18 M7 10 V18" />
    </g>
  );
}
