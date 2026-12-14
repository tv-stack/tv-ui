// The timing of a marquee: text too wide for its box that scrolls sideways while its item is focused
// or hovered, so the whole line can be read. Plain numbers: the adapter's frame clock supplies the
// time, and the component moves one text node by the offset this returns.

/** How a marquee starts over once its text has gone by. */
export type MarqueeLoop = "gap" | "reset";

export interface MarqueeTiming {
  /** The text's width on one line, in pixels. */
  textWidth: number;
  /** The width of the box it shows in, in pixels. */
  width: number;
  /** Scroll speed, in pixels per second: a long line takes longer. Below 1 counts as 1. Default 60. */
  speed?: number;
  /** How long the text rests at its start before it moves, in milliseconds. Default 1000. */
  delay?: number;
  /** How long it rests at the end of a pass, in milliseconds. Default 1500. */
  pause?: number;
  /**
   * `gap` (the default): the line goes on by and a copy follows it `gap` pixels behind, so each pass
   * ends with the text back at its start, read from its first letter again; no jump. `reset`: the
   * line moves until its end meets the box's end, rests there, then shows its start again at once.
   */
  loop?: MarqueeLoop;
  /** With `loop: "gap"`: the space between the end of the text and its copy, in pixels. Default 64. */
  gap?: number;
}

/** The defaults of {@link MarqueeTiming}. */
export const MARQUEE_DEFAULTS = {
  speed: 60,
  delay: 1000,
  pause: 1500,
  loop: "gap",
  gap: 64,
} as const;

/** Whether text of `textWidth` overflows a box of `width`: only then does a marquee move. Half a pixel is forgiven. */
export function marqueeOverflows(textWidth: number, width: number): boolean {
  return textWidth > width + 0.5;
}

/**
 * How far one pass moves the text, in pixels: its width plus the gap (`gap`), or what does not fit
 * (`reset`). 0 when the text fits.
 */
export function marqueeTravel(timing: MarqueeTiming): number {
  if (!marqueeOverflows(timing.textWidth, timing.width)) return 0;
  const loop = timing.loop ?? MARQUEE_DEFAULTS.loop;
  return Math.round(loop === "gap" ? timing.textWidth + Math.max(0, timing.gap ?? MARQUEE_DEFAULTS.gap) : timing.textWidth - timing.width);
}

/** One pass, in milliseconds: the delay at the start, the move at `speed`, the pause at the end. 0 when the text fits. */
export function marqueeCycle(timing: MarqueeTiming): number {
  const travel = marqueeTravel(timing);
  if (!travel) return 0;
  const speed = Math.max(1, timing.speed ?? MARQUEE_DEFAULTS.speed);
  return Math.max(0, timing.delay ?? MARQUEE_DEFAULTS.delay) + (travel / speed) * 1000 + Math.max(0, timing.pause ?? MARQUEE_DEFAULTS.pause);
}

/**
 * How far the text is moved to the left (`0` at its start) `elapsed` milliseconds after the marquee
 * started: at rest for `delay`, then moving at a constant `speed` (to a fraction of a pixel, so the
 * move is smooth), at rest for `pause` at the end of the pass, then the next pass. Always 0 when the
 * text fits. With `loop: "gap"` the end of a pass is the start again (the copy has taken the text's
 * place), so it returns 0 there.
 */
export function marqueeOffset(elapsed: number, timing: MarqueeTiming): number {
  const cycle = marqueeCycle(timing);
  if (!cycle || elapsed <= 0) return 0;
  const travel = marqueeTravel(timing);
  const delay = Math.max(0, timing.delay ?? MARQUEE_DEFAULTS.delay);
  const speed = Math.max(1, timing.speed ?? MARQUEE_DEFAULTS.speed);
  const t = (elapsed % cycle) - delay;
  if (t <= 0) return 0;
  const offset = Math.min(travel, (t * speed) / 1000);
  return (timing.loop ?? MARQUEE_DEFAULTS.loop) === "gap" && offset >= travel ? 0 : offset;
}

/** Whether a marquee shows its text moved (or about to move again) rather than cut with an ellipsis: after the first delay, while the text overflows. */
export function marqueeStarted(elapsed: number, timing: MarqueeTiming): boolean {
  return !!marqueeCycle(timing) && elapsed >= Math.max(0, timing.delay ?? MARQUEE_DEFAULTS.delay);
}
