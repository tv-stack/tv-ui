// How far a list's eased scroll may trail where its keys sent it. A held key sends the scroll on
// before it gets where the last key sent it, and on a slow TV, whose frames are long, each new target
// restarts the ease from where it is: the row falls further and further behind the focus, and after
// the key is let go the focus (a fixed focus ring) sits between items until it catches up. The
// adapters start each new scroll no further back than `SCROLL_LAG` steps from its target.

/** How many steps (the distance of the latest key's scroll) a list's scroll may trail its target. */
export const SCROLL_LAG = 2;

/**
 * Where a list's scroll, now at `current`, starts its ease to `next`, the target after `previous`:
 * `current` while it trails `next` by at most `lag` times the step from `previous` to `next`,
 * otherwise that far back from `next`. A scroll that turns back (the step goes the other way) or one
 * already ahead of `previous` keeps `current`.
 */
export function catchUp(current: number, previous: number, next: number, lag = SCROLL_LAG): number {
  const step = next - previous;
  if (!step) return current;
  return (next - current) / step > lag ? next - lag * step : current;
}
