// Bridges input helpers: which island a drag reaches and the move it makes
// (from the exporter's drag table, which is upstream's update_drag_dst),
// the island pair across a gap, and keyboard steps between islands.

export interface BridgesState {
  w: number;
  h: number;
  maxb: number;
  allowLoops: boolean;
  completed: boolean;
  solved: boolean;
  islands: number[];
  drag: number[];
  lineH: number[];
  lineV: number[];
  cell: number[];
}

/** Directions in the drag table's order. */
export const DIRS = [[1, 0], [0, -1], [-1, 0], [0, 1]] as const;
export const MARKED = 1, WARN = 2, FULL = 4;

export const island = (s: BridgesState, i: number) => ({
  x: s.islands[4 * i], y: s.islands[4 * i + 1], count: s.islands[4 * i + 2], flags: s.islands[4 * i + 3],
});
export const islandCount = (s: BridgesState) => s.islands.length / 4;

/** Island index per cell, -1 elsewhere. */
export function islandMap(s: BridgesState): number[] {
  const m = new Array(s.w * s.h).fill(-1);
  for (let i = 0; i < islandCount(s); i++) m[s.islands[4 * i + 1] * s.w + s.islands[4 * i]] = i;
  return m;
}

/** Upstream's choice of direction from a drag offset: the larger axis wins. */
export function dirOf(dx: number, dy: number): number {
  return Math.abs(dx) < Math.abs(dy) ? (dy < 0 ? 1 : 3) : dx < 0 ? 2 : 0;
}

/** The target island for a drag from island i in direction d, or -1. */
export function dragTarget(s: BridgesState, i: number, d: number, cross: boolean): number {
  return s.drag[12 * i + 3 * d + (cross ? 2 : 0)];
}

/** The move for a drag from island i in direction d, or null. */
export function dragMove(s: BridgesState, i: number, d: number, cross: boolean): string | null {
  const t = dragTarget(s, i, d, cross);
  if (t < 0) return null;
  const a = island(s, i), b = island(s, t);
  return cross ? `N${a.x},${a.y},${b.x},${b.y}` : `L${a.x},${a.y},${b.x},${b.y},${s.drag[12 * i + 3 * d + 1]}`;
}

/**
 * The two islands either side of a gap cell, across (horizontal) or up
 * and down, as [island, direction from it], or null.
 */
export function gapPair(s: BridgesState, x: number, y: number, horizontal: boolean): [number, number] | null {
  const map = islandMap(s);
  if (map[y * s.w + x] >= 0) return null;
  const [dx, dy] = horizontal ? [1, 0] : [0, 1];
  let ax = x - dx, ay = y - dy;
  while (ax >= 0 && ay >= 0 && map[ay * s.w + ax] < 0) { ax -= dx; ay -= dy; }
  let bx = x + dx, by = y + dy;
  while (bx < s.w && by < s.h && map[by * s.w + bx] < 0) { bx += dx; by += dy; }
  if (ax < 0 || ay < 0 || bx >= s.w || by >= s.h) return null;
  return [map[ay * s.w + ax], horizontal ? 0 : 3];
}

/** Upstream's cursor search: the next island broadly in direction (dx, dy). */
export function stepIsland(s: BridgesState, from: number, dx: number, dy: number): number {
  const map = islandMap(s);
  const { x: cx, y: cy } = island(s, from);
  const ox = 1 - Math.abs(dx), oy = 1 - Math.abs(dy);
  const order = dx < 0 || dy < 0 ? 1 : -1;
  const inGrid = (x: number, y: number) => x >= 0 && y >= 0 && x < s.w && y < s.h;
  for (let orth = 0; ; orth++) {
    let anyIn = false;
    for (let dir = 1; ; dir++) {
      if (orth > dir) continue;
      let dIn = false;
      for (const sign of [1, -1]) {
        const nx = cx + dir * dx + sign * orth * ox * order, ny = cy + dir * dy + sign * orth * oy * order;
        if (!inGrid(nx, ny)) continue;
        dIn = anyIn = true;
        if (map[ny * s.w + nx] >= 0) return map[ny * s.w + nx];
      }
      if (!dIn) break;
    }
    if (!anyIn) return from;
  }
}
