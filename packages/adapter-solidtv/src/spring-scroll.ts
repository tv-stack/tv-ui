// Spring scroll, as under adapter-tvstack: the scroll a remote's key gives a list runs on a spring
// instead of the list's 250 ms transition. A held key sends the spring on with the speed it has, so the
// list glides instead of stopping and jumping per key on a slow TV; each frame moves it on at most
// `SPRING_SCROLL_MAX_STEP` ms (a long frame does not make it jump), and it stops on its target instead
// of passing it. A list that is sent on while it glides (it laid out again, its margins) keeps the same
// spring. The wheel, a drag, touch, a scroll bar, a click, Back and `useFocus` scroll as they always do.
// It runs through the reveal's `trailAtMost`, which every eased scroll of a list passes before it
// writes its target: the write starts the list's transition, and the spring takes the renderer node
// over from it before the frame, then steps it each frame toward the list's target until it rests. A
// write of anyone else to the renderer node (the wheel, a drag) ends it. Opt-in:
// `createRendererWith([springScroll({ settle: 700 })], options, target)`, from
// `@tv-ui/adapter-solidtv/spring-scroll`. It applies `reveal`. Without it, `springScroll` on a list is ignored.
import type { ElementNode } from "@solidtv/solid";
import type { HostAdapterExtension } from "@tv-ui/base";
import { springScrollOf, stepSpringScroll, type SpringScrollSettle, type SpringScrollSpring, type SpringScrollState } from "@tv-ui/core";
import { listHooks } from "./list-hooks";
import { animationFrames, prefersReducedMotion } from "./motion";
import { reveal } from "./reveal";

/** The app's spring scroll. */
export interface SpringScrollOptions {
  /** How long a key's step takes to come to rest: ms, or `"soft"` (700) or `"firm"` (400). Default `"soft"`. */
  settle?: SpringScrollSettle;
  /** Every list glides unless it says `springScroll={false}`. With false, only lists that say `springScroll`. Default true. */
  all?: boolean;
}

type Lng = Record<"x" | "y", number> & { animateProp?: (name: string, value: number, settings: object) => unknown };

interface Glide extends SpringScrollState {
  list: ElementNode;
  axis: "x" | "y";
  spring: SpringScrollSpring;
  /** What the glide last wrote to the renderer node: another value there is someone else's. */
  written: number;
  last: number;
}

// Settings that place a value at once: one object, so the renderer reuses its controller for it.
const AT_ONCE = { duration: 0 };

/**
 * Turns on the spring scroll for the remote's keys: `springScroll()` for every list at the default
 * settle time, `springScroll({ settle: 450 })` for a firmer glide, `springScroll({ all: false })` for
 * only the lists that ask (`<List springScroll>`). A list's own `springScroll` overrides the app's.
 */
// Whether a real remote key (not the wheel's arrows, which are not trusted) moves the focus now: until
// the task it came in, and what it queued, is done.
let key = false;
let clear: ReturnType<typeof setTimeout> | undefined;
const heard = new WeakSet<EventTarget>();
const onKey = (e: Event) => {
  if (e.isTrusted === false) return;
  key = true;
  clearTimeout(clear);
  clear = setTimeout(() => (key = false), 0);
};
// The app's settings, the latest applied.
let app: SpringScrollSpring = springScrollOf();
let all = true;
const glides = new Map<ElementNode, Glide>();
let stop: (() => void) | undefined;

const springOf = (list: ElementNode): SpringScrollSpring | null => {
  const own = (list as { springScroll?: boolean | SpringScrollSettle }).springScroll;
  if (own === undefined || own === true) return own || all ? app : null;
  return own === false ? null : springScrollOf(own);
};

function frame(time: number): void {
  for (const g of glides.values()) {
    const lng = g.list.lng as unknown as Lng | undefined;
    // Someone else moved it (the wheel, a drag, a place at once): the glide ends there.
    if (!lng || Math.abs(lng[g.axis] - g.written) > 0.01) {
      glides.delete(g.list);
      continue;
    }
    const done = stepSpringScroll(g, (g.list[g.axis] as number) ?? g.at, g.spring, g.last < 0 ? 16 : time - g.last);
    g.last = time;
    lng[g.axis] = g.written = g.at;
    if (done) glides.delete(g.list);
  }
  if (!glides.size) {
    stop?.();
    stop = undefined;
  }
}

function scrolling(list: ElementNode, axis: "x" | "y"): boolean {
  const lng = list.lng as unknown as Lng;
  const running = glides.get(list);
  if (!(key || running) || prefersReducedMotion()) return false;
  const spring = springOf(list);
  if (!spring) return false;
  const glide: Glide = running ?? { list, axis, spring, at: 0, velocity: 0, written: 0, last: -1 };
  // Sent on while it glides: on from where the glide drew it, with its speed.
  glide.at = glide.written = lng[axis];
  glide.spring = spring;
  glides.set(list, glide);
  // The write that follows starts the list's transition: once it is made, hold the node where it draws
  // (a zero-length animation also ends the transition) for the spring to move on from.
  queueMicrotask(() => {
    if (glides.get(list) !== glide) return;
    lng.animateProp?.(axis, glide.at, AT_ONCE);
    lng[axis] = glide.written = glide.at;
  });
  stop ??= animationFrames(frame);
  return true;
}

/**
 * Turns on the spring scroll for the remote's keys: `springScroll()` for every list at the default
 * settle time, `springScroll({ settle: 450 })` for a firmer glide, `springScroll({ all: false })` for
 * only the lists that ask (`<List springScroll>`). A list's own `springScroll` overrides the app's.
 */
export function springScroll(options: SpringScrollOptions = {}): HostAdapterExtension {
  return (base) => {
    const adapter = reveal(base);
    app = springScrollOf(options.settle);
    all = options.all !== false;
    listHooks.scrolling = scrolling;
    // Before the focus manager hears it.
    const target = (globalThis as { window?: EventTarget }).window;
    if (target && !heard.has(target)) {
      heard.add(target);
      target.addEventListener("keydown", onKey, true);
    }
    return adapter;
  };
}
