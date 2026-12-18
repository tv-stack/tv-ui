// The touch extension: a finger on a phone or a tablet works the app as it works a native app, as
// under adapter-solidtv. A tap presses what it lands on, or the control nearest it within reach
// (`TOUCH_REACH`), and shows no hover look (a finger's pointer events never hover here); a finger that
// moves past the slop before it lifts is a swipe, which presses nothing; every gesture on the canvas is
// the app's (no page pan, no pinch or double-tap zoom, no pull to refresh); and with `scroll` and
// `dragScroll`, a swipe scrolls the list under it and glides on (./drag-scroll). Opt-in, after them:
// `render(app, renderer, { extensions: [scroll, dragScroll, touch] })`, from
// `@tv-ui/adapter-tvstack/touch`. Nothing runs until the pointer starts.
import type { Node } from "@tv-stack/renderer";
import type { HostAdapterExtension } from "@tv-ui/base";
import { nearestWithin, TOUCH_REACH, type ReachBox } from "@tv-ui/core";
import { isDrag, TOUCH_SLOP } from "@tv-ui/core/scroll-bar";
import { internalOf, isDisabled, metas, onPointer } from "./kit";

/**
 * Makes a finger work the app as it works a native app, while the pointer is on: the canvas takes
 * every gesture (`touch-action: none`: no page pan, no pinch or double-tap zoom), and Safari's own
 * pinch is kept from the page. A tap presses the node under it, or when it lands on none the enabled
 * focusable nearest it within `TOUCH_REACH` CSS pixels (in the overlay or the app it lands in), and
 * never shows the hover look. A finger that moves more than `TOUCH_SLOP` CSS pixels presses nothing.
 */
export const touch: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  // The finger down now: where it touched (page pixels) and the stage pixels per page pixel.
  let finger: { cx: number; cy: number; scale: number } | undefined;

  k.addLayer({
    // First: it only watches, and the press goes on to the others.
    order: 0,
    down(p) {
      const canvas = k.stage.canvas as { getBoundingClientRect?(): { width: number } } | undefined;
      const width = canvas?.getBoundingClientRect?.().width;
      finger = p.type === "touch" ? { cx: p.clientX, cy: p.clientY, scale: width ? k.stage.width / width : 1 } : undefined;
    },
    move(p) {
      // The mouse beside the finger (a laptop's touch screen) hovers what is under it, never near it.
      if (p.type === "mouse") finger = undefined;
      // A swipe is no tap, whether or not a list scrolled under it.
      else if (finger && isDrag(p.clientX - finger.cx, p.clientY - finger.cy, TOUCH_SLOP)) k.cancelClick();
    },
  });

  k.reach = (scope, x, y) => {
    if (!finger) return null;
    const nodes: Node[] = [];
    const boxes: ReachBox[] = [];
    const reach = TOUCH_REACH * finger.scale;
    // Every enabled focusable drawn under `scope`, in drawing order, its box cut by its clipping parents.
    const visit = (node: Node, clip: ReachBox | null) => {
      if (node._hidden || node._alpha === 0) return;
      const r = k.rect(node);
      let box: ReachBox = { x: r.x, y: r.y, width: r.w, height: r.h };
      if (clip) {
        const x0 = Math.max(box.x, clip.x);
        const y0 = Math.max(box.y, clip.y);
        box = { x: x0, y: y0, width: Math.min(box.x + box.width, clip.x + clip.width) - x0, height: Math.min(box.y + box.height, clip.y + clip.height) - y0 };
      }
      if (box.width < 0 || box.height < 0) return;
      const m = metas.get(node);
      if (m?.kind === "focusable" && !isDisabled(m)) {
        nodes.push(node);
        boxes.push(box);
      }
      for (const child of node.children) visit(child, node._clip ? box : clip);
    };
    visit(scope, null);
    const i = nearestWithin(boxes, x, y, reach);
    return i < 0 ? null : nodes[i]!;
  };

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
