// Shared building blocks for game boards: an SVG frame, pointer mapping,
// tap / long-press / secondary-click handling, and a keyboard cursor.
import type { ComponentChildren, TargetedPointerEvent } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

/** Map a pointer event to SVG user units. */
export function svgPoint(e: { clientX: number; clientY: number }, svg: SVGSVGElement) {
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

export interface PressEvent {
  x: number;
  y: number;
  /** True for a right click, ctrl-click or long press. */
  secondary: boolean;
  /** True when this press came from a long press on touch. */
  long: boolean;
  shift: boolean;
}

export interface DragEvent {
  x: number;
  y: number;
  /** Where the drag started, in SVG units. */
  x0: number;
  y0: number;
  phase: "start" | "move" | "end" | "cancel";
  secondary: boolean;
  /** "mouse", "touch" or "pen", for games that treat them differently. */
  pointerType: string;
}

export interface PressOptions {
  /**
   * Start a drag on pointer-down, with no movement threshold and no long
   * press: for games where every press grabs a piece (Untangle, Pegs).
   */
  grabImmediately?: boolean;
}

const LONG_PRESS_MS = 450;
const DRAG_SLOP = 8; // screen px before a press becomes a drag

/**
 * Pointer handling for an SVG board. A press that does not move is a tap
 * (onPress); one that moves past a few pixels is a drag (onDrag, if given;
 * otherwise it is ignored). Touch long-press, right click and ctrl-click
 * all report secondary: true.
 */
export function usePress(
  svg: { current: SVGSVGElement | null },
  onPress: (e: PressEvent) => void,
  onDrag?: (e: DragEvent) => void,
  opts: PressOptions = {},
) {
  const st = useRef<{
    id: number; sx: number; sy: number; x0: number; y0: number;
    secondary: boolean; shift: boolean; dragging: boolean; longFired: boolean; timer: number; type: string;
  } | null>(null);

  const handlers = {
    onPointerDown(e: TargetedPointerEvent<SVGSVGElement>) {
      if (!svg.current || st.current) return;
      if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 2) return;
      const p = svgPoint(e, svg.current);
      const secondary = e.button === 2 || e.ctrlKey;
      const s = {
        id: e.pointerId, sx: e.clientX, sy: e.clientY, x0: p.x, y0: p.y,
        secondary, shift: e.shiftKey, dragging: false, longFired: false, timer: 0, type: e.pointerType,
      };
      if (opts.grabImmediately && onDrag) {
        s.dragging = true;
        onDrag({ x: p.x, y: p.y, x0: p.x, y0: p.y, phase: "start", secondary, pointerType: e.pointerType });
      } else if (e.pointerType === "touch") {
        s.timer = window.setTimeout(() => {
          if (!st.current || st.current.dragging) return;
          st.current.longFired = true;
          navigator.vibrate?.(10);
          onPress({ x: s.x0, y: s.y0, secondary: true, long: true, shift: false });
        }, LONG_PRESS_MS);
      }
      st.current = s;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: TargetedPointerEvent<SVGSVGElement>) {
      const s = st.current;
      if (!s || s.id !== e.pointerId || !svg.current || s.longFired) return;
      if (!s.dragging && Math.hypot(e.clientX - s.sx, e.clientY - s.sy) < DRAG_SLOP) return;
      const p = svgPoint(e, svg.current);
      if (!s.dragging) {
        s.dragging = true;
        clearTimeout(s.timer);
        onDrag?.({ x: s.x0, y: s.y0, x0: s.x0, y0: s.y0, phase: "start", secondary: s.secondary, pointerType: s.type });
      }
      onDrag?.({ x: p.x, y: p.y, x0: s.x0, y0: s.y0, phase: "move", secondary: s.secondary, pointerType: s.type });
    },
    onPointerUp(e: TargetedPointerEvent<SVGSVGElement>) {
      const s = st.current;
      if (!s || s.id !== e.pointerId) return;
      clearTimeout(s.timer);
      st.current = null;
      if (s.longFired) return;
      const p = svg.current ? svgPoint(e, svg.current) : { x: s.x0, y: s.y0 };
      if (s.dragging) onDrag?.({ x: p.x, y: p.y, x0: s.x0, y0: s.y0, phase: "end", secondary: s.secondary, pointerType: s.type });
      else onPress({ x: s.x0, y: s.y0, secondary: s.secondary, long: false, shift: s.shift });
    },
    onPointerCancel(e: TargetedPointerEvent<SVGSVGElement>) {
      const s = st.current;
      if (!s || s.id !== e.pointerId) return;
      clearTimeout(s.timer);
      st.current = null;
      if (s.dragging) onDrag?.({ x: s.x0, y: s.y0, x0: s.x0, y0: s.y0, phase: "cancel", secondary: s.secondary, pointerType: s.type });
    },
    onContextMenu(e: Event) {
      e.preventDefault();
    },
  };
  return handlers;
}

/**
 * A keyboard cursor over a w x h grid. Hidden until a key is used, so
 * touch players never see it. Arrow keys move it (wrapping if asked).
 */
export function useCursor(w: number, h: number, start?: { x: number; y: number }, wrap = false) {
  const [cur, setCur] = useState(start ?? { x: 0, y: 0 });
  const [visible, setVisible] = useState(false);
  const clamp = (v: number, n: number) => (wrap ? (v + n) % n : Math.max(0, Math.min(n - 1, v)));
  /** Handle an arrow key; returns true if it was one. */
  function arrow(e: KeyboardEvent): boolean {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return false;
    setVisible(true);
    setCur((c) => ({ x: clamp(c.x + d[0], w), y: clamp(c.y + d[1], h) }));
    return true;
  }
  return {
    x: Math.min(cur.x, w - 1),
    y: Math.min(cur.y, h - 1),
    visible,
    arrow,
    show: () => setVisible(true),
    hide: () => setVisible(false),
    set: (x: number, y: number) => setCur({ x, y }),
  };
}

export interface BoardFrameProps {
  /** SVG width and height in user units. */
  width: number;
  height: number;
  /** viewBox origin, default 0 0. */
  x?: number;
  y?: number;
  label: string;
  svgRef: { current: SVGSVGElement | null };
  onKeyDown?: (e: KeyboardEvent) => void;
  handlers?: ReturnType<typeof usePress>;
  class?: string;
  children: ComponentChildren;
}

/**
 * The board's SVG element: scales to fit its container, takes keyboard
 * focus, and stops touch gestures (scroll, zoom) on the board itself.
 */
export function BoardFrame(p: BoardFrameProps) {
  useEffect(() => {
    // Give the board focus on load so keys work without a click first.
    p.svgRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <svg
      ref={p.svgRef}
      class={`board ${p.class ?? ""}`}
      viewBox={`${p.x ?? 0} ${p.y ?? 0} ${p.width} ${p.height}`}
      style={{ aspectRatio: `${p.width} / ${p.height}` }}
      tabIndex={0}
      role="application"
      aria-label={p.label}
      onKeyDown={(e) => {
        // Cmd, Ctrl and Alt shortcuts belong to the page and the browser.
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        p.onKeyDown?.(e as unknown as KeyboardEvent);
      }}
      {...p.handlers}
    >
      {p.children}
    </svg>
  );
}

/** A focus ring for the keyboard cursor, drawn over a cell. */
export function CursorRing(p: { x: number; y: number; w: number; h: number; r?: number }) {
  return <rect class="cursor-ring" x={p.x + 3} y={p.y + 3} width={p.w - 6} height={p.h - 6} rx={p.r ?? 10} />;
}

/** A counter that changes on every new move, to restart CSS animations by key. */
export function useChangeKey(lastChange: string | null, state: unknown) {
  const n = useRef(0);
  const last = useRef<unknown>(null);
  if (last.current !== state) {
    last.current = state;
    n.current++;
  }
  return `${n.current}:${lastChange ?? ""}`;
}
