// Focus that lands without a list's own arrows must still be seen, and a long grid makes only the rows
// near the view. Under this adapter the core already brings focus into view however it lands (a key
// into a list the pointer scrolled, focus memory, `useFocus`): each list around it that leaves it out
// of view moves to where its keys would rest it. This extension adds, as adapter-solidtv's `reveal`:
// - `view` and `onScroll`, with which a long Card Grid and Content Rail make only the items near the view;
// - focus revealed again when a list around a just-given focus lays out, until it settles.
// Opt-in: `render(app, renderer, { extensions: [reveal] })`, from `@tv-ui/adapter-lightning/reveal`.
// The `scroll` extension applies it too.
import type { INode } from "@lightningjs/renderer";
import type { HostAdapterExtension, HostView } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";
import { contains, internalOf, metas, sizeOf, type LightningInternal } from "./kit";

const applied = new WeakSet<LightningInternal>();

/**
 * The part of `node` the stage shows along `o` once the lists around it get where they are going, in
 * the node's own pixels from its start: cut by the stage and by each clipping parent.
 */
export function viewOf(k: LightningInternal, node: INode, o: Orientation): HostView {
  const v = o === "vertical";
  const at = k.placeOf(node, o);
  let start = 0;
  let end = v ? k.height() : k.width();
  for (let p = node.parent; p; p = p.parent) {
    if (!metas.get(p)?.clip) continue;
    const from = k.placeOf(p, o);
    start = Math.max(start, from);
    end = Math.min(end, from + sizeOf(p, v));
  }
  return { start: start - at, end: end - at };
}

/** Moves each list around `node` that leaves it out of view to where its keys would rest it. */
export function revealNode(k: LightningInternal, node: INode): void {
  let child = node;
  for (let list = k.kitParent(node); list; child = list, list = k.kitParent(list)) {
    if (!metas.get(list)?.content) continue;
    const next = k.restingOffset(list, child);
    if (next !== null) k.setOffset(list, next, true);
  }
}

/**
 * Adds the adapter's `view` and `onScroll` (a long Card Grid or Content Rail makes only the items
 * near the view with them), and reveals a just-given focus again when a list around it lays out.
 * `scroll` applies it too.
 */
export const reveal: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  if (applied.has(k)) return adapter;
  applied.add(k);
  const listeners = new Set<() => void>();
  let queued = false;
  const scrolled = () => {
    if (queued || listeners.size === 0) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      listeners.forEach((fn) => fn());
    });
  };
  let fresh: INode | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;
  const { scrolled: prevScrolled, laidOut: prevLaidOut, focused: prevFocused } = k.hooks;
  const prevSettle = k.settle;
  k.settle = () => {
    prevSettle?.();
    fresh = undefined;
  };
  k.hooks.scrolled = () => {
    prevScrolled?.();
    scrolled();
  };
  k.hooks.laidOut = (list) => {
    prevLaidOut?.(list);
    if (fresh && contains(list, fresh)) revealNode(k, fresh);
    scrolled();
  };
  k.hooks.focused = (node, byPointer) => {
    prevFocused?.(node, byPointer);
    clearTimeout(settle);
    fresh = byPointer || !node ? undefined : node;
    if (fresh) settle = setTimeout(() => (fresh = undefined), 2000);
  };
  return {
    ...adapter,
    view: (node, o) => viewOf(k, node as INode, o),
    onScroll(callback) {
      listeners.add(callback);
      return () => void listeners.delete(callback);
    },
  };
};
