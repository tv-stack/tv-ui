// The touch extension: a finger on a phone or a tablet works the app as it works a native app, as
// under adapter-solidtv. A tap presses what it lands on and shows no hover look (a finger's pointer
// events never hover here); every gesture on the canvas is the app's (no page pan, no pinch or
// double-tap zoom, no pull to refresh); and with `scroll` and `dragScroll`, a swipe scrolls the list
// under it and glides on (./drag-scroll). Opt-in, after them:
// `render(app, renderer, { extensions: [scroll, dragScroll, touch] })`, from
// `@tv-ui/adapter-tvstack/touch`. Nothing runs until the pointer starts.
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
    const style = (k.stage.canvas as { style?: { touchAction?: string } } | undefined)?.style;
    if (style) style.touchAction = "none";
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    // Safari's own pinch, which `touch-action` does not always stop.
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
