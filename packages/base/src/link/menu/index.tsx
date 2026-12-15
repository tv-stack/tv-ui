// A link's own menu, drawn by the kit (never the browser's): Open link, Open in new tab, Open in new
// window, Copy link address, Copy link text and Share…, those the platform can do, then the app's
// own items. Opt-in: `menu={linkMenu()}` on a Link, from `@tv-ui/base/link/menu` (styled:
// `@tv-ui/component/link/menu`). Needs the adapter's `overlay`; the right click needs its
// `rightClick` (which its `links` extension applies), the long press of OK its `links`.
import { createComponent, type Element } from "solid-js";
import { LINK_COMMAND_LABELS, linkCommands, type LinkCommand } from "@tv-ui/core";
import { useClipboard, useLinks } from "../../host";
import { Menu, createMenuTrigger, type MenuEntry, type MenuLook, type MenuProps } from "../../menu";
import type { LinkMenuContext, LinkMenuFeature } from "../Link";

export { LINK_COMMAND_LABELS, type LinkCommand } from "@tv-ui/core";
export type { LinkMenuContext, LinkMenuFeature, LinkMenuParts } from "../Link";

export interface LinkMenuOptions {
  /** Items of the app's own (`"Add to My List"`), shown after the built-in ones, under a separator. */
  items?: (link: LinkMenuContext) => MenuEntry[];
  /** The built-in commands to offer, of those the platform can do. Default all of them. */
  commands?: readonly LinkCommand[];
  /** The built-in commands' labels, to translate them. Default: English. */
  labels?: Partial<Record<LinkCommand, string>>;
  /** The menu's name, announced as it opens. Default `"Link"`. */
  label?: string;
  look?: MenuLook;
  /** Draws the menu your own way, with the same items, place and close handling. Default the base `Menu`. */
  render?: (props: MenuProps) => Element;
}

/**
 * The link's menu. A right click opens it at the pointer; holding OK (with the adapter's `links`
 * extension), the Menu key or Shift+F10 open it under the link; a finger held on the link opens it at
 * the finger. It takes the remote's focus and gives it back to the link when it closes. Open in new
 * tab and new window show only where the platform has them (not on a TV), Share only where there is a
 * share sheet, and the copy items only with a clipboard.
 */
export function linkMenu(options: LinkMenuOptions = {}): LinkMenuFeature {
  return (link) => {
    const trigger = createMenuTrigger();
    const links = useLinks();
    const clipboard = useClipboard();
    const run: Record<LinkCommand, () => void> = {
      open: () => link.press(),
      openTab: () => link.open("tab"),
      openWindow: () => link.open("window"),
      copyLink: () => void clipboard?.writeText(link.url),
      copyText: () => void clipboard?.writeText(link.text ?? ""),
      share: () => void links?.share({ url: link.url, title: link.text }).catch(() => {}),
    };
    const items = (): MenuEntry[] => {
      const labels = { ...LINK_COMMAND_LABELS, ...options.labels };
      const can = linkCommands({ windows: links?.windows, clipboard: !!clipboard, share: !!links?.canShare(), text: !!link.text });
      const own = options.items?.(link) ?? [];
      const built: MenuEntry[] = can.filter((c) => !options.commands || options.commands.includes(c)).map((c) => ({ id: c, label: labels[c], onSelect: run[c] }));
      return own.length ? [...built, { type: "separator" }, ...own] : built;
    };
    return {
      props: trigger.context(link.press),
      menu: () =>
        createComponent(options.render ?? Menu, {
          get open() {
            return trigger.open();
          },
          onClose: trigger.close,
          get anchor() {
            return trigger.menu.anchor;
          },
          get x() {
            return trigger.menu.x;
          },
          get y() {
            return trigger.menu.y;
          },
          get items() {
            return items();
          },
          label: options.label ?? "Link",
          look: options.look,
        }),
    };
  };
}
