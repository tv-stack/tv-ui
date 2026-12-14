import { For, Repeat, Show, createSignal, omit, onCleanup, untrack, type Element } from "solid-js";
import { Box, Focusable, List, Text, ringReach, useActiveNode, useFocus, useTheme, type Color, type FocusMaskFeature, type FocusMaskSlot, type HostNode, type ListProps, type OmitProps, type ScrollBarFeature, useScrollBar } from "@tv-ui/component";
import { Card, cardHeight, cardSize, type ArtworkLoading, type TitleMarquee, type CardItem, type CardVariant } from "../card";
import { useRowWindow } from "../shared/row-window";
import { lineOf, textOf } from "../shared/style";

export interface CardGridProps<T extends CardItem = CardItem> extends OmitProps<ListProps, "children" | "orientation" | "selected" | "onSelectedChange"> {
  /** Heading above the grid. */
  title?: string;
  items: readonly T[];
  /**
   * Cards per row. Default: with a `width`, as many as fit at `cardWidth` with the theme's
   * `spacing.md` between them; without one, 6 for posters and 4 for landscape.
   */
  columns?: number;
  variant?: CardVariant;
  /**
   * Artwork width of each card. With a `width`, the least: the cards grow, keeping their shape, so
   * the columns fill the width exactly, and the space left of the first column equals the space
   * right of the last one at any stage size. Default: the variant's (240 or 400).
   */
  cardWidth?: number;
  /** Shows titles under the cards. Default: the variant's (landscape only). */
  showText?: boolean;
  /**
   * The cards' artwork fill while an image loads, when it fails and when there is none. Default the
   * skeleton color (`skeletonColor`).
   */
  artworkColor?: Color;
  /** Drawn over each card's artwork while its image loads: `artworkShimmer()` from `@tv-ui/block/card/shimmer`. Default none. */
  artworkLoading?: ArtworkLoading;
  /** Moves a card title too long for its card sideways while the card is focused or hovered: `titleMarquee()` from `@tv-ui/block/card/marquee`. Default none (cut with an ellipsis). */
  titleMarquee?: TitleMarquee;
  /** Space between rows. Default `spacing.lg`. */
  rowGap?: number;
  onSelect?: (item: T, index: number) => void;
  onFocusItem?: (item: T, index: number) => void;
  /** Draws each item instead of the default {@link Card}. */
  renderItem?: (item: T, index: number) => Element;
  /** Shown instead of the grid when `items` is empty. */
  fallback?: Element;
  /**
   * A scroll bar along the grid's right edge, for the pointer: `scrollBar()` from
   * `@tv-ui/component/scroll-bar`. Give the grid a `width` and a `height`: the rows scroll inside
   * them. Default: the app's default bar (`ScrollBarProvider`'s `bar`) when the grid has a `height`, else none.
   */
  scrollBar?: ScrollBarFeature;
  /**
   * Draws the focus once for the whole grid instead of on each card: `focusMask()` from
   * `@tv-ui/component/list/focus-mask`. The rows keep the focus at their `fixedFocus` place (the first
   * row, unless `fixedFocus` says another): Left and Right slide the ring between the columns, and Up
   * and Down scroll the rows under it while it holds still, sliding only near the grid's first and last
   * rows, where it cannot scroll further, or as the focus enters the grid. A grid without a `height`
   * does not scroll by itself: the ring slides from row to row while the page scrolls it. The ring
   * hugs each card's artwork with its corners; the cards then draw no ring of their own. Needs the
   * adapter's `fixedFocus` extension. Not with `flat`. Read once.
   */
  focusMask?: FocusMaskFeature;
  /**
   * Draws the title and the rows straight into the parent vertical `List` (a screen's page list)
   * instead of a list of its own, so the whole page scrolls row by row: one scroller, one scroll
   * bar, the header scrolling away with the grid. Each row after the first gets `rowGap` above it,
   * on top of the page list's own gap; `x` places every row, and `autofocus` focuses the first card. `height`, `scrollBar` and the list props
   * are not used.
   * Read once. Default `false`.
   */
  flat?: boolean;
}

/**
 * Cards in rows of `columns`. The arrows move in two dimensions: Up and Down keep the column (or
 * the last card of a shorter row), and the grid scrolls to keep the focused row in view. A long grid
 * makes only the rows near the view and the focus; the others keep their height, so the scroller and
 * its bar measure the whole grid, and focus given to a far card makes its row and brings it into view.
 */
export function CardGrid<T extends CardItem = CardItem>(props: CardGridProps<T>) {
  const theme = useTheme();
  // Its own scroll bar, else the app's default (ScrollBarProvider's `bar`) when it has a height and so
  // scrolls by itself; without one, the page around it scrolls it.
  const fallbackBar = useScrollBar();
  const bar = () => props.scrollBar ?? (props.height !== undefined ? fallbackBar() : undefined);
  const rest = omit(props, "title", "items", "columns", "variant", "cardWidth", "showText", "artworkColor", "artworkLoading", "titleMarquee", "rowGap", "onSelect", "onFocusItem", "renderItem", "fallback", "height", "x", "y", "scrollBar", "ref", "flat", "focusMask");
  // With a focus mask (not flat), it draws the rows' list (with `fixedFocus` unless the grid has its own) and the cards draw no ring.
  const mask = untrack(() => (props.flat ? undefined : props.focusMask));
  const gap = () => theme.spacing.md;
  const least = () => props.cardWidth ?? cardSize(props.variant).width;
  const columns = () =>
    props.columns ?? (props.width !== undefined ? Math.max(1, Math.floor((props.width + gap()) / (least() + gap()))) : props.variant === "landscape" ? 4 : 6);
  // With a width, the cards fill it: no leftover after the last column.
  const cardWidth = () => (props.width === undefined ? props.cardWidth : Math.max(least(), (props.width - (columns() - 1) * gap()) / columns()));
  // The column the focus is in, so moving to another row lands in the same column.
  const [column, setColumn] = createSignal(0);
  const rowHeight = () => cardHeight(theme, props.variant, cardWidth(), props.showText);
  // The rows, for a scroll bar to follow.
  const [list, setList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const ref = (node: HostNode) => {
    setList(node);
    if (typeof props.ref === "function") (props.ref as (node: HostNode) => void)(node);
  };
  const top = () => (props.title ? lineOf(theme, "md") + theme.spacing.sm : 0);
  const title = () => (
    <Show when={props.title}>
      <Text {...textOf(theme, "md")}>{props.title}</Text>
    </Show>
  );
  const rowGap = () => props.rowGap ?? theme.spacing.lg;
  // Rows and cards are kept by place, not by item: new items (a next page appended, a list
  // refreshed) fill the rows and cards already made, so the focused card keeps its node and the focus.
  const rowCount = () => Math.ceil(props.items.length / columns());
  const rowItems = (r: number) => props.items.slice(r * columns(), (r + 1) * columns());
  // Each row's list, and where the focus is, to give the focus back when its card goes while focused
  // (fewer items, or `renderItem` drawing a new item in its place): the row's list at that place (or
  // the last row), which lands on the card in the focus's column, so the next arrow works.
  const rowLists: HostNode[] = [];
  const focusNode = useFocus();
  const activeNode = useActiveNode();
  let focusedRow = -1;
  let gone = false;
  onCleanup(() => (gone = true));
  const restore = () =>
    queueMicrotask(() => {
      const count = untrack(rowCount);
      if (gone || count === 0) return;
      const r = Math.min(focusedRow, count - 1);
      const list = rowLists[r];
      if (list) focusNode(list);
      // A row not made: make it, and it takes the focus.
      else rowWindow.enter(r);
    });
  // Flat, the first row's box holds the title above its cards, and each later one `rowGap` above them.
  const slotHeight = (r: number) => (untrack(() => props.flat) ? (r === 0 ? top() : rowGap()) : 0) + rowHeight();
  // The rows near the view, the focused row and the rows next to it are made; the others are empty
  // boxes of their height, so the grid is as long as all its rows.
  const rowWindow = useRowWindow({ count: rowCount, sizeOf: slotHeight, buffer: () => rowHeight() + rowGap() });
  // `autofocus` focuses the first row when the grid is made, not when the row is made again later.
  let autofocused = false;
  const rowOf = (r: number, autofocus?: boolean) => {
    const take = (autofocus && !autofocused) || rowWindow.takesFocus(r);
    if (autofocus) autofocused = true;
    const row = () => rowItems(r);
    let rowList: HostNode | undefined;
    const rowRef = (node: HostNode) => (rowLists[r] = rowList = node);
    onCleanup(() => rowLists[r] === rowList && delete rowLists[r]);
    const onSelectedChange = (c: number) => {
      setColumn(c);
      focusedRow = r;
      rowWindow.focus(r);
    };
    return (
      <List ref={rowRef} orientation="horizontal" autofocus={take} height={rowHeight()} gap={gap()} selected={Math.min(column(), row().length - 1)} onSelectedChange={onSelectedChange}>
        <For each={row()} keyed={false}>
          {(item, c) => {
            const index = () => r * columns() + c;
            if (props.renderItem)
              // A new item in this place is drawn anew: `renderItem` reads its item once.
              return (
                <Show when={item()} keyed>
                  {(it) => {
                    // A card of its own tells nothing of its focus: it held it when the adapter had a
                    // focused node as it went and none once it is gone (an adapter drops it in a
                    // microtask after the node's cleanup: read it after that).
                    onCleanup(
                      () =>
                        activeNode() &&
                        queueMicrotask(() =>
                          queueMicrotask(() => {
                            if (activeNode()) return;
                            focusedRow = r;
                            restore();
                          }),
                        ),
                    );
                    return untrack(() => props.renderItem!(it, index()));
                  }}
                </Show>
              );
            let focused = false;
            onCleanup(() => focused && restore());
            return (
              <Card
                item={item()}
                variant={props.variant}
                width={cardWidth()}
                ring={!mask}
                showText={props.showText}
                artworkColor={props.artworkColor}
                artworkLoading={props.artworkLoading}
                titleMarquee={props.titleMarquee}
                onPress={() => props.onSelect?.(item(), index())}
                onFocusChange={(on) => {
                  focused = on;
                  if (!on) return;
                  setColumn(c);
                  focusedRow = r;
                  rowWindow.focus(r);
                  props.onFocusItem?.(item(), index());
                }}
              />
            );
          }}
        </For>
      </List>
    );
  };
  // A row that is not made: a stand-in in the row's place that takes focus given to the row (focus
  // given back to a far row lands on it), makes the row, and hands the focus to it. Draws nothing.
  const standIn = (r: number) => <Focusable width={0} height={0} alpha={0} onFocusChange={(focused) => focused && rowWindow.enter(r)} />;
  // Row `r` in its box: made when near the view or the focus, else its stand-in.
  const rowIn = (r: number, autofocus?: boolean) =>
    rowWindow.windowed ? (
      <Show when={rowWindow.near(r)} fallback={standIn(r)}>
        {rowOf(r, autofocus)}
      </Show>
    ) : (
      rowOf(r, autofocus)
    );
  // A clipping grid keeps room outside its width and height for the focus ring (and a focus scale),
  // so a focused card at an edge is never cut. Inside a box of the grid's own place and size (which a
  // flex parent can lay out), the clip box reaches `room` past it on every side and holds the title
  // and the list `room` in; the list keeps `room` free after its last row, so the end it scrolls to
  // leaves the ring room too. The clip box stays the list's parent: the renderer stops a list's
  // scroll at its clipping parent's edge.
  const room = Math.max(theme.focus.ringWidth, ringReach(theme)) + theme.spacing.xs;
  const rowsOf = (at?: { x: number; y: number; end: number }, fixed?: Parameters<FocusMaskSlot["list"]>[0]) => (
    <List scroll="auto" gap={rowGap()} x={at?.x} y={at?.y} padding={at ? [0, 0, at.end, 0] : undefined} {...fixed} {...rest} ref={ref} orientation="vertical">
      <Repeat count={rowCount()}>
        {(r) => {
          if (!rowWindow.windowed) return rowOf(r);
          const place = rowWindow.place(r);
          return (
            <Box ref={place} height={rowHeight()}>
              {rowIn(r)}
            </Box>
          );
        }}
      </Repeat>
    </List>
  );
  // The mask rings the focused card (its width, the theme's `radius.md` corners: the artwork's) over its
  // artwork's height, without the title under it; a `renderItem` grid's mask takes the focused node's size.
  // In a clip box, the List's parent is a clipping frame as large as it: a List stops its scroll at its
  // clipping parent's edge. Without one, the frame is as large as every row, so the page around the grid
  // measures it whole.
  const maskSlot = (at?: { x: number; y: number; end: number }): FocusMaskSlot => ({
    list: (fixed) => rowsOf(at, fixed),
    x: at?.x,
    y: at?.y,
    frame: {
      get width() {
        return at ? clipWidth() : props.width;
      },
      get height() {
        return at ? clipHeight() : rowCount() * (rowHeight() + rowGap()) - rowGap();
      },
      clip: !!at,
    },
    get height() {
      return props.renderItem ? undefined : cardSize(props.variant, cardWidth() ?? least()).height;
    },
  });
  const rowsList = (at?: { x: number; y: number; end: number }) => (
    <Show
      when={props.items.length > 0}
      fallback={
        at ? (
          <Box x={at.x} y={at.y}>
            {props.fallback}
          </Box>
        ) : (
          props.fallback
        )
      }
    >
      {mask ? mask(maskSlot(at)) : rowsOf(at)}
    </Show>
  );
  const clipWidth = () => (props.width === undefined ? undefined : props.width + 2 * room);
  const clipHeight = () => props.height! - top() + 2 * room;
  const grid = (x: number | undefined, y: number | undefined) => (
    <Show
      when={props.height !== undefined}
      fallback={
        <Box direction="column" gap={theme.spacing.sm} x={x} y={y} width={props.width}>
          {title()}
          {rowsList()}
        </Box>
      }
    >
      <Box x={x} y={y} width={props.width} height={props.height}>
        {/* The title stays above the clip box, so the rows scrolled up go under it, not over it. */}
        {title()}
        <Box x={-room} y={top() - room} width={clipWidth()} height={clipHeight()} clip>
          {rowsList({ x: room, y: room, end: room })}
        </Box>
      </Box>
    </Show>
  );
  // Flat: the rows go into the parent page list, the first one under the title.
  if (untrack(() => props.flat))
    return (
      <Show when={props.items.length > 0} fallback={props.fallback}>
        <Repeat count={rowCount()}>
          {(r) => {
            const first = r === 0;
            const place = rowWindow.place(r);
            return (
              <Box
                ref={place}
                direction="column"
                gap={theme.spacing.sm}
                x={props.x}
                height={rowWindow.windowed ? slotHeight(r) : undefined}
                padding={first ? undefined : [rowGap(), 0, 0, 0]}
              >
                {first ? title() : undefined}
                {rowIn(r, first && props.autofocus)}
              </Box>
            );
          }}
        </Repeat>
      </Show>
    );
  // With a scroll bar, a box holds the grid and the bar, which sits over the grid's right edge.
  return (
    <Show when={bar()} fallback={grid(props.x, props.y)}>
      {(feature) => (
        <Box x={props.x} y={props.y} width={props.width} height={props.height}>
          {grid(0, 0)}
          {feature()({
            target: list,
            orientation: "vertical",
            x: 0,
            get y() {
              return top();
            },
            get width() {
              return props.width;
            },
            get height() {
              return props.height === undefined ? undefined : props.height - top();
            },
          })}
        </Box>
      )}
    </Show>
  );
}
