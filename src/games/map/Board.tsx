import "./board.css";
import type { JSX } from "preact";
import { useMemo, useRef, useState } from "preact/hooks";
import { BoardFrame, CursorRing, usePress } from "../shared/board";
import type { BoardProps } from "../types";
import {
  BOTTOM, C, LEFT, PAD, RIGHT, TOP, cursorRegion, dropMove, pickUp, regionAt, type MapState, type Paint,
} from "./input";

const NAMES = ["Red", "Yellow", "Green", "Blue"];

interface Drag extends Paint {
  x: number;
  y: number;
  keyboard: boolean;
  /** Keyboard drags: the cursor has moved since the pick (upstream's cur_moved). */
  moved: boolean;
}

/** Fill shapes and border lines for the map, rebuilt only when the map changes. */
function geometry(s: MapState) {
  const { w, h, map } = s;
  const wh = w * h;
  const X = (x: number) => PAD + x * C, Y = (y: number) => PAD + y * C;
  const pieces: { region: number; d: string }[] = [];
  const borders: string[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const t = map[TOP * wh + i], b = map[BOTTOM * wh + i], l = map[LEFT * wh + i], r = map[RIGHT * wh + i];
      const x0 = X(x), y0 = Y(y), x1 = X(x + 1), y1 = Y(y + 1), cx = x0 + C / 2, cy = y0 + C / 2;
      if (t === b && b === l && l === r) {
        pieces.push({ region: t, d: `M${x0} ${y0}H${x1}V${y1}H${x0}Z` });
      } else {
        pieces.push({ region: t, d: `M${x0} ${y0}L${x1} ${y0}L${cx} ${cy}Z` });
        pieces.push({ region: r, d: `M${x1} ${y0}L${x1} ${y1}L${cx} ${cy}Z` });
        pieces.push({ region: b, d: `M${x1} ${y1}L${x0} ${y1}L${cx} ${cy}Z` });
        pieces.push({ region: l, d: `M${x0} ${y1}L${x0} ${y0}L${cx} ${cy}Z` });
        if (t !== l) borders.push(`M${cx} ${cy}L${x0} ${y0}`);
        if (t !== r) borders.push(`M${cx} ${cy}L${x1} ${y0}`);
        if (b !== l) borders.push(`M${cx} ${cy}L${x0} ${y1}`);
        if (b !== r) borders.push(`M${cx} ${cy}L${x1} ${y1}`);
      }
      if (x + 1 < w && r !== map[LEFT * wh + i + 1]) borders.push(`M${x1} ${y0}V${y1}`);
      if (y + 1 < h && b !== map[TOP * wh + i + w]) borders.push(`M${x0} ${y1}H${x1}`);
    }
  }
  // One path per region: pieces drawn as one shape leave no seams between them.
  const shapes = new Map<number, string>();
  for (const pc of pieces) shapes.set(pc.region, (shapes.get(pc.region) ?? "") + pc.d);
  return { shapes: [...shapes], borders: borders.join("") };
}

export default function MapBoard(p: BoardProps<MapState>) {
  const s = p.state;
  const { w, h } = s;
  const svg = useRef<SVGSVGElement>(null);
  const geo = useMemo(() => geometry(s), [s.map]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [brush, setBrush] = useState<number | null>(null);
  const [pencilMode, setPencilMode] = useState(false);
  const [numbers, setNumbers] = useState(false);
  const [cur, setCur] = useState({ x: 0, y: 0, last: null as string | null });
  const [curOn, setCurOn] = useState(false);
  const send = (m: string | null) => m && p.move(m);

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked) return;
      setCurOn(false);
      if (brush === null) return;
      send(dropMove(s, regionAt(s, e.x, e.y), { colour: brush, pencil: 0 }, pencilMode || e.secondary || e.shift));
    },
    (e) => {
      if (p.locked) return setDrag(null);
      if (e.phase === "start") {
        setCurOn(false);
        setDrag({ ...pickUp(s, regionAt(s, e.x0, e.y0)), x: e.x0, y: e.y0, keyboard: false, moved: true });
      } else if (e.phase === "move") {
        setDrag((d) => (d && !d.keyboard ? { ...d, x: e.x, y: e.y } : d));
      } else if (e.phase === "end") {
        if (!drag || drag.keyboard) return;
        setDrag(null);
        send(dropMove(s, regionAt(s, e.x, e.y), drag, pencilMode || e.secondary));
      } else setDrag(null);
    },
  );

  const cursorPoint = (x: number, y: number, last: string | null) => ({
    x: PAD + x * C + C / 2 + (last === "ArrowRight" ? 12 : last === "ArrowLeft" ? -12 : 0),
    y: PAD + y * C + C / 2 + (last === "ArrowDown" ? 12 : last === "ArrowUp" ? -12 : 0),
  });

  function onKeyDown(e: KeyboardEvent) {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (dir) {
      e.preventDefault();
      setCurOn(true);
      const n = { x: Math.max(0, Math.min(w - 1, cur.x + dir[0])), y: Math.max(0, Math.min(h - 1, cur.y + dir[1])), last: e.key };
      setCur(n);
      if (drag?.keyboard) setDrag({ ...drag, ...cursorPoint(n.x, n.y, n.last), moved: true });
      return;
    }
    const k = e.key.toLowerCase();
    if (k === "l") {
      e.preventDefault();
      setNumbers((v) => !v);
      return;
    }
    if (e.key === "Escape" && drag) {
      e.preventDefault();
      setDrag(null);
      return;
    }
    if (p.locked) return;
    if (k !== "enter" && k !== " ") return;
    e.preventDefault();
    if (!curOn) return setCurOn(true);
    const r = cursorRegion(s, cur.x, cur.y, cur.last);
    if (!drag) {
      setDrag({ ...pickUp(s, r), ...cursorPoint(cur.x, cur.y, cur.last), keyboard: true, moved: false });
      return;
    }
    setDrag(null);
    // Selecting the same place twice clears it (upstream's double-select).
    const paint = drag.moved ? drag : { colour: -1, pencil: drag.pencil };
    send(dropMove(s, r, paint, k === " " || pencilMode));
  }

  const fillClass = (r: number) => (s.colour[r] >= 0 ? `mc${s.colour[r]}` : "blank");
  const lx = (r: number) => PAD + (s.labelX[r] * C) / 2, ly = (r: number) => PAD + (s.labelY[r] * C) / 2;

  const marks: JSX.Element[] = [];
  for (let r = 0; r < s.n; r++) {
    if (s.fixed[r]) {
      marks.push(<circle key={`f${r}`} class="mp-pin" cx={lx(r)} cy={ly(r)} r={C * 0.12} />);
    } else if (s.colour[r] < 0 && s.pencil[r]) {
      const dots = [0, 1, 2, 3].filter((c) => s.pencil[r] & (1 << c));
      dots.forEach((c, k) => {
        const off = (k - (dots.length - 1) / 2) * C * 0.3;
        marks.push(<circle key={`p${r}:${c}`} class={`mp-pencil mc${c}`} cx={lx(r) + off} cy={ly(r)} r={C * 0.12} />);
      });
    }
    if (numbers) {
      marks.push(
        <text key={`n${r}`} class="mp-num" x={lx(r)} y={ly(r) + (s.fixed[r] || s.pencil[r] ? C * 0.36 : 0)} dy="0.36em">
          {r}
        </text>,
      );
    }
  }

  let blob = null;
  if (drag) {
    const dots = [0, 1, 2, 3].filter((c) => drag.pencil & (1 << c));
    blob = (
      <g class="mp-blob">
        <circle class={drag.colour >= 0 ? `mc${drag.colour}` : "blank"} cx={drag.x} cy={drag.y} r={drag.keyboard ? C * 0.25 : C * 0.5} />
        {dots.map((c, k) => (
          <circle key={c} class={`mp-pencil mc${c}`} cx={drag.x + (k - (dots.length - 1) / 2) * C * 0.22} cy={drag.y} r={C * 0.09} />
        ))}
      </g>
    );
  }

  const W = w * C + PAD * 2, H = h * C + PAD * 2;
  return (
    <div class="board-with-pad">
      <BoardFrame
        width={W}
        height={H}
        label={`Map, ${w} by ${h}, ${s.n} regions`}
        svgRef={svg}
        handlers={handlers}
        onKeyDown={onKeyDown}
        class={`map${p.status > 0 ? " solved" : ""}`}
      >
        <g class="mp-fill">
          {geo.shapes.map(([region, d]) => (
            <path key={region} class={fillClass(region)} d={d} />
          ))}
        </g>
        <path class="mp-borders" d={geo.borders} />
        <rect class="mp-frame" x={PAD} y={PAD} width={w * C} height={h * C} />
        <g class="mp-marks">{marks}</g>
        <g class="mp-errors">
          {s.errors.map(([x, y], i) => {
            const ex = PAD + (x * C) / 2, ey = PAD + (y * C) / 2;
            return (
              <g key={i}>
                <circle cx={ex} cy={ey} r={C * 0.2} />
                <path d={`M${ex} ${ey - 9}V${ey + 1}M${ex} ${ey + 10}v0.5`} />
              </g>
            );
          })}
        </g>
        {curOn && (
          <>
            <CursorRing x={PAD + cur.x * C} y={PAD + cur.y * C} w={C} h={C} r={12} />
            {!drag && <circle class="mp-cursor-dot" cx={cursorPoint(cur.x, cur.y, cur.last).x} cy={cursorPoint(cur.x, cur.y, cur.last).y} r={8} />}
          </>
        )}
        {blob}
      </BoardFrame>
      <div class="pad mp-palette" role="group" aria-label="Paint">
        {NAMES.map((name, c) => (
          <button
            key={c}
            class={`pad-key mp-swatch${brush === c ? " on" : ""}`}
            aria-label={name}
            aria-pressed={brush === c}
            onClick={() => setBrush(brush === c ? null : c)}
          >
            <span class={`mc${c}`} />
          </button>
        ))}
        <button class={`pad-key${brush === -1 ? " on" : ""}`} aria-label="Eraser" aria-pressed={brush === -1} onClick={() => setBrush(brush === -1 ? null : -1)}>
          ⌫
        </button>
        <button class={`pad-key${pencilMode ? " on" : ""}`} aria-label="Pencil marks" aria-pressed={pencilMode} onClick={() => setPencilMode(!pencilMode)}>
          ✎
        </button>
        <button class={`pad-key${numbers ? " on" : ""}`} aria-label="Region numbers" aria-pressed={numbers} onClick={() => setNumbers(!numbers)}>
          #
        </button>
      </div>
    </div>
  );
}
