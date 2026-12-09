// Tracks input helpers: a drag path that lays (or lifts) track through the
// squares it crosses, upstream's straight drag of square marks, and clicks.
// Legality comes from the exporter's canEdge and canSquare, which are
// upstream's ui_can_flip_edge and ui_can_flip_square.

export const R = 1, U = 2, L = 4, D = 8;
export const DIRS = [R, U, L, D] as const;
export const DX = (d: number) => (d === R ? 1 : d === L ? -1 : 0);
export const DY = (d: number) => (d === D ? 1 : d === U ? -1 : 0);
export const F = (d: number) => ((d << 2) | (d >> 2)) & 0xf;
const CH: Record<number, string> = { [R]: "R", [U]: "U", [L]: "L", [D]: "D" };

export const S_TRACK = 1, S_NOTRACK = 2, S_ERROR = 4, S_CLUE = 8;

export interface TracksGrid {
  w: number;
  h: number;
  square: number[];
  track: number[];
  noTrack: number[];
  canEdge: number[];
  canSquare: number[];
}

/** The path after the pointer enters (gx, gy): rook moves extend it, stopping at crosses; moving back cuts it. */
export function extendPath(g: TracksGrid, path: number[], gx: number, gy: number): number[] {
  const { w, h } = g;
  if (gx < 0 || gy < 0 || gx >= w || gy >= h || !path.length) return path;
  const pos = gy * w + gx;
  if (pos === path[path.length - 1]) return path;
  for (let i = 0; i < path.length - 1; i++) if (path[i] === pos) return path.slice(0, i + 1);
  const last = path[path.length - 1];
  let ox = last % w, oy = Math.floor(last / w);
  if (ox !== gx && oy !== gy) return path;
  const sx = Math.sign(gx - ox), sy = Math.sign(gy - oy);
  const dir = sy > 0 ? D : sy < 0 ? U : sx > 0 ? R : L;
  const next = [...path];
  while (ox !== gx || oy !== gy) {
    if (g.noTrack[oy * w + ox] & dir) break;
    ox += sx;
    oy += sy;
    next.push(oy * w + ox);
  }
  return next.length === path.length ? path : next;
}

/**
 * The edge moves for a drag path. The first edge upstream lets change
 * decides: lay track, or lift it if that edge had track. Edges upstream would refuse
 * now are left out. Returns one move per edge, in path order, so the
 * caller can fall back to a prefix if a later edge becomes illegal.
 */
export function pathMoves(g: TracksGrid, path: number[]): string[] {
  const w = g.w;
  const out: string[] = [];
  let lift: boolean | null = null;
  for (let i = 0; i + 1 < path.length; i++) {
    const sp = path[i], dp = path[i + 1];
    const sx = sp % w, sy = Math.floor(sp / w), dx = dp % w, dy = Math.floor(dp / w);
    const dir = dy > sy ? D : dy < sy ? U : dx > sx ? R : L;
    const has = (g.track[sp] & dir) !== 0;
    // Fixed pieces cannot change: the first edge that can decides lay or lift.
    if (!(g.canEdge[sp] & dir)) continue;
    if (lift === null) lift = has;
    if (has !== lift) continue;
    out.push(`${lift ? "t" : "T"}${CH[dir]}${sx},${sy}`);
  }
  return out;
}

/** Per cell, the direction bits a drag would flip, for a preview. */
export function pathPreview(g: TracksGrid, moves: string[]): number[] {
  const out = new Array(g.w * g.h).fill(0);
  for (const m of moves) {
    const r = /^[Tt]([RULD])(\d+),(\d+)$/.exec(m);
    if (!r) continue;
    const dir = { R, U, L, D }[r[1] as "R"]!;
    const x = +r[2], y = +r[3];
    out[y * g.w + x] |= dir;
    out[(y + DY(dir)) * g.w + x + DX(dir)] |= F(dir);
  }
  return out;
}

/** Upstream's straight drag of square marks (track or cross) from a to b. */
export function squareLineMove(g: TracksGrid, a: number, b: number, cross: boolean): string {
  const w = g.w;
  const ax = a % w, ay = Math.floor(a / w), bx = b % w, by = Math.floor(b / w);
  if (ax !== bx && ay !== by) return "";
  const f = cross ? S_NOTRACK : S_TRACK;
  const clearing = (g.square[a] & f) !== 0;
  const out: string[] = [];
  for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) {
    for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) {
      const i = y * w + x, has = (g.square[i] & f) !== 0;
      if (has !== clearing || !(g.canSquare[i] & (cross ? 2 : 1))) continue;
      out.push(`${cross ? (clearing ? "n" : "N") : clearing ? "t" : "T"}S${x},${y}`);
    }
  }
  return out.join(";");
}

/** A click on a square's centre (dir 0) or one of its edges. */
export function clickMove(g: TracksGrid, x: number, y: number, dir: number, cross: boolean): string | null {
  const i = y * g.w + x;
  if (!dir) {
    if (!(g.canSquare[i] & (cross ? 2 : 1))) return null;
    const has = g.square[i] & (cross ? S_NOTRACK : S_TRACK);
    return `${cross ? (has ? "n" : "N") : has ? "t" : "T"}S${x},${y}`;
  }
  if (!(g.canEdge[i] & (cross ? dir << 4 : dir))) return null;
  const has = (cross ? g.noTrack[i] : g.track[i]) & dir;
  return `${cross ? (has ? "n" : "N") : has ? "t" : "T"}${CH[dir]}${x},${y}`;
}
