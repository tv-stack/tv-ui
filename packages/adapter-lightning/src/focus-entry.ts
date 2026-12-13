// The focus-entry extension: after the pointer scrolled a list (the wheel, a bar, a drag, a swipe),
// the next arrow focuses what shows instead of going back to what the pointer scrolled away, as
// adapter-solidtv's and adapter-tvstack's `nearestVisible`. Opt-in, after `scroll`:
// `render(app, renderer, { extensions: [scroll, nearestVisible] })`, from
// `@tv-ui/adapter-lightning/focus-entry`. Runs on the first key after a pointer scroll only.
import type { INode } from "@lightningjs/renderer";
import type { HostAdapterExtension } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";
import { contains, internalOf, isDisabled, kitChildren, metas, sizeOf, type DomKey, type LightningInternal } from "./kit";
import { viewOf } from "./reveal";

interface Place {
  node: INode;
  top: number;
  bottom: number;
  center: number;
}

function entryFor(k: LightningInternal) {
  const centerOf = (node: INode, o: Orientation) => k.placeOf(node, o) + sizeOf(node, o === "vertical") / 2;
  const area = (list: INode) => {
    const g = k.geometry(list);
    return { at: g.origin, end: g.cut ? g.end : g.origin + g.view };
  };
  const inFull = (node: INode, o: Orientation) => {
    const v = viewOf(k, node, o);
    return v.start <= 0.5 && v.end >= sizeOf(node, o === "vertical") - 0.5;
  };

  function nearestShown(list: INode, o: Orientation, center: number): number {
    const view = area(list);
    let best = -1;
    let distance = Infinity;
    kitChildren(list).forEach((child, i) => {
      if (!k.canTakeFocus(child)) return;
      const start = k.placeOf(child, o);
      const end = start + sizeOf(child, o === "vertical");
      if (start < view.at - 0.5 || end > view.end + 0.5) return;
      const d = Math.abs((start + end) / 2 - center);
      if (d < distance) [best, distance] = [i, d];
    });
    return best;
  }

  function enterNearest(moved: Set<INode>, focused: INode): void {
    for (const list of moved) {
      const m = metas.get(list);
      if (!m?.content || (m.content.children as unknown as INode[]).some((c) => contains(c, focused))) continue;
      const o: Orientation = m.vertical ? "vertical" : "horizontal";
      const index = nearestShown(list, o, centerOf(focused, o));
      if (index >= 0) m.selected = index;
    }
  }

  function shownFocusables(node: INode, top: number, bottom: number, out: Place[]): Place[] {
    for (const child of kitChildren(node)) {
      const m = metas.get(child);
      if (m?.hidden || child.alpha === 0) continue;
      if (m?.kind !== "focusable") {
        shownFocusables(child, top, bottom, out);
        continue;
      }
      const w = sizeOf(child, false);
      const h = sizeOf(child, true);
      if (isDisabled(m) || !w || !h) continue;
      const at = k.placeOf(child, "vertical");
      if (at < top - 0.5 || at + h > bottom + 0.5 || !inFull(child, "vertical") || !inFull(child, "horizontal")) continue;
      out.push({ node: child, top: at, bottom: at + h, center: centerOf(child, "horizontal") });
    }
    return out;
  }

  function remembered(node: INode, page: INode, row: Place[]): INode | undefined {
    let list = k.kitParent(node);
    while (list && list !== page && !metas.get(list)?.content) list = k.kitParent(list);
    if (!list || list === page) return undefined;
    const m = metas.get(list)!;
    const kept = (m.content!.children as unknown as INode[])[m.selected];
    if (!kept) return undefined;
    for (const p of row) if (contains(kept, p.node)) return p.node;
    return undefined;
  }

  function nearestRow(moved: Set<INode>, focused: INode): INode | undefined {
    let page: INode | undefined;
    for (let list = k.kitParent(focused); list; list = k.kitParent(list)) {
      const m = metas.get(list);
      if (moved.has(list) && m?.content && m.vertical) page = list;
    }
    if (!page) return undefined;
    const view = area(page);
    const top = k.placeOf(focused, "vertical");
    const height = sizeOf(focused, true);
    if (top >= view.at - 0.5 && top + height <= view.end + 0.5 && inFull(focused, "vertical")) return undefined;
    const shown = shownFocusables(page, view.at, view.end, []);
    if (!shown.length) return undefined;
    const above = top + height / 2 < (view.at + view.end) / 2;
    const edge = shown.reduce((a, b) => (above ? (b.top < a.top ? b : a) : b.bottom > a.bottom ? b : a));
    const row = shown.filter((p) => (above ? p.top < edge.bottom : p.bottom > edge.top));
    const column = centerOf(focused, "horizontal");
    const nearest = row.reduce((a, b) => (Math.abs(b.center - column) < Math.abs(a.center - column) ? b : a)).node;
    return remembered(nearest, page, row) ?? nearest;
  }

  return (moved: Set<INode>, e: DomKey): boolean => {
    const focused = k.focused();
    if (!focused) return false;
    enterNearest(moved, focused);
    const target = e.key.startsWith("Arrow") ? nearestRow(moved, focused) : undefined;
    if (!target) return false;
    e.preventDefault?.();
    queueMicrotask(() => k.focusNode(target, "show"));
    return true;
  };
}

/**
 * Adds the nearest-visible focus to the `scroll` extension (put it after `scroll`): after the pointer
 * scrolled a list, a key that enters it focuses what shows there instead of scrolling back to the
 * item the list remembered, and an arrow from a row the pointer scrolled out of view focuses the
 * nearest row that shows in full, without scrolling back.
 */
export const nearestVisible: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  k.keyEntry = entryFor(k);
  return adapter;
};
