import type { Element } from "solid-js";
import type { Orientation } from "@tv-ui/core";
import { HostList, HostVirtualList, type FocusPlace, type HostNode, type ListProps, type VirtualListProps } from "../host";

export type { ListProps, VirtualListProps, ListScroll, FocusPlace } from "../host";

/**
 * A focus-managed list: its children sit in one line along `orientation`, and the arrow keys
 * along it move focus between them, skipping disabled ones. Lists nest: a vertical list of
 * horizontal lists is a grid of rails.
 */
export function List(props: ListProps) {
  return <HostList {...props} />;
}

/** A List that renders only the items near the selection, for long or endless lists. */
export function VirtualList<T>(props: VirtualListProps<T>) {
  return <HostVirtualList {...props} />;
}

/**
 * Where a container that scrolls a List (a rail, a grid, a settings list) lets a scroll bar draw:
 * the list, and the list's viewport in the container. See {@link ScrollBarFeature}.
 */
export interface ScrollBarSlot {
  /** The List the bar follows, once it has mounted. */
  target: () => HostNode | undefined;
  orientation: Orientation;
  /**
   * The viewport's top-left corner in the container, and its size, in stage pixels. A size the
   * container does not know is `undefined`: along the list, the bar then takes the viewport's length.
   */
  x: number;
  y: number;
  width?: number;
  height?: number;
}

/**
 * A scroll bar a container draws for its List: `scrollBar()` from `@tv-ui/component/scroll-bar`
 * (or `@tv-ui/base/scroll-bar` for a look of your own), passed as a block's `scrollBar` prop. The
 * container knows only this type, so an app that passes none carries no scroll bar code.
 */
export type ScrollBarFeature = (slot: ScrollBarSlot) => Element;

/**
 * What a block that draws a List (a rail, a grid) hands a focus mask: its List, to draw with the props the mask
 * gives it, and the look of its items. See {@link FocusMaskFeature}.
 */
export interface FocusMaskSlot {
  /**
   * Draws the block's List with `fixedFocus` (`true` unless the block was given its own) and the
   * `onFocusPlace` the mask follows. Call it once.
   */
  list: (props: { fixedFocus: boolean | number; onFocusPlace: (place: FocusPlace | null) => void }) => Element;
  /**
   * Where the List sits in the box it shares with the mask (the List is drawn there by the block):
   * the mask is offset by it. Default 0.
   */
  x?: number;
  y?: number;
  /**
   * The box that holds the List and the mask, when the block needs one of its own: a clipping box a
   * grid scrolls its rows in (a List stops its scroll at its clipping parent's edge, so that box must be
   * its parent). Default a plain box at 0, 0. With `clip`, the clip cuts the List only: the mask is drawn
   * above it, in a box the ring's width larger on every side, so the ring of an item at the clip's
   * edge shows whole and never reaches further out.
   */
  frame?: { x?: number; y?: number; width?: number; height?: number; clip?: boolean };
  /** The items' corner radius, which the mask follows. */
  radius?: number;
  /** The size of the item's focus look, when it is not the whole focused node (a card's artwork, with its title under it). */
  width?: number;
  height?: number;
}

/**
 * A focus mask a block draws over its List, which then keeps the focus at a fixed place: `focusMask()`
 * from `@tv-ui/component/list/focus-mask`, passed as a block's `focusMask` prop. It draws the List
 * (through the slot) and the mask over it. The block knows only this type, so an app that passes none
 * carries no focus mask code.
 */
export type FocusMaskFeature = (slot: FocusMaskSlot) => Element;
