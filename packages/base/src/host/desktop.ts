// What both browser adapters' opt-in `desktop` extension shares: what an editor-like app on a desktop
// asks of a host and a TV app never does. Plain DOM and the host contract: no renderer.
import { merge, onCleanup, untrack, createComponent, runWithOwner } from "solid-js";
import { isEditingText, TEXT_INPUT_ATTR } from "./dom";
import type { FocusScopeProps, HostAdapter, HostKeyEvent, HostLayout, HostNode } from "./types";
import { microtask } from "@tv-ui/core";

/** What {@link desktopAdapter} needs of an adapter's renderer. */
export interface DesktopPlatform {
  /** Holds a cursor on the canvas, or gives hover's back with none. */
  holdCursor(cursor?: string): void;
  /** The focused node, or null. */
  focused(): HostNode | null;
  /** Where a node is on the stage, in stage pixels. */
  bounds(node: HostNode): HostLayout;
  /** A stage rectangle in the page's (CSS) pixels. */
  toPage(rect: HostLayout): HostLayout;
  /** The node above `node`, or null at the top. */
  parent(node: HostNode): HostNode | null | undefined;
  /** Starts handing the keys nothing has the focus for to {@link DesktopParts.globalKey}, while a `global` scope is mounted. */
  keys(): () => void;
}

/** The adapter with the desktop's host services, and what its extension reports to. */
export interface DesktopParts {
  adapter: HostAdapter;
  /** Tells the hovering mouse's node (a focusable), or null over none: the scopes around it hear `onHoverWithin`. */
  hover(node: HostNode | null): void;
  /** A key nothing in the app has the focus for: the last `global` scope that takes it. Returns whether one did. */
  globalKey(event: HostKeyEvent): boolean;
}

const call = <T>(fn: () => T): T => runWithOwner(null, fn) as T;

/**
 * Adds to `adapter` (which has a `FocusScope`): `setCursor`, an `openTextInput` whose hidden input
 * follows the caret (`TextInputSession.rect`), so an input method's candidates open beside it, and the
 * desktop's props of `FocusScope` (`global`, `ignoreWhileEditing`, `onHoverWithin`).
 */
export function desktopAdapter(adapter: HostAdapter, platform: DesktopPlatform): DesktopParts {
  const Scope = adapter.FocusScope!;
  const globals: FocusScopeProps[] = [];
  const scopes = new Map<HostNode, FocusScopeProps>();
  let over: HostNode[] = [];
  let stopKeys: (() => void) | undefined;
  const skips = (props: FocusScopeProps) => (props.ignoreWhileEditing ?? !!props.global) && isEditingText();

  function FocusScope(props: FocusScopeProps) {
    let node: HostNode | undefined;
    if (untrack(() => props.global)) {
      if (!globals.length) stopKeys = platform.keys();
      globals.push(props);
      onCleanup(() => {
        globals.splice(globals.indexOf(props), 1);
        if (!globals.length) stopKeys?.();
      });
    }
    onCleanup(() => {
      if (node) scopes.delete(node);
    });
    return createComponent(
      Scope,
      merge(props, {
        ref(n: HostNode) {
          node = n;
          scopes.set(n, props);
          if (typeof props.ref === "function") (props.ref as (n: HostNode) => void)(n);
        },
        onKeyDown: (event: HostKeyEvent) => !skips(props) && props.onKeyDown?.(event) === true,
      }) as FocusScopeProps,
    );
  }

  return {
    hover(node) {
      const next: HostNode[] = [];
      for (let n: HostNode | null | undefined = node; n; n = platform.parent(n)) if (scopes.has(n)) next.push(n);
      const left = over.filter((n) => !next.includes(n));
      const entered = next.filter((n) => !over.includes(n));
      over = next;
      for (const n of left) call(() => scopes.get(n)?.onHoverWithin?.(false));
      for (const n of entered) call(() => scopes.get(n)?.onHoverWithin?.(true, node!));
    },
    globalKey(event) {
      for (const props of [...globals].reverse()) if (!skips(props) && call(() => props.onKeyDown?.(event)) === true) return true;
      return false;
    },
    adapter: {
      ...adapter,
      FocusScope,
      setCursor: platform.holdCursor,
      openTextInput(session) {
        const handle = adapter.openTextInput(session);
        // The input has the page's focus from the moment it opens.
        const el = handle && session.rect ? (document.activeElement as HTMLElement | null) : null;
        if (!handle || !el?.hasAttribute?.(TEXT_INPUT_ATTR)) return handle;
        const place = () => {
          const node = platform.focused();
          if (!node) return;
          const at = platform.bounds(node);
          const rect = call(session.rect!);
          const page = platform.toPage({ ...rect, x: at.x + rect.x, y: at.y + rect.y });
          // Kept in the window: an input outside it makes some browsers scroll to it.
          const fit = (v: number, max: number) => `${Math.max(0, Math.min(max - 1, Math.round(v)))}px`;
          Object.assign(el.style, { left: fit(page.x, innerWidth), top: fit(page.y, innerHeight), height: `${Math.max(1, Math.round(page.height))}px` });
        };
        place();
        // A click opens the field as it gives it the focus, which an adapter may tell only once settled.
        microtask(place);
        return {
          update(...args) {
            handle.update(...args);
            // Once the field has settled: its caret is worked out from this change.
            microtask(place);
          },
          close: handle.close,
        };
      },
    },
  };
}
