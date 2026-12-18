import type { Component } from "solid-js";
import type { Color } from "@tv-ui/component";

/**
 * Draws a menu item's vector icon in the color and size the menu gives it (the label's ink, its font
 * size), e.g. `(p) => <Icon icon={search} color={p.color} size={p.size} />`. An app imports the icon and
 * `Icon` itself, so a menu without one ships neither.
 */
export type NavIcon = Component<{ color: Color; size: number }>;

export interface NavItem {
  id: string;
  label: string;
  /**
   * A short glyph for a collapsed side nav (one or two characters), or a vector icon ({@link NavIcon}),
   * which draws on every device whatever fonts it has (a TV may have none with a symbol such as ⌕): the
   * side nav shows it in the glyph's place, the top nav before the label. Default: the label's first
   * letter (side nav only).
   */
  icon?: string | NavIcon;
  disabled?: boolean;
}

/** The item's vector icon, when it has one rather than a glyph of text. */
export const navIcon = (item: NavItem): NavIcon | undefined => (typeof item.icon === "function" ? item.icon : undefined);
