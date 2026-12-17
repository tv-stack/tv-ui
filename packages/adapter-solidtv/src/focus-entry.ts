// The focus-entry extension: after the pointer scrolled a list (the wheel, a bar, a drag, a swipe),
// the next arrow focuses what shows instead of going back to what the pointer scrolled away.
// - A key that enters a list the pointer scrolled lands on its item that shows in full nearest the
//   focus it comes from (the same column, else the closest to the view), without scrolling it,
//   instead of scrolling back to the item the list remembered.
// - When the pointer scrolled a vertical list (a page, a grid) so the focused row no longer shows in
//   full, any arrow focuses a row that shows in full, the one nearest the focus (the first at the top
//   when the focus is above the view, the last at the bottom when it is below), and in it the item a
//   key entering that row lands on when it shows in full (a grid's column, a tab bar's active tab),
//   else the card that shows in full nearest the focus's column. Nothing scrolls back.
// - When the pointer scrolled the list that holds the focus along its line (a rail run sideways) so
//   the focused item no longer shows in full, an arrow along that line lands on the item that shows in
//   full nearest it (off the view's start: the first that shows; off its end: the last), and goes no
//   further: the next arrow moves on from there. Up and Down out of a rail still leave it.
// - A list with `fixedFocus` takes, in each case, the item (or row) that shows in full nearest the
//   place it keeps its focus at: the list then moves only the few pixels that put it there, and its
//   focus mask slides to it.
// - A list with `scrollMargin` (and the `scrollMargin` extension) counts only what shows in full
//   between its margins: a row under a header over the page, or in the room kept at the bottom, does
//   not show for this, so the focus lands clear of them and the list does not move.
// Where nothing shows in full, the default stays: the key goes on from the focus and scrolls to it.
// Once focus is in, keys move and scroll as they always do.
// Opt-in, after `scroll`:
// `createRendererWith([scroll, nearestVisible], options, target)`, from
// `@tv-ui/adapter-solidtv/focus-entry`. Runs on the first key after a pointer scroll only.
import { ElementNode, activeElement } from "@solidtv/solid";
import type { HostAdapterExtension } from "@tv-ui/base";
import { boxForwardFocus, firstFocusable } from "./host";
import { setKeyEntry } from "./scroll";
import { fixedSlot, isList, orientationOf, placeOf, restingMetrics, sizeOf, view, zoneOf } from "./view";
import type { Orientation } from "@tv-ui/core";
import { microtask } from "@tv-ui/core";

/** Whether giving `child` focus lands on something: a focusable itself, or one inside it. */
const takesFocus = (child: ElementNode) => !child.skipFocus && (!!child.onEnter || !!firstFocusable(child) || (child.forwardFocus !== undefined && child.children.length > 0));

/** The child of `list` that shows in full nearest `center` (a stage position along the list), if one does. */
function nearestShown(list: ElementNode, o: Orientation, center: number): number {
  const view = zoneOf(list, o);
  const size = sizeOf(o);
  let best = -1;
  let distance = Infinity;
  list.children.forEach((child, i) => {
    if (!(child instanceof ElementNode) || !takesFocus(child)) return;
    const start = placeOf(child, o);
    const end = start + ((child[size] as number) || 0);
    if (start < view.at - 0.5 || end > view.end + 0.5) return;
    const d = Math.abs((start + end) / 2 - center);
    if (d < distance) [best, distance] = [i, d];
  });
  return best;
}

/** The focused node's center on the stage along `o`. */
const centerOf = (node: ElementNode, o: Orientation) => placeOf(node, o) + ((node[sizeOf(o)] as number) || 0) / 2;

/**
 * The center, on the stage along the list's line, of the place a list with `fixedFocus` keeps its
 * focus at (where its slot's child shows with the list at its start), as the list now sits; `null`
 * without fixed focus.
 */
function slotCenter(list: ElementNode, o: Orientation): number | null {
  const slot = fixedSlot(list);
  const kid = slot === null ? undefined : (list.children[Math.min(slot, list.children.length - 1)] as ElementNode | undefined);
  if (!kid) return null;
  return centerOf(kid, o) + restingMetrics(list, o).offset;
}

/**
 * Each list the pointer scrolled that does not hold the focus gets, as the child a key entering it
 * lands on, the one that shows in full nearest the focus (the same column or row, else the closest
 * to the view).
 */
function enterNearest(moved: Set<ElementNode>, focused: ElementNode): void {
  const path = new Set<ElementNode>();
  for (let list = focused.parent; list; list = list.parent) path.add(list);
  for (const list of moved) {
    if (path.has(list)) continue;
    const o = orientationOf(list);
    // With fixed focus, the item at the focus's place: the list then barely moves to hold it there.
    const index = nearestShown(list, o, slotCenter(list, o) ?? centerOf(focused, o));
    if (index >= 0) list.selected = index;
  }
}

/** A focusable's box on the stage, where the lists around it are going. */
interface Place {
  node: ElementNode;
  top: number;
  bottom: number;
  center: number;
}

/** Whether `node` shows in full along `o`: the stage and every clipping parent leave all of it. */
function inFull(node: ElementNode, o: Orientation): boolean {
  const shown = view(node, o);
  return shown.start <= 0.5 && shown.end >= ((node[sizeOf(o)] as number) || 0) - 0.5;
}

/** The focusables under `node` (what a key can focus: a kit Focusable, a node with `onEnter`) that show in full in `[top, bottom]`. */
function shownFocusables(node: ElementNode, top: number, bottom: number, out: Place[]): Place[] {
  for (const child of node.children) {
    if (!(child instanceof ElementNode) || child.skipFocus || child.alpha === 0 || child.hidden) continue;
    if (isList(child) || child.forwardFocus === boxForwardFocus || !(child.onEnter || child.forwardFocus !== undefined)) {
      shownFocusables(child, top, bottom, out);
      continue;
    }
    // A row a long grid has not made holds a 0x0 stand-in: it shows nothing.
    if (!child.width || !child.height) continue;
    const at = placeOf(child, "vertical");
    if (at < top - 0.5 || at + child.height > bottom + 0.5 || !inFull(child, "vertical") || !inFull(child, "horizontal")) continue;
    out.push({ node: child, top: at, bottom: at + child.height, center: centerOf(child, "horizontal") });
  }
  return out;
}

/**
 * The focusable an arrow lands on when the pointer scrolled the focused row out of view: in the
 * outermost vertical list the pointer scrolled that holds the focus, the row that shows in full
 * nearest the focus, and in it the item its list remembers when that shows in full (a grid's column,
 * a tab bar's active tab), else the focusable nearest the focus's column. A row is the focusables
 * level with the first at the top (the focus above the view) or the last at the bottom (below it);
 * one cut by the view's edge does not show in full, so the next one in is taken. `undefined` while
 * the focused row shows in full, or when no row does.
 */
function nearestRow(moved: Set<ElementNode>, focused: ElementNode): ElementNode | undefined {
  let page: ElementNode | undefined;
  for (let list = focused.parent; list; list = list.parent) if (moved.has(list) && orientationOf(list) === "vertical") page = list;
  if (!page) return undefined;
  const area = zoneOf(page, "vertical");
  const top = placeOf(focused, "vertical");
  const height = focused.height || 0;
  if (top >= area.at - 0.5 && top + height <= area.end + 0.5 && inFull(focused, "vertical")) return undefined;
  const shown = shownFocusables(page, area.at, area.end, []);
  if (!shown.length) return undefined;
  // The row nearest the focus's place with fixed focus (the page then barely moves to hold it
  // there), else the first row when the focus is above the middle of the view and the last below it.
  const aim = slotCenter(page, "vertical") ?? (top + height / 2 < (area.at + area.end) / 2 ? area.at : area.end);
  const off = (p: Place) => Math.abs((p.top + p.bottom) / 2 - aim);
  const edge = shown.reduce((a, b) => (off(b) < off(a) ? b : a));
  const row = shown.filter((p) => p.top < edge.bottom && p.bottom > edge.top);
  const column = centerOf(focused, "horizontal");
  const nearest = row.reduce((a, b) => (Math.abs(b.center - column) < Math.abs(a.center - column) ? b : a)).node;
  return remembered(nearest, page, row) ?? nearest;
}

/**
 * The item the list around `node` (inside `page`) remembers, when it is in `row`: where a key that
 * enters that list lands. A grid remembers the focus's column, a tab bar its active tab, and a rail
 * the pointer scrolled the card that shows nearest the focus (set just before, by `enterNearest`).
 */
function remembered(node: ElementNode, page: ElementNode, row: Place[]): ElementNode | undefined {
  let list = node.parent;
  while (list && list !== page && !isList(list)) list = list.parent;
  if (!list || list === page) return undefined;
  const kept = list.children[list.selected ?? 0];
  for (const p of row) for (let n: ElementNode | undefined = p.node; n && n !== list; n = n.parent) if (n === kept) return p.node;
  return undefined;
}

/**
 * The child an arrow along a list lands on when the pointer scrolled that list so its focused child
 * no longer shows in full (a rail the wheel or a drag ran on): the child that shows in full nearest
 * the focus's place, which is the slot with `fixedFocus`, else where the focused child sits (off the
 * view's start: the first that shows; off its end: the last). Only the innermost list along the
 * key's line counts: a key that leaves the list (Up and Down out of a rail) goes on as always.
 * `undefined` while the focused child shows in full, or when no child does.
 */
function nearestAlong(moved: Set<ElementNode>, focused: ElementNode, key: string): ElementNode | undefined {
  const o: Orientation = key === "ArrowLeft" || key === "ArrowRight" ? "horizontal" : "vertical";
  for (let child = focused, list = focused.parent; list; child = list, list = list.parent) {
    if (!isList(list) || orientationOf(list) !== o) continue;
    if (!moved.has(list) || inFull(child, o)) return undefined;
    const index = nearestShown(list, o, slotCenter(list, o) ?? centerOf(child, o));
    if (index < 0) return undefined;
    list.selected = index;
    return list.children[index] as ElementNode;
  }
  return undefined;
}

/**
 * The first key after the pointer scrolled: each list the pointer scrolled that does not hold the
 * focus enters on what shows, and an arrow whose focused row the pointer scrolled away focuses the
 * nearest row that shows instead and goes no further (returns `true`). The key stops before the focus
 * manager (on the document) but still reaches the window's other listeners, and the focus moves
 * after them, so `focusVisible` shows the ring again in the same press. Otherwise the list that holds
 * the focus is left to the key, which goes on from the focused item as if it showed.
 */
function entry(moved: Set<ElementNode>, e: KeyboardEvent): boolean {
  const focused = activeElement() as ElementNode | undefined;
  if (!(focused instanceof ElementNode)) return false;
  enterNearest(moved, focused);
  const target = e.key.startsWith("Arrow") ? (nearestRow(moved, focused) ?? nearestAlong(moved, focused, e.key)) : undefined;
  if (!target) return false;
  e.preventDefault();
  e.stopPropagation();
  microtask(() => target.setFocus());
  return true;
}

/**
 * Adds the nearest-visible focus to the `scroll` extension (put it after `scroll`): after the pointer
 * scrolled a list, a key that enters it focuses what shows there instead of scrolling back to the
 * item the list remembered, an arrow from a row the pointer scrolled out of view focuses the
 * nearest row that shows in full, and an arrow along a list the pointer ran the focused item out of
 * lands on the item that shows in full nearest it, all without scrolling back. Without it, the remembered item is focused
 * and scrolled to where keys rest it, and a key goes on from the focused item even when the pointer
 * scrolled it away.
 */
export const nearestVisible: HostAdapterExtension = (adapter) => {
  setKeyEntry(entry);
  return adapter;
};
