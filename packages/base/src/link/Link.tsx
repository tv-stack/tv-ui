import { createContext, omit, untrack, useContext, type Element } from "solid-js";
import { isExternalHref, resolveHref, type LinkOpen, type LinkTarget, globalScope } from "@tv-ui/core";
import { Focusable, useLinks, type FocusableProps, type HostKeyEvent, type HostNode, type OmitProps } from "../host";

export type { LinkOpen, LinkTarget } from "@tv-ui/core";

/** How the app opens links, for every {@link Link} below a {@link LinkProvider}. */
export interface LinkHandlers {
  /**
   * Goes to an `href` inside the app (a path, or a URL of the app's own origin): the router's
   * `push`. `@tv-ui/app`'s `nav.Frame` sets it. Without it, such a link opens like one out of the app.
   */
  navigate?(href: string): void;
  /**
   * Opens a URL out of the app (or in a new tab or window) your own way: a TV platform's browser or
   * app launcher. Return `true` when it did; otherwise the adapter's `links` extension opens it, and
   * without that the page goes to it in place.
   */
  open?(url: string, how: LinkOpen): boolean | void;
  /** The address links are read against. Default the page's (`location.href`). */
  base?: string;
}

/** Holds the app's {@link LinkHandlers}. `null` is none (Solid refuses `undefined` as a value). */
export const LinkContext = createContext<LinkHandlers | null>(null);

export interface LinkProviderProps extends LinkHandlers {
  children?: Element;
}

/** Sets how every {@link Link} below opens: `navigate` inside the app, `open` out of it. Read once. */
export function LinkProvider(props: LinkProviderProps): Element {
  const handlers = untrack(() => omit(props, "children"));
  return <LinkContext value={handlers}>{props.children}</LinkContext>;
}

/** What a link's menu feature gets from the link: where it leads, its text, and how to open it. */
export interface LinkMenuContext {
  /** The link's `href`, as given. */
  readonly href: string;
  /** The `href` as an absolute URL: what is copied and shared. */
  readonly url: string;
  /** The link's text, or `undefined`: what "Copy link text" copies. */
  readonly text: string | undefined;
  /** Opens the link in place (as OK does, without `onPress`), in a new tab or in a new window. */
  open(how: LinkOpen): void;
  /** Presses the link as OK does: `onPress`, then the default opening. */
  press(): void;
}

/** Props a link's menu feature puts on the link's focusable, and the menu it draws. */
export interface LinkMenuParts {
  props: Pick<FocusableProps, "onContextMenu" | "onPointerDown" | "onPointerMove" | "onPointerUp"> & {
    ref?: (node: HostNode) => void;
    onKeyDown?: (event: HostKeyEvent) => boolean | void;
  };
  /** The menu, drawn next to the link (in the adapter's overlay). */
  menu: () => Element;
}

/** A link's own menu: `menu={linkMenu()}` from `@tv-ui/base/link/menu` (styled: `@tv-ui/component/link/menu`). */
export type LinkMenuFeature = (link: LinkMenuContext) => LinkMenuParts;

export interface LinkProps extends OmitProps<FocusableProps, "onPress" | "href"> {
  /**
   * Where the link leads: a path inside the app (`/title/42`), or a URL out of it
   * (`https://…`, `mailto:…`). OK and a click go there; with the adapter's `links` extension a middle
   * click or Ctrl/Cmd+click opens it in a new tab and Shift+click in a new window.
   */
  href: string;
  /** `"_blank"` opens it in a new tab where the platform has tabs (in place on a TV). Default `"_self"`. */
  target?: LinkTarget;
  /** Called on OK or a click, before the link opens. Return `true` to keep it from opening. */
  onPress?: () => boolean | void;
  /** The link's text, copied by its menu's "Copy link text". Default `label`. */
  text?: string;
  /** Spoken when it receives focus, followed by ", link". */
  label?: string;
  /** A menu of its own (`linkMenu()`): right click, a long press of OK or a finger, the Menu key. Read once. */
  menu?: LinkMenuFeature;
  children?: Element;
}

/**
 * Opens `href` the way the app and the platform do: inside the app through the provider's `navigate`,
 * else through its `open`, else the adapter's links, else in place. Call it in a component's setup;
 * call the function it returns from a key or a click.
 */
export function useOpenLink(): (href: string, how: LinkOpen) => void {
  const handlers = useContext(LinkContext);
  const links = useLinks();
  return (href, how) => {
    const base = handlers?.base ?? globalScope.location?.href;
    const url = resolveHref(href, base);
    if (how === "self" && handlers?.navigate && !isExternalHref(href, base)) return handlers.navigate(href);
    if (handlers?.open?.(url, how) === true) return;
    if (links) return links.open(url, how);
    globalScope.location?.assign?.(url);
  };
}

/**
 * A link: a focus stop that goes to an `href` on OK, a click or a tap, inside the app (the router's
 * `push`, from {@link LinkProvider}) or out of it. Ctrl/Cmd+OK opens it in a new tab and Shift+OK in a
 * new window where the platform has them. It is announced with ", link". With the adapter's `links`
 * extension the pointer opens tabs too (a middle click, Ctrl/Cmd+click, Shift+click), and with `menu`
 * the link has a menu of its own. Its look comes from the props you pass.
 */
export function Link(props: LinkProps): Element {
  const handlers = useContext(LinkContext);
  const open = useOpenLink();
  const links = useLinks();
  const go = (how: LinkOpen) => open(props.href, how);
  const press = () => {
    if (props.disabled || props.onPress?.() === true) return;
    go(props.target === "_blank" ? "tab" : "self");
  };
  const text = () => props.text ?? props.label;
  const menu = untrack(() => props.menu)?.({
    get href() {
      return props.href;
    },
    get url() {
      return resolveHref(props.href, handlers?.base ?? globalScope.location?.href);
    },
    get text() {
      return text();
    },
    open: go,
    press,
  });
  const rest = omit(props, "href", "target", "onPress", "text", "label", "menu", "onKeyDown", "ref");
  return (
    <>
      <Focusable
        {...rest}
        {...menu?.props}
        href={props.href}
        label={props.label === undefined ? undefined : `${props.label}, link`}
        ref={(node: HostNode) => {
          menu?.props.ref?.(node);
          (props.ref as ((n: HostNode) => void) | undefined)?.(node);
        }}
        onPress={press}
        onKeyDown={(e) => {
          if (props.onKeyDown?.(e) === true) return true;
          if (e.key === "Enter" && links?.windows && (e.shift || e.ctrl || e.meta)) {
            go(e.shift ? "window" : "tab");
            return true;
          }
          return menu?.props.onKeyDown?.(e) === true;
        }}
      />
      {menu?.menu()}
    </>
  );
}
