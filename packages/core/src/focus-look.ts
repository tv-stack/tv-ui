import type { Color, HoverLook, HoverStyle, ThemeTokens } from "./tokens";
import { hoverTint, withAlpha } from "./color";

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
 * How far a picture's ring lies over the picture's edge, in stage pixels. Both edges are smoothed over a
 * pixel: side by side, each lets some of the page through there, a dark hairline in the corners of a light
 * picture, and all along it while a page glides between pixels. One pixel over, the ring is solid where
 * the picture's edge fades.
 */
export const IMAGE_RING_OVERLAP = 1;

/**
 * The focus ring of a picture (a card's artwork, a poster, a thumbnail, a profile's avatar, a focus
 * mask over a row of them): the theme's ring around the picture, as wide as any other, its inner edge
 * {@link IMAGE_RING_OVERLAP} over the picture's so that nothing of the page shows between them. It hugs the
 * image and its corners (concentric). Inside the edge when the theme's `focus.ring` is `"inner"`.
 * `ringOffset` is the gap of every other control.
 */
export function imageRing(theme: ThemeTokens, color: Color = theme.colors.ring, width: number = theme.focus.ringWidth): RingBorder {
  return theme.focus.ring === "inner" ? { width, color } : { width, color, offset: width ? -IMAGE_RING_OVERLAP : 0 };
}

/** No ring, placed as {@link imageRing} places it: the base value a picture's ring goes back to. */
export const noImageRing = (theme: ThemeTokens, color: Color = theme.colors.ring): RingBorder => imageRing(theme, color, 0);

/** The room to leave around a picture for its ring ({@link imageRing}), which reaches a little less far: `ringWidth` outside, 0 inside. */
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

/** How opaque the hover ring's default color is: `colors.foreground` at this alpha, when the theme sets no `colors.hover`. */
export const HOVER_ALPHA = 0.4;

/** The hover ring's color: `colors.hover`, else `colors.foreground` at {@link HOVER_ALPHA}. */
export const hoverColor = (theme: ThemeTokens): Color => theme.colors.hover ?? withAlpha(theme.colors.foreground, HOVER_ALPHA);

/** The hover ring's width: half the focus ring's, at least 1, so hover reads lighter than focus. */
export const hoverWidth = (theme: ThemeTokens): number => Math.max(1, Math.round(theme.focus.ringWidth / 2));

/**
 * The pointer's hover look on a control as a host `border`: an outer ring like the focus ring (outside
 * the box `focus.ringOffset` away, corners following its radius, taking no room and moving nothing),
 * thinner ({@link hoverWidth}) and in {@link hoverColor}. Always outside, whatever `focus.ring` says.
 */
export const hoverRing = (theme: ThemeTokens, width: number = hoverWidth(theme)): RingBorder => ({
  width,
  color: hoverColor(theme),
  offset: theme.focus.ringOffset ?? DEFAULT_RING_OFFSET,
});

/** How opaque a pressed control is when the theme sets no `focus.pressAlpha`. */
export const PRESS_ALPHA = 0.72;

/** How opaque a control is while the pointer presses it: `focus.pressAlpha`, else {@link PRESS_ALPHA}. */
export const pressAlpha = (theme: ThemeTokens): number => theme.focus.pressAlpha ?? PRESS_ALPHA;

/** The fill a control with no fill of its own takes while pressed: `colors.pressed`, else `colors.secondary`. */
export const pressFill = (theme: ThemeTokens): Color => theme.colors.pressed ?? theme.colors.secondary;

/**
 * Whether a fill is sheer: clear or translucent (`#rrggbbaa` with `aa` below `ff`, or the number form a
 * build may write): a control with no solid fill of its own (a nav item, a glass button over a picture).
 */
export const isSheer = (color: Color | number | undefined): boolean =>
  color !== undefined && (typeof color === "number" ? color & 255 : parseInt(color.slice(-2), 16)) < 255;

/** How far the default hover ({@link hoverFill}) moves a fill toward the theme's `foreground` or `background`, and how far a hovered picture dims ({@link pictureHover}). */
export const HOVER_FILL_TINT = 0.12;

/**
 * The default hover look (when the theme sets no `focus.hover`): the background changes alone. A
 * hovered control's fill is tinted {@link HOVER_FILL_TINT} toward `colors.foreground`, or toward
 * `colors.background` for a fill already near the foreground (`hoverTint`); a clear fill, or none (which
 * gets a clear base to come back to), becomes a faint foreground. No ring is drawn, and the control's own
 * border stays as it is.
 */
export const hoverFill = (style: HoverLook, theme: ThemeTokens): HoverStyle => {
  const color = style.color ?? "#00000000";
  return { color, $hover: { color: hoverTint(color, theme.colors.foreground, theme.colors.background, HOVER_FILL_TINT) } };
};

/**
 * The outline hover, opt-in as the theme's `focus.hover`: the hover ring ({@link hoverRing}) outside a
 * control, its fill unchanged, with a base of no width to come back to (an outer ring of the control's own,
 * its focus ring's base, is kept). A control with its own border drawn inside its edge (a Select's frame)
 * turns that border `colors.mutedForeground` at its own width instead: one border, never two. Pictures take
 * the ring tight to the image ({@link pictureHover}).
 */
export const hoverOutline = (style: HoverLook, theme: ThemeTokens): HoverStyle => {
  const own = style.border;
  if (own && own.width > 0 && own.offset === undefined) return { $hover: { border: { width: own.width, color: theme.colors.mutedForeground } } };
  const ring = hoverRing(theme);
  return { border: own ?? { ...ring, width: 0 }, $hover: { border: ring } };
};

/**
 * A picture's hover look (a card's artwork, a hero's thumbnail) as a style sheet's `$hover`: with the
 * default hover, the picture fades a step (`alpha` 1 less {@link HOVER_FILL_TINT}; give its sheet a base
 * `alpha` of 1); with a theme hover that draws a ring (`hoverOutline`), that ring tight to the picture
 * ({@link imageRing}) and no fade.
 */
export const pictureHover = (theme: ThemeTokens): { border?: RingBorder; alpha?: number } => {
  const ring = theme.focus.hover?.({}, theme)?.$hover.border;
  return ring ? { border: imageRing(theme, ring.color, ring.width) } : { alpha: 1 - HOVER_FILL_TINT };
};
