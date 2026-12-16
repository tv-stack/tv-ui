// Resizable split pane layout arithmetic and accessibility labels. Plain functions, no Solid.

/** Constraints for a two-pane split container along its axis, in stage pixels. */
export interface SplitPaneBounds {
  /** Total length of the split container along its axis. */
  total: number;
  /** Minimum size of the first pane. Default `0`. */
  min?: number;
  /** Maximum size of the first pane. Default `Infinity`. */
  max?: number;
  /** Minimum size of the second pane. Default `0`. */
  minSecond?: number;
  /** Thickness of the draggable divider between the panes. Default `0`. */
  handleSize?: number;
}

/** Resolved pixel sizes for both panes and the divider. */
export interface SplitPaneSizes {
  first: number;
  second: number;
  handle: number;
}

/** Clamps the first pane's `size` within `bounds`, respecting both panes' minimums and `max`. */
export function clampSplitSize(size: number, bounds: SplitPaneBounds): number {
  const total = Number.isFinite(bounds.total) ? Math.max(0, bounds.total) : 0;
  const handle = Number.isFinite(bounds.handleSize) ? Math.max(0, bounds.handleSize!) : 0;
  const available = Math.max(0, total - handle);
  const min = Number.isFinite(bounds.min) ? Math.max(0, bounds.min!) : 0;
  const minSecond = Number.isFinite(bounds.minSecond) ? Math.max(0, bounds.minSecond!) : 0;
  const max = bounds.max !== undefined && Number.isFinite(bounds.max) ? bounds.max : Infinity;
  const lo = Math.min(min, available);
  const maxBySecond = Math.max(0, available - minSecond);
  const hi = Math.max(lo, Math.min(max, maxBySecond, available));
  const safe = Number.isFinite(size) ? size : lo;
  return Math.round(Math.min(hi, Math.max(lo, safe)));
}

/** Resolves the clamped pixel lengths of the first pane, the divider, and the second pane. */
export function splitPaneSizes(size: number, bounds: SplitPaneBounds): SplitPaneSizes {
  const total = Number.isFinite(bounds.total) ? Math.max(0, bounds.total) : 0;
  const handle = Number.isFinite(bounds.handleSize) ? Math.max(0, bounds.handleSize!) : 0;
  const available = Math.max(0, total - handle);
  const first = clampSplitSize(size, bounds);
  return { first, second: Math.max(0, available - first), handle };
}

/** Steps the first pane's `size` by `delta` pixels and clamps it within `bounds`. */
export function stepSplitSize(size: number, delta: number, bounds: SplitPaneBounds): number {
  return clampSplitSize(size + delta, bounds);
}

/** Accessible label for a split divider: `"Inspector splitter, 30%"`. */
export function splitPaneLabel(label: string, first: number, total: number): string {
  const pct = total > 0 ? Math.round((first / total) * 100) : 0;
  return `${label}, ${pct}%`;
}
