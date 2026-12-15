// The focus-scope extension: what dialogs, sheets, popovers, tooltips and notifications need on top
// of the overlay: a box that hears the keys its focused nodes leave (Back closes a layer) and keeps
// the arrows in, global fallback scopes when nothing has focus (respecting text editing), the
// stage's size, and the focused node (to give focus back). Opt-in, as under adapter-solidtv:
// `render(app, renderer, { extensions: [overlay, focusScope] })`, from
// `@tv-ui/adapter-tvstack/focus-scope`.
import { onCleanup, untrack, type Element } from "solid-js";
import type { Node } from "@tv-stack/renderer";
import { isEditingText, type FocusScopeProps, type HostAdapter, type HostAdapterExtension } from "@tv-ui/base";
import { call, internalOf, metas } from "./kit";

/** Adds `FocusScope`, `viewport`, `activeNode` and `hasFocusable`. */
export const focusScope: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  const globalScopes: FocusScopeProps[] = [];
  const rawScope = k.boxOf("scope") as (props: FocusScopeProps) => Element;

  k.hooks.isEditing = isEditingText;
  k.hooks.globalKey = (event) => {
    for (let i = globalScopes.length - 1; i >= 0; i--) {
      const scope = globalScopes[i]!;
      if (scope.ignoreWhileEditing !== false && isEditingText()) continue;
      if (call(() => scope.onKeyDown?.(event)) === true) return true;
    }
    return false;
  };

  function FocusScope(props: FocusScopeProps): Element {
    if (untrack(() => props.global)) {
      globalScopes.push(props);
      onCleanup(() => {
        const i = globalScopes.indexOf(props);
        if (i >= 0) globalScopes.splice(i, 1);
      });
    }
    return rawScope(props);
  }

  return {
    ...adapter,
    FocusScope: FocusScope as HostAdapter["FocusScope"],
    viewport: () => k.viewport(),
    activeNode: () => k.active(),
    hasFocusable: (node) => {
      const n = node as Node;
      return metas.get(n)?.kind === "overlay" ? n.children.some(k.canTakeFocus) : k.canTakeFocus(n);
    },
  };
};
