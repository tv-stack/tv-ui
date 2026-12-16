import { omit, type Element } from "solid-js";
import { borderWidth } from "@tv-ui/core";
import { type OmitProps, Box, Text, Tooltip as BaseTooltip, useMeasureText, type TooltipProps as BaseTooltipProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export interface TooltipProps extends OmitProps<BaseTooltipProps, "bubble" | "width"> {
  /** A remote key or a shortcut that does the same, shown after the text: `"Menu"`, `"Ctrl+S"`. */
  shortcut?: string;
  /** The widest it gets; a longer text wraps. Default 560. */
  maxWidth?: number;
  /** A fixed width, in place of fitting the text. */
  width?: number;
  /** Fades in and out with the theme's motion: `false` for none. Default `true`. */
  animated?: boolean;
}

/**
 * A styled tooltip: a small label in inverted colors above its trigger, shown once focus rests on
 * it, by the remote or the pointer, and on a tap. A string fits its width to the text up to
 * `maxWidth`, then wraps. `shortcut` adds the key that does the same.
 */
export function Tooltip(props: TooltipProps) {
  const theme = useTheme();
  const measure = useMeasureText();
  const type = theme.typography.sm;
  const padX = theme.spacing.sm;
  const padY = theme.spacing.xs;
  const rest = omit(props, "shortcut", "maxWidth", "width", "animated", "content");
  const font = { fontFamily: theme.typography.fontFamily, fontSize: type.fontSize };
  const textWidth = () => (typeof props.content === "string" ? Math.ceil(measure(props.content, font)) : 0);
  const shortcutWidth = () => (props.shortcut ? Math.ceil(measure(props.shortcut, font)) + 2 * theme.spacing.xs + theme.spacing.sm : 0);
  const max = () => props.maxWidth ?? 560;
  const width = () => props.width ?? Math.min(max(), textWidth() + shortcutWidth() + 2 * padX);
  const inner = () => width() - 2 * padX;
  const content = (): Element =>
    typeof props.content === "string" ? (
      // Centered in the bubble (the shortcut at the end): a line that fits has no width of its own, so
      // the row centers it whatever the measure's rounding; only a text that wraps takes the width.
      <Box direction="row" gap={theme.spacing.sm} align="center" justify={props.shortcut ? "space-between" : "center"} width={inner()}>
        <Text
          fontFamily={font.fontFamily}
          fontSize={type.fontSize}
          lineHeight={type.lineHeight}
          color={theme.colors.background}
          width={textWidth() > inner() - shortcutWidth() ? inner() - shortcutWidth() : undefined}
        >
          {props.content}
        </Text>
        {props.shortcut && (
          <Box direction="row" padding={[0, theme.spacing.xs]} radius={theme.radius.sm} border={{ width: borderWidth(theme), color: theme.colors.mutedForeground }}>
            <Text fontFamily={font.fontFamily} fontSize={type.fontSize} lineHeight={type.lineHeight} color={theme.colors.background}>
              {props.shortcut}
            </Text>
          </Box>
        )}
      </Box>
    ) : (
      props.content
    );
  return (
    <BaseTooltip
      motion={props.animated === false ? undefined : { duration: theme.motion.duration, easing: theme.motion.easing }}
      {...rest}
      content={content()}
      announcement={props.announcement ?? (typeof props.content === "string" ? props.content : undefined)}
      width={width()}
      bubble={{ color: theme.colors.foreground, radius: theme.radius.sm, padding: [padY, padX] }}
    />
  );
}
