import { Show, untrack, type Element } from "solid-js";
import { Box, List, Text, useTheme, useViewport, type ScrollBarFeature } from "@tv-ui/component";
import type { CardItem, CardVariant, TitleMarquee } from "../card";
import { CardGrid } from "../grid";
import { OnScreenKeyboard } from "../keyboard";
import { textOf } from "../shared/style";
import { SEARCH_HEIGHT, SEARCH_KEY, SEARCH_RESULTS, searchCardWidth, searchFieldHeight, searchKeyboardWidth } from "../shared/layout";

/**
 * Another keyboard for `SearchPanel`, as `searchKeyboard(layouts)` from
 * `@tv-ui/block/search/keyboard` makes one. Called once as the panel mounts, with the panel's
 * props and the size of a key: it returns the keyboard, which edits `query` through `onQueryChange`
 * and calls `onBack`, and its width, which the query field takes too.
 */
export type SearchKeyboard = (panel: Pick<SearchPanelProps, "query" | "onQueryChange" | "onBack" | "autofocus">, keySize: number) => { width: number; view: Element };

export interface SearchPanelProps<T extends CardItem = CardItem> {
  /** The text typed so far (controlled). */
  query: string;
  onQueryChange: (query: string) => void;
  results: readonly T[];
  onSelect?: (item: T, index: number) => void;
  /** Shown in the field while the query is empty. Default "Search titles". */
  placeholder?: string;
  /** Heading over the results. Default "Results" with a query, "Popular" without one. */
  resultsTitle?: string;
  /** Shown instead of the results when there are none. Default: a "No results" line. */
  empty?: Element;
  /**
   * Another keyboard: `searchKeyboard(layouts)` from `@tv-ui/block/search/keyboard`, which types
   * with the Keyboard's layouts (Vietnamese among them). Its own module, so an app that keeps the
   * default pays nothing for it. Read once. Default: a to z and 0 to 9, six to a row, with Space,
   * Delete and Clear.
   */
  keyboard?: SearchKeyboard;
  /** Back or Escape on a key of the keyboard. */
  onBack?: () => void;
  variant?: CardVariant;
  /** Result cards per row. Default 4. */
  columns?: number;
  /** Artwork width of the result cards. Default 200 (poster) or 320 (landscape). */
  cardWidth?: number;
  /** Titles under the result cards. Default `true`: results are often unfamiliar, so they are named. */
  showText?: boolean;
  /** Moves a result's title too long for its card sideways while the card is focused or hovered: `titleMarquee()` from `@tv-ui/block/card/marquee`. Default none (cut with an ellipsis). */
  titleMarquee?: TitleMarquee;
  /** Default: The stage's width less the theme's `spacing.xl` on each side: 1792 on a 1920 TV stage. */
  width?: number;
  /** Default 952. */
  height?: number;
  /** The keyboard takes focus when the panel mounts. Default `true`. */
  autofocus?: boolean;
  /**
   * A scroll bar along the results' right edge, for the pointer and the finger: `scrollBar()` from
   * `@tv-ui/component/scroll-bar`. The results then scroll by the wheel, the bar, a drag and a
   * swipe. Default: the app's default bar (`ScrollBarProvider`'s `bar`), else none.
   */
  scrollBar?: ScrollBarFeature;
}

/**
 * A search screen: the query in a field above an on-screen keyboard, the results in a grid beside
 * it. Right from the keyboard's last column goes to the results, Left from their first column back.
 */
export function SearchPanel<T extends CardItem = CardItem>(props: SearchPanelProps<T>) {
  const theme = useTheme();
  const viewport = useViewport();
  const width = () => props.width ?? viewport().width - 2 * theme.spacing.xl;
  const height = () => props.height ?? SEARCH_HEIGHT;
  const custom = untrack(() => props.keyboard)?.(props, SEARCH_KEY);
  const keyboardWidth = custom?.width ?? searchKeyboardWidth(theme);
  const fieldHeight = searchFieldHeight(theme);
  const hasQuery = () => props.query.length > 0;
  return (
    <List orientation="horizontal" gap={theme.spacing.xl} width={width()} height={height()} align="start" scroll="none">
      <Box direction="column" gap={theme.spacing.md} width={keyboardWidth}>
        <Box
          width={keyboardWidth}
          height={fieldHeight}
          padding={[theme.spacing.sm, theme.spacing.md]}
          radius={theme.radius.md}
          color={theme.colors.surface}
          border={{ width: theme.borderWidth ?? 2, color: theme.colors.border }}
          direction="row"
          align="center"
        >
          <Text {...textOf(theme, "lg", hasQuery() ? theme.colors.foreground : theme.colors.mutedForeground)} width={keyboardWidth - 2 * theme.spacing.md} maxLines={1}>
            {hasQuery() ? `${props.query}|` : (props.placeholder ?? "Search titles")}
          </Text>
        </Box>
        {custom ? (
          custom.view
        ) : (
          <OnScreenKeyboard
            keySize={SEARCH_KEY}
            autofocus={props.autofocus ?? true}
            onInput={(c) => props.onQueryChange(props.query + c)}
            onDelete={() => props.onQueryChange(props.query.slice(0, -1))}
            onClear={() => props.onQueryChange("")}
            onBack={props.onBack}
          />
        )}
      </Box>
      <CardGrid
        title={props.resultsTitle ?? (hasQuery() ? `Results for "${props.query}"` : "Popular")}
        items={props.results}
        variant={props.variant}
        columns={props.columns ?? SEARCH_RESULTS}
        cardWidth={props.cardWidth ?? searchCardWidth(props.variant)}
        showText={props.showText ?? true}
        titleMarquee={props.titleMarquee}
        width={width() - keyboardWidth - theme.spacing.xl}
        height={height()}
        onSelect={props.onSelect}
        scrollBar={props.scrollBar}
        fallback={
          <Show when={props.empty} fallback={<Text {...textOf(theme, "md", theme.colors.mutedForeground)}>{`No results for "${props.query}"`}</Text>}>
            {props.empty}
          </Show>
        }
      />
    </List>
  );
}
