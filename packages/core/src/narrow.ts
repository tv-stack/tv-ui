// A narrow stage: a phone held upright. Its screens keep less room at their sides and draw their text
// a step larger, both from the theme's own tokens, so a TV, a desktop and a tablet look as they did.
import type { TextStyleToken, ThemeTokens } from "./tokens";

/**
 * How many side insets fit across a stage: a 1920 TV stage keeps `spacing.xl` (64), a thirtieth of
 * its width, on each side.
 */
export const INSET_SHARE = 30;

/**
 * The room a screen keeps on its left and right on a stage `width` wide: the theme's widest spacing
 * step that is at most a thirtieth of the width. `spacing.xl` on a TV or a desktop (a stage 1920 wide
 * or more), `spacing.lg` on a tablet or a phone on its side, and `spacing.md` on a phone held upright (a
 * stage under 1200 wide: under 600 CSS pixels at a phone's scale). Rows, a hero's text, a menu bar and
 * a page's own end padding all read it, so a row scrolled to its end keeps the same room after its last
 * item.
 */
export function sideInset(theme: Pick<ThemeTokens, "spacing">, width: number): number {
  const { md, lg, xl } = theme.spacing;
  return width >= INSET_SHARE * xl ? xl : width >= INSET_SHARE * lg ? lg : md;
}

/** Whether a stage `width` wide is narrow (a phone held upright): its {@link sideInset} is `spacing.md`. */
export const isNarrow = (theme: Pick<ThemeTokens, "spacing">, width: number): boolean => width < INSET_SHARE * theme.spacing.lg;

/** How much larger every text size of the theme is on a narrow stage: about one step of its type scale. */
export const NARROW_TEXT = 1.25;

const larger = (t: TextStyleToken): TextStyleToken => ({ ...t, fontSize: 2 * Math.round((t.fontSize * NARROW_TEXT) / 2), lineHeight: 2 * Math.round((t.lineHeight * NARROW_TEXT) / 2) });

/**
 * The theme for a stage `width` wide: on a narrow one (a phone held upright, {@link isNarrow}) every
 * size of its typography {@link NARROW_TEXT} times larger (even pixels), so text a phone draws at half
 * a CSS pixel per stage pixel still reads; on any other, the theme itself. Give it the stage's width,
 * read once at start (`stage.width` from `@tv-ui/app`).
 */
export function narrowTheme(theme: ThemeTokens, width: number): ThemeTokens {
  if (!isNarrow(theme, width)) return theme;
  const { typography: t } = theme;
  return { ...theme, typography: { ...t, sm: larger(t.sm), md: larger(t.md), lg: larger(t.lg) } };
}
