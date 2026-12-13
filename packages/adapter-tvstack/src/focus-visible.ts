// The focus-visible extension: while the mouse, a finger or a pointer remote is in use, the focused item
// draws without its focus look (its `$focus` style: the ring, a focused fill or text), and the next key
// shows it again, as under adapter-solidtv. Focus itself stays where it is: the item keeps the focus,
// each list keeps its selection, and the key goes on from there. Hover keeps its own look, on the
// focused item too. Opt-in, with the pointer: `render(app, renderer, { extensions: [focusVisible] })`,
// from `@tv-ui/adapter-tvstack/focus-visible`. Without a pointer (`usePointer`), nothing of it runs.
import type { HostAdapterExtension } from "@tv-ui/base";
import { internalOf } from "./kit";

/** The keys that only change another key or the wheel (Shift with the wheel scrolls a row): they keep the pointer's mode. */
const MODIFIER = /^(Shift|Control|Alt|Meta|CapsLock)$/;

/**
 * Hides the focus look while the pointer is in use, and shows it again at the next key. The focused
 * item keeps the focus: only the look goes, the way a browser shows `:focus-visible` to keys alone. The
 * adapter takes the `$focus` style off the focused node, and its `focusVisible()` turns `false`, so a
 * component that draws a focus look from its own focus state hides it too (`useFocusVisible`).
 */
export const focusVisible: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  let pointing = false;
  let last = "";
  const point = () => {
    pointing = true;
    k.setFocusLook(false);
  };
  k.addLayer({
    order: 0,
    move(p) {
      // A move the browser sends without one (a scroll, a layout) is not the pointer in use.
      const at = `${p.clientX},${p.clientY}`;
      if (at === last) return;
      last = at;
      point();
    },
    down: point,
    wheel: point,
  });
  // Back on the item that has the focus, before the key moves it on.
  k.addKeyLayer((e) => {
    if (!pointing || MODIFIER.test(e.key)) return;
    pointing = false;
    k.setFocusLook(true);
  });
  return { ...adapter, focusVisible: k.focusLook };
};
