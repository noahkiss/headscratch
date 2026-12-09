import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface Laser {
  x: number;
  y: number;
  kind: number;
  n: number;
  exit: number;
  wrong: boolean;
  omitted: boolean;
}

interface BlackBoxState {
  w: number;
  h: number;
  minBalls: number;
  maxBalls: number;
  guesses: number;
  canReveal: boolean;
  reveal: boolean;
  justWrong: boolean;
  nRight: number;
  nWrong: number;
  nMissed: number;
  arena: number[];
  lasers: Laser[];
}

const C = 100;
const PAD = 10;
const CORRECT = 1, GUESS = 2, LOCK = 4;
const UNFIRED = 0, PAIR = 1, HIT = 2, REFLECT = 3;
const PAIR_COLOURS = 6;

export default function BlackBoxBoard(p: BoardProps<BlackBoxState>) {
  const s = p.state;
  const { w, h } = s;
  const gw = w + 2, gh = h + 2;
  const svg = useRef<SVGSVGElement>(null);
  const [cur, setCur] = useState({ x: 1, y: 0, visible: false });
  const [flash, setFlash] = useState<{ i: number; st: unknown } | null>(null);

  const rangeAt = new Map<string, number>();
  s.lasers.forEach((l, i) => rangeAt.set(`${l.x},${l.y}`, i));

  // The lit laser pair: the one tapped, else the one just fired.
  let lit = flash && flash.st === s ? flash.i : -1;
  const fired = p.lastChange?.match(/^F(\d+)$/);
  if (lit < 0 && fired) lit = +fired[1];
  const litEnds = new Set<number>();
  if (lit >= 0 && s.lasers[lit]?.kind !== UNFIRED) {
    litEnds.add(lit);
    if (s.lasers[lit].exit >= 0) litEnds.add(s.lasers[lit].exit);
  }

  function act(gx: number, gy: number, secondary: boolean) {
    if (gx === 0 && gy === 0) {
      if (!secondary && s.canReveal) p.move("R");
      return;
    }
    if (gx >= 1 && gx <= w && gy >= 1 && gy <= h) {
      const v = s.arena[(gy - 1) * w + gx - 1];
      if (secondary) p.move(`LB${gx},${gy}`);
      else if (!(v & LOCK)) p.move(`T${gx},${gy}`);
      return;
    }
    const r = rangeAt.get(`${gx},${gy}`);
    if (r === undefined) return;
    if (secondary) {
      p.move(gy === 0 || gy === h + 1 ? `LC${gx}` : `LR${gy}`);
    } else if (s.lasers[r].kind !== UNFIRED) {
      setFlash({ i: r, st: s });
    } else if (!s.reveal) {
      p.move(`F${r}`);
    }
  }

  const handlers = usePress(svg, (e) => {
    if (p.locked) return;
    const gx = Math.floor((e.x - PAD) / C), gy = Math.floor((e.y - PAD) / C);
    if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return;
    setCur({ x: gx, y: gy, visible: false });
    act(gx, gy, e.secondary || e.shift);
  });

  const isCorner = (x: number, y: number) => (x === 0 || x === gw - 1) && (y === 0 || y === gh - 1);

  function onKeyDown(e: KeyboardEvent) {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];
    if (d) {
      e.preventDefault();
      if (!cur.visible) return setCur({ ...cur, visible: true });
      const x = Math.max(0, Math.min(gw - 1, cur.x + d[0])), y = Math.max(0, Math.min(gh - 1, cur.y + d[1]));
      // Upstream keeps the cursor off the corners, except the check button when it is live.
      if (isCorner(x, y) && !(x === 0 && y === 0 && s.canReveal)) return;
      setCur({ x, y, visible: true });
      return;
    }
    if (p.locked) return;
    const k = e.key.toLowerCase();
    if (k === "enter" || k === " ") {
      e.preventDefault();
      if (!cur.visible) return setCur({ ...cur, visible: true });
      act(cur.x, cur.y, false);
    } else if (k === "l") {
      e.preventDefault();
      if (!cur.visible) return setCur({ ...cur, visible: true });
      act(cur.x, cur.y, true);
    }
  }

  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = s.arena[y * w + x];
      const ox = PAD + (x + 1) * C, oy = PAD + (y + 1) * C;
      const cx = ox + C / 2, cy = oy + C / 2;
      let ball = null;
      if (s.reveal) {
        if (v & GUESS && v & CORRECT) ball = <Ball x={cx} y={cy} cls="right" />;
        else if (v & GUESS) ball = <><Ball x={cx} y={cy} cls="wrong" /><path class="bb-cross" d={`M${cx - 28} ${cy - 28}l56 56m0 -56l-56 56`} /></>;
        else if (v & CORRECT) ball = <Ball x={cx} y={cy} cls="missed" />;
      } else if (v & GUESS) {
        ball = <Ball x={cx} y={cy} cls="guess" />;
      }
      cells.push(
        <g key={`a${x},${y}`} class={`bb-cell${v & LOCK && !s.reveal ? " locked" : ""}`}>
          <rect class="bb-slot" x={ox + 6} y={oy + 6} width={C - 12} height={C - 12} rx={14} />
          {!ball && !s.reveal && <circle class="bb-dot" cx={cx} cy={cy} r={5} />}
          {ball}
        </g>,
      );
    }
  }

  const ports = s.lasers.map((l, i) => {
    const ox = PAD + l.x * C, oy = PAD + l.y * C;
    const cx = ox + C / 2, cy = oy + C / 2;
    // Unfired ports point into the box.
    const dir = l.y === 0 ? [0, 1] : l.y === h + 1 ? [0, -1] : l.x === 0 ? [1, 0] : [-1, 0];
    const label = l.kind === PAIR ? String(l.n) : l.kind === HIT ? "H" : l.kind === REFLECT ? "R" : "";
    const tone = l.kind === PAIR ? `pair p${(l.n - 1) % PAIR_COLOURS}` : l.kind === HIT ? "hit" : l.kind === REFLECT ? "reflect" : "unfired";
    return (
      <g key={`l${i}`} class={`bb-port ${tone}${litEnds.has(i) ? " lit" : ""}${l.wrong ? " wrong" : ""}${l.omitted ? " omitted" : ""}`}>
        <rect class="tile-bg" x={ox + 8} y={oy + 8} width={C - 16} height={C - 16} rx={22} />
        {l.kind === UNFIRED ? (
          <path
            class="bb-arrow"
            d={`M${cx - dir[0] * 12 - dir[1] * 14} ${cy - dir[1] * 12 - dir[0] * 14}L${cx + dir[0] * 12} ${cy + dir[1] * 12}L${cx - dir[0] * 12 + dir[1] * 14} ${cy - dir[1] * 12 + dir[0] * 14}`}
          />
        ) : (
          <>
            <circle class="bb-badge" cx={cx} cy={cy} r={30} />
            <text x={cx} y={cy} dy="0.36em" font-size={label.length > 1 ? 34 : 42}>{label}</text>
          </>
        )}
        {l.wrong && <circle class="bb-wrong-ring" cx={cx} cy={cy} r={38} />}
      </g>
    );
  });

  // The corner: the check button when it is live, else a ball count or the result.
  const bx = PAD + C / 2, by = PAD + C / 2;
  const want = s.minBalls === s.maxBalls ? `${s.minBalls}` : `${s.minBalls}–${s.maxBalls}`;
  let corner;
  if (s.reveal) {
    const good = p.status > 0;
    corner = (
      <g class={`bb-corner result ${good ? "good" : "bad"}`}>
        <circle cx={bx} cy={by} r={36} />
        <path d={good ? `M${bx - 16} ${by + 2}l11 12l22 -26` : `M${bx - 14} ${by - 14}l28 28m0 -28l-28 28`} />
      </g>
    );
  } else if (s.canReveal) {
    corner = (
      <g class="bb-corner check">
        <circle class="bb-check-halo" cx={bx} cy={by} r={42} />
        <circle cx={bx} cy={by} r={36} />
        <path d={`M${bx - 16} ${by + 2}l11 12l22 -26`} />
      </g>
    );
  } else {
    corner = (
      <g class="bb-corner count">
        <text x={bx} y={by - 8} dy="0.36em" font-size={34}>{s.guesses}</text>
        <text class="of" x={bx} y={by + 22} dy="0.36em" font-size={20}>of {want}</text>
      </g>
    );
  }

  const status = s.reveal
    ? p.status > 0 ? "all balls found" : `${s.nWrong} wrong, ${s.nMissed} missed`
    : s.justWrong ? "wrong, guess again" : `${s.guesses} of ${want} balls marked`;

  return (
    <BoardFrame
      width={gw * C + PAD * 2}
      height={gh * C + PAD * 2}
      label={`Black Box, ${w} by ${h}: ${status}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`blackbox${s.reveal ? " revealed" : ""}${s.justWrong ? " just-wrong" : ""}${p.status > 0 ? " solved" : ""}${p.reduceMotion ? " still" : ""}`}
    >
      <rect class="bb-box" x={PAD + C - 4} y={PAD + C - 4} width={w * C + 8} height={h * C + 8} rx={20} />
      {cells}
      {ports}
      {corner}
      {cur.visible && <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={22} />}
    </BoardFrame>
  );
}

function Ball({ x, y, cls }: { x: number; y: number; cls: string }) {
  return (
    <g class={`bb-ball ${cls}`}>
      <circle cx={x} cy={y} r={30} />
      <circle class="shine" cx={x - 10} cy={y - 10} r={8} />
    </g>
  );
}
