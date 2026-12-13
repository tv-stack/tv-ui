// The drag-scroll extension: press and drag scrolls the lists whose scroll bar asks for it (`drag`),
// with the mouse, a finger or a pen, as a carousel on a web page does, as under adapter-solidtv. The
// content follows the pointer 1:1, glides on after the release and slows down (or eases to the nearest
// item with `snap`), and stops at the ends. Every move goes through the bar's own wheel handler, so a
// drag, the wheel and the remote share one offset. Opt-in, on top of `scroll`:
// `render(app, renderer, { extensions: [scroll, dragScroll] })`, from `@tv-ui/adapter-tvstack/drag-scroll`.
// Nothing runs until a pointer presses: no key does more than stop a glide.
import type { Node } from "@tv-stack/renderer";
import {
  canScroll,
  dragAxis,
  dragOffset,
  inertia,
  isDrag,
  releaseVelocity,
  snapScroll,
  INERTIA_TIME,
  TOUCH_INERTIA_TIME,
  TOUCH_SLOP,
  type DragSample,
  type ScrollMetrics,
} from "@tv-ui/core/scroll-bar";
import type { HostAdapterExtension, HostScroll } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";
import { call, internalOf, metas, startOf } from "./kit";
import { areasAt, scrollMetrics } from "./scroll";

interface Area {
  node: Node;
  o: Orientation;
  onDrag: (delta: number, smooth: boolean) => boolean;
  snap: boolean;
}

/**
 * Adds press-and-drag scrolling to `scroll` (apply it after `scroll`): a scroll bar with `drag` lets
 * the mouse, a finger or a pen drag its list. A press that moves more than 6 pixels (a finger: 10
 * page pixels) is a drag: it presses nothing, moves no focus and shows the `grabbing` cursor; one that
 * does not still clicks. Between the items of a list that drags, the cursor is `grab`. The release
 * glides on (none while motion is reduced) or snaps, and the wheel and the remote go on from there.
 */
export const dragScroll: HostAdapterExtension = (adapter) => {
  if (!adapter.scroll) return adapter;
  const k = internalOf(adapter);
  const areas = new Set<Area>();
  const metricsOf = (a: Area) => scrollMetrics(k, a.node);
  /** The items' starts along the list, in content coordinates, for `snap`. */
  const startsOf = (a: Area) => (metas.get(a.node)?.content?.children ?? []).map((c) => startOf(c, a.o === "vertical"));

  // A press not yet a drag: where it began (page and stage pixels), and whether it caught a glide.
  let press: { cx: number; cy: number; x: number; y: number; touch: boolean; caught: boolean } | undefined;
  let drag: { area: Area; start: ScrollMetrics; sent: number; samples: DragSample[]; tau: number } | undefined;
  let stopGlide: (() => void) | undefined;
  const glide = () => {
    stopGlide?.();
    stopGlide = undefined;
  };

  const up = (): boolean => {
    const p = press;
    const d = drag;
    press = undefined;
    drag = undefined;
    if (!d) return p?.caught ?? false;
    if (!p?.touch) k.cursor.hold();
    // The release is a sample too: a pointer that rested before it let go flings nothing.
    d.samples.push({ time: Date.now(), at: d.samples[d.samples.length - 1]?.at ?? 0 });
    // The pointer moved one way, the content the other.
    const velocity = -releaseVelocity(d.samples);
    const { area, tau } = d;
    if (area.snap) {
      const target = snapScroll({ ...d.start, offset: d.sent }, startsOf(area), velocity, tau);
      if (Math.abs(target - d.sent) >= 0.5) call(() => area.onDrag(target - d.sent, true));
    } else if (velocity !== 0 && !k.reduced()) {
      // It slows down and comes to rest on a whole pixel, its speed falling smoothly to 0.
      const path = inertia(velocity, d.sent, tau);
      let start: number | undefined;
      let travelled = 0;
      stopGlide = k.frames((time) => {
        start ??= time - 16;
        const elapsed = time - start;
        const at = path.at(elapsed);
        const delta = at - travelled;
        travelled = at;
        // At an end, or at rest: it stops there.
        if ((delta !== 0 && call(() => area.onDrag(delta, false)) !== true) || elapsed >= path.duration) glide();
      });
    }
    return true;
  };

  k.addLayer({
    // After the scroll bars and a field's own presses (`onPointerDown`), before the click.
    order: 30,
    down(p) {
      const caught = stopGlide !== undefined;
      glide();
      const under = areasAt(k, areas, p.x, p.y);
      // A press that caught a glide stops any frame still queued on those lists at once too.
      if (caught) for (const a of under) call(() => a.onDrag(0, false));
      press = under.length > 0 ? { cx: p.clientX, cy: p.clientY, x: p.x, y: p.y, touch: p.type !== "mouse", caught } : undefined;
      // A press that caught a glide only stops it: it presses nothing.
      if (press?.caught) k.cancelClick();
    },
    move(p) {
      if (!press) return;
      const dx = p.x - press.x;
      const dy = p.y - press.y;
      if (!drag) {
        // A finger's slop is counted in page pixels: a tap that jitters still presses.
        const moved = press.touch ? isDrag(p.clientX - press.cx, p.clientY - press.cy, TOUCH_SLOP) : isDrag(dx, dy);
        if (!moved) return press.caught;
        const axis = dragAxis(dx, dy);
        const area = areasAt(k, areas, press.x, press.y).find((a) => a.o === axis && canScroll(metricsOf(a)));
        if (!area) {
          press = undefined;
          return false;
        }
        // Cancel any wheel ease or snap still in flight so the drag starts where the list shows now.
        call(() => area.onDrag(0, false));
        const start = metricsOf(area);
        drag = { area, start, sent: start.offset, samples: [], tau: press.touch ? TOUCH_INERTIA_TIME : INERTIA_TIME };
        // The press is a drag now: its release clicks nothing.
        k.cancelClick();
        // A finger has no cursor: only a mouse or a pen shows `grabbing`.
        if (!press.touch) k.cursor.hold("grabbing");
      }
      const along = drag.area.o === "vertical" ? dy : dx;
      drag.samples.push({ time: Date.now(), at: along });
      if (drag.samples.length > 32) drag.samples.shift();
      const next = dragOffset(drag.start, along);
      const delta = next - drag.sent;
      if (delta !== 0 && call(() => drag!.area.onDrag(delta, false)) === true) drag.sent = next;
      return true;
    },
    up() {
      if (!press) return;
      return up();
    },
    wheel() {
      // A wheel takes over from a glide.
      glide();
    },
  });
  // A key takes over from a glide.
  k.addKeyLayer(glide);
  // Between the items of a list that drags and can scroll, the cursor is `grab`.
  const previous = k.cursor.area;
  k.cursor.area = (x, y) => (areasAt(k, areas, x, y).some((a) => canScroll(metricsOf(a))) ? "grab" : (previous?.(x, y) ?? ""));

  const dragArea: NonNullable<HostScroll["drag"]> = (node, o, onDrag, options) => {
    const area: Area = { node: node as Node, o, onDrag, snap: options?.snap === true };
    areas.add(area);
    return () => void areas.delete(area);
  };
  return { ...adapter, scroll: { ...adapter.scroll, drag: dragArea } };
};
