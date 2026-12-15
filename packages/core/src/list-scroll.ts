// Where a list that scrolls by offset goes for its focused item to show. Numbers in, numbers out:
// the caller measures its own nodes along the list's axis.

/**
 * When a list scrolls to keep the focused child in view: `auto` brings it to the list's start (and
 * stops at the list's end), `always` to the start whatever is left after it, `edge` moves only as far
 * as it takes to show it, `none` never moves.
 */
export type ListScroll = "auto" | "edge" | "always" | "none";

/** A list along its axis, in stage pixels. */
export interface ListExtent {
  /** Where its first child starts inside it. */
  start: number;
  /** Where its last child ends inside it, with the end padding. */
  length: number;
  /** Where the list's box starts. */
  origin: number;
  /** Where the part that can show ends: its clipping parent's end, else the stage's. */
  end: number;
  /** The space it keeps after its last child at that end. */
  trail: number;
  /** How much of it shows. */
  view: number;
  /** The furthest it scrolls. */
  max: number;
  /** Something other than its own box cuts the view. */
  cut: boolean;
}

/**
 * The extent of a list whose box is `own` long: its view is its own box, unless its children reach
 * past `end`, where it is cut.
 */
export function listExtent(own: number, start: number, length: number, origin: number, end: number, trail: number): ListExtent {
  const fits = origin + length <= end + 0.5;
  const cutAt = end - origin - trail;
  const view = fits ? own : Math.min(own, cutAt);
  return { start, length, view, max: Math.max(0, length - view), origin, end, trail, cut: !fits && cutAt <= own };
}

/**
 * The offset a list at `offset` scrolls to when the focus moves to a child `size` long at `at`
 * (`first`: its first child), as its `scroll` says.
 */
export function listOffset(scroll: Exclude<ListScroll, "none">, offset: number, at: number, size: number, first: boolean, list: ListExtent): number {
  const { view } = list;
  if (list.length <= view + 0.5) return 0;
  if (scroll === "edge") {
    if (at < offset) offset = first ? 0 : at;
    else if (at + size > offset + view) offset = at + size - view;
  } else offset = at - list.start;
  return scroll === "always" ? offset : Math.min(Math.max(0, offset), list.max);
}
