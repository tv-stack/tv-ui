import { omit, type Element } from "solid-js";
import { borderWidth, fieldFocusWidth, type ThemeTokens } from "@tv-ui/core";
import { Box, OtpInput as BaseOtpInput, Text, type Color, type OmitProps, type OtpInputLook, type OtpInputProps as BaseOtpInputProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type { OtpCellState, OtpInputLook, OtpMode } from "@tv-ui/base";

export type OtpInputSize = "sm" | "md" | "lg";

export interface OtpInputProps extends OmitProps<BaseOtpInputProps, "invalid"> {
  /** Text above the cells, also announced. */
  label?: string;
  /** Help text below the cells. */
  description?: string;
  /** Marks the code wrong: red cell borders, and the message (when it is a string) below in place of `description`. */
  error?: string | boolean;
  /** Cell size and type size from the theme's scale. Default `"md"`. */
  size?: OtpInputSize;
  /** Drawn between groups, e.g. `"-"`. */
  separator?: string;
}

/** The cells' look in `theme` at `size`: surface cells with the theme's border, the active one in the ring color. */
export function otpInputLook(theme: ThemeTokens, size: OtpInputSize = "md"): OtpInputLook {
  const c = theme.colors;
  const type = theme.typography[size];
  const height = type.lineHeight + 2 * theme.spacing.sm;
  return {
    cellWidth: Math.round(height * 0.8),
    cellHeight: height,
    gap: theme.spacing.xs,
    groupGap: theme.spacing.lg,
    fontFamily: theme.typography.fontFamily,
    fontSize: Math.round(type.fontSize * 1.25),
    textColor: c.foreground,
    cellColor: c.surface,
    borderColor: c.border,
    activeColor: c.ring,
    invalidColor: c.destructive,
    borderWidth: borderWidth(theme),
    activeBorderWidth: fieldFocusWidth(theme),
    radius: theme.radius.md,
  };
}

/**
 * A styled one-time-code field: the theme's cells, a label above and help or an error below. The
 * cell with the caret shows the focus ring.
 */
export function OtpInput(props: OtpInputProps): Element {
  const theme = useTheme();
  const c = theme.colors;
  const invalid = () => !!props.error;
  const message = () => (typeof props.error === "string" ? props.error : props.description);
  const text = (content: string, color: Color) => (
    <Text fontFamily={theme.typography.fontFamily} fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={color}>
      {content}
    </Text>
  );
  const rest = omit(props, "description", "error", "size", "separator", "look", "x", "y");
  return (
    <Box direction="column" gap={theme.spacing.xs} x={props.x} y={props.y} alpha={props.disabled ? 0.4 : 1}>
      {props.label ? text(props.label, c.foreground) : null}
      <BaseOtpInput
        {...rest}
        invalid={invalid()}
        look={{
          ...otpInputLook(theme, props.size),
          separator: props.separator,
          ...props.look,
        }}
      />
      {message() ? text(message()!, invalid() ? c.destructive : c.mutedForeground) : null}
    </Box>
  );
}
