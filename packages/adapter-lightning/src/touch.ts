// The touch extension: a finger on a phone or a tablet works the app as it works a native app, as
// under adapter-solidtv and adapter-tvstack. A tap presses what it lands on and shows no hover look;
// every gesture on the canvas is the app's (`touch-action: none`); and with `scroll` and `dragScroll`,
// a swipe scrolls the list under it and glides on. Opt-in, after them:
// `render(app, renderer, { extensions: [scroll, dragScroll, touch] })`, from
// `@tv-ui/adapter-lightning/touch`. Nothing runs until the pointer starts.
import type { HostAdapterExtension } from "@tv-ui/base";
import { internalOf, onPointer } from "./kit";

/**
 * Makes a finger work the app as it works a native app, while the pointer is on: the canvas takes
 * every gesture (`touch-action: none`: no page pan, no pinch or double-tap zoom), and Safari's own
 * pinch is kept from the page. A tap presses the node under it and never shows the hover look.
 */
export const touch: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  onPointer(k, () => {
    const style = k.stage.canvas?.style as { touchAction?: string } | undefined;
    if (style) style.touchAction = "none";
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    const onGesture = (e: Event) => e.preventDefault();
    const options = { capture: true, passive: false };
    window.addEventListener("gesturestart", onGesture, options);
    window.addEventListener("gesturechange", onGesture, options);
    return () => {
      window.removeEventListener("gesturestart", onGesture, options);
      window.removeEventListener("gesturechange", onGesture, options);
    };
  });
  return adapter;
};
