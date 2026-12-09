import "./board.css";
import { useRef, useState } from "preact/hooks";
import { BoardFrame, usePress } from "../shared/board";
import type { BoardProps } from "../types";

interface Row {
  pegs: number[];
  place: number;
  colour: number;
}

interface GuessState {
  nColours: number;
  nPegs: number;
  nGuesses: number;
  allowBlank: boolean;
  allowMultiple: boolean;
  nextGo: number;
  solved: number;
  rows: Row[];
  holds: boolean[];
  solution?: number[];
  hint?: number[];
}

/** The row being built. It belongs to the board, as upstream's game_ui does. */
interface Draft {
  st: GuessState;
  pegs: number[];
  holds: boolean[];
  sel: number;
}

const P = 100; // peg pitch
const PAD = 10;
const GUT = 50; // row numbers
const FB = 120; // feedback markers
const GAP = 30;
const PAL = 110; // the colour tray
const PEG_R = 34;
const SOL_GAP = 26;

/** Upstream's carry-over rule (game_changed_state): held pegs copy into the next row. */
function initDraft(s: GuessState): Draft {
  const last = s.nextGo > 0 ? s.rows[s.nextGo - 1] : null;
  const holds = s.holds.map((h) => !s.solved && h);
  const pegs = holds.map((h, i) => (h && last ? last.pegs[i] : 0));
  const sel = Math.max(0, pegs.indexOf(0));
  return { st: s, pegs, holds, sel };
}

/** Upstream's is_markable. */
function markable(s: GuessState, pegs: number[]) {
  const set = pegs.filter((c) => c > 0);
  if (set.length < (s.allowBlank ? 1 : s.nPegs)) return false;
  return s.allowMultiple || new Set(set).size === set.length;
}

export default function GuessBoard(p: BoardProps<GuessState>) {
  const s = p.state;
  const n = s.nPegs;
  const svg = useRef<SVGSVGElement>(null);
  const [d0, setD] = useState<Draft>(() => initDraft(s));
  const d = d0.st === s ? d0 : initDraft(s);
  const [labels, setLabels] = useState(false);
  const [kb, setKb] = useState({ on: false, colour: 0 });
  const [drag, setDrag] = useState<{ col: number; from: number; x: number; y: number } | null>(null);

  const update = (f: Partial<Draft>) => setD({ ...d, ...f, st: s });
  const canMark = !s.solved && markable(s, d.pegs);

  // Geometry.
  const left = PAD + GUT;
  const rowsTop = PAD + P + SOL_GAP;
  const rowsH = s.nGuesses * P;
  const palX = left + n * P + FB + GAP;
  const width = palX + PAL + PAD;
  const height = rowsTop + rowsH + PAD;
  const hasHint = !!s.hint && !s.solved;
  const palPitch = Math.min(P, (rowsH - (hasHint ? P + 20 : 0)) / s.nColours);
  const palTop = rowsTop + (rowsH - palPitch * s.nColours - (hasHint ? P + 20 : 0)) / 2;
  const hintY = palTop + palPitch * s.nColours + 20 + P / 2;
  const rowY = (r: number) => rowsTop + r * P;
  const pegX = (i: number) => left + i * P + P / 2;
  const fbX = left + n * P + FB / 2;

  function hit(x: number, y: number):
    | { kind: "slot"; row: number; i: number }
    | { kind: "check"; row: number }
    | { kind: "colour"; c: number }
    | { kind: "hint" }
    | null {
    if (x >= palX && x < palX + PAL) {
      const c = Math.floor((y - palTop) / palPitch);
      if (c >= 0 && c < s.nColours) return { kind: "colour", c: c + 1 };
      if (hasHint && Math.abs(y - hintY) < P / 2) return { kind: "hint" };
      return null;
    }
    const row = Math.floor((y - rowsTop) / P);
    if (row < 0 || row >= s.nGuesses) return null;
    if (x >= left && x < left + n * P) return { kind: "slot", row, i: Math.floor((x - left) / P) };
    if (x >= left + n * P && x < left + n * P + FB) return { kind: "check", row };
    return null;
  }

  function place(c: number, at = d.sel) {
    const pegs = d.pegs.slice();
    pegs[at] = c;
    // Move on to the next empty hole, else the next hole along.
    let sel = pegs.findIndex((v, i) => i > at && v === 0);
    if (sel < 0) sel = pegs.indexOf(0);
    if (sel < 0) sel = Math.min(at + 1, n - 1);
    update({ pegs, sel });
  }

  function submit() {
    if (!canMark) return;
    p.move("G" + d.pegs.map((c, i) => `${c}${d.holds[i] ? "_" : ""}`).join(","));
  }

  function toggleHold(i: number) {
    const holds = d.holds.slice();
    holds[i] = !holds[i];
    update({ holds, sel: i });
  }

  const handlers = usePress(
    svg,
    (e) => {
      if (p.locked || s.solved) return;
      const h = hit(e.x, e.y);
      if (!h) return;
      setKb({ ...kb, on: false });
      if (h.kind === "colour") place(h.c);
      else if (h.kind === "hint") update({ pegs: s.hint!.slice(), sel: n - 1 });
      else if (h.kind === "check") { if (h.row === s.nextGo) submit(); }
      else if (h.row === s.nextGo) {
        if (e.secondary || e.shift) toggleHold(h.i);
        else if (d.sel === h.i && d.pegs[h.i]) update({ pegs: d.pegs.map((v, i) => (i === h.i ? 0 : v)) });
        else update({ sel: h.i });
      } else if (h.row < s.nextGo && !e.secondary) {
        const c = s.rows[h.row].pegs[h.i];
        if (c) place(c);
      }
    },
    (e) => {
      if (p.locked || s.solved) return;
      if (e.phase === "start") {
        const h = hit(e.x0, e.y0);
        let col = 0, from = -1;
        if (h?.kind === "colour") col = h.c;
        else if (h?.kind === "slot" && h.row < s.nextGo) col = s.rows[h.row].pegs[h.i];
        else if (h?.kind === "slot" && h.row === s.nextGo) { col = d.pegs[h.i]; from = h.i; }
        setDrag(col ? { col, from, x: e.x, y: e.y } : null);
      } else if (e.phase === "move") {
        if (drag) setDrag({ ...drag, x: e.x, y: e.y });
      } else if (drag) {
        setDrag(null);
        if (e.phase === "cancel") return;
        const h = hit(e.x, e.y);
        if (h?.kind === "slot" && h.row === s.nextGo) {
          const pegs = d.pegs.slice();
          pegs[h.i] = drag.col;
          update({ pegs, sel: h.i });
        } else if (drag.from >= 0) {
          update({ pegs: d.pegs.map((v, i) => (i === drag.from ? 0 : v)) });
        }
      }
    },
  );

  function onKeyDown(e: KeyboardEvent) {
    const k = e.key;
    if (k.toLowerCase() === "l") { e.preventDefault(); setLabels(!labels); return; }
    if (p.locked || s.solved) return;
    const maxSel = canMark ? n : n - 1; // n is the tick
    const digit = /^[0-9]$/.test(k) ? (k === "0" ? 10 : +k) : 0;
    if (k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault();
      setKb({ ...kb, on: true });
      update({ sel: Math.max(0, Math.min(maxSel, d.sel + (k === "ArrowLeft" ? -1 : 1))) });
    } else if (k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      setKb({ on: true, colour: Math.max(0, Math.min(s.nColours - 1, kb.colour + (k === "ArrowUp" ? -1 : 1))) });
    } else if (k === "Enter") {
      e.preventDefault();
      setKb({ ...kb, on: true });
      if (d.sel >= n) submit();
      else place(kb.colour + 1);
    } else if (digit && digit <= s.nColours) {
      e.preventDefault();
      if (d.sel < n) place(digit);
    } else if (k === "Backspace" || k.toLowerCase() === "d") {
      e.preventDefault();
      if (d.sel < n) update({ pegs: d.pegs.map((v, i) => (i === d.sel ? 0 : v)) });
    } else if (k === " ") {
      e.preventDefault();
      if (d.sel < n) toggleHold(d.sel);
    } else if (k.toLowerCase() === "h" || k === "?") {
      e.preventDefault();
      if (s.hint) update({ pegs: s.hint.slice(), sel: n });
    }
  }

  const peg = (x: number, y: number, c: number, key: string, cls = "", r = PEG_R) =>
    c > 0 ? (
      <g key={key} class={`gs-peg c${c} ${cls}`}>
        <circle cx={x} cy={y} r={r} />
        <circle class="shine" cx={x - r * 0.33} cy={y - r * 0.33} r={r * 0.28} />
        {labels && <text x={x} y={y} dy="0.36em" font-size={r * 0.95}>{c % 10}</text>}
      </g>
    ) : (
      <circle key={key} class={`gs-hole ${cls}`} cx={x} cy={y} r={r * 0.42} />
    );

  const rows = [];
  for (let r = 0; r < s.nGuesses; r++) {
    const y = rowY(r);
    const cy = y + P / 2;
    const played = r < s.rows.length;
    const current = r === s.nextGo && !s.solved;
    const pegs = played ? s.rows[r].pegs : current ? d.pegs : null;
    rows.push(
      <g key={`r${r}`} class={`gs-row${current ? " current" : ""}${played ? " played" : ""}`}>
        {current && <rect class="tile-bg gs-band" x={left - 6} y={y + 4} width={n * P + FB + 6} height={P - 8} rx={P / 2 - 4} />}
        <text class="gs-num" x={PAD + GUT / 2} y={cy} dy="0.36em" font-size={26}>{r + 1}</text>
        {Array.from({ length: n }, (_, i) => {
          const x = pegX(i);
          const c = pegs ? pegs[i] : 0;
          return (
            <g key={i}>
              {peg(x, cy, c, `p${i}`, current && d.holds[i] ? "held" : "")}
              {current && d.holds[i] && <rect class="gs-hold" x={x - 18} y={cy + PEG_R + 4} width={36} height={7} rx={3.5} />}
              {current && d.sel === i && <circle class="gs-sel" cx={x} cy={cy} r={PEG_R + 9} />}
            </g>
          );
        })}
        {played ? (
          <Markers x={fbX} y={cy} n={n} place={s.rows[r].place} colour={s.rows[r].colour} />
        ) : current && canMark ? (
          <g class={`gs-check${d.sel >= n && kb.on ? " focus" : ""}`}>
            <circle cx={fbX} cy={cy} r={34} />
            <path d={`M${fbX - 15} ${cy + 1}l10 11l20 -24`} />
          </g>
        ) : (
          <Markers x={fbX} y={cy} n={n} place={0} colour={0} />
        )}
      </g>,
    );
  }

  // The hidden code, behind a shield until the game ends.
  const sol = (
    <g class={`gs-solution${s.solution ? " open" : ""}`}>
      <rect class="gs-shield" x={left - 6} y={PAD + 4} width={n * P + 12} height={P - 8} rx={P / 2 - 4} />
      {Array.from({ length: n }, (_, i) => {
        const x = pegX(i), cy = PAD + P / 2;
        return s.solution ? peg(x, cy, s.solution[i], `s${i}`, "reveal") : (
          <text key={`s${i}`} class="gs-q" x={x} y={cy} dy="0.36em" font-size={44}>?</text>
        );
      })}
      {s.solved !== 0 && (
        <text class={`gs-result ${s.solved > 0 ? "won" : "lost"}`} x={fbX} y={PAD + P / 2} dy="0.36em" font-size={28}>
          {s.solved > 0 ? "Got it" : "Code"}
        </text>
      )}
    </g>
  );

  const tray = (
    <g class="gs-tray">
      <rect class="gs-tray-bg" x={palX} y={palTop - 8} width={PAL} height={palPitch * s.nColours + 16} rx={PAL / 2} />
      {Array.from({ length: s.nColours }, (_, c) => {
        const x = palX + PAL / 2, y = palTop + c * palPitch + palPitch / 2;
        return (
          <g key={c}>
            {peg(x, y, c + 1, `t${c}`, "", Math.min(PEG_R, palPitch * 0.4))}
            <text class="gs-tray-num" x={x + PAL / 2 - 6} y={y + palPitch * 0.36} font-size={18}>{(c + 1) % 10}</text>
            {kb.on && kb.colour === c && <circle class="gs-sel kb" cx={x} cy={y} r={Math.min(PEG_R, palPitch * 0.4) + 8} />}
          </g>
        );
      })}
      {hasHint && (
        <g class="gs-hint">
          <circle cx={palX + PAL / 2} cy={hintY} r={36} />
          <path d={`M${palX + PAL / 2 - 9} ${hintY + 14}h18M${palX + PAL / 2 - 7} ${hintY + 22}h14`} />
          <path class="bulb" d={`M${palX + PAL / 2 - 10} ${hintY + 7}c0-8-10-11-10-21a20 20 0 0 1 40 0c0 10-10 13-10 21z`} />
        </g>
      )}
    </g>
  );

  const status = s.solved > 0 ? "solved" : s.solved < 0 ? "out of guesses" : `guess ${s.nextGo + 1} of ${s.nGuesses}`;

  return (
    <BoardFrame
      width={width}
      height={height}
      label={`Guess, ${n} pegs and ${s.nColours} colours: ${status}`}
      svgRef={svg}
      handlers={handlers}
      onKeyDown={onKeyDown}
      class={`guess${p.status > 0 ? " solved" : ""}${p.reduceMotion ? " still" : ""}`}
    >
      {sol}
      {rows}
      {tray}
      {drag && peg(drag.x, drag.y, drag.col, "drag", "ghost")}
    </BoardFrame>
  );
}

function Markers({ x, y, n, place, colour }: { x: number; y: number; n: number; place: number; colour: number }) {
  const cols = Math.ceil(n / 2);
  const pitch = 34;
  const out = [];
  for (let i = 0; i < n; i++) {
    const cx = x + ((i % cols) - (cols - 1) / 2) * pitch;
    const cy = y + (Math.floor(i / cols) - 0.5) * pitch;
    const cls = i < place ? "place" : i < place + colour ? "colour" : "empty";
    out.push(<circle key={i} class={`gs-mark ${cls}`} cx={cx} cy={cy} r={cls === "empty" ? 6 : cls === "place" ? 13 : 11} />);
  }
  return <g class="gs-marks">{out}</g>;
}
