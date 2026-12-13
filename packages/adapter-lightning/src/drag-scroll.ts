// The drag-scroll extension: press and drag scrolls the lists whose scroll bar asks for it (`drag`),
// with the mouse, a finger or a pen, as under adapter-solidtv and adapter-tvstack. The content
// follows the pointer 1:1, glides on after the release and slows down (or eases to the nearest item
// with `snap`), and stops at the ends. Opt-in, on top of `scroll`:
// `render(app, renderer, { extensions: [scroll, dragScroll] })`, from
// `@tv-ui/adapter-lightning/drag-scroll`.
import type { INode } from "@lightningjs/renderer";
import {
  canScroll,
  dragAxis,
  dragOffset,
  inertiaDistance,
  inertiaDone,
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
  node: INode;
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
  const startsOf = (a: Area) => ((metas.get(a.node)?.content?.children ?? []) as unknown as INode[]).map((c) => startOf(c, a.o === "vertical"));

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
    d.samples.push({ time: Date.now(), at: d.samples[d.samples.length - 1]?.at ?? 0 });
    const velocity = -releaseVelocity(d.samples);
    const { area, tau } = d;
    if (area.snap) {
      const target = snapScroll({ ...d.start, offset: d.sent }, startsOf(area), velocity, tau);
      if (Math.abs(target - d.sent) >= 0.5) call(() => area.onDrag(target - d.sent, true));
    } else if (velocity !== 0 && !k.reduced()) {
      let start: number | undefined;
      let travelled = 0;
      stopGlide = k.frames((time) => {
        start ??= time - 16;
        const elapsed = time - start;
        const at = inertiaDistance(velocity, elapsed, tau);
        const delta = at - travelled;
        travelled = at;
        // At an end, or slow enough: it stops there.
        if ((delta !== 0 && call(() => area.onDrag(delta, false)) !== true) || inertiaDone(velocity, elapsed, tau)) glide();
      });
    }
    return true;
  };

  k.addLayer({
    order: 30,
    down(p) {
      const caught = stopGlide !== undefined;
      glide();
      const under = areasAt(k, areas, p.x, p.y);
      // A press that caught a glide stops any frame still queued on those lists at once too.
      if (caught) for (const a of under) call(() => a.onDrag(0, false));
      press = under.length > 0 ? { cx: p.clientX, cy: p.clientY, x: p.x, y: p.y, touch: p.type !== "mouse", caught } : undefined;
      if (press?.caught) k.cancelClick();
    },
    move(p) {
      if (!press) return;
      const dx = p.x - press.x;
      const dy = p.y - press.y;
      if (!drag) {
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
        k.cancelClick();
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
      glide();
    },
  });
  k.addKeyLayer(glide);
  const previous = k.cursor.area;
  k.cursor.area = (x, y) => (areasAt(k, areas, x, y).some((a) => canScroll(metricsOf(a))) ? "grab" : (previous?.(x, y) ?? ""));

  const dragArea: NonNullable<HostScroll["drag"]> = (node, o, onDrag, options) => {
    const area: Area = { node: node as INode, o, onDrag, snap: options?.snap === true };
    areas.add(area);
    return () => void areas.delete(area);
  };
  return { ...adapter, scroll: { ...adapter.scroll, drag: dragArea } };
};
