// The touch extension: a finger on a phone or a tablet works the app as it works a native app. A tap
// presses what it lands on and shows no hover look; every gesture on the canvas is the app's (no page
// pan, no pinch or double-tap zoom, no pull to refresh); and with `scroll` and `dragScroll`, a swipe
// scrolls the list under it and glides on (see ./drag-scroll). Opt-in, after them:
// `createRendererWith([scroll, dragScroll, touch], options, target)`, from
// `@tv-ui/adapter-solidtv/touch`. Nothing runs until a finger touches the screen.
import { createEffect, getOwner, onCleanup, runWithOwner } from "solid-js";
import type { HostAdapterExtension, PointerOptions } from "@tv-ui/base";
import { microtask } from "@tv-ui/core";

/** A browser's mouse events after a touch come within this many ms of it. */
const AFTER = 1000;

/** The mouse events a browser sends after a tap. All but the click are dropped. */
const COMPAT = ["mousemove", "mouseover", "mouseout", "mousedown", "mouseup"] as const;

type Styled = { tagName?: string; style?: { touchAction?: string } };

/** Every gesture on a canvas is the app's: no pan, no pinch zoom, no double-tap zoom. */
function lock(el: unknown): void {
  const canvas = el as Styled | null;
  if (canvas?.tagName === "CANVAS" && canvas.style && canvas.style.touchAction !== "none") canvas.style.touchAction = "none";
}
const lockAll = () => {
  if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") document.querySelectorAll("canvas").forEach(lock);
};

/** Window listeners for the finger; returns the cleanup. */
function listen(): () => void {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => {};
  let lastTouch = -Infinity;
  const onTouch = (e: TouchEvent) => {
    lastTouch = Date.now();
    lock(e.target);
  };
  // The mouse a browser makes up after a tap is not a mouse: it neither hovers, nor marks a node, nor
  // shows a scroll bar. Its click still reaches the pointer, which presses what the tap landed on.
  const onCompat = (e: MouseEvent) => {
    const fired = (e as { sourceCapabilities?: { firesTouchEvents?: boolean } | null }).sourceCapabilities?.firesTouchEvents;
    if (fired === true || Date.now() - lastTouch < AFTER) e.stopImmediatePropagation();
  };
  // Safari's own pinch, which `touch-action` does not always stop.
  const onGesture = (e: Event) => e.preventDefault();

  // Capture, and registered before the other pointer listeners, so a made-up mouse event reaches none of them.
  const capture = { capture: true, passive: true };
  const listeners: [string, EventListener, AddEventListenerOptions][] = [
    ["touchstart", onTouch as EventListener, capture],
    ["touchend", onTouch as EventListener, capture],
    ...COMPAT.map((type): [string, EventListener, AddEventListenerOptions] => [type, onCompat as EventListener, capture]),
    ["gesturestart", onGesture, { capture: true, passive: false }],
    ["gesturechange", onGesture, { capture: true, passive: false }],
  ];
  for (const [type, fn, options] of listeners) window.addEventListener(type, fn, options);
  return () => {
    for (const [type, fn, options] of listeners) window.removeEventListener(type, fn, options);
  };
}

/**
 * Makes a finger work the app as it works a native app, while `usePointer` is on: a tap presses the
 * node under it (the pointer's click) and the mouse events the browser sends after it are dropped,
 * so a touch never shows the hover look; the canvas takes every gesture (`touch-action: none`: no
 * page pan, no pinch or double-tap zoom). Apply it after `scroll` and `dragScroll`, whose scroll bars
 * with `drag` then scroll under a swipe: the axis the finger moved most along, the innermost list
 * that scrolls that way, a glide after the release that stops at the ends. Nothing runs on a TV
 * until something touches its screen.
 */
export const touch: HostAdapterExtension = (adapter) => ({
  ...adapter,
  usePointer(options: PointerOptions) {
    const enabled = options.enabled ?? true;
    if (typeof enabled !== "function") {
      if (enabled) onCleanup(listen());
    } else {
      const owner = getOwner();
      createEffect(enabled, (on) => (on ? runWithOwner(owner, listen) : undefined));
    }
    adapter.usePointer(options);
    // After the pointer's own canvas style (`manipulation`, which still lets the page pan and zoom).
    microtask(lockAll);
  },
});
