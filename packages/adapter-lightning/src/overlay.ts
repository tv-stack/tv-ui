// The overlay extension: content drawn above the whole app (menus, popovers), and where a node is on
// the stage. Opt-in, as under adapter-solidtv and adapter-tvstack:
// `render(app, renderer, { extensions: [overlay] })`, from `@tv-ui/adapter-lightning/overlay`.
import { onCleanup, untrack, type Element } from "solid-js";
import type { INode } from "@lightningjs/renderer";
import type { HostAdapterExtension, HostLayout, OverlayProps } from "@tv-ui/base";
import { call, insert, insertChild, internalOf, metas, removeChild } from "./kit";

/** Adds `Overlay`, `bounds` and `viewport`: what menus, an Input's menus and token previews draw with. */
export const overlay: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  function Overlay(props: OverlayProps): Element {
    untrack(() => {
      const node = k.createBox(0);
      const m = k.made("overlay", props as Record<string, unknown>, node);
      k.styleBox(node, m, props as Record<string, unknown>);
      insert(node, () => props.children);
      const layer = props.layer ?? 0;
      const above = (k.overlayRoot.children as unknown as INode[]).find((o) => (metas.get(o)?.props.layer ?? 0) > layer);
      insertChild(k.overlayRoot, node, above);
      onCleanup(() => removeChild(k.overlayRoot, node));
      if (props.onMount) queueMicrotask(() => call(() => props.onMount?.()));
    });
    return undefined;
  }
  const bounds = (node: unknown): HostLayout => {
    const r = k.rect(node as INode);
    return { x: r.x, y: r.y, width: r.w, height: r.h };
  };
  return { ...adapter, Overlay, bounds, viewport: () => ({ width: k.width(), height: k.height() }) };
};
