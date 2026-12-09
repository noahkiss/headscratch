// Dominosa input: board points (SVG units) to upstream move strings.
// Pure functions, so tests can check them against the core.

export interface DominosaState {
  w: number;
  h: number;
  n: number;
  completed: boolean;
  cheated: boolean;
  numbers: number[];
  partner: number[];
  edges: number[];
  clash: number[];
  placed: number[];
}

export const C = 100; // cell size
export const PAD = 14;
export const EDGE_L = 1, EDGE_R = 2, EDGE_T = 4, EDGE_B = 8;

/** A tap's result: a move, or a number to highlight (upstream's right-click on a number). */
export type Tap = { move: string } | { highlight: number } | null;

/** The move for a pair of cells: D places or lifts a domino, E toggles a line. */
function pairMove(s: DominosaState, d1: number, d2: number, line: boolean): string | null {
  // Upstream refuses a line next to a domino.
  if (line && (s.partner[d1] >= 0 || s.partner[d2] >= 0)) return null;
  return `${line ? "E" : "D"}${d1},${d2}`;
}

/** Upstream's click rule: the half of the cell nearest the press picks the neighbour. */
export function tapAt(s: DominosaState, x: number, y: number, secondary: boolean): Tap {
  const { w, h } = s;
  const tx = Math.floor((x - PAD) / C), ty = Math.floor((y - PAD) / C), t = ty * w + tx;
  if (tx < 0 || tx >= w || ty < 0 || ty >= h) return null;
  const dx = 2 * (x - PAD - tx * C) - C, dy = 2 * (y - PAD - ty * C) - C;
  if (secondary && Math.abs(dx) < (C * 2) / 5 && Math.abs(dy) < (C * 2) / 5) return { highlight: s.numbers[t] };
  let d1: number, d2: number;
  if (Math.abs(dx) > Math.abs(dy) && dx < 0 && tx > 0) [d1, d2] = [t - 1, t];
  else if (Math.abs(dx) > Math.abs(dy) && dx > 0 && tx + 1 < w) [d1, d2] = [t, t + 1];
  else if (Math.abs(dy) > Math.abs(dx) && dy < 0 && ty > 0) [d1, d2] = [t - w, t];
  else if (Math.abs(dy) > Math.abs(dx) && dy > 0 && ty + 1 < h) [d1, d2] = [t, t + w];
  else return null;
  const m = pairMove(s, d1, d2, secondary);
  return m ? { move: m } : null;
}

/**
 * The keyboard cursor walks a doubled grid, 0..2w-2 by 0..2h-2: even/even
 * is a cell, one odd coordinate is the gap between two cells.
 */
export function cursorMove(s: DominosaState, cx: number, cy: number, line: boolean): string | null {
  if (!((cx ^ cy) & 1)) return null;
  const d1 = Math.floor(cy / 2) * s.w + Math.floor(cx / 2);
  const d2 = Math.floor((cy + 1) / 2) * s.w + Math.floor((cx + 1) / 2);
  return pairMove(s, d1, d2, line);
}

/** Upstream's two highlight slots: toggle a number in or out. */
export function toggleHighlight(hl: [number, number], num: number): [number, number] {
  const [a, b] = hl;
  if (a === num) return [-1, b];
  if (b === num) return [a, -1];
  if (a === -1) return [num, b];
  if (b === -1) return [a, num];
  return hl;
}
