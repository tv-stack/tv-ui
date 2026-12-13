// The arithmetic of a scroll bar: how long its thumb is and where it sits for a container's content,
// viewport and offset, and the offset a drag, a press on the track or a wheel asks for. Pure: an
// opt-in module, `@tv-ui/core/scroll-bar`.

/** How far a scroll container has scrolled along one axis, in stage pixels. */
export interface ScrollMetrics {
  /** The length of everything the container holds. */
  content: number;
  /** The length of the part that shows. */
  viewport: number;
  /** How far the content has moved back: 0 at the start, {@link maxScroll} at the end. */
  offset: number;
}

/** The thumb of a bar: its start along the track and its length, in stage pixels. */
export interface ThumbGeometry {
  start: number;
  length: number;
}

/** The furthest the content can scroll: what does not fit in the viewport. 0 when it all fits. */
export function maxScroll(metrics: ScrollMetrics): number {
  return Math.max(0, metrics.content - metrics.viewport);
}

/** Whether there is anything to scroll (more than half a pixel), so a bar has something to show. */
export function canScroll(metrics: ScrollMetrics): boolean {
  return maxScroll(metrics) > 0.5;
}

/** `offset` kept between 0 and {@link maxScroll}. */
export function clampScroll(metrics: ScrollMetrics, offset: number): number {
  return Math.min(maxScroll(metrics), Math.max(0, offset));
}

/** How far along the content is, from 0 (start) to 1 (end); 0 when nothing scrolls. */
export function scrollFraction(metrics: ScrollMetrics): number {
  const max = maxScroll(metrics);
  return max > 0 ? Math.min(1, Math.max(0, metrics.offset / max)) : 0;
}

/**
 * The thumb on a track of `track` pixels: as long as the share of the content that shows (never
 * under `minLength`, nor over the track), and as far along the track as the content has scrolled.
 */
export function thumbGeometry(metrics: ScrollMetrics, track: number, minLength = 0): ThumbGeometry {
  if (track <= 0) return { start: 0, length: 0 };
  const share = metrics.content > 0 ? Math.min(1, metrics.viewport / metrics.content) : 1;
  const length = Math.min(track, Math.max(Math.min(minLength, track), track * share));
  return { start: (track - length) * scrollFraction(metrics), length };
}

/**
 * The offset a drag of the thumb asks for: `startOffset` (the offset when the press began) moved by
 * `moved` track pixels, each worth the content's scroll room over the room the thumb has to move.
 */
export function dragScroll(metrics: ScrollMetrics, startOffset: number, moved: number, track: number, minLength = 0): number {
  const room = track - thumbGeometry(metrics, track, minLength).length;
  if (room <= 0) return clampScroll(metrics, startOffset);
  return clampScroll(metrics, startOffset + (moved * maxScroll(metrics)) / room);
}

/**
 * Which way a press on the track at `point` (along the track) pages: -1 before the thumb, 1 after
 * it, 0 on it.
 */
export function trackPressDirection(thumb: ThumbGeometry, point: number): -1 | 0 | 1 {
  if (point < thumb.start) return -1;
  if (point > thumb.start + thumb.length) return 1;
  return 0;
}

/** The share of the viewport one page moves, so a little of the last page stays in view. */
export const PAGE_FRACTION = 0.9;

/** The offset one page back (`direction` -1) or forward (1) asks for. */
export function pageScroll(metrics: ScrollMetrics, direction: -1 | 1, fraction = PAGE_FRACTION): number {
  return clampScroll(metrics, metrics.offset + direction * metrics.viewport * fraction);
}

/** Pixels per line, for a wheel that reports lines (`deltaMode` 1). */
export const WHEEL_LINE = 40;

/**
 * A wheel or trackpad delta in pixels: `mode` is the DOM `deltaMode` (0 pixels, 1 lines, 2 pages),
 * `page` the length of one page.
 */
export function wheelPixels(delta: number, mode: number, page: number): number {
  if (mode === 1) return delta * WHEEL_LINE;
  if (mode === 2) return delta * page;
  return delta;
}

/**
 * The offset a wheel of `delta` pixels asks for, or `null` when the content is already at its end
 * that way (the wheel then belongs to whatever is around it). It only ever moves the way the delta
 * points, and clamps only at the end it moves towards: a list the remote left past an end (focus
 * scrolling may leave room after the last item) is not pulled back by the wheel.
 */
export function wheelScroll(metrics: ScrollMetrics, delta: number, min = 0.5): number | null {
  if (delta === 0) return null;
  const { offset } = metrics;
  const next = delta > 0 ? Math.min(offset + delta, Math.max(maxScroll(metrics), offset)) : Math.max(offset + delta, Math.min(0, offset));
  return Math.abs(next - offset) < min || (delta > 0 ? next < offset : next > offset) ? null : next;
}

/**
 * When a bar shows: while the pointer is in use, while it scrolls, all the time, or never (nothing is
 * drawn, and the wheel still scrolls).
 */
export type ScrollBarShow = "pointer" | "scroll" | "always" | "never";

/** What decides whether a bar shows. */
export interface ScrollBarVisibility {
  show: ScrollBarShow;
  /** There is something to scroll. */
  scrollable: boolean;
  /** The last input was a pointer (a mouse moved, a wheel turned), not a remote key. */
  pointer: boolean;
  /** The content moved in the last moments, or the bar is being dragged. */
  scrolling: boolean;
  /** The pointer is over the bar. */
  hovered: boolean;
}

/**
 * Whether a bar shows. Never when nothing scrolls, nor with `never`. `always` shows it; `pointer` shows it while the
 * pointer is in use and hides it after a remote key; `scroll` shows it while the content moves or
 * the pointer is over it.
 */
export function scrollBarVisible(state: ScrollBarVisibility): boolean {
  if (!state.scrollable || state.show === "never") return false;
  if (state.show === "always") return true;
  if (state.show === "pointer") return state.pointer;
  return state.scrolling || state.hovered;
}

/** Whether two metrics differ by half a pixel or more anywhere: a change worth drawing. */
export function metricsChanged(a: ScrollMetrics | undefined, b: ScrollMetrics): boolean {
  return !a || Math.abs(a.content - b.content) >= 0.5 || Math.abs(a.viewport - b.viewport) >= 0.5 || Math.abs(a.offset - b.offset) >= 0.5;
}

/** What the wheel events of a gesture come from: a mouse wheel's notches, or a trackpad's fine, frequent deltas. */
export type WheelKind = "notch" | "trackpad";

/** The parts of a DOM `WheelEvent` the wheel math reads. `wheelDeltaX`/`wheelDeltaY` are the legacy deltas some engines still send. */
export interface WheelInput {
  deltaX: number;
  deltaY: number;
  /** 0 pixels, 1 lines, 2 pages. */
  deltaMode: number;
  shiftKey?: boolean;
  wheelDeltaX?: number;
  wheelDeltaY?: number;
}

/**
 * Whether a wheel event is a mouse wheel's notch (to ease towards) or a trackpad's delta (to follow
 * 1:1, the platform's momentum included). Lines and pages are notches; so is a legacy delta in whole
 * steps of 120; without one, a whole delta of 50 pixels or more.
 */
export function wheelKind(e: WheelInput): WheelKind {
  if (e.deltaMode !== 0) return "notch";
  const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
  const legacy = sideways ? e.wheelDeltaX : e.wheelDeltaY;
  if (typeof legacy === "number" && legacy !== 0) return legacy % 120 === 0 ? "notch" : "trackpad";
  const delta = sideways ? e.deltaX : e.deltaY;
  return Number.isInteger(delta) && Math.abs(delta) >= 50 ? "notch" : "trackpad";
}

/**
 * A wheel event's delta along `orientation`, in the event's unit, or 0 when it goes the other way.
 * A column takes the up-and-down wheel; a row takes a sideways swipe, or the wheel with Shift held.
 */
export function wheelAlong(e: WheelInput, orientation: "horizontal" | "vertical"): number {
  const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
  if (orientation === "vertical") return sideways || e.shiftKey ? 0 : e.deltaY;
  if (sideways) return e.deltaX;
  return e.shiftKey ? e.deltaY : 0;
}

/** How long, in milliseconds, a smooth scroll (a wheel notch, a reveal) takes. */
export const SMOOTH_SCROLL = 200;

/**
 * Where a smooth scroll from `from` to `to` is `elapsed` milliseconds in, on an ease-out curve:
 * fast at first, settling at `to` after `duration`.
 */
export function smoothScrollAt(from: number, to: number, elapsed: number, duration = SMOOTH_SCROLL): number {
  if (duration <= 0 || elapsed >= duration) return to;
  const t = Math.max(0, elapsed / duration);
  return from + (to - from) * (1 - (1 - t) ** 3);
}

/**
 * The offset that brings an item (from `start`, `length` long, in content coordinates) into view
 * with `margin` around it, scrolling as little as it can; `null` when it is in view already.
 */
export function revealScroll(metrics: ScrollMetrics, start: number, length: number, margin = 0): number | null {
  const top = metrics.offset;
  const bottom = metrics.offset + metrics.viewport;
  if (start >= top && start + length <= bottom) return null;
  const next = start < top || length + 2 * margin > metrics.viewport ? start - margin : start + length + margin - metrics.viewport;
  const clamped = clampScroll(metrics, next);
  return Math.abs(clamped - metrics.offset) < 0.5 ? null : clamped;
}
export * from "./drag";
