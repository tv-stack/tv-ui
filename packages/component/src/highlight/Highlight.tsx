import { omit, type Element } from "solid-js";
import { withAlpha } from "@tv-ui/core";
import { Highlight as BaseHighlight, type HighlightProps as BaseHighlightProps, type OmitProps } from "@tv-ui/base";
import { toneColors, useTheme, type Tone } from "../theme";

export type { HighlightBrackets, HighlightInsets, HighlightPadding, HighlightTiming, HighlightType } from "@tv-ui/base";
export { HIGHLIGHT_TYPES } from "@tv-ui/base";

export type HighlightSize = "sm" | "md" | "lg";

export interface HighlightProps extends OmitProps<BaseHighlightProps, "fontFamily" | "fontSize" | "lineHeight"> {
  /** Type size from the theme (`"sm"`, `"md"` or `"lg"`). Default `"md"`. */
  size?: HighlightSize;
  /**
   * Semantic color for the annotation (`"primary"`, `"secondary"`, `"danger"`, `"success"`,
   * `"warning"`, `"info"`). Default: `colors.ring` (translucent for `"highlight"` so text keeps
   * high contrast in both themes). Ignored when `color` is set.
   */
  tone?: Tone;
}

/**
 * Styled text annotation using the theme's colors, typography, radius and motion tokens. Supports
 * all seven annotation types (`"highlight"`, `"circle"`, `"box"`, `"bracket"`, `"crossed-off"`,
 * `"strike-through"`, `"underline"`). Built on the base `Highlight`.
 */
export function Highlight(props: HighlightProps): Element {
  const theme = useTheme();
  const rest = omit(props, "size", "tone", "color", "textColor", "radius", "strokeWidth", "duration", "easing");
  const text = () => theme.typography[props.size ?? "md"];
  const accent = () => (props.tone ? toneColors(theme, props.tone).fill : theme.colors.ring);
  const color = () => {
    if (props.color !== undefined) return props.color;
    return (props.type ?? "highlight") === "highlight" ? withAlpha(accent(), 0.35) : accent();
  };
  const strokeWidth = () => props.strokeWidth ?? (theme.borderWidth ? theme.borderWidth + 1 : 3);
  return (
    <BaseHighlight
      {...rest}
      fontFamily={theme.typography.fontFamily}
      fontSize={text().fontSize}
      lineHeight={text().lineHeight}
      textColor={props.textColor ?? theme.colors.foreground}
      color={color()}
      radius={props.radius ?? theme.radius.sm}
      strokeWidth={strokeWidth()}
      duration={props.duration ?? theme.motion.duration * 2}
      easing={props.easing ?? theme.motion.easing}
    />
  );
}
