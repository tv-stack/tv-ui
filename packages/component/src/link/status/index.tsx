// The link chip with the theme's look. Opt-in: `<LinkStatus />` from `@tv-ui/component/link/status`.
import { omit, type Element } from "solid-js";
import { borderWidth } from "@tv-ui/core";
import { LinkStatus as BaseLinkStatus, type LinkStatusLook, type LinkStatusProps } from "@tv-ui/base/link/status";
import { useTheme } from "../../theme";

export type { LinkStatusLook, LinkStatusProps } from "@tv-ui/base/link/status";

/** The base LinkStatus on the theme's surface, with its border and the `sm` type size; `look` overrides parts of it. */
export function LinkStatus(props: LinkStatusProps): Element {
  const theme = useTheme();
  const look = (): LinkStatusLook => ({
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.sm.fontSize,
    lineHeight: theme.typography.sm.lineHeight,
    textColor: theme.colors.surfaceForeground,
    color: theme.colors.surface,
    border: { width: borderWidth(theme), color: theme.colors.border },
    radius: theme.radius.md,
    padding: theme.spacing.sm,
    ...props.look,
  });
  const rest = omit(props, "look");
  return <BaseLinkStatus {...rest} look={look()} />;
}
