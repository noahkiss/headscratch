// Pearl's drag path, after upstream's update_ui_drag and interpret_ui_drag:
// a drag lays (or, starting on a laid line, clears) the loop through the
// cells it passes, and ends as one move string.

export const R = 1, U = 2, L = 4, D = 8;
export const DIRS = [R, U, L, D] as const;
export const DX = (d: number) => (d === R ? 1 : d === L ? -1 : 0);
export const DY = (d: number) => (d === D ? 1 : d === U ? -1 : 0);
/** The opposite direction. */
export const F = (d: number) => ((d << 2) | (d >> 2)) & 0xf;

const bits = (n: number) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1) + ((n >> 3) & 1);

export interface Grid {
  w: number;
  h: number;
  lines: number[];
  marks: number[];
}

interface Step {
  sp: number;
  dp: number;
  dir: number;
  oldState: number;
  newState: number;
}

/** Each step of a path, with the line state it changes from and to. */
function steps(g: Grid, path: number[]): Step[] {
  const out: Step[] = [];
  let clearing = true;
  for (let i = 0; i + 1 < path.length; i++) {
    const sp = path[i], dp = path[i + 1];
    const sx = sp % g.w, sy = Math.floor(sp / g.w), dx = dp % g.w, dy = Math.floor(dp / g.w);
    const dir = dy > sy ? D : dy < sy ? U : dx > sx ? R : L;
    const oldState = g.lines[sp] & dir;
    let newState: number;
    if (oldState) newState = clearing ? 0 : dir;
    else { newState = dir; clearing = false; }
    out.push({ sp, dp, dir, oldState, newState });
  }
  return out;
}

/** The path after the pointer enters cell (gx, gy). Returns the same array if nothing changed. */
export function extendPath(g: Grid, path: number[], gx: number, gy: number): number[] {
  const { w, h } = g;
  if (gx < 0 || gy < 0 || gx >= w || gy >= h || !path.length) return path;
  const pos = gy * w + gx;
  if (pos === path[path.length - 1]) return path;
  // Back over the path: cut it back to that cell.
  for (let i = 1; i < path.length; i++) if (path[i] === pos) return path.slice(0, i + 1);
  if (pos === path[0]) {
    // Closing a loop back to the start is allowed unless it makes a branch there.
    let lines = g.lines[pos] & 0xf;
    for (const st of steps(g, [...path, pos])) {
      if (st.sp === pos) lines ^= st.oldState ^ st.newState;
      if (st.dp === pos) lines ^= F(st.oldState) ^ F(st.newState);
    }
    if (bits(lines) > 2) return path.slice(0, 1);
  }
  // A rook move from the last cell extends the path, stopping at marks.
  const last = path[path.length - 1];
  let ox = last % w, oy = Math.floor(last / w);
  if (ox !== gx && oy !== gy) return path;
  const sx = Math.sign(gx - ox), sy = Math.sign(gy - oy);
  const dir = sy > 0 ? D : sy < 0 ? U : sx > 0 ? R : L;
  const next = [...path];
  while (ox !== gx || oy !== gy) {
    if (g.marks[oy * w + ox] & dir) break;
    ox += sx;
    oy += sy;
    next.push(oy * w + ox);
  }
  return next.length === path.length ? path : next;
}

/** The move string for a finished drag, or "" if it changes nothing. */
export function pathMove(g: Grid, path: number[]): string {
  const w = g.w;
  return steps(g, path)
    .filter((s) => s.oldState !== s.newState)
    .map((s) => `F${s.dir},${s.sp % w},${Math.floor(s.sp / w)};F${F(s.dir)},${s.dp % w},${Math.floor(s.dp / w)}`)
    .join(";");
}

/** Per cell, the direction bits a drag would flip (for drawing a preview). */
export function pathPreview(g: Grid, path: number[]): number[] {
  const out = new Array(g.w * g.h).fill(0);
  for (const s of steps(g, path)) {
    out[s.sp] ^= s.oldState ^ s.newState;
    out[s.dp] ^= F(s.oldState) ^ F(s.newState);
  }
  return out;
}

/** Upstream's click on one side of a cell: flip the line (primary) or the mark. */
export function edgeMove(g: Grid, x: number, y: number, dir: number, primary: boolean): string | null {
  const x2 = x + DX(dir), y2 = y + DY(dir);
  if (x < 0 || y < 0 || x >= g.w || y >= g.h || x2 < 0 || y2 < 0 || x2 >= g.w || y2 >= g.h) return null;
  const other = primary ? g.marks : g.lines;
  if (other[y * g.w + x] & dir || other[y2 * g.w + x2] & F(dir)) return null;
  const c = primary ? "F" : "M";
  return `${c}${dir},${x},${y};${c}${F(dir)},${x2},${y2}`;
}
