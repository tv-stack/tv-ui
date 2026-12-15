// Spring scroll, as under adapter-solidtv: the scroll a remote's key gives a list runs on a spring
// instead of the default 250 ms ease. A held key sends the spring on with the speed it has, so the list
// glides instead of stopping and jumping per key on a slow TV; each frame moves it on at most
// `SPRING_SCROLL_MAX_STEP` ms (a long frame does not make it jump), and it stops on its target instead
// of passing it. A list that lays out again while it glides (a row grows, a grid makes its rows) is sent
// on by the same spring. The wheel, a drag, touch, a scroll bar, a click, Back and `useFocus` scroll as
// they always do; so does a list with motion off. Event-driven: the renderer's animator runs the spring.
// Opt-in: `render(app, renderer, { extensions: [springScroll({ settle: 700 })] })`, from
// `@tv-ui/adapter-tvstack/spring-scroll`. Without it, `springScroll` on a list is ignored.
import type { Node } from "@tv-stack/renderer";
import type { Animation } from "@tv-stack/renderer/animation";
import type { HostAdapterExtension } from "@tv-ui/base";
import { SPRING_SCROLL_MAX_STEP, SPRING_SCROLL_PRECISION, springScrollOf, type SpringScrollSettle, type SpringScrollSpring } from "@tv-ui/core";
import { internalOf, metas, type TvStackInternal } from "./kit";

/** The app's spring scroll. */
export interface SpringScrollOptions {
  /** How long a key's step takes to come to rest: ms, or `"soft"` (700) or `"firm"` (400). Default `"soft"`. */
  settle?: SpringScrollSettle;
  /** Every list glides unless it says `springScroll={false}`. With false, only lists that say `springScroll`. Default true. */
  all?: boolean;
}

/**
 * Turns on the spring scroll for the remote's keys: `springScroll()` for every list at the default
 * settle time, `springScroll({ settle: 450 })` for a firmer glide, `springScroll({ all: false })` for
 * only the lists that ask (`<List springScroll>`). A list's own `springScroll` overrides the app's.
 */
export function springScroll(options: SpringScrollOptions = {}): HostAdapterExtension {
  const all = options.all !== false;
  const app = springScrollOf(options.settle);
  const applied = new WeakSet<TvStackInternal>();
  return (adapter) => {
    const k = internalOf(adapter);
    if (applied.has(k)) return adapter;
    applied.add(k);
    // Whether the focus change running now comes from a remote key (not the wheel's arrows): a key
    // layer hears each real key just before the focus engine moves the focus for it.
    let key = false;
    k.addKeyLayer(() => {
      if (key) return;
      key = true;
      queueMicrotask(() => (key = false));
    });
    // The spring each list's content runs now.
    const gliding = new WeakMap<Node, Animation>();
    const springOf = (list: Node): SpringScrollSpring | null => {
      const own = metas.get(list)?.props.springScroll as boolean | SpringScrollSettle | undefined;
      if (own === undefined || own === true) return own || all ? app : null;
      return own === false ? null : springScrollOf(own);
    };
    const prev = k.hooks.scroll;
    k.hooks.scroll = (list, content, axis, to, step, animator) => {
      if (prev?.(list, content, axis, to, step, animator)) return true;
      // A key's step starts a spring; a list sent on while it glides (it laid out again) keeps it.
      if (!(step ? key : gliding.has(content))) return false;
      const spring = springOf(list);
      if (!spring) return false;
      const run = animator.spring(content, { [axis]: to }, { ...spring, precision: SPRING_SCROLL_PRECISION, maxStep: SPRING_SCROLL_MAX_STEP, overshoot: false });
      gliding.set(content, run);
      void run.finished.then(() => gliding.get(content) === run && gliding.delete(content));
      return true;
    };
    return adapter;
  };
}
