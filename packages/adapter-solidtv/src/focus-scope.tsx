/** @jsxImportSource @solidtv/solid */
// The focus-scope extension: what dialogs, sheets, popovers, tooltips and notifications need on top
// of the overlay: a box that hears the keys its focused nodes leave (Back closes a layer) and keeps
// the arrows in, the stage's size, and the focused node (to give focus back). Opt-in:
// `createRendererWith([overlay, focusScope], options, target)`, from
// `@tv-ui/adapter-solidtv/focus-scope`.
import { omit, runWithOwner, type Element } from "solid-js";
import { ElementNode, activeElement } from "@solidtv/solid";
import type { FocusScopeProps, HostAdapterExtension } from "@tv-ui/base";
import { Box, boxForwardFocus, firstFocusable } from "./host";
import { toHostKey, type KeyLike } from "./text";
import { viewport } from "./viewport";

export { viewport };

const ARROWS = new Set(["Left", "Right", "Up", "Down"]);

/**
 * A box that holds focus for a layer: the focus manager bubbles a key up the focus path, so its
 * `onKeyPress` hears every key the nodes inside it left, and with `trap` it keeps the arrows (a
 * list at its end would otherwise hand them on). Focus entering or leaving it reaches
 * `onFocusChanged`, as on every node of the focus path.
 */
export function FocusScope(props: FocusScopeProps): Element {
  const rest = omit(props, "trap", "onKeyDown", "onFocusWithin", "onKeyPress", "onFocusChanged");
  return (
    <Box
      {...rest}
      onKeyPress={function (this: ElementNode, e: unknown, mapped?: string, ...args: unknown[]) {
        if ((props.onKeyPress as Function | undefined)?.call(this, e, mapped, ...args)) return true;
        if (props.onKeyDown && e && runWithOwner(null, () => props.onKeyDown!(toHostKey(e as KeyLike))) === true) {
          (e as { preventDefault?: () => void }).preventDefault?.();
          return true;
        }
        return !!props.trap && ARROWS.has(mapped ?? "");
      }}
      onFocusChanged={function (this: ElementNode, hasFocus: boolean, ...args: unknown[]) {
        (props.onFocusChanged as Function | undefined)?.call(this, hasFocus, ...args);
        if (props.onFocusWithin) runWithOwner(null, () => props.onFocusWithin!(hasFocus));
      }}
    />
  );
}

/**
 * The focused node, or null. A node taken off the stage (its card went while focused) keeps
 * `activeElement` until something else takes the focus, but no longer has it: null then.
 */
export const activeNode = () => {
  const node = activeElement();
  for (let n = node; n?.parent; n = n.parent) if (!n.parent.children.includes(n)) return null;
  return node ?? null;
};

/** Whether focusing the node lands on a focusable: the node itself (a Focusable, a list), or one inside a box. */
export function hasFocusable(node: unknown): boolean {
  const n = node as ElementNode;
  if (n.skipFocus) return false;
  if (n.forwardFocus === boxForwardFocus) return !!firstFocusable(n);
  return !!(n.onEnter || n.forwardFocus !== undefined);
}

/** Adds `FocusScope`, `viewport`, `activeNode` and `hasFocusable`. */
export const focusScope: HostAdapterExtension = (adapter) => ({ ...adapter, FocusScope, viewport, activeNode, hasFocusable });
