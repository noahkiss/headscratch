// Galaxies input: board points (SVG units) to upstream move strings.
// Pure functions, so tests can check them against the core.

export interface GalaxiesState {
  w: number;
  h: number;
  completed: boolean;
  usedSolve: boolean;
  /** [x2, y2, black] in doubled coordinates. */
  dots: [number, number, number][];
  vEdges: number[];
  hEdges: number[];
  owner: number[];
  arrow: number[];
  hint: string;
}

export const C = 100; // cell size
export const PAD = 14;
export const SET = 1, BLOCKED = 2;

/** Pixel position of a doubled-grid coordinate. */
export const sp = (v: number) => PAD + (v * C) / 2;

export interface Drag {
  dot: number;
  /** Where the arrow came from, in doubled coordinates (a dot or a cell). */
  sx: number;
  sy: number;
  /** Where the arrow is now, in SVG units. */
  x: number;
  y: number;
}

export const dotIndex = (s: GalaxiesState, x2: number, y2: number) =>
  s.dots.findIndex(([x, y]) => x === x2 && y === y2);

const edgeState = (s: GalaxiesState, x2: number, y2: number) =>
  x2 % 2 === 0 ? s.vEdges[((y2 - 1) / 2) * (s.w + 1) + x2 / 2] : s.hEdges[(y2 / 2) * s.w + (x2 - 1) / 2];
const inUI = (s: GalaxiesState, x2: number, y2: number) => x2 > 0 && y2 > 0 && x2 < 2 * s.w && y2 < 2 * s.h;
export const arrowOf = (s: GalaxiesState, x2: number, y2: number) => s.arrow[((y2 - 1) / 2) * s.w + (x2 - 1) / 2];
const ownerOf = (s: GalaxiesState, x2: number, y2: number) => s.owner[((y2 - 1) / 2) * s.w + (x2 - 1) / 2];

/** The cell under a point, in doubled coordinates. */
export function cellOf(s: GalaxiesState, x: number, y: number) {
  const cx = Math.floor((x - PAD) / C), cy = Math.floor((y - PAD) / C);
  return { x2: 2 * cx + 1, y2: 2 * cy + 1, inside: cx >= 0 && cy >= 0 && cx < s.w && cy < s.h };
}

/** Upstream's coord_round_to_edge: the nearest grid edge to a point. */
export function nearestEdge(x: number, y: number) {
  const fx = (x - PAD) / C, fy = (y - PAD) / C;
  const xs = Math.floor(fx) + 0.5, ys = Math.floor(fy) + 0.5;
  const xv = Math.floor(fx + 0.5), yv = Math.floor(fy + 0.5);
  if (Math.abs(fx - xs) > Math.abs(fy - ys)) return { x2: 2 * xv, y2: 1 + 2 * Math.floor(ys) };
  return { x2: 1 + 2 * Math.floor(xs), y2: 2 * yv };
}

/** The move that toggles the edge at doubled coordinates, or null if it cannot change. */
export function edgeMove(s: GalaxiesState, x2: number, y2: number): string | null {
  if (!inUI(s, x2, y2) || (x2 + y2) % 2 === 0) return null;
  if (edgeState(s, x2, y2) & BLOCKED) return null;
  return `E${x2},${y2}`;
}

/** A tap: toggle the nearest edge. */
export function tapMove(s: GalaxiesState, x: number, y: number): string | null {
  const e = nearestEdge(x, y);
  return edgeMove(s, e.x2, e.y2);
}

/** Upstream's ok_to_add_assoc_with_opposite, from exported facts. */
export function canPlace(s: GalaxiesState, x2: number, y2: number, dot: number) {
  const [dx, dy] = s.dots[dot];
  const ox = 2 * dx - x2, oy = 2 * dy - y2;
  if (ox < 0 || oy < 0 || ox > 2 * s.w || oy > 2 * s.h) return false;
  if (dotIndex(s, x2, y2) >= 0 || dotIndex(s, ox, oy) >= 0) return false;
  return ownerOf(s, x2, y2) < 0 && ownerOf(s, ox, oy) < 0;
}

/** What an arrow drag picks up at a point: a nearby dot, else the cell's arrow. */
export function pickUp(s: GalaxiesState, x: number, y: number): Drag | null {
  let best = -1, bd = C * 0.42;
  s.dots.forEach(([dx, dy], i) => {
    const d = Math.hypot(sp(dx) - x, sp(dy) - y);
    if (d < bd) { bd = d; best = i; }
  });
  if (best >= 0) return { dot: best, sx: s.dots[best][0], sy: s.dots[best][1], x, y };
  const c = cellOf(s, x, y);
  if (!c.inside) return null;
  const a = arrowOf(s, c.x2, c.y2);
  return a >= 0 ? { dot: a, sx: c.x2, sy: c.y2, x, y } : null;
}

/**
 * Drop an arrow on cell (x2, y2) (upstream's RIGHT_RELEASE): remove it
 * from the square it came from, and add it at the target if allowed.
 * Null when nothing would change.
 */
export function dropMove(s: GalaxiesState, d: Drag, x2: number, y2: number, inside: boolean): string | null {
  if (x2 === d.sx && y2 === d.sy) return null;
  const [dx, dy] = s.dots[d.dot];
  const parts: string[] = [];
  if ((d.sx !== dx || d.sy !== dy) && arrowOf(s, d.sx, d.sy) >= 0) parts.push(`U${d.sx},${d.sy}`);
  if (inside && canPlace(s, x2, y2, d.dot)) parts.push(`A${x2},${y2},${dx},${dy}`);
  return parts.length ? parts.join(";") : null;
}

/** A long press or right click on an arrow removes it. */
export function removeMove(s: GalaxiesState, x: number, y: number): string | null {
  const c = cellOf(s, x, y);
  return c.inside && arrowOf(s, c.x2, c.y2) >= 0 ? `U${c.x2},${c.y2}` : null;
}
