// Edge geometry for Loopy: hit testing, keyboard steps between edges, and
// turning a drag over dots into one upstream move string.
import type { GridJson } from "../shared/grid";

export const YES = 0, UNKNOWN = 1, NO = 2;

export interface EdgeIndex {
  /** Midpoint of each edge. */
  mid: { x: number; y: number }[];
  /** Per dot, the edges that meet there. */
  dotEdges: number[][];
  nearestEdge(x: number, y: number, maxDist: number): number;
  nearestDot(x: number, y: number, maxDist: number): number;
  /** The edge joining two dots, or -1. */
  edgeBetween(a: number, b: number): number;
  /** The best edge from `from` in direction (dx, dy), or -1. */
  step(from: number, dx: number, dy: number): number;
}

const cache = new WeakMap<GridJson, EdgeIndex>();

export function edgeIndex(g: GridJson): EdgeIndex {
  const hit = cache.get(g);
  if (hit) return hit;
  const d = g.dots;
  const nd = d.length / 2;
  const dotEdges: number[][] = Array.from({ length: nd }, () => []);
  const mid = g.edges.map(([a, b], i) => {
    dotEdges[a].push(i);
    dotEdges[b].push(i);
    return { x: (d[2 * a] + d[2 * b]) / 2, y: (d[2 * a + 1] + d[2 * b + 1]) / 2 };
  });
  const idx: EdgeIndex = {
    mid,
    dotEdges,
    nearestEdge(x, y, maxDist) {
      let best = -1, bd = maxDist;
      g.edges.forEach(([a, b], i) => {
        const dist = segDist(x, y, d[2 * a], d[2 * a + 1], d[2 * b], d[2 * b + 1]);
        if (dist < bd) { bd = dist; best = i; }
      });
      return best;
    },
    nearestDot(x, y, maxDist) {
      let best = -1, bd = maxDist;
      for (let i = 0; i < nd; i++) {
        const dist = Math.hypot(d[2 * i] - x, d[2 * i + 1] - y);
        if (dist < bd) { bd = dist; best = i; }
      }
      return best;
    },
    edgeBetween(a, b) {
      for (const e of dotEdges[a]) {
        const [p, q] = g.edges[e];
        if ((p === a && q === b) || (p === b && q === a)) return e;
      }
      return -1;
    },
    step(from, dx, dy) {
      const o = mid[from];
      let best = -1, score = Infinity;
      mid.forEach((m, i) => {
        if (i === from) return;
        const vx = m.x - o.x, vy = m.y - o.y;
        const along = vx * dx + vy * dy;
        const across = Math.abs(vx * dy - vy * dx);
        // The nearest edge inside a cone: on squares this zigzags between
        // horizontal and vertical edges, so every edge can be reached.
        if (along <= 0.01 || across > along * 1.2) return;
        const s = Math.hypot(vx, vy) + (vx * dy - vy * dx) * 1e-3;
        if (s < score) { score = s; best = i; }
      });
      return best;
    },
  };
  cache.set(g, idx);
  return idx;
}

function segDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const vx = x2 - x1, vy = y2 - y1;
  const l2 = vx * vx + vy * vy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / l2)) : 0;
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

/** Upstream's click: the move for a primary or secondary press on edge e. */
export function clickMove(lines: number[], e: number, secondary: boolean): string {
  const v = lines[e];
  if (!secondary) return `${e}${v === UNKNOWN ? "y" : "u"}`;
  return `${e}${v === UNKNOWN ? "n" : "u"}`;
}

/**
 * A drag over a path of edges. The first edge decides the action: a
 * primary drag draws open lines (or clears drawn ones if the first was
 * drawn); a secondary drag crosses open lines out (or clears crosses).
 * Returns the move string, or "" if nothing would change.
 */
export function dragMove(lines: number[], path: number[], secondary: boolean): string {
  if (!path.length) return "";
  const target = secondary ? NO : YES;
  const set = lines[path[0]] === target ? "u" : secondary ? "n" : "y";
  const seen = new Set<number>();
  let m = "";
  for (const e of path) {
    if (seen.has(e)) continue;
    seen.add(e);
    // Drawing or crossing out touches only open lines; clearing only its own kind.
    if (set === "u" ? lines[e] === target : lines[e] === UNKNOWN) m += `${e}${set}`;
  }
  return m;
}
