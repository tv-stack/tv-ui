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
  /**
   * Where the focused row rests. `"margin"` (the default): it moves as little as it takes to stay
   * between the margins. `"center"`: each key puts the focused row (a rail, a grid's row) at the
   * middle of the view; the list never scrolls before its start, and never further than the margins
   * rest its last row, so the first and last rows keep the room they have without it.
   */
  align?: "margin" | "center";
}

/** A `scrollMargin` prop's two sides (a number is both; a side left out is 0) and whether it centres. */
export function scrollMarginOf(margin: number | ScrollMargin | undefined): { start: number; end: number; center: boolean } {
  if (typeof margin === "number") return { start: Math.max(0, margin), end: Math.max(0, margin), center: false };
  return { start: Math.max(0, margin?.start ?? 0), end: Math.max(0, margin?.end ?? 0), center: margin?.align === "center" };
}

/**
 * The scroll offset that puts an item at `at` (of length `size`) at the middle of the view, for a
 * list whose `scrollMargin` has `align: "center"`: never before 0, and never further than the margins
 * rest the list's last item, which ends at `last`, so the last row keeps the room `end` asks for (or
 * the list's end, when that comes first). An item longer than the room between the margins keeps its
 * start `start` in.
 */
export function centerInMargin(at: number, size: number, view: number, max: number, start: number, end: number, last: number): number {
  const next = keepInMargin(at + size / 2 - view / 2, at, size, view, max, start, end);
  return Math.max(0, Math.min(next, max, last - view + end));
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
