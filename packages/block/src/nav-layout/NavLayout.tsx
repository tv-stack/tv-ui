import { Show, createSignal, type Element } from "solid-js";
import { sideInset, type ScrollMargin } from "@tv-ui/core";
import { Box, List, useScrollBar, useTheme, useViewport, type HostNode, type ScrollBarFeature } from "@tv-ui/component";
import { TopNav, type NavItem } from "../top-nav";
import { SIDE_NAV_WIDTH, SideNav } from "../side-nav";

/** Where the menu sits: a bar at the top of the page, or a column on its left. */
export type NavPosition = "top" | "left";

export interface NavLayoutProps {
  /** Where the menu sits. Default `top`. */
  position?: NavPosition;
  /** The menu's items. */
  items: readonly NavItem[];
  /** The id of the current section. */
  active?: string;
  /** Enter on an item. */
  onActivate?: (id: string) => void;
  /** A wordmark: before the tabs at the top, above the items on the left. Not focusable. */
  start?: Element;
  /** Focusables after the items (a settings button): at the end of the bar, or apart under the items. */
  end?: Element;
  /** The menu's list, for a screen that needs to know whether the focus is in the menu. */
  navRef?: (node: HostNode) => void;
  /** Space between the page's rows. Default `spacing.md`. */
  gap?: number;
  /**
   * The page's scroll bar, for the pointer: `scrollBar()` from `@tv-ui/component/scroll-bar`.
   * Default: the app's default bar (`ScrollBarProvider`'s `bar`), else none.
   */
  scrollBar?: ScrollBarFeature;
  /**
   * The room the page keeps between the focused row and the screen's top and bottom as the remote
   * moves the focus: a number for both, or `{ start, end }` (`start` above the row, clear of a header
   * over the page; `end` below it, a peek of the next row). Needs the adapter's `scrollMargin`
   * extension (`@tv-ui/adapter-<name>/scroll-margin`); without it the page scrolls as before. Default
   * none.
   */
  scrollMargin?: number | ScrollMargin;
  /**
   * The page's first row, handed the bar to draw over itself (`HeroBanner`'s `header`): a billboard
   * whose picture reaches the top of the screen, under the menu. Up from the row's content goes to the
   * bar, Down comes back, and the bar scrolls away with the row. Without it the bar is the page's own
   * first row. On the left the bar is beside the page: it is handed `undefined`.
   */
  first?: (bar: Element | undefined) => Element;
  /**
   * The menu on the left as a rail that opens over the page instead of pushing it aside: `navRail()` from
   * `@tv-ui/block/nav-layout/rail`. Collapsed it shows the items' icons; Left from the page, or its toggle
   * at the bottom, opens it over the page under a scrim. NavLayout knows only this type, so a layout
   * without it carries none of its code. Read with `position` `left` only.
   */
  rail?: NavRailFeature;
  /** The page's rows: Up and Down move between them, and the page scrolls with the focus. */
  children?: Element;
}

/**
 * What NavLayout hands a {@link NavRailFeature}: the menu's props, and the page, which the rail draws
 * beside its collapsed width.
 */
export interface NavRailSlot {
  items: readonly NavItem[];
  active?: string;
  onActivate?: (id: string) => void;
  /** NavLayout's `start`: the logo, drawn above the items. */
  header?: Element;
  /** NavLayout's `end`: focusables after the items. */
  end?: Element;
  /** Gets the items' List (NavLayout's `navRef`). */
  navRef: (node: HostNode) => void;
  /** The stage's size. */
  width: number;
  height: number;
  /** Draws the page (its list and its bar), `navPageWidth("left", width)` wide, clipped. Call it once. */
  page: () => Element;
  /** The page's List once it has mounted: focusing it gives the focus back to where it was in the page. */
  pageList: () => HostNode | undefined;
}

/** A menu on the left drawn by a feature (`navRail()`): see {@link NavLayoutProps.rail}. */
export type NavRailFeature = (slot: NavRailSlot) => Element;

/** The width a page has beside a menu at `position`, on a stage `width` wide. */
export const navPageWidth = (position: NavPosition | undefined, width: number): number => (position === "left" ? width - SIDE_NAV_WIDTH : width);

/**
 * A screen's frame with its menu at the top or on the left. At the top, the bar is the page's first
 * row: Down goes to the content, Up comes back, and the bar scrolls away with the page. On the left,
 * a `SideNav` sits beside the page (`navPageWidth` wide): Left from the content's first column opens
 * the menu, Right goes back; the page scrolls under its own column. The page ends with the screen's
 * side inset (`sideInset`: `spacing.xl`, less on a phone held upright) below its last row.
 */
export function NavLayout(props: NavLayoutProps) {
  const theme = useTheme();
  const viewport = useViewport();
  // Its own scroll bar, else the app's default (ScrollBarProvider's `bar`), else none.
  const bar = useScrollBar(() => props.scrollBar);
  const [page, setPage] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const width = () => navPageWidth(props.position, viewport().width);
  const height = () => viewport().height;
  const navRef = (n: HostNode) => props.navRef?.(n);
  // Beside a menu on the left the page clips, so a scrolled row never draws over the open menu.
  const pageList = (top: Element, clip?: boolean) => (
    <Box width={width()} height={height()} clip={clip}>
      <List ref={setPage} orientation="vertical" width={width()} gap={props.gap ?? theme.spacing.md} padding={[0, 0, sideInset(theme, viewport().width), 0]} scroll="edge" scrollMargin={props.scrollMargin}>
        {props.first ? props.first(top) : top}
        {props.children}
      </List>
      {bar()?.({ target: page, orientation: "vertical", x: 0, y: 0, width: width(), height: height() })}
    </Box>
  );
  const rail = () =>
    props.rail!({
      get items() {
        return props.items;
      },
      get active() {
        return props.active;
      },
      onActivate: (id) => props.onActivate?.(id),
      get header() {
        return props.start;
      },
      get end() {
        return props.end;
      },
      navRef,
      get width() {
        return viewport().width;
      },
      get height() {
        return height();
      },
      page: () => pageList(undefined, true),
      pageList: page,
    });
  return (
    <Show
      when={props.position === "left"}
      fallback={pageList(
        <TopNav ref={navRef} items={props.items} active={props.active} onActivate={props.onActivate} start={props.start} end={props.end} />,
      )}
    >
      {/* A rail opens over the page; without one the menu widens while it has focus and pushes the page aside (the row never scrolls). */}
      <Show
        when={props.rail}
        fallback={
          <List orientation="horizontal" width={viewport().width} height={height()} scroll="none">
            <SideNav ref={navRef} items={props.items} active={props.active} onActivate={props.onActivate} header={props.start} end={props.end} height={height()} />
            {pageList(undefined, true)}
          </List>
        }
      >
        {rail()}
      </Show>
    </Show>
  );
}
