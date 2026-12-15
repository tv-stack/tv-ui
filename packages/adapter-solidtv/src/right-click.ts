// The right-click extension: a secondary press (a right click) reaches the kit Focusable under the
// pointer as `onContextMenu`; when it takes it, the browser's own menu is not shown. Opt-in:
// `createRendererWith([rightClick], options, target)`, from `@tv-ui/adapter-solidtv/right-click`.
import { runWithOwner } from "solid-js";
import { isFocused } from "@solidtv/solid";
import { focusableAt, pointerExtension } from "./pointer-extension";
import { listHooks } from "./list-hooks";
import { isExternalTarget, type HostAdapterExtension } from "@tv-ui/base";

/** Mouse events this soon after a touch are the touch's (a phone's long press sends `contextmenu`). */
const AFTER_TOUCH = 1000;

const listen = pointerExtension((root, options) => {
  let lastTouch = -Infinity;
  const onTouch = () => void (lastTouch = Date.now());
  const onContextMenu = (e: MouseEvent) => {
    if (Date.now() - lastTouch < AFTER_TOUCH || isExternalTarget(e.target, options.ignoreTarget)) return;
    const hit = focusableAt(root, e.clientX, e.clientY, options.respectClipping ?? false, "onContextMenu");
    if (!hit) return;
    if (!isFocused(hit.node)) {
      listHooks.pointerFocus?.(hit.node);
      hit.node.setFocus();
    }
    const event = { ...hit.event, clicks: 1, shift: !!e.shiftKey, ctrl: !!e.ctrlKey, alt: !!e.altKey, meta: !!e.metaKey, button: e.button ?? 2, buttons: e.buttons ?? 0 };
    if (runWithOwner(null, () => hit.props.onContextMenu!(event)) === true) e.preventDefault();
  };
  window.addEventListener("touchstart", onTouch, { capture: true, passive: true });
  window.addEventListener("contextmenu", onContextMenu as EventListener, true);
  return () => {
    window.removeEventListener("touchstart", onTouch, true);
    window.removeEventListener("contextmenu", onContextMenu as EventListener, true);
  };
});

/** The extension. Applied once: the `links` extension applies it too. */
export const rightClick: HostAdapterExtension = (adapter) => ((adapter as { rightClick?: true }).rightClick ? adapter : { ...listen(adapter), rightClick: true } as typeof adapter);
