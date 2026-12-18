// The touch extension: a finger on a phone or a tablet works the app as it works a native app. A tap
// presses what it lands on, or the control nearest it within reach (`TOUCH_REACH`), and shows no hover
// look; a finger that moves past the slop before it lifts is a swipe, which presses nothing; every
// gesture on the canvas is the app's (no page pan, no pinch or double-tap zoom, no pull to refresh);
// and with `scroll` and `dragScroll`, a swipe scrolls the list under it and glides on (see ./drag-scroll). Opt-in, after them:
// `createRendererWith([scroll, dragScroll, touch], options, target)`, from
// `@tv-ui/adapter-solidtv/touch`. Nothing runs until a finger touches the screen.
import { createEffect, getOwner, onCleanup, runWithOwner } from "solid-js";
import { Config, ElementNode } from "@solidtv/solid";
import type { HostAdapterExtension, PointerOptions } from "@tv-ui/base";
import { microtask, nearestWithin, TOUCH_REACH, type ReachBox } from "@tv-ui/core";
import { isDrag, TOUCH_SLOP } from "@tv-ui/core/scroll-bar";
import { isAbove, OVERLAY_Z, topLayerAt } from "./layer";
import { pressTarget } from "./press";
import { pressHooks } from "./press-hooks";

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

const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;

/**
 * The node a tap at the stage point (x, y) that lands on nothing pressable goes to: the enabled
 * pressable node nearest it within reach, its box cut by its clipping parents. The overlay layers are
 * asked topmost first, down to the first whose box holds the point (a dialog's scrim, which holds
 * none, ends it there): a layer's content may reach past its own box (a docked panel's). With no layer
 * holding the point, the app is asked last. Undefined when none is in reach.
 */
function nearest(root: ElementNode, x: number, y: number): ElementNode | undefined {
  const reach = TOUCH_REACH / ratio();
  const within = (scope: ElementNode, app: boolean): ElementNode | undefined => {
    const nodes: ElementNode[] = [];
    const boxes: ReachBox[] = [];
    const visit = (node: unknown, clip: ReachBox | null) => {
      if (!(node instanceof ElementNode) || node.alpha === 0 || node.skipFocus) return;
      // In the app, the overlay layers are not the app's.
      if (app && node.parent === root && (node.zIndex ?? 0) >= OVERLAY_Z) return;
      let box: ReachBox = { x: (node.lng.absX as number) || 0, y: (node.lng.absY as number) || 0, width: node.width || 0, height: node.height || 0 };
      if (clip) {
        const x0 = Math.max(box.x, clip.x);
        const y0 = Math.max(box.y, clip.y);
        box = { x: x0, y: y0, width: Math.min(box.x + box.width, clip.x + clip.width) - x0, height: Math.min(box.y + box.height, clip.y + clip.height) - y0 };
      }
      if (box.width < 0 || box.height < 0) return;
      if (node.onEnter || node.onMouseClick || pressTarget(node)?.enabled()) {
        nodes.push(node);
        boxes.push(box);
      }
      for (const child of node.children) visit(child, node.clipping ? box : clip);
    };
    visit(scope, null);
    const i = nearestWithin(boxes, x, y, reach);
    return i < 0 ? undefined : nodes[i];
  };
  const top = topLayerAt(root, x, y);
  const layers = (root.children as ElementNode[]).filter((n) => (n.zIndex ?? 0) >= OVERLAY_Z && !n.skipFocus && n.alpha !== 0);
  layers.sort((a, b) => (isAbove(a, b) ? -1 : 1));
  for (const layer of layers) {
    const near = within(layer, false);
    if (near) return near;
    if (layer === top) return undefined;
  }
  return top ? undefined : within(root, true);
}

/** Window listeners for the finger; returns the cleanup. */
function listen(): () => void {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => {};
  let lastTouch = -Infinity;
  // Where the finger down now touched, until it moves past the slop (a swipe) or lifts.
  let finger: { x: number; y: number; swiped: boolean } | undefined;
  const onTouch = (e: TouchEvent) => {
    lastTouch = Date.now();
    lock(e.target);
    const t = e.changedTouches?.[0];
    if (e.type === "touchstart") finger = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY, swiped: false } : undefined;
    else if (e.type === "touchmove") {
      if (finger && t && isDrag(t.clientX - finger.x, t.clientY - finger.y, TOUCH_SLOP)) finger.swiped = true;
    } else {
      // A swipe is no tap, whether or not a list scrolled under it: no click after it.
      if (finger?.swiped && e.cancelable) e.preventDefault();
      finger = undefined;
    }
  };
  // A tap's click (the mouse events a browser makes up within a moment of it) reaches past its edge.
  pressHooks.reach = (root, x, y) => (Date.now() - lastTouch < AFTER ? nearest(root, x, y) : undefined);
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
    ["touchmove", onTouch as EventListener, capture],
    ["touchend", onTouch as EventListener, { capture: true, passive: false }],
    ...COMPAT.map((type): [string, EventListener, AddEventListenerOptions] => [type, onCompat as EventListener, capture]),
    ["gesturestart", onGesture, { capture: true, passive: false }],
    ["gesturechange", onGesture, { capture: true, passive: false }],
  ];
  for (const [type, fn, options] of listeners) window.addEventListener(type, fn, options);
  return () => {
    pressHooks.reach = undefined;
    for (const [type, fn, options] of listeners) window.removeEventListener(type, fn, options);
  };
}

/**
 * Makes a finger work the app as it works a native app, while `usePointer` is on: a tap presses the
 * node under it (the pointer's click), or when it lands on none the pressable node nearest it within
 * `TOUCH_REACH` CSS pixels, a finger that moves more than `TOUCH_SLOP` CSS pixels presses nothing,
 * and the mouse events the browser sends after a tap are dropped,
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
