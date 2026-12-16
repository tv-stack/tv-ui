import type { Color, ThemeTokens } from "./tokens";

/** The gap between an outer focus ring and the control's edge when the theme sets none. */
export const DEFAULT_RING_OFFSET = 3;

/**
 * A ring as a host `border`: `width` and `color`, and `offset` when it is drawn outside the box
 * (the gap between the box's edge and the ring). Without `offset` it is drawn inside the edge.
 */
export interface RingBorder {
  width: number;
  color: Color;
  offset?: number;
}

/**
 * The theme's focus ring as a host `border`: `focus.ringWidth` wide in `color` (default
 * `colors.ring`), outside the box `focus.ringOffset` away unless `focus.ring` is `"inner"`.
 */
export function focusRing(theme: ThemeTokens, color: Color = theme.colors.ring, width: number = theme.focus.ringWidth): RingBorder {
  return theme.focus.ring === "inner" ? { width, color } : { width, color, offset: theme.focus.ringOffset ?? DEFAULT_RING_OFFSET };
}

/**
 * The focus ring of a picture (a card's artwork, a poster, a thumbnail, a profile's avatar, a focus
 * mask over a row of them): the theme's ring right on the picture's edge, outside it, with no gap, so it
 * hugs the image and its corners (the picture's radius plus the ring's width, concentric). Inside the
 * edge when the theme's `focus.ring` is `"inner"`. `ringOffset` is the gap of every other control.
 */
export function imageRing(theme: ThemeTokens, color: Color = theme.colors.ring, width: number = theme.focus.ringWidth): RingBorder {
  return theme.focus.ring === "inner" ? { width, color } : { width, color, offset: 0 };
}

/** No ring, placed as {@link imageRing} places it: the base value a picture's ring goes back to. */
export const noImageRing = (theme: ThemeTokens, color: Color = theme.colors.ring): RingBorder => imageRing(theme, color, 0);

/** How far a picture's ring ({@link imageRing}) reaches past its edge: `ringWidth` outside, 0 inside. */
export const imageRingReach = (theme: ThemeTokens): number => (theme.focus.ring === "inner" ? 0 : theme.focus.ringWidth);

/** No ring, placed as {@link focusRing} places it: the base value a state's ring goes back to. */
export const noRing = (theme: ThemeTokens, color: Color = theme.colors.ring): RingBorder => focusRing(theme, color, 0);

/** Whether a button-like control shows focus with a fill: its own `focusStyle`, else the theme's `focus.buttons`. */
export const focusFills = (theme: ThemeTokens, own?: "fill" | "ring"): boolean => (own ?? theme.focus.buttons ?? "fill") === "fill";

/** The fill of a focused button-like control and the text on it. */
export const focusFill = (theme: ThemeTokens): { fill: Color; ink: Color } => ({
  fill: theme.colors.focus ?? theme.colors.ring,
  ink: theme.colors.focusForeground ?? "#ffffffff",
});

/** How far the theme's focus ring reaches past a control's edge: `ringOffset + ringWidth` outside, 0 inside. Room a clipping list leaves around its items. */
export const ringReach = (theme: ThemeTokens): number => (theme.focus.ring === "inner" ? 0 : (theme.focus.ringOffset ?? DEFAULT_RING_OFFSET) + theme.focus.ringWidth);

/** The theme's frame border width: `borderWidth`, else 2. */
export const borderWidth = (theme: ThemeTokens): number => theme.borderWidth ?? 2;

/** A frame's border in the theme: {@link borderWidth} wide in `color` (default `colors.border`). */
export const frameBorder = (theme: ThemeTokens, color: Color = theme.colors.border): RingBorder => ({ width: borderWidth(theme), color });

/**
 * The border of a focused field (Input, Select, Number Input) in `color` (default `colors.ring`):
 * the focus ring when the theme sets no `borderWidth`, else its own border at that width, so focus
 * changes only the border's color.
 */
export const fieldFocus = (theme: ThemeTokens, color: Color = theme.colors.ring): RingBorder =>
  theme.borderWidth === undefined ? focusRing(theme, color) : { width: theme.borderWidth, color };

/** The width of a focused field's own border: the theme's `borderWidth` when it sets one, else `focus.ringWidth`. */
export const fieldFocusWidth = (theme: ThemeTokens): number => theme.borderWidth ?? theme.focus.ringWidth;
