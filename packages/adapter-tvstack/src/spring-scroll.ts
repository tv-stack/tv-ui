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
import { contains, internalOf, metas, type TvStackInternal } from "./kit";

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
    // The focus the last key left, and where it showed as this key came.
    let last: Node | null = null;
    let lastAt = 0;
    k.addKeyLayer(() => {
      // Where the focus shows as the key comes, before it moves anything.
      if (last && contains(k.app, last)) lastAt = k.placeOf(last, "vertical");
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
    // A key that moves the focus within one child of a gliding list (a grid's next row, inside a page)
    // moves the list on by the focus's own step, so the focus keeps its place on screen and the list
    // glides through that child as it does from child to child, instead of stopping while the focus
    // moves in the child.
    // The list the last key moved on so, and where it keeps the focus: a layout that follows (cards
    // made as they come into view, which the reveal and the margins answer) leaves the focus there.
    let hold: { list: Node; at: number; inside: boolean } | null = null;
    // While this extension moves a list itself: a key's glide, though the key's task is over.
    let following = false;
    const { focused: prevFocused, laidOut: prevLaidOut } = k.hooks;
    const prevSettle = k.settle;
    k.settle = () => {
      prevSettle?.();
      hold = null;
    };
    /** Puts the focus back where the last key left it, once the reveal or the margins moved the list. */
    const keep = () => {
      if (!hold || !last || k.focused() !== last) return;
      const off = k.placeOf(last, "vertical") - hold.at;
      const m = metas.get(hold.list)!;
      const next = Math.min(k.geometry(hold.list).max, Math.max(0, m.offset + off));
      if (Math.abs(next - m.offset) < 0.5) return;
      following = true;
      try {
        k.setOffset(hold.list, next, true);
      } finally {
        following = false;
      }
    };
    k.hooks.laidOut = (list) => {
      prevLaidOut?.(list);
      // A list in it or around it laid out (the reveal may have sent it back to show the whole child).
      if (hold && (contains(list, hold.list) || contains(hold.list, list))) keep();
    };
    k.hooks.focused = (node, byPointer, instant) => {
      prevFocused?.(node, byPointer, instant);
      // The same focus given again (as a row lays out): it stays where the key left it.
      if (node && node === last && hold) return keep();
      // The list the last key moved on with the focus inside a child: the key that leaves the child goes
      // on so too (once: the keys after it are the margins' again).
      const held = hold?.inside ? hold.list : undefined;
      hold = null;
      const from = last;
      last = node;
      if (!node || !from || !key || byPointer || instant || !contains(k.app, from)) return;
      // Once every other extension placed the lists for this focus (the margins, the reveal), in
      // whatever order they were applied.
      queueMicrotask(() => {
        if (k.focused() !== node || !contains(k.app, from)) return;
        for (let child = node, list = k.kitParent(node); list; child = list, list = k.kitParent(list)) {
          const m = metas.get(list);
          if (!m?.content || m.virtual || !m.vertical || child === node || !m.content.children.includes(child) || !(contains(child, from) || list === held) || !springOf(list)) continue;
          // How far the focus moved down (up: less than 0) in the child, and how far from where it
          // showed as the key came, after the list's own scroll and margins: the list moves that far.
          const step = k.placeOf(node, "vertical") - k.placeOf(from, "vertical");
          const off = k.placeOf(node, "vertical") - lastAt;
          if (step * off <= 0) break;
          const next = Math.min(k.geometry(list).max, Math.max(0, m.offset + off));
          following = true;
          try {
            if (Math.abs(next - m.offset) >= 0.5) k.setOffset(list, next, true);
          } finally {
            following = false;
          }
          hold = { list, at: k.placeOf(node, "vertical"), inside: contains(child, from) };
          break;
        }
      });
    };
    // A spring trails a held key by no more than its speed asks (it never falls behind on its own), so
    // it takes no catch-up jump (the reveal's `catchUp`): a jump is a throw.
    const prevEasing = k.hooks.easing;
    k.hooks.easing = (content, axis, previous, next) => {
      if (key && content.parent && springOf(content.parent)) return;
      prevEasing?.(content, axis, previous, next);
    };
    const prev = k.hooks.scroll;
    k.hooks.scroll = (list, content, axis, to, step, animator) => {
      if (prev?.(list, content, axis, to, step, animator)) return true;
      // A key's step starts a spring; a list sent on while it glides (it laid out again) keeps it.
      if (!(following || (step ? key : gliding.has(content)))) return false;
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
