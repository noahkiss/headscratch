// Magnets input: board points (SVG units) to upstream move strings.
// Pure functions, so tests can check them against the core.

export interface MagnetsState {
  w: number;
  h: number;
  completed: boolean;
  solved: boolean;
  partner: number[];
  cells: number[];
  flags: number[];
  colPlus: number[];
  colMinus: number[];
  rowPlus: number[];
  rowMinus: number[];
  colPlusLook: number[];
  colMinusLook: number[];
  rowPlusLook: number[];
  rowMinusLook: number[];
}

export const C = 100; // cell size
export const PAD = 10;
export const EMPTY = 0, POSITIVE = 1, NEGATIVE = 2;
export const F_ERROR = 1, F_SET = 2, F_NOTNEUTRAL = 16;

/** Board cell coordinates of a point: the grid is 0..w-1, clues sit at -1 and w (or h). */
export function cellAt(x: number, y: number) {
  return { gx: Math.floor((x - PAD) / C) - 1, gy: Math.floor((y - PAD) / C) - 1 };
}

const isClue = (s: MagnetsState, x: number, y: number) =>
  ((x === -1 || x === s.w) && y >= 0 && y < s.h) || ((y === -1 || y === s.h) && x >= 0 && x < s.w);

/**
 * Upstream's cycles for a domino half. The magnet cycle goes empty, +, -,
 * empty. The neutral cycle goes empty, neutral, "?" (must be a magnet),
 * empty. Each move sets both halves of the domino.
 */
export function cellMove(s: MagnetsState, gx: number, gy: number, neutral: boolean): string | null {
  if (gx < 0 || gy < 0 || gx >= s.w || gy >= s.h) return null;
  const i = gy * s.w + gx;
  if (s.partner[i] < 0) return null;
  const cur = s.cells[i], f = s.flags[i];
  let ch: string;
  if (!neutral) {
    if (cur === EMPTY && f & F_SET) return null; // a neutral domino does not take a magnet
    ch = cur === EMPTY ? "+" : cur === POSITIVE ? "-" : " ";
  } else {
    if (cur !== EMPTY) return null; // a magnet does not cycle through neutral
    ch = f & F_SET ? "?" : f & F_NOTNEUTRAL ? " " : ".";
  }
  return `${ch}${gx},${gy}`;
}

/** A tap: cycle a magnet, or (secondary) the neutral marks; a tap on a clue ticks it off. */
export function tapMove(s: MagnetsState, x: number, y: number, secondary: boolean): string | null {
  const { gx, gy } = cellAt(x, y);
  if (gx >= 0 && gy >= 0 && gx < s.w && gy < s.h) return cellMove(s, gx, gy, secondary);
  if (!secondary && isClue(s, gx, gy) && clueAt(s, gx, gy) >= 0) return `D${gx},${gy}`;
  return null;
}

/** The clue number at a clue position (top and left count +, bottom and right count -), or -1. */
export function clueAt(s: MagnetsState, gx: number, gy: number): number {
  if (gy === -1) return s.colPlus[gx];
  if (gy === s.h) return s.colMinus[gx];
  if (gx === -1) return s.rowPlus[gy];
  if (gx === s.w) return s.rowMinus[gy];
  return -1;
}
