// Rectangles input: board points (SVG units) to upstream move strings.
// Pure functions, so tests can check them against the core.

export interface RectState {
  w: number;
  h: number;
  completed: boolean;
  cheated: boolean;
  numbers: number[];
  vEdges: number[];
  hEdges: number[];
  correct: number[];
}

export const C = 100; // cell size
export const PAD = 14;
const CORNER_TOLERANCE = 0.15, CENTRE_TOLERANCE = 0.15;

/** A point on upstream's doubled grid: even = grid line, odd = cell centre. */
export interface Half { x: number; y: number }

/**
 * Upstream's coord_round: a point in cell units snaps to a corner, a
 * cell centre or the nearest edge midpoint, on the doubled grid.
 */
export function coordRound(x: number, y: number): Half {
  const xs = Math.floor(x) + 0.5, ys = Math.floor(y) + 0.5;
  const xv = Math.floor(x + 0.5), yv = Math.floor(y + 0.5);
  let dx = Math.abs(x - xv), dy = Math.abs(y - yv);
  if (Math.max(dx, dy) < CORNER_TOLERANCE) return { x: 2 * xv, y: 2 * yv };
  dx = Math.abs(x - xs);
  dy = Math.abs(y - ys);
  if (Math.max(dx, dy) < CENTRE_TOLERANCE) return { x: 2 * Math.floor(xs) + 1, y: 2 * Math.floor(ys) + 1 };
  if (dx > dy) return { x: 2 * xv, y: 1 + 2 * Math.floor(ys) };
  return { x: 1 + 2 * Math.floor(xs), y: 2 * yv };
}

/** A board point (SVG units) on the doubled grid. */
export const halfAt = (x: number, y: number) => coordRound((x - PAD) / C, (y - PAD) / C);
/** The keyboard cursor sits on a cell; its doubled point is the cell centre. */
export const halfOfCell = (cx: number, cy: number): Half => ({ x: 2 * cx + 1, y: 2 * cy + 1 });

const inRange = (s: RectState, p: Half) => p.x >= 0 && p.x <= 2 * s.w && p.y >= 0 && p.y <= 2 * s.h;

export interface Box { x1: number; y1: number; x2: number; y2: number }

/** The cell box a drag covers (upstream's ui x1..x2, y1..y2), or null off the board. */
export function dragBox(s: RectState, a: Half, b: Half): Box | null {
  if (!inRange(s, a) || !inRange(s, b)) return null;
  return {
    x1: Math.floor(Math.min(a.x, b.x) / 2),
    x2: Math.floor((Math.max(a.x, b.x) + 1) / 2),
    y1: Math.floor(Math.min(a.y, b.y) / 2),
    y2: Math.floor((Math.max(a.y, b.y) + 1) / 2),
  };
}

/**
 * Upstream's grid_draw_rect with really=false: would drawing (or, when
 * erasing, clearing inside) this box change any line?
 */
export function boxChanges(s: RectState, b: Box, erasing: boolean): boolean {
  const { w, h } = s;
  for (let x = b.x1; x < b.x2; x++) {
    for (let y = b.y1; y <= b.y2; y++) {
      if (x < 0 || x >= w || y < 1 || y >= h) continue;
      const v = s.hEdges[y * w + x];
      const want = y === b.y1 || y === b.y2 ? (erasing ? v : 1) : 0;
      if (v !== want) return true;
    }
  }
  for (let y = b.y1; y < b.y2; y++) {
    for (let x = b.x1; x <= b.x2; x++) {
      if (x < 1 || x >= w || y < 0 || y >= h) continue;
      const v = s.vEdges[y * w + x];
      const want = x === b.x1 || x === b.x2 ? (erasing ? v : 1) : 0;
      if (v !== want) return true;
    }
  }
  return false;
}

/** The move for a finished drag from a to b, or null if it changes nothing. */
export function dragMove(s: RectState, a: Half, b: Half, erasing: boolean): string | null {
  const box = dragBox(s, a, b);
  if (!box || !boxChanges(s, box, erasing)) return null;
  return `${erasing ? "E" : "R"}${box.x1},${box.y1},${box.x2 - box.x1},${box.y2 - box.y1}`;
}

/** A click that did not drag: toggle the edge it landed on, if any. */
export function clickMove(s: RectState, p: Half): string | null {
  const { w, h } = s;
  const x = Math.floor(p.x / 2), y = Math.floor(p.y / 2);
  if (p.x % 2 === 1 && p.y % 2 === 0 && x >= 0 && x < w && y >= 1 && y < h) return `H${x},${y}`;
  if (p.y % 2 === 1 && p.x % 2 === 0 && x >= 1 && x < w && y >= 0 && y < h) return `V${x},${y}`;
  return null;
}
