// Spring scroll: an opt-in motion for the scroll a remote's key gives a list. The default is a 250 ms
// ease per key. On a slow TV, whose frames run long while images decode, each key restarts that ease
// and a held key shows a still frame, then a jump, per key. A spring keeps its speed when a new key
// sends it on, so a held key glides; each frame moves it on at most `SPRING_SCROLL_MAX_STEP` ms, so a
// long frame never makes it jump; and it stops on its target instead of passing it. Plain math, read
// by each adapter's `springScroll` extension (the tvstack adapter runs it on the renderer's spring).

/** How long a step of the spring scroll takes to come to rest: ms, or a preset. */
export type SpringScrollSettle = number | "soft" | "firm";

/** The presets' settle times in ms: `soft` glides, `firm` stops sooner. */
export const SPRING_SCROLL_PRESETS = { soft: 700, firm: 400 } as const;

/** The most time, in ms, one frame moves a spring scroll on: two frames at 60 Hz. */
export const SPRING_SCROLL_MAX_STEP = 34;

/** It stops when it is this many pixels from its target and moves slower than this many pixels a second. */
export const SPRING_SCROLL_PRECISION = 0.25;

/** A critically damped spring (no bounce), with unit mass. */
export interface SpringScrollSpring {
  stiffness: number;
  damping: number;
}

/**
 * The spring for a settle time: one step (a key's scroll from rest, a row's height or so) comes to
 * rest in about `settle` ms. Under 50 ms counts as 50.
 */
export function springScrollOf(settle: SpringScrollSettle = "soft"): SpringScrollSpring {
  const ms = typeof settle === "string" ? SPRING_SCROLL_PRESETS[settle] : settle;
  // A critically damped spring rests (to a quarter pixel, from a few hundred pixels) after about 14
  // times 1/w seconds: w = 14000 / ms. 700 ms is w = 20 and 400 ms is w = 35.
  const w = 14000 / Math.max(50, ms);
  return { stiffness: w * w, damping: 2 * w };
}

/** A spring scroll's state: where it is and how fast it goes, in pixels and pixels a second. */
export interface SpringScrollState {
  at: number;
  velocity: number;
}

/**
 * Moves `state` on toward `to` by `ms` (at most {@link SPRING_SCROLL_MAX_STEP}), as the renderer's
 * spring does: semi-implicit Euler in steps of at most 1/120 s, stopping on `to` rather than passing
 * it. Returns true once it rests on `to`.
 */
export function stepSpringScroll(state: SpringScrollState, to: number, spring: SpringScrollSpring, ms: number): boolean {
  let dt = Math.min(SPRING_SCROLL_MAX_STEP, Math.max(0, ms)) / 1000;
  let x = state.at;
  let v = state.velocity;
  while (dt > 0) {
    const h = Math.min(dt, 1 / 120);
    v += (-spring.stiffness * (x - to) - spring.damping * v) * h;
    const next = x + v * h;
    if ((next - to) * (x - to) < 0) {
      state.at = to;
      state.velocity = 0;
      return true;
    }
    x = next;
    dt -= h;
  }
  state.at = x;
  state.velocity = v;
  if (Math.abs(x - to) < SPRING_SCROLL_PRECISION && Math.abs(v) < SPRING_SCROLL_PRECISION) {
    state.at = to;
    state.velocity = 0;
    return true;
  }
  return false;
}
