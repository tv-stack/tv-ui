import { darkTheme } from "@tv-ui/core";
import { useTheme as useBaseTheme, type ThemeTokens } from "@tv-ui/base";

export { ThemeProvider, type Color, type ThemeTokens, type TextStyleToken, type Easing, type EasingName } from "@tv-ui/base";
export { darkTheme, lightTheme, focusRing, noRing, focusFill, focusFills, ringReach, skeletonColor, type RingBorder } from "@tv-ui/core";

/** The nearest provided theme, else `darkTheme`. */
export const useTheme = (): ThemeTokens => useBaseTheme(darkTheme);
