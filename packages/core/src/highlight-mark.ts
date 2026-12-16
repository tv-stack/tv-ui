// Geometry, SVG markup and reveal-animation math for the Highlight component: seven text
// annotations ("highlight", "circle", "box", "bracket", "crossed-off", "strike-through",
// "underline"). Plain TypeScript: no Solid, no renderer, no DOM.
import { easingToFunction, type Easing } from "./easing";

/** The seven annotation styles a Highlight can draw around or over text. */
export type HighlightType = "highlight" | "circle" | "box" | "bracket" | "crossed-off" | "strike-through" | "underline";

/** All seven {@link HighlightType} values, in canonical order. */
export const HIGHLIGHT_TYPES: readonly HighlightType[] = [
  "highlight",
  "circle",
  "box",
  "bracket",
  "crossed-off",
  "strike-through",
  "underline",
] as const;

/** Which sides a `"bracket"` highlight draws. */
export type HighlightBrackets = "left" | "right" | "both";

/** Space around the marked content: all sides, `[vertical, horizontal]`, or `[top, right, bottom, left]`. */
export type HighlightPadding =
  | number
  | readonly [vertical: number, horizontal: number]
  | readonly [top: number, right: number, bottom: number, left: number];

/** Normalized four-sided padding around marked content, in stage pixels. */
export interface HighlightInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Timing for a Highlight's draw-in animation. */
export interface HighlightTiming {
  /** Duration of the draw-in, in milliseconds. Default 400. */
  duration?: number;
  /** Wait before the draw-in begins, in milliseconds. Default 0. */
  delay?: number;
  /** Easing curve applied to the draw-in progress. Default `"ease-out"`. */
  easing?: Easing;
}

/** Defaults for {@link HighlightTiming} and stroke thickness. */
export const HIGHLIGHT_DEFAULTS = {
  type: "highlight",
  brackets: "both",
  strokeWidth: 3,
  duration: 400,
  delay: 0,
  easing: "ease-out",
} as const;

/**
 * Default padding per annotation type: symmetric vertically so a Highlight placed beside plain
 * `Text` in a centered row stays aligned on the same baseline.
 */
const DEFAULT_PADDING: Record<HighlightType, readonly [vertical: number, horizontal: number]> = {
  highlight: [2, 8],
  circle: [6, 14],
  box: [4, 10],
  bracket: [4, 12],
  "crossed-off": [2, 6],
  "strike-through": [0, 4],
  underline: [2, 2],
};

/**
 * Resolves `padding` into four non-negative insets. When omitted, picks defaults tailored to
 * `type` (and `brackets`, keeping the undrawn side tight for single-sided brackets).
 */
export function highlightPadding(
  padding: HighlightPadding | undefined,
  type: HighlightType = "highlight",
  brackets: HighlightBrackets = "both",
): HighlightInsets {
  if (typeof padding === "number") {
    const v = Math.max(0, padding);
    return { top: v, right: v, bottom: v, left: v };
  }
  if (Array.isArray(padding)) {
    if (padding.length === 2) {
      const v = Math.max(0, padding[0]);
      const h = Math.max(0, padding[1]);
      return { top: v, right: h, bottom: v, left: h };
    }
    return {
      top: Math.max(0, padding[0]),
      right: Math.max(0, padding[1]),
      bottom: Math.max(0, padding[2]),
      left: Math.max(0, padding[3]),
    };
  }
  const [v, h] = DEFAULT_PADDING[type];
  if (type === "bracket") {
    return {
      top: v,
      right: brackets === "left" ? 2 : h,
      bottom: v,
      left: brackets === "right" ? 2 : h,
    };
  }
  return { top: v, right: h, bottom: v, left: h };
}

/**
 * Eased draw-in progress (0 to 1) at `elapsed` milliseconds from activation. Stays 0 during
 * `delay`, eases from 0 to 1 over `duration`, and holds at 1 afterwards.
 */
export function highlightProgress(elapsed: number, timing: HighlightTiming = {}): number {
  const delay = Math.max(0, timing.delay ?? HIGHLIGHT_DEFAULTS.delay);
  const duration = Math.max(0, timing.duration ?? HIGHLIGHT_DEFAULTS.duration);
  if (elapsed <= delay) return duration === 0 && elapsed >= delay ? 1 : 0;
  if (duration === 0) return 1;
  const raw = Math.min(1, (elapsed - delay) / duration);
  if (raw >= 1) return 1;
  const ease = easingToFunction(timing.easing ?? HIGHLIGHT_DEFAULTS.easing);
  return Math.max(0, Math.min(1, ease(raw)));
}

/** Maps an overall `progress` (0 to 1) into a `[start, end]` sub-range, clamped to 0..1. */
export function highlightRange(progress: number, start: number, end: number): number {
  if (end <= start) return progress >= end ? 1 : 0;
  return Math.max(0, Math.min(1, (progress - start) / (end - start)));
}

/** Length of each horizontal lip on a `"bracket"` annotation, clamped to fit narrow boxes. */
export function highlightBracketLip(width: number, height: number, strokeWidth: number): number {
  const sw = Math.max(1, strokeWidth);
  const ideal = Math.max(sw * 2, Math.min(12, Math.round(height * 0.25)));
  return Math.max(sw, Math.min(ideal, Math.floor(width / 2)));
}

const fmt = (n: number) => String(Math.round(n * 100) / 100);

/**
 * Crisp white SVG document for a `"circle"` annotation around a `width` x `height` box: a smooth,
 * subtly organic closed oval loop that stays strictly inside its `viewBox`, tinted by the host
 * image's `color`.
 */
export function highlightCircleSvg(width: number, height: number, strokeWidth: number = HIGHLIGHT_DEFAULTS.strokeWidth): string {
  const w = Math.max(4, Math.ceil(width));
  const h = Math.max(4, Math.ceil(height));
  const sw = Math.max(1, strokeWidth);
  const pad = sw / 2 + 1;
  const cx = w / 2;
  const cy = h / 2;
  const rx = Math.max(1, w / 2 - pad);
  const ry = Math.max(1, h / 2 - pad);
  const k = 0.5522847498;
  // Four cubic Bézier quadrants forming an oval with a subtle hand-drawn contour and gentle overlap.
  const d = [
    `M ${fmt(cx - rx * 0.04)} ${fmt(cy - ry)}`,
    `C ${fmt(cx + rx * k)} ${fmt(cy - ry)}, ${fmt(cx + rx)} ${fmt(cy - ry * k)}, ${fmt(cx + rx)} ${fmt(cy + ry * 0.03)}`,
    `C ${fmt(cx + rx)} ${fmt(cy + ry * k)}, ${fmt(cx + rx * k)} ${fmt(cy + ry)}, ${fmt(cx + rx * 0.03)} ${fmt(cy + ry)}`,
    `C ${fmt(cx - rx * k)} ${fmt(cy + ry)}, ${fmt(cx - rx)} ${fmt(cy + ry * k)}, ${fmt(cx - rx)} ${fmt(cy - ry * 0.02)}`,
    `C ${fmt(cx - rx)} ${fmt(cy - ry * k)}, ${fmt(cx - rx * k)} ${fmt(cy - ry * 0.98)}, ${fmt(cx + rx * 0.06)} ${fmt(cy - ry * 0.94)}`,
  ].join(" ");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ` +
    `fill="none" stroke="#fff" stroke-width="${fmt(sw)}" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="${d}"/></svg>`
  );
}

/**
 * Crisp white SVG document for a `"crossed-off"` X annotation across a `width` x `height` box,
 * tinted by the host image's `color`. Pass `1` or `2` to build a single diagonal stroke (used
 * during the two-stroke draw animation) or `"both"` (default) for the complete X.
 */
export function highlightCrossSvg(
  width: number,
  height: number,
  strokeWidth: number = HIGHLIGHT_DEFAULTS.strokeWidth,
  stroke: "both" | 1 | 2 = "both",
): string {
  const w = Math.max(4, Math.ceil(width));
  const h = Math.max(4, Math.ceil(height));
  const sw = Math.max(1, strokeWidth);
  const pad = sw / 2 + 1;
  const x1 = fmt(pad);
  const y1 = fmt(pad);
  const x2 = fmt(Math.max(pad, w - pad));
  const y2 = fmt(Math.max(pad, h - pad));
  const line1 = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const line2 = `<line x1="${x2}" y1="${y1}" x2="${x1}" y2="${y2}"/>`;
  const body = stroke === 1 ? line1 : stroke === 2 ? line2 : line1 + line2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ` +
    `fill="none" stroke="#fff" stroke-width="${fmt(sw)}" stroke-linecap="round" stroke-linejoin="round">` +
    `${body}</svg>`
  );
}
