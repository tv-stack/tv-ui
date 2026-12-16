import { focusFill, borderWidth } from "@tv-ui/core";
// The styled kit's look for an Input's edit menus, from the theme. Shared by ../context-menu and
// ../touch-menu; opt-in like them.
import type { ThemeTokens } from "@tv-ui/core";
import type { EditMenuLook } from "@tv-ui/base/input/edit-menu";

export type { EditMenuContext, EditMenuItem, EditMenuLook, EditMenuOptions, EditMenuProps } from "@tv-ui/base/input/edit-menu";

/** The menu's look in `theme`: a surface card with the theme's border, the focused item in the theme's focus fill. */
export function editMenuLook(theme: ThemeTokens): EditMenuLook {
  const c = theme.colors;
  return {
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.sm.fontSize,
    textColor: c.surfaceForeground,
    color: c.surface,
    focusColor: focusFill(theme).fill,
    focusTextColor: focusFill(theme).ink,
    border: { width: borderWidth(theme), color: c.border },
    radius: theme.radius.md,
    padding: theme.spacing.xs,
    itemHeight: theme.typography.sm.lineHeight + theme.spacing.sm,
    itemPadding: theme.spacing.sm,
  };
}
