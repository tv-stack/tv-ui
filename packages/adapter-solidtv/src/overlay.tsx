/** @jsxImportSource @solidtv/solid */
// The overlay extension: content drawn above the whole app (menus, popovers), and where a node is
// on the stage. Opt-in: `createRendererWith([overlay], options, target)`.
import { onCleanup, runWithOwner, type Element } from "solid-js";
import { Config, ElementNode, insertNode } from "@solidtv/solid";
import type { HostAdapterExtension, HostLayout, OverlayProps } from "@tv-ui/base";
import { viewport } from "./viewport";
import { microtask } from "@tv-ui/core";

const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;

/** Above any zIndex an app is likely to use. */
const OVERLAY_Z = 100000;

/** Is the stage point (x, y) inside `node`'s drawn box? */
const inside = (node: ElementNode, x: number, y: number) => {
  const b = bounds(node);
  return x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;
};

/** Where `node` is on the stage, in stage pixels, as last laid out. */
export function bounds(node: unknown): HostLayout {
  const n = node as ElementNode;
  return { x: (n.lng.absX as number) || 0, y: (n.lng.absY as number) || 0, width: n.width || 0, height: n.height || 0 };
}

/**
 * Leaves an empty node where it is rendered, and puts its content on the app's top node instead, at
 * stage coordinates and on top of everything: drawn last, and hit first by the pointer. A press
 * elsewhere calls `onPressOutside`.
 */
export function Overlay(props: OverlayProps): Element {
  let anchor: ElementNode | undefined;
  let disposed = false;
  const layer = (
    <view
      x={props.x ?? 0}
      y={props.y ?? 0}
      width={props.width ?? 0}
      height={props.height ?? 0}
      zIndex={OVERLAY_Z + (props.layer ?? 0)}
      // The pointer's hit test passes over a node that skips focus: an inert overlay lets presses through.
      skipFocus={!!props.inert}
    >
      {props.children}
    </view>
  ) as unknown as ElementNode;

  // Attached once the anchor is in the tree: up from it to the app's top node.
  const attach = (tries: number) => {
    if (disposed) return;
    const start = (props.anchor as ElementNode | undefined) ?? anchor;
    let top = start;
    while (top?.parent) top = top.parent;
    if (!top || top === start) {
      // Not in a tree yet.
      if (tries > 0) microtask(() => attach(tries - 1));
      return;
    }
    insertNode(top, layer);
    if (props.onMount) runWithOwner(null, () => props.onMount?.());
  };
  // An overlay anchored to a node already in the tree goes on at once: its content can take focus.
  if (props.anchor) attach(0);
  if (!layer.parent) microtask(() => attach(3));

  const outside = (clientX: number, clientY: number) => {
    if (!props.onPressOutside || !layer.parent) return;
    if (!inside(layer, clientX / ratio(), clientY / ratio())) runWithOwner(null, () => props.onPressOutside?.());
  };
  const onMouseDown = (e: MouseEvent) => outside(e.clientX, e.clientY);
  const onTouchStart = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (t) outside(t.clientX, t.clientY);
  };
  const listen = typeof window !== "undefined" && typeof window.addEventListener === "function";
  if (listen) {
    window.addEventListener("mousedown", onMouseDown, true);
    window.addEventListener("touchstart", onTouchStart, { capture: true, passive: true });
  }
  onCleanup(() => {
    disposed = true;
    if (listen) {
      window.removeEventListener("mousedown", onMouseDown, true);
      window.removeEventListener("touchstart", onTouchStart, true);
    }
    const parent = layer.parent;
    if (parent) {
      parent.removeChild(layer);
      layer.destroy();
    }
  });
  return (<view ref={(n: ElementNode) => (anchor = n)} width={0} height={0} skipFocus />) as unknown as Element;
}

/** Adds `Overlay`, `bounds` and `viewport`: what menus, an Input's menus and token previews draw with. */
export const overlay: HostAdapterExtension = (adapter) => ({ ...adapter, Overlay, bounds, viewport });
