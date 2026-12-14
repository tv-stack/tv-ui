// Rows (or a rail's cards) created only near the view: a long grid keeps one empty box per row, as tall
// as the row, so the scroller's length (and a scroll bar's thumb) is the whole grid's, and fills only the
// rows that show, a row's height above and below them, and the rows next to the focus. A rail does the
// same along its row: one box per card, as wide as the card. Where the rows show comes from
// the adapter (`view`, heard again through `onScroll` after a key's scroll, a reveal, a pointer's
// scroll frame or a layout): nothing runs per frame for it. An adapter without them gets every row.
import { createSignal, onCleanup, untrack } from "solid-js";
import { useHost, useViewport, type HostNode } from "@tv-ui/component";
import type { Orientation } from "@tv-ui/core";

export interface RowWindow {
  /** Whether rows are created only near the view (the adapter gives `view` and `onScroll`). */
  readonly windowed: boolean;
  /** Whether row `r` is created now. Reactive. */
  near(r: number): boolean;
  /**
   * The ref of row `r`'s box: `r` is its place, or a function giving it when it moves (a card keyed by
   * id, with items put in front). Call it during the row's setup: the box is forgotten with the row.
   */
  place(r: number | (() => number)): (node: HostNode) => void;
  /** Row `r` holds the focus: it and the rows next to it are created. */
  focus(r: number): void;
  /**
   * A row that is not created took the focus (its stand-in did, say focus given back to a far row):
   * create it, and give the focus to its row once made (`takesFocus`).
   */
  enter(r: number): void;
  /** Whether row `r` was created to take the focus (read once, as it is made), and forgets it. */
  takesFocus(r: number): boolean;
}

/** How long after the last scroll or focus change the rows out of view are made or dropped. */
const SETTLE = 350;

type Range = readonly [number, number];
const within = (r: number, [lo, hi]: Range) => r >= lo && r <= hi;

/**
 * The rows of a grid to create: those that show, the focused one, those within `buffer()` pixels of
 * the view and the rows next to the focus, so an arrow lands on a row that exists and the next rows
 * are there before they show. While the focus moves (a remote key, whose scroll follows it), the rows
 * out of view are made and dropped only once it has settled, so the frames of the key's scroll stay
 * free; until then every row that showed at a place the scroll was sent to stays made, so a held key,
 * whose scroll trails the focus, never shows an empty place where a row was dropped; any other scroll (a wheel, a drag, a swipe and its glide) makes them at once, so a fast glide
 * never shows an empty row. `sizeOf(r)` is row `r`'s box length along `orientation` (`vertical`, a
 * grid's rows, by default; `horizontal` for a rail's cards).
 */
export function useRowWindow(options: { count: () => number; sizeOf: (r: number) => number; buffer: () => number; orientation?: Orientation }): RowWindow {
  const host = useHost();
  const windowed = !!(host.view && host.onScroll);
  const o = options.orientation ?? "vertical";
  const slots = new Map<HostNode, () => number>();
  const [focused, setFocused] = createSignal(0);
  // Before the first reading, the rows that fill the stage from its start, with the buffer.
  const viewport = useViewport();
  const guess = untrack(() => Math.ceil(((o === "vertical" ? viewport().height : viewport().width) + options.buffer()) / Math.max(1, options.sizeOf(1))));
  // The rows that show, and those within the buffer of the view.
  const [shown, setShown] = createSignal<Range>([0, guess]);
  const [buffered, setBuffered] = createSignal<Range>([0, guess]);
  // What was wanted when the focus last settled: the buffered rows and the focus.
  const [settled, setSettled] = createSignal<{ rows: Range; focus: number }>({ rows: [0, guess], focus: 0 });
  // The focus moved in the last moments: the rows out of view wait for it to settle.
  const [moving, setMoving] = createSignal(false);
  // The rows shown at each place the scroll was sent to since the focus started moving. A held
  // key sends the scroll on before it gets anywhere: the row draws somewhere between where it started
  // and where it is going, so every row it passed stays made until the focus settles.
  const [passed, setPassed] = createSignal(new Set<number>());
  let wanted = -1;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const settle = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      setSettled({ rows: untrack(buffered), focus: untrack(focused) });
      setMoving(false);
      setPassed(new Set<number>());
    }, SETTLE);
  };
  const moved = () => {
    if (!untrack(moving)) setMoving(true);
    settle();
  };
  onCleanup(() => clearTimeout(timer));

  const measure = () => {
    const count = options.count();
    const nodes = new Map<number, HostNode>();
    for (const [node, at] of slots) nodes.set(at(), node);
    const first = nodes.get(0);
    const last = nodes.get(count - 1);
    // Not laid out yet: the rows all sit at the start.
    if (!first || (count > 1 && (!last || host.view!(last, o).start === host.view!(first, o).start))) return;
    const buffer = options.buffer();
    let [lo, hi, blo, bhi] = [-1, -2, -1, -2];
    for (let r = 0; r < count; r++) {
      const node = nodes.get(r);
      if (!node) continue;
      const v = host.view!(node, o);
      const height = options.sizeOf(r);
      if (v.end <= -buffer || v.start >= height + buffer) {
        if (blo >= 0) break;
        continue;
      }
      if (blo < 0) blo = r;
      bhi = r;
      if (v.end > 0 && v.start < height) {
        if (lo < 0) lo = r;
        hi = r;
      }
    }
    const same = (a: Range, b: Range) => a[0] === b[0] && a[1] === b[1];
    if (!same(untrack(shown), [lo, hi])) setShown([lo, hi]);
    if (untrack(moving)) {
      const rows = untrack(passed);
      const size = rows.size;
      for (let r = lo; r <= hi; r++) rows.add(r);
      if (rows.size > size) setPassed(new Set(rows));
    }
    if (!same(untrack(buffered), [blo, bhi])) {
      setBuffered([blo, bhi]);
      // At rest the buffer is what is wanted: a later key starts from it, not from an older one.
      if (!untrack(moving)) setSettled({ rows: [blo, bhi], focus: untrack(focused) });
    }
  };
  if (windowed) onCleanup(host.onScroll!(measure));

  return {
    windowed,
    near: (r) => {
      if (!windowed) return true;
      const f = focused();
      if (r === f || within(r, shown())) return true;
      if (!moving() && (within(r, buffered()) || Math.abs(r - f) <= 1)) return true;
      const later = settled();
      return within(r, later.rows) || Math.abs(r - later.focus) <= 1 || passed().has(r);
    },
    place: (r) => {
      const at = typeof r === "number" ? () => r : r;
      let box: HostNode | undefined;
      onCleanup(() => box && slots.delete(box));
      return (node) => void slots.set((box = node), at);
    },
    focus: (r) => {
      if (untrack(focused) === r) return;
      setFocused(r);
      moved();
    },
    enter: (r) => {
      wanted = r;
      setFocused(r);
      moved();
    },
    takesFocus: (r) => {
      if (wanted !== r) return false;
      wanted = -1;
      return true;
    },
  };
}
