// The motion extension: looping animations (spinners, pulses, shimmers) step on the browser's
// animation frames, and the platform's "reduce motion" setting reaches the kit. Opt-in:
// `createRendererWith([motion], options, target)`, from `@tv-ui/adapter-solidtv/motion`.
// Without it, the kit steps its loops on animation frames of its own and assumes motion is on.
import { createSignal, runWithOwner } from "solid-js";
import { animationFrames, type HostAdapterExtension } from "@tv-ui/base";

export { animationFrames };

let watched: (() => boolean) | undefined;

/** The `prefers-reduced-motion` media query, as an accessor that follows it. False where there is no `matchMedia`. */
export function prefersReducedMotion(): boolean {
  if (!watched) {
    const query = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
    // Made outside any component: the first read may come from one, and the setting outlives it.
    const [reduced, setReduced] = runWithOwner(null, () => createSignal(!!query?.matches))!;
    query?.addEventListener?.("change", (e) => setReduced(e.matches));
    watched = reduced;
  }
  return watched();
}

/** Adds `frames` (animation frames) and `reducedMotion` (the `prefers-reduced-motion` setting). */
export const motion: HostAdapterExtension = (adapter) => ({ ...adapter, frames: animationFrames, reducedMotion: prefersReducedMotion });
