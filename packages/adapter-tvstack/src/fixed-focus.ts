// Fixed focus: a list with `fixedFocus` keeps the focused child at one place on screen and scrolls
// under it, and tells a focus mask (`onFocusPlace`) where the focus shows, as under adapter-solidtv.
// A key that moves the focus in such a list moves the row, not the focus, until the list cannot
// scroll further (near its start and its end); focus that enters it, or comes back on Back, is
// brought to its place the same way, and a click leaves it where it is. Event-driven: it runs once per
// focus change and per list move, never per frame on its own.
// Opt-in: `render(app, renderer, { extensions: [fixedFocus] })`, from `@tv-ui/adapter-tvstack/fixed-focus`.
// Without it, `fixedFocus` is ignored (the list scrolls as its `scroll` says) and no place is reported.
import type { Node } from "@tv-stack/renderer";
import type { FocusPlace, HostAdapterExtension } from "@tv-ui/base";
import { call as kitCall, contains, internalOf, metas, startOf, type Meta, type TvStackInternal } from "./kit";
import { reveal } from "./reveal";

/** The slot a list with `fixedFocus` keeps the focus at, or null without it. */
export const fixedSlot = (m: Meta | undefined): number | null => {
  const fixed = m?.content && !m.virtual ? (m.props.fixedFocus as boolean | number | undefined) : undefined;
  return fixed === undefined || fixed === false ? null : fixed === true ? 0 : Math.max(0, fixed);
};

/** Where a list with `fixedFocus` rests for `child` to sit at its slot, as far as its ends allow. */
function fixedOffset(k: TvStackInternal, list: Node, m: Meta, slot: number, child: Node): number {
  const g = k.geometry(list);
  if (g.view <= 0 || g.length <= g.view + 0.5) return 0;
  const kids = m.content!.children;
  return Math.min(Math.max(0, startOf(child, m.vertical) - startOf(kids[Math.min(slot, kids.length - 1)]!, m.vertical)), g.max);
}

// Where each list last showed its focused child along its line, from its own start as it rests.
const shownAt = new WeakMap<Node, number>();

/**
 * Tells a list's focus mask where the focused node shows once the scrolls get where they are going, in
 * the list's own box as it rests: the focused node itself, not only the list's child that holds it (a
 * card in a grid's row, the thumbnail of a row with text beside it). A node of no size (a windowed
 * row's stand-in, which hands the focus on to its row once made) reports nothing.
 */
function report(list: Node, m: Meta, child: Node, focused: Node, instant: boolean): void {
  shownAt.set(list, startOf(child, m.vertical) - m.offset);
  const call = m.props.onFocusPlace as ((place: FocusPlace | null) => void) | undefined;
  if (!call || !focused._w || !focused._h) return;
  let x = 0;
  let y = 0;
  for (let n: Node | null = focused; n && n !== list; n = n.parent) {
    const outer: Meta | undefined = n.parent ? metas.get(n.parent) : undefined;
    // A list's content sits where its scroll is going, back from the list's start along its axis.
    if (outer?.content === n) {
      if (outer.vertical) y -= outer.offset;
      else x -= outer.offset;
    } else {
      x += startOf(n, false);
      y += startOf(n, true);
    }
  }
  kitCall(() => call({ x, y, width: focused._w, height: focused._h, instant }));
}

/** The lists with `fixedFocus` around `node`, each with its child that holds it. */
function fixedAround(k: TvStackInternal, node: Node | null): [Node, Meta, number, Node][] {
  const out: [Node, Meta, number, Node][] = [];
  let child = node;
  for (let list = node && k.kitParent(node); child && list; child = list, list = k.kitParent(list)) {
    const m = metas.get(list);
    const slot = fixedSlot(m);
    if (slot !== null && m!.content!.children.includes(child)) out.push([list, m!, slot, child]);
  }
  return out;
}

const applied = new WeakSet<TvStackInternal>();

/**
 * Turns on `fixedFocus` and `onFocusPlace` on the adapter's lists: the focus stays at the list's slot
 * while the list scrolls under it, and a focus mask hears where it shows. It applies `reveal` too.
 */
export const fixedFocus: HostAdapterExtension = (adapter) => {
  // As under adapter-solidtv, the reveal comes with it (`view`, `onScroll`, `listState`, `restoreList`).
  adapter = reveal(adapter);
  const k = internalOf(adapter);
  if (applied.has(k)) return adapter;
  applied.add(k);
  // The focus as this extension last saw it: a list that scrolls while the focus has not moved was
  // moved by the pointer (the wheel, a drag, a bar), and its mask follows the focused child at once.
  let last: Node | null = null;
  // While this extension scrolls a list itself, the place it reports is the one that counts.
  let holding = false;
  // With `scrollPastEnd`, a list runs on until its last child sits at its slot: the keys, the wheel,
  // a drag, a bar and the focus memory all read that end from the list's geometry.
  const geometry = k.geometry;
  k.geometry = (list) => {
    const g = geometry(list);
    const m = metas.get(list);
    const slot = fixedSlot(m);
    const kids = m?.content?.children;
    if (slot === null || !m!.props.scrollPastEnd || !kids?.length) return g;
    const reach = startOf(kids[kids.length - 1]!, m!.vertical) - startOf(kids[Math.min(slot, kids.length - 1)]!, m!.vertical);
    return reach > g.max ? { ...g, max: reach, length: reach + g.view } : g;
  };
  const { focused: prevFocused, scrolled: prevScrolled, laidOut: prevLaidOut } = k.hooks;
  const hold = (node: Node | null, byPointer: boolean, instant: boolean) => {
    holding = true;
    try {
      holdAll(node, byPointer, instant);
    } finally {
      holding = false;
    }
  };
  const holdAll = (node: Node | null, byPointer: boolean, instant: boolean) => {
    for (const [list, m, slot, child] of fixedAround(k, node)) {
      // A click leaves the list where it is: the focus mask goes to the card it pressed.
      if (!byPointer) {
        const offset = fixedOffset(k, list, m, slot, child);
        if (Math.abs(offset - m.offset) >= 0.5) k.setOffset(list, offset, !instant);
      }
      if (node) report(list, m, child, node, instant);
    }
  };
  k.hooks.focused = (node, byPointer, instant) => {
    prevFocused?.(node, byPointer, instant);
    // The lists the focus left show no mask.
    for (let p = last && k.kitParent(last); p; p = k.kitParent(p)) {
      const call = metas.get(p)?.props.onFocusPlace as ((place: null) => void) | undefined;
      if (call && !(node && contains(p, node))) kitCall(() => call(null));
    }
    last = node;
    hold(node, byPointer, !!instant);
  };
  k.hooks.scrolled = (list) => {
    prevScrolled?.(list);
    const m = list && metas.get(list);
    if (holding || !m || !last || k.focused() !== last || fixedSlot(m) === null || !contains(list!, last)) return;
    const child = m.content!.children.find((c) => contains(c, last!));
    if (child) report(list!, m, child, last, true);
  };
  k.hooks.laidOut = (list) => {
    prevLaidOut?.(list);
    const m = metas.get(list);
    if (!last || !contains(list, last) || fixedSlot(m) === null) return;
    // Its children took their sizes. A page appended after the focus leaves the focused child where
    // it shows: the row stays (a jump would show cards not made yet), and the next key moves on from
    // there. Children before it that moved it (cards made, the first layout) put it back at once.
    const child = m!.content!.children.find((c) => contains(c, last!));
    const at = shownAt.get(list);
    if (child && at !== undefined && Math.abs(startOf(child, m!.vertical) - m!.offset - at) < 0.5) return;
    hold(last, false, true);
  };
  return adapter;
};
