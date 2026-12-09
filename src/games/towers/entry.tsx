// Digit entry for Latin-square games, a copy of src/games/solo/entry.tsx:
// a selected cell, ink or pencil
// mode, the number pad and the keyboard. It sends upstream's move
// strings: "R<x>,<y>,<n>" sets a digit (0 clears), "P<x>,<y>,<n>"
// toggles a pencil mark, "M" fills every empty cell with all marks.
// It repeats the guards upstream keeps in interpret_move, because
// execute_move accepts those moves.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Pad } from "../shared/pad";

export interface EntryGrid {
  /** Grid width and height in cells. */
  w: number;
  h: number;
  /** Highest digit. */
  max: number;
  grid: number[];
  /** Per-cell pencil bitmask, bit n for digit n. */
  pencil: number[];
  immutable: number[];
}

export interface Extra {
  /** Pad label. */
  label: string;
  /** Key that triggers it (lower case). */
  key: string;
  move: string;
}

/** The label for digit n: 1-9, then a, b, c... */
export function digitLabel(n: number): string {
  return n < 10 ? String(n) : String.fromCharCode(97 + n - 10);
}

/** The digit for a key, or -1. */
function keyDigit(k: string, max: number): number {
  if (k.length !== 1) return -1;
  if (k >= "0" && k <= "9") return +k <= max ? +k : -1;
  const c = k.toLowerCase().charCodeAt(0);
  if (c >= 97 && c <= 122 && c - 97 + 10 <= max) return c - 97 + 10;
  return -1;
}

export function useEntry(
  g: EntryGrid,
  move: (m: string) => boolean,
  locked: boolean,
  extras: Extra[] = [{ label: "All ✎", key: "m", move: "M" }],
) {
  const [sel, setSel] = useState<{ x: number; y: number } | null>(null);
  const [pencil, setPencil] = useState(false);
  const at = sel && sel.x < g.w && sel.y < g.h ? sel : null;
  const idx = at ? at.y * g.w + at.x : -1;

  /** A tap on a cell: select it, or deselect it if already selected. */
  function tap(x: number, y: number, secondary: boolean) {
    const i = y * g.w + x;
    if (secondary) {
      // Upstream's right click: pencil-mode highlight on an empty cell.
      if (g.grid[i] !== 0 || g.immutable[i]) return setSel(null);
      if (at && at.x === x && at.y === y && pencil) return setSel(null);
      setPencil(true);
      return setSel({ x, y });
    }
    if (g.immutable[i]) return setSel(null);
    if (at && at.x === x && at.y === y) return setSel(null);
    setSel({ x, y });
  }

  /** Enter digit n (0 clears) in the selected cell. */
  function enter(n: number) {
    if (locked || !at) return;
    const v = g.grid[idx], marks = g.pencil[idx];
    if (g.immutable[idx]) return;
    if (pencil && n > 0 && v) return; // no pencil marks in a filled cell
    if ((!pencil || n === 0) && v === n && !marks) return; // no change
    move(`${pencil && n > 0 ? "P" : "R"}${at.x},${at.y},${n}`);
  }

  /** Handle a key; returns true if it was used. */
  function key(e: KeyboardEvent): boolean {
    if (e.metaKey || e.ctrlKey || e.altKey) return false;
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as const)[e.key];
    if (d && !e.shiftKey) {
      const c = at ?? { x: 0, y: 0 };
      setSel(at ? { x: Math.max(0, Math.min(g.w - 1, c.x + d[0])), y: Math.max(0, Math.min(g.h - 1, c.y + d[1])) } : c);
      return true;
    }
    if (locked) return false;
    if (e.key === "Escape") { setSel(null); return true; }
    if (e.key === " " || e.key === "Enter") { setPencil((v) => !v); return true; }
    if (e.key === "Backspace" || e.key === "Delete") { enter(0); return true; }
    const n = keyDigit(e.key, g.max);
    if (n >= 0) { enter(n); return true; }
    const x = extras.find((x) => x.key === e.key.toLowerCase());
    if (x) { move(x.move); return true; }
    return false;
  }

  return { sel: at, idx, pencil, setPencil, tap, enter, key, extras };
}

export type Entry = ReturnType<typeof useEntry>;

/** The pad under the board, wired to an entry. Refocuses the board after a press. */
export function EntryPad(p: { entry: Entry; max: number; disabled: boolean; svg: { current: SVGSVGElement | null }; move(m: string): boolean }) {
  const labels = Array.from({ length: p.max }, (_, i) => digitLabel(i + 1));
  const refocus = () => p.svg.current?.focus({ preventScroll: true });
  return (
    <Pad
      labels={[...labels, ...p.entry.extras.map((x) => x.label)]}
      disabled={p.disabled}
      pencil={p.entry.pencil}
      onPencil={() => { p.entry.setPencil((v) => !v); refocus(); }}
      onKey={(l) => {
        const x = p.entry.extras.find((x) => x.label === l);
        if (x) p.move(x.move);
        else p.entry.enter(l === "" ? 0 : labels.indexOf(l) + 1);
        refocus();
      }}
    />
  );
}

/** Slots for pencil marks: columns and rows for a given highest digit. */
function slots(max: number): [number, number] {
  if (max <= 4) return [2, 2];
  if (max <= 6) return [3, 2];
  if (max <= 9) return [3, 3];
  if (max <= 12) return [4, 3];
  return [4, 4];
}

/**
 * Pencil marks in a cell, each digit in a fixed slot. (x, y, size) is
 * the area to fill; top reserves space at the top (for a cage clue).
 */
export function PencilMarks(p: { x: number; y: number; size: number; mask: number; max: number; top?: number; error?: number }) {
  if (!p.mask) return null;
  const [cols, rows] = slots(p.max);
  const top = p.top ?? 0;
  const inset = p.size * 0.1;
  const cw = (p.size - inset * 2) / cols;
  const ch = (p.size - inset * 2 - top) / rows;
  const font = Math.min(cw, ch) * 0.78;
  const out: JSX.Element[] = [];
  for (let n = 1; n <= p.max; n++) {
    if (!(p.mask & (1 << n))) continue;
    const s = n - 1, cx = s % cols, cy = Math.floor(s / cols);
    out.push(
      <text key={n} class="mark" x={p.x + inset + cw * (cx + 0.5)} y={p.y + inset + top + ch * (cy + 0.5)} font-size={font} dy="0.35em">
        {digitLabel(n)}
      </text>,
    );
  }
  return <g class="marks">{out}</g>;
}

/** The selection highlight: a gold tile in ink mode, a dashed plum tile in pencil mode. */
export function SelectionMark(p: { x: number; y: number; size: number; pencil: boolean }) {
  const { x, y, size } = p;
  return (
    <g class={`selection${p.pencil ? " pencil" : ""}`}>
      <rect class="sel-fill" x={x + 4} y={y + 4} width={size - 8} height={size - 8} rx={size * 0.12} />
    </g>
  );
}
