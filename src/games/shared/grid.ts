// Geometry for games on grid.c grids (wasm/hsgrid.h): polygon points,
// face centres, and hit testing.

export interface GridJson {
  dots: number[];
  faces: number[][];
  edges: [number, number, number, number][];
  bounds: [number, number, number, number];
  tilesize: number;
}

export interface GridGeometry {
  /** SVG points attribute per face. */
  points: string[];
  /** A good point for a label in each face (area centroid). */
  centres: { x: number; y: number }[];
  /** viewBox numbers: x, y, width, height, with padding. */
  box: [number, number, number, number];
  faceAt(x: number, y: number): number;
  dot(i: number): { x: number; y: number };
}

const cache = new WeakMap<GridJson, GridGeometry>();
const byKey = new Map<string, GridGeometry>();

export function gridGeometry(g: GridJson, pad = g.tilesize * 0.25): GridGeometry {
  const hit = cache.get(g);
  if (hit) return hit;
  // The same grid comes back as a new object after every move: reuse by content.
  const key = `${pad}:${g.bounds.join(",")}:${g.faces.length}:${g.dots.length}:${g.dots.slice(0, 12).join(",")}`;
  const known = byKey.get(key);
  if (known) {
    cache.set(g, known);
    return known;
  }
  const d = g.dots;
  const polys = g.faces.map((f) => f.map((i) => [d[2 * i], d[2 * i + 1]] as [number, number]));
  const centres = polys.map((p) => {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < p.length; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
      const c = x0 * y1 - x1 * y0;
      a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
    }
    return a ? { x: cx / (3 * a), y: cy / (3 * a) } : { x: p[0][0], y: p[0][1] };
  });
  const [x0, y0, x1, y1] = g.bounds;
  const geo: GridGeometry = {
    points: polys.map((p) => p.map(([x, y]) => `${x},${y}`).join(" ")),
    centres,
    box: [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad],
    faceAt(x, y) {
      for (let i = 0; i < polys.length; i++) if (inside(polys[i], x, y)) return i;
      return -1;
    },
    dot: (i) => ({ x: d[2 * i], y: d[2 * i + 1] }),
  };
  cache.set(g, geo);
  byKey.set(key, geo);
  if (byKey.size > 8) byKey.delete(byKey.keys().next().value!);
  return geo;
}

function inside(p: [number, number][], x: number, y: number) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
}
