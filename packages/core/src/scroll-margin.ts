// Scroll margins: the room a list keeps between its focused item and the ends of the part of it that
// shows, as the remote moves the focus. A page that scrolls down keeps the focused row `end` pixels
// clear of the bottom (a peek of the next row), and one that scrolls up keeps it `start` pixels clear
// of the top (a header over the page). Plain math, read by each adapter's `scrollMargin` extension.

/** The room a list keeps before and after its focused item, in pixels along its axis. */
export interface ScrollMargin {
  /** Before the item: from the top of a vertical list's view, the left of a horizontal one's. Default 0. */
  start?: number;
  /** After the item: from the bottom of a vertical list's view, the right of a horizontal one's. Default 0. */
  end?: number;
}

/** A `scrollMargin` prop's two sides: a number is both; a side left out is 0. */
export function scrollMarginOf(margin: number | ScrollMargin | undefined): { start: number; end: number } {
  if (typeof margin === "number") return { start: Math.max(0, margin), end: Math.max(0, margin) };
  return { start: Math.max(0, margin?.start ?? 0), end: Math.max(0, margin?.end ?? 0) };
}

/**
 * The scroll offset, from `offset`, that shows an item at `at` (of length `size`, both from the
 * list's own start) at least `start` from the view's start and `end` from its end, moving as little
 * as it takes, within 0 and `max`. An item longer than the room between the margins keeps its start
 * `start` in. Near the list's ends the clamp wins: the first item stays where the list starts.
 */
export function keepInMargin(offset: number, at: number, size: number, view: number, max: number, start: number, end: number): number {
  let next = offset;
  if (at + size > next + view - end) next = at + size - view + end;
  if (at < next + start) next = at - start;
  return Math.min(max, Math.max(0, next));
}
