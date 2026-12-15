/** @jsxImportSource @solidtv/solid */
// The focus-scope extension: what dialogs, sheets, popovers, tooltips and notifications need on top
// of the overlay: a box that hears the keys its focused nodes leave (Back closes a layer) and keeps
// the arrows in, the stage's size, and the focused node (to give focus back). It also gives the kit's
// tree (`parentNode`, `childNodes`) and the instant focus an app's focus memory uses. Opt-in:
// `createRendererWith([overlay, focusScope], options, target)`, from
// `@tv-ui/adapter-solidtv/focus-scope`.
import { omit, onCleanup, runWithOwner, untrack, type Element } from "solid-js";
import { ElementNode, activeElement } from "@solidtv/solid";
import { isEditingText, isExternalTarget, type FocusOptions, type FocusScopeProps, type HostAdapterExtension } from "@tv-ui/base";
import { Box, boxForwardFocus, firstFocusable } from "./host";
import { setHoverScope } from "./pointer-extension";
import { toHostKey, type KeyLike } from "./text";
import { viewport } from "./viewport";
import { instantly } from "./instant";
import { listHooks } from "./list-hooks";

export { viewport };

const ARROWS = new Set(["Left", "Right", "Up", "Down"]);

// Global FocusScopes: hear keys even when nothing in the app has focus (`activeNode() === null`).
const globalScopes: FocusScopeProps[] = [];
function onGlobalKey(e: KeyboardEvent): void {
  if (activeNode() !== null || isExternalTarget(e.target, true)) return;
  const hostKey = toHostKey(e);
  for (let i = globalScopes.length - 1; i >= 0; i--) {
    const scope = globalScopes[i]!;
    if (scope.ignoreWhileEditing !== false && isEditingText()) continue;
    if (scope.onKeyDown && runWithOwner(null, () => scope.onKeyDown!(hostKey)) === true) {
      e.preventDefault();
      return;
    }
  }
}

function registerGlobal(props: FocusScopeProps): void {
  if (typeof document === "undefined" || typeof document.addEventListener !== "function") return;
  if (globalScopes.length === 0) document.addEventListener("keydown", onGlobalKey);
  globalScopes.push(props);
  onCleanup(() => {
    const i = globalScopes.indexOf(props);
    if (i >= 0) globalScopes.splice(i, 1);
    if (globalScopes.length === 0) document.removeEventListener("keydown", onGlobalKey);
  });
}

/**
 * A box that holds focus for a layer: the focus manager bubbles a key up the focus path, so its
 * `onKeyPress` hears every key the nodes inside it left, and with `trap` it keeps the arrows (a
 * list at its end would otherwise hand them on). With `global`, it also hears keys when nothing in
 * the app has focus (unless a text input is actively being edited). Focus entering or leaving it
 * reaches `onFocusChanged`, as on every node of the focus path.
 */
export function FocusScope(props: FocusScopeProps): Element {
  if (untrack(() => props.global)) registerGlobal(props);
  let nodeRef: ElementNode | undefined;
  onCleanup(() => {
    if (nodeRef) setHoverScope(nodeRef, undefined);
  });
  const rest = omit(props, "trap", "global", "ignoreWhileEditing", "onKeyDown", "onFocusWithin", "onHoverWithin", "onKeyPress", "onFocusChanged", "ref");
  return (
    <Box
      {...rest}
      ref={(n: ElementNode) => {
        nodeRef = n;
        setHoverScope(n, props.onHoverWithin ? (on, target) => props.onHoverWithin?.(on, target) : undefined);
        if (typeof props.ref === "function") (props.ref as (el: ElementNode) => void)(n);
      }}
      onKeyPress={function (this: ElementNode, e: unknown, mapped?: string, ...args: unknown[]) {
        if ((props.onKeyPress as Function | undefined)?.call(this, e, mapped, ...args)) return true;
        if ((props.ignoreWhileEditing ?? !!props.global) && isEditingText()) return !!props.trap && ARROWS.has(mapped ?? "");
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

/** The node above `node`: @solidtv/solid's tree is the kit's. */
export const parentNode = (node: unknown) => (node as ElementNode).parent ?? null;

/** The nodes under `node`, in order. */
export const childNodes = (node: unknown) => (node as ElementNode).children as readonly ElementNode[];

/**
 * Moves the focus; with `instant`, at once: no transition runs, and the reveal (when the app has it)
 * places the lists around the node at once too, now and when they lay out.
 */
export function focus(node: unknown, options?: FocusOptions): void {
  const n = node as ElementNode;
  if (!options?.instant) return n.setFocus();
  instantly(() => {
    listHooks.instant?.(n);
    n.setFocus();
  });
}

/** Adds `FocusScope`, `viewport`, `activeNode`, `hasFocusable`, `parentNode`, `childNodes`, and `focus` with `instant`. */
export const focusScope: HostAdapterExtension = (adapter) => ({ ...adapter, FocusScope, viewport, activeNode, hasFocusable, parentNode, childNodes, focus });
