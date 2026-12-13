// The arithmetic of drag scrolling: when a press becomes a drag, where the content goes while it
// follows the pointer, how fast it was going on release, how far its glide carries it, and the item a
// snapping list settles on. Pure; part of `@tv-ui/core/scroll-bar`.
import { maxScroll, type ScrollMetrics } from "./index";

/** How far, in stage pixels, a press moves before it is a drag (and no longer a click). */
export const DRAG_THRESHOLD = 6;

/**
 * How far, in CSS pixels, a finger moves before its press is a drag (and no longer a tap). A finger
 * jitters more than a mouse, and a phone's stage pixels are small, so it is counted on the screen.
 */
export const TOUCH_SLOP = 10;

/** Whether a press that moved by (`dx`, `dy`) is a drag. */
export function isDrag(dx: number, dy: number, threshold = DRAG_THRESHOLD): boolean {
  return Math.hypot(dx, dy) > threshold;
}

/** The axis a drag that moved by (`dx`, `dy`) scrolls: the one it moved most along. */
export function dragAxis(dx: number, dy: number): "horizontal" | "vertical" {
  return Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
}

/**
 * The offset while a drag follows the pointer 1:1: the offset at the press (`start.offset`) moved
 * back by how far the pointer moved along the axis (`moved`), kept within the scroll room (or where
 * the list already was past an end). The content stays under the pointer: past an end it waits there
 * until the pointer comes back.
 */
export function dragOffset(start: ScrollMetrics, moved: number): number {
  const low = Math.min(0, start.offset);
  const high = Math.max(maxScroll(start), start.offset);
  return Math.min(high, Math.max(low, start.offset - moved));
}

/** A pointer position along the drag's axis, at a time in milliseconds. */
export interface DragSample {
  time: number;
  at: number;
}

/** How far back, in milliseconds, the release velocity looks. */
export const VELOCITY_WINDOW = 100;

/**
 * The pointer's velocity at release, in pixels per millisecond along the axis: from the oldest
 * sample in the last `window` ms to the newest. 0 with fewer than two samples there, or when the
 * pointer rested before it let go.
 */
export function releaseVelocity(samples: readonly DragSample[], window = VELOCITY_WINDOW): number {
  const last = samples[samples.length - 1];
  if (!last) return 0;
  let first = last;
  for (let i = samples.length - 2; i >= 0 && last.time - samples[i]!.time <= window; i--) first = samples[i]!;
  const dt = last.time - first.time;
  return dt > 0 ? (last.at - first.at) / dt : 0;
}

/** The time constant of inertia, in milliseconds: the speed falls to 37% after it. */
export const INERTIA_TIME = 325;

/**
 * The time constant of a finger's fling, in milliseconds: a phone's own scrolling slows by about 0.2%
 * a millisecond (0.998 per ms), so a flick glides on further than a mouse's drag does.
 */
export const TOUCH_INERTIA_TIME = 500;

/**
 * The speed (pixels per millisecond: about one stage pixel a frame) under which a glide stops
 * slowing down exponentially and eases to rest: its speed then falls evenly to 0.
 */
export const INERTIA_SETTLE = 0.06;

/** Where a glide is along its axis, and when it ends. */
export interface Inertia {
  /** How far (pixels, signed as the velocity) the glide has carried the content `elapsed` ms after the release. */
  at(elapsed: number): number;
  /** When it comes to rest, in milliseconds after the release. */
  duration: number;
}

/**
 * The glide after a release at `velocity` (pixels per millisecond, not 0) from offset `from`. Its
 * speed decays exponentially (falling to 37% each `tau` ms) down to {@link INERTIA_SETTLE}, then falls
 * evenly to 0 at the same deceleration, so it never stops while still moving: it travels about
 * `velocity * tau` in all. Its end is moved by under half a pixel so that it rests on a whole pixel
 * (`from` plus the distance), where a renderer that draws a still list on whole pixels has nothing
 * left to snap.
 */
export function inertia(velocity: number, from = 0, tau = INERTIA_TIME): Inertia {
  const sign = Math.sign(velocity);
  const v = Math.abs(velocity);
  // Exponential while faster than the settle speed (none if the release was slower), for `t1` ms.
  const settle = Math.min(v, INERTIA_SETTLE);
  const t1 = tau * Math.log(v / settle);
  const d1 = (v - settle) * tau;
  // Then the speed falls evenly to 0 over about `settle * tau / 2` pixels, ending on a whole pixel.
  const tail = (settle * tau) / 2;
  const d2 = tail > 1 ? sign * (Math.round(from + sign * (d1 + tail)) - from) - d1 : tail;
  const t2 = (2 * d2) / settle;
  return {
    duration: t1 + t2,
    at: (elapsed) =>
      sign *
      (elapsed < t1
        ? v * tau * (1 - Math.exp(-elapsed / tau))
        : elapsed < t1 + t2
          ? d1 + settle * (elapsed - t1) * (1 - (elapsed - t1) / (2 * t2))
          : d1 + d2),
  };
}

/**
 * The offset a snapping list settles on: of the items' starts (`starts`, in content coordinates,
 * each kept within the scroll room), the one nearest to where inertia would carry the content.
 */
export function snapScroll(metrics: ScrollMetrics, starts: readonly number[], velocity: number, tau = INERTIA_TIME): number {
  const max = maxScroll(metrics);
  const aim = metrics.offset + velocity * tau;
  let best = Math.min(max, Math.max(0, aim));
  let distance = Infinity;
  for (const s of starts) {
    const at = Math.min(max, Math.max(0, s));
    if (Math.abs(at - aim) < distance) [best, distance] = [at, Math.abs(at - aim)];
  }
  return best;
}
