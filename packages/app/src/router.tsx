// Routes for a remote, on @solidjs/router: one route per screen, each with its own URL, opened as a
// stack of history entries so the remote's Back and the browser's Back are the same step. On the
// entry the app was opened at (a deep link, a reload) Back opens the screen's parent instead
// (`info.parent`). Going back to a screen gives the focus back (./focus-memory). A static host that
// has no file at a deep URL (GitHub Pages) serves its 404 page, which comes back to the root with
// `?route=<path>`: `restoreRoute` puts the URL back before the router reads it.
import { useLocation, useNavigate, type Navigator } from "@solidjs/router";
import { omit, runWithOwner, type Element } from "solid-js";
import type { HostNode } from "@tv-ui/base";
import { LinkProvider } from "@tv-ui/base/link";
import { AppFrame, type AppFrameProps } from "./frame";
import { forgetFocus, useFocusMemory } from "./focus-memory";
import { appRoot } from "./browser";

export { appRoot };

declare module "@solidjs/router" {
  interface RouteInfo {
    /** The screen under this one, relative to the root, for Back on the entry the app opened at. */
    parent?: (params: Record<string, string | undefined>) => string;
  }
}

/** The key of `history.state` that counts the entries the app added above the one it opened at. */
export const DEPTH_KEY = "tvDepth";

/**
 * Back from a static host's 404 page (`?route=<path>`): puts the path it was asked for back in the URL.
 * Call before the router starts (`createNavigation` does).
 */
export function restoreRoute(root: string = appRoot(), param = "route"): void {
  const redirected = new URLSearchParams(location.search).get(param);
  if (redirected !== null) history.replaceState(history.state, "", root + redirected.replace(/^\/+/, "") + location.hash);
}

/** What `createNavigation` needs of the router: its matches for a path, for Back on the first entry. */
export interface NavigationOptions {
  /** The app's root URL, ending in "/". Default {@link appRoot}. */
  root?: string;
  /** The router's matches for a path, deepest last: `(path) => Router.match(path)`. */
  match: (path: string) => readonly { info?: { parent?: (params: Record<string, string | undefined>) => string }; params: Record<string, string | undefined> }[];
}

/** The app's screen stack over the router: see {@link createNavigation}. */
export interface Navigation {
  /** The app's root URL, ending in "/". */
  readonly root: string;
  /** How many history entries the app has added above the one it was opened at. */
  depth(): number;
  /** Opens `to` over the current screen, as a new history entry; Back returns. */
  push(to: string | { toString(): string }): void;
  /** Shows `to` in place of the current screen (a top-bar section); the depth stays, so Back leads where it led. */
  replace(to: string | { toString(): string }, depth?: number): void;
  /** Starts over at `to` (after picking a profile): Back from there does not return to the screens before. */
  reset(to: string | { toString(): string }): void;
  /**
   * Back: the previous history entry while the app has added some; on the entry it was opened at,
   * the screen's parent (`info.parent`) in its place. Returns `false` on a screen without one.
   */
  back(): boolean;
  /**
   * The router's root layout: {@link AppFrame} with Back going {@link back} and the focus given back on
   * every entry shown again. Render it as the router's child: `<Router>{(p) => <nav.Frame>{p.children}</nav.Frame>}</Router>`.
   * A `Link` below it with a path of the app's own goes there by {@link push}, a screen on the stack.
   */
  Frame(props: NavigationFrameProps): Element;
}

/** {@link Navigation.Frame}'s props: the app frame's, and the screen shown. */
export interface NavigationFrameProps extends Omit<AppFrameProps, "onBack" | "ref"> {
  /**
   * The node of the screen shown, for an app that keeps another screen mounted (hidden) beside it: the
   * focus memory then keeps and gives back what is in this one alone, wherever it sits among the
   * others. Default: the whole frame.
   */
  screen?: () => HostNode | undefined;
}

const entryKey = (pathname: string, depth: number) => `${depth} ${pathname}`;

/**
 * The screen stack of an app on @solidjs/router: `push`, `replace`, `reset` and `back` over the
 * router's `navigate`, which `Frame` binds. Create it next to the router; `match` is read only when
 * Back runs, so it may name the router made after it.
 */
export function createNavigation(options: NavigationOptions): Navigation {
  const root = options.root ?? appRoot();
  restoreRoute(root);
  let navigate: Navigator | undefined;
  const depth = (): number => {
    const at = (history.state as Record<string, unknown> | null)?.[DEPTH_KEY];
    return typeof at === "number" ? at : 0;
  };
  const go = (to: string, at: number, replace: boolean) => {
    forgetFocus(entryKey(new URL(to, location.href).pathname, at));
    navigate!(to, { replace, state: { [DEPTH_KEY]: at } });
  };
  const replace = (to: string | { toString(): string }, at = depth()) => go(String(to), at, true);

  function Frame(props: NavigationFrameProps): Element {
    navigate = useNavigate();
    const location = useLocation();
    let frame: HostNode | undefined;
    useFocusMemory(
      () => (props.screen ? props.screen() : frame),
      () => entryKey(location.pathname, ((location.state as Record<string, unknown> | null)?.[DEPTH_KEY] as number | undefined) ?? depth()),
    );
    // Key handlers can run under an owner where Solid refuses signal writes: navigate with none.
    const onBack = () => runWithOwner(null, back) as boolean;
    return (
      <LinkProvider navigate={(to) => runWithOwner(null, () => push(to))}>
        <AppFrame {...omit(props, "screen")} ref={(n: HostNode) => (frame = n)} onBack={onBack} />
      </LinkProvider>
    );
  }

  function back(): boolean {
    if (depth() > 0) {
      history.back();
      return true;
    }
    const matches = options.match(location.pathname);
    const match = matches[matches.length - 1];
    const parent = match?.info?.parent?.(match.params);
    if (parent === undefined) return false;
    go(root + parent, 0, true);
    return true;
  }

  const push = (to: string | { toString(): string }) => go(String(to), depth() + 1, false);
  return {
    root,
    depth,
    push,
    replace,
    reset(to) {
      const steps = depth();
      if (steps === 0) return replace(to, 0);
      addEventListener("popstate", () => replace(to, 0), { once: true });
      history.go(-steps);
    },
    back,
    Frame,
  };
}
