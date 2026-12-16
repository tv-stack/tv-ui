import { focusFill, fieldFocus, borderWidth } from "@tv-ui/core";
import { omit, type Element } from "solid-js";
import type { ThemeTokens } from "@tv-ui/core";
import { Box, Select as BaseSelect, Text, type Color, type OmitProps, type SelectLook, type SelectProps as BaseSelectProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type { SelectEntry, SelectGroup, SelectItem, SelectItemState, SelectLook, SelectOption, SelectSearch, SelectSearchProps } from "@tv-ui/base";
export { Chevron } from "@tv-ui/base";

export type SelectSize = "sm" | "md" | "lg";

export interface SelectProps<V = string> extends OmitProps<BaseSelectProps<V>, "style"> {
  /** Text above the field, also announced. */
  label?: string;
  /** Help text below the field. */
  description?: string;
  /** Marks the value invalid: a red frame, and the message (when it is a string) below in place of `description`. */
  error?: string | boolean;
  /** Field height and type size from the theme's scale. Default `"md"`. */
  size?: SelectSize;
}

/** The menu's look in `theme` at `size`: a surface card with the theme's border, the focused option in the theme's focus fill. */
export function selectLook(theme: ThemeTokens, size: SelectSize = "md"): SelectLook {
  const c = theme.colors;
  const type = theme.typography[size];
  return {
    fontFamily: theme.typography.fontFamily,
    fontSize: type.fontSize,
    textColor: c.foreground,
    mutedColor: c.mutedForeground,
    menuColor: c.surface,
    focusColor: focusFill(theme).fill,
    focusTextColor: focusFill(theme).ink,
    checkColor: c.ring,
    border: { width: borderWidth(theme), color: c.border },
    radius: theme.radius.md,
    padding: theme.spacing.xs,
    itemHeight: type.lineHeight + theme.spacing.sm,
    itemPadding: theme.spacing.sm,
    offset: theme.spacing.xs,
  };
}

/**
 * A styled select: a framed field with a label above and help or an error below, opening a menu
 * of options in the theme's look. The frame shows the focus ring while it has focus.
 */
export function Select<V = string>(props: SelectProps<V>): Element {
  const theme = useTheme();
  const c = theme.colors;
  const size = () => props.size ?? "md";
  const type = () => theme.typography[size()];
  const small = () => theme.typography.sm;
  const width = () => props.width ?? 480;
  const invalid = () => !!props.error;
  const message = () => (typeof props.error === "string" ? props.error : props.description);
  const text = (content: string, color: Color) => (
    <Text fontFamily={theme.typography.fontFamily} fontSize={small().fontSize} lineHeight={small().lineHeight} color={color}>
      {content}
    </Text>
  );
  const rest = omit(props, "description", "error", "size", "look", "width", "x", "y");
  return (
    <Box direction="column" gap={theme.spacing.xs} x={props.x} y={props.y} width={width()} alpha={props.disabled ? 0.4 : 1}>
      {props.label ? text(props.label, c.foreground) : null}
      <BaseSelect<V>
        {...rest}
        width={width()}
        height={type().lineHeight + 2 * theme.spacing.xs}
        look={{ ...selectLook(theme, size()), ...props.look }}
        style={{
          color: c.surface,
          radius: theme.radius.md,
          border: { width: borderWidth(theme), color: invalid() ? c.destructive : c.border },
          $focus: { border: fieldFocus(theme, invalid() ? c.destructive : c.ring) },
        }}
      />
      {message() ? text(message()!, invalid() ? c.destructive : c.mutedForeground) : null}
    </Box>
  );
}
