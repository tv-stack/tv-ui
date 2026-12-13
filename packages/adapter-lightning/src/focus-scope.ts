// The focus-scope extension: what dialogs, sheets, popovers, tooltips and notifications need on top
// of the overlay: a box that hears the keys its focused nodes leave (Back closes a layer) and keeps
// the arrows in, the stage's size, and the focused node (to give focus back). Opt-in:
// `render(app, renderer, { extensions: [overlay, focusScope] })`, from
// `@tv-ui/adapter-lightning/focus-scope`.
import type { INode } from "@lightningjs/renderer";
import type { HostAdapter, HostAdapterExtension } from "@tv-ui/base";
import { internalOf, metas } from "./kit";

/** Adds `FocusScope`, `viewport`, `activeNode` and `hasFocusable`. */
export const focusScope: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  return {
    ...adapter,
    FocusScope: k.boxOf("scope") as HostAdapter["FocusScope"],
    viewport: () => ({ width: k.width(), height: k.height() }),
    activeNode: () => k.active(),
    hasFocusable: (node) => {
      const n = node as INode;
      return metas.get(n)?.kind === "overlay" ? (n.children as unknown as INode[]).some(k.canTakeFocus) : k.canTakeFocus(n);
    },
  };
};
