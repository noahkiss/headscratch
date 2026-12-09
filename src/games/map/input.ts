// Map input: board points (SVG units) to upstream move strings.
// Pure functions, so tests can check them against the core.

export interface MapState {
  w: number;
  h: number;
  n: number;
  completed: boolean;
  cheated: boolean;
  /** 4*w*h: region of triangle q (0 top, 1 bottom, 2 left, 3 right) of each cell. */
  map: number[];
  colour: number[];
  pencil: number[];
  fixed: number[];
  labelX: number[];
  labelY: number[];
  errors: [number, number][];
}

export const C = 100; // cell size
export const PAD = 14;
export const TOP = 0, BOTTOM = 1, LEFT = 2, RIGHT = 3;

/** Upstream's region_from_logical_coords: the region at an offset from a cell's centre. */
export function regionOf(s: MapState, tx: number, ty: number, ex: number, ey: number): number {
  const { w, h } = s;
  if (tx < 0 || tx >= w || ty < 0 || ty >= h) return -1;
  const q = 2 * (ex > ey ? 1 : 0) + (-ex > ey ? 1 : 0);
  const quadrant = q === 0 ? BOTTOM : q === 1 ? LEFT : q === 2 ? RIGHT : TOP;
  return s.map[quadrant * w * h + ty * w + tx];
}

/** The region under a board point, or -1 off the map. */
export function regionAt(s: MapState, x: number, y: number): number {
  const tx = Math.floor((x - PAD) / C), ty = Math.floor((y - PAD) / C);
  return regionOf(s, tx, ty, x - PAD - tx * C - C / 2, y - PAD - ty * C - C / 2);
}

/** What a drag carries: a colour (or -1 for blank) and, if blank, pencil marks. */
export interface Paint { colour: number; pencil: number }

/** Picking up from a region (upstream's button press). */
export function pickUp(s: MapState, r: number): Paint {
  if (r < 0) return { colour: -1, pencil: 0 };
  const colour = s.colour[r];
  return { colour, pencil: colour >= 0 ? 0 : s.pencil[r] };
}

/**
 * Upstream's drag_dropped: drop paint on region r. `alt` is the right
 * button (or pencil mode): a colour dropped on a blank region toggles that
 * pencil mark instead. Null when nothing would change.
 */
export function dropMove(s: MapState, r: number, paint: Paint, alt: boolean): string | null {
  if (r < 0 || s.fixed[r]) return null;
  let c = paint.colour, p = paint.pencil;
  if (s.colour[r] === c && s.pencil[r] === p) return null;
  if (alt) {
    if (s.colour[r] >= 0) return null;
    if (c >= 0) {
      p = s.pencil[r] ^ (1 << c);
      c = -1;
    }
  }
  const parts: string[] = [];
  let oldp = s.pencil[r];
  if (c !== s.colour[r]) {
    parts.push(`${c < 0 ? "C" : c}:${r}`);
    if (c >= 0) oldp = 0;
  }
  if (p !== oldp) {
    for (let i = 0; i < 4; i++) if ((oldp ^ p) & (1 << i)) parts.push(`p${i}:${r}`);
  }
  return parts.length ? parts.join(";") : null;
}

/** The keyboard cursor picks the region nudged one unit in the last arrow's direction. */
export function cursorRegion(s: MapState, x: number, y: number, last: string | null): number {
  const ex = last === "ArrowRight" ? 1 : last === "ArrowLeft" ? -1 : 0;
  const ey = last === "ArrowDown" ? 1 : last === "ArrowUp" ? -1 : 0;
  return regionOf(s, x, y, ex, ey);
}
