// Pointer horizontal drag-to-scrub arithmetic for NumberInput. Opt-in subpath `@tv-ui/core/number-scrub`.
import { clampNumber, type NumberFieldRange } from "../number";

/** Options controlling horizontal drag-to-scrub speed and precision. */
export interface ScrubDeltaOptions {
  /** Stage pixels dragged per single `step`. Default `4`. */
  sensitivity?: number;
  /** Multiplier applied when Shift is held (fine control). Default `0.1`. */
  fineMultiplier?: number;
  /** Multiplier applied when Alt is held (coarse control). Default `10`. */
  coarseMultiplier?: number;
}

/**
 * Computes the next numeric value from an initial value `start` and a horizontal drag displacement
 * `dx` in stage pixels, respecting `step`, `min`, `max`, and modifier keys (`shift` for fine
 * control, `alt` for coarse steps).
 */
export function scrubNumber(
  start: number,
  dx: number,
  range: NumberFieldRange,
  modifiers: { shift?: boolean; alt?: boolean } = {},
  options: ScrubDeltaOptions = {},
): number {
  const sensitivity = Math.max(0.5, options.sensitivity ?? 4);
  const step = range.step ?? 1;
  const mult = modifiers.shift ? (options.fineMultiplier ?? 0.1) : modifiers.alt ? (options.coarseMultiplier ?? 10) : 1;
  const effectiveStep = step * mult;
  const rawSteps = dx / sensitivity;
  const snapped = Math.trunc(rawSteps) * effectiveStep;
  const raw = start + snapped;
  // Round to avoid floating-point noise like 0.30000000000000004.
  const rounded = Math.round(raw * 1e10) / 1e10;
  return clampNumber(rounded, range);
}
