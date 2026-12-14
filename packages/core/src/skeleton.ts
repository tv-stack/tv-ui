import type { Color, ThemeTokens } from "./tokens";

/**
 * The color of every loading placeholder in the kit: a Skeleton, the loading state's rows, and what
 * an Image or a card's artwork shows while its picture loads (`colors.secondary`). One color for all
 * of them, so content arrives in the shape and the color it was waiting in, in the dark and the
 * light theme alike.
 */
export const skeletonColor = (theme: ThemeTokens): Color => theme.colors.secondary;
