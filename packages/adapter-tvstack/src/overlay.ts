// The overlay extension: content drawn above the whole app (menus, popovers), and where a node is on
// the stage. Opt-in, as under adapter-solidtv: `render(app, renderer, { extensions: [overlay] })`,
// from `@tv-ui/adapter-tvstack/overlay`.
import { onCleanup, untrack, type Element } from "solid-js";
import { insert } from "@tv-stack/renderer/solid";
import type { HostAdapterExtension, HostLayout, OverlayProps } from "@tv-ui/base";
import { KitNode, call, internalOf, metas } from "./kit";

/** Adds `Overlay`, `bounds` and `viewport`: what menus, an Input's menus and token previews draw with. */
export const overlay: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  /**
   * Draws its children on the adapter's overlay layer, above the app, at stage coordinates: hit
   * first by the pointer, and a press outside its box calls `onPressOutside`. Higher `layer`s stack above.
   */
  function Overlay(props: OverlayProps): Element {
    untrack(() => {
      const node = new KitNode();
      const m = k.made("overlay", props as Record<string, unknown>, node);
      k.styleBox(node, m, props as Record<string, unknown>);
      insert(node, () => props.children);
      const layer = props.layer ?? 0;
      const above = k.overlayRoot.children.find((o) => (metas.get(o)?.props.layer ?? 0) > layer);
      k.overlayRoot.insert(node, above);
      onCleanup(() => k.overlayRoot.remove(node));
      if (props.onMount) queueMicrotask(() => call(() => props.onMount?.()));
    });
    return undefined;
  }
  const bounds = (node: unknown): HostLayout => {
    const r = k.rect(node as KitNode);
    return { x: r.x, y: r.y, width: r.w, height: r.h };
  };
  return { ...adapter, Overlay, bounds, viewport: () => ({ width: k.stage.width, height: k.stage.height }) };
};
