// The focus-visible extension: while the mouse, a finger or a pointer remote is in use, the focused
// item draws without its focus look (its `$focus` style: the ring, a focused fill or text), and the
// next key shows it again, as under adapter-solidtv and adapter-tvstack. Opt-in, with the pointer:
// `render(app, renderer, { extensions: [focusVisible] })`, from
// `@tv-ui/adapter-lightning/focus-visible`. Without a pointer (`usePointer`), nothing of it runs.
import type { HostAdapterExtension } from "@tv-ui/base";
import { internalOf } from "./kit";

const MODIFIER = /^(Shift|Control|Alt|Meta|CapsLock)$/;

/**
 * Hides the focus look while the pointer is in use, and shows it again at the next key. The focused
 * item keeps the focus: only the look goes, the way a browser shows `:focus-visible` to keys alone.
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
      const at = `${p.clientX},${p.clientY}`;
      if (at === last) return;
      last = at;
      point();
    },
    down: point,
    wheel: point,
  });
  k.addKeyLayer((e) => {
    if (!pointing || MODIFIER.test(e.key)) return;
    pointing = false;
    k.setFocusLook(true);
  });
  return { ...adapter, focusVisible: k.focusLook };
};
