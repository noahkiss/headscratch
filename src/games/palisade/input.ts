// Palisade input: board points (SVG units) to upstream move strings.
// Pure functions, so tests can check them against the core.

export interface PalisadeState {
  w: number;
  h: number;
  k: number;
  completed: boolean;
  cheated: boolean;
  clues: number[];
  borders: number[];
  errors: number[];
  closed: number[];
}

export const C = 100; // cell size
export const PAD = 14;
/** Sides in upstream's order: up, right, down, left. */
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
export const WALL = (dir: number) => 1 << dir;
export const NOWALL = (dir: number) => 16 << dir;
const flip = (dir: number) => dir ^ 2;

/**
 * The move for one edge, given a cell and the side (upstream's click
 * switch). A primary action sets or clears a wall; a secondary one sets
 * or clears a "no wall" mark. Either clears whatever mark is there.
 */
export function edgeMove(s: PalisadeState, gx: number, gy: number, dir: number, secondary: boolean): string | null {
  const { w, h } = s;
  const hx = gx + DX[dir], hy = gy + DY[dir];
  if (gx < 0 || gy < 0 || gx >= w || gy >= h || hx < 0 || hy < 0 || hx >= w || hy >= h) return null;
  const b = s.borders[gy * w + gx];
  const on = (b & WALL(dir)) !== 0, off = (b & NOWALL(dir)) !== 0;
  if (on && off) return null;
  const wall = on || (!off && !secondary);
  const f = wall ? WALL : NOWALL;
  return `F${gx},${gy},${f(dir)}F${hx},${hy},${f(flip(dir))}`;
}

/** Upstream's nearest-edge rule for a click inside a cell; null on a diagonal tie. */
export function tapMove(s: PalisadeState, x: number, y: number, secondary: boolean): string | null {
  const gx = Math.floor((x - PAD) / C), gy = Math.floor((y - PAD) / C);
  if (gx < 0 || gy < 0 || gx >= s.w || gy >= s.h) return null;
  let px = x - PAD - gx * C, py = y - PAD - gy * C;
  let possible = 15;
  possible &= ~(2 * px < C ? WALL(1) : WALL(3));
  possible &= ~(2 * py < C ? WALL(2) : WALL(0));
  px = Math.min(px, C - px);
  py = Math.min(py, C - py);
  possible &= ~(px < py ? WALL(0) | WALL(2) : WALL(1) | WALL(3));
  const dir = [0, 1, 2, 3].find((d) => WALL(d) === possible);
  return dir === undefined ? null : edgeMove(s, gx, gy, dir, secondary);
}

/**
 * The keyboard cursor is on upstream's half grid: (1, 1) is the centre of
 * the top-left cell, even coordinates are grid lines. Only edge midpoints
 * act.
 */
export function cursorMove(s: PalisadeState, hx: number, hy: number, secondary: boolean): string | null {
  const px = hx % 2, py = hy % 2;
  if (px === py) return null;
  const gx = Math.floor(hx / 2), gy = Math.floor(hy / 2);
  return edgeMove(s, gx, gy, px === 0 ? 3 : 0, secondary);
}
