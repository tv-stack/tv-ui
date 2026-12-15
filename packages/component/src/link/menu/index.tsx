// The link's menu with the theme's look (the styled Menu). Opt-in: `menu={linkMenu()}` on a Link,
// from `@tv-ui/component/link/menu`.
import type { Element } from "solid-js";
import { linkMenu as baseLinkMenu, type LinkMenuFeature, type LinkMenuOptions } from "@tv-ui/base/link/menu";
import type { MenuProps } from "@tv-ui/base";
import { Menu } from "../../menu";

export { LINK_COMMAND_LABELS, type LinkCommand, type LinkMenuContext, type LinkMenuFeature, type LinkMenuOptions, type LinkMenuParts } from "@tv-ui/base/link/menu";

/** The base `linkMenu` drawn as the styled Menu: the theme's surface, border and focus fill. */
export function linkMenu(options: LinkMenuOptions = {}): LinkMenuFeature {
  return baseLinkMenu({ ...options, render: options.render ?? ((props: MenuProps): Element => <Menu {...props} />) });
}
