import { Show, untrack, type Element } from "solid-js";
import { keyboardWidth as layoutsWidth } from "@tv-ui/core";
import { Box, Keyboard, List, Text, useTheme, useViewport, type KeyboardLayout, type ScrollBarFeature } from "@tv-ui/component";
import type { CardItem, CardVariant } from "../card";
import { CardGrid } from "../grid";
import { OnScreenKeyboard } from "../keyboard";
import { typingKeys } from "../keyboard/OnScreenKeyboard";
import { lineOf, textOf } from "../shared/style";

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
   * The layouts of the keyboard, as the Keyboard's `layouts`: the first one shows, and its layout
   * keys (`?123`, `ABC`) switch between them. Pass `vietnameseLayout` from
   * `@tv-ui/component/keyboard/layouts` (with `symbolsLayout` and `symbolsMoreLayout` for its
   * `?123` key) to type Vietnamese: a word, then a tone key (`viêt` + nặng → `việt`). The keyboard
   * then grows to the layout's width and the results take the rest. Read once. Default: a to z and
   * 0 to 9, six to a row, with Space, Delete and Clear.
   */
  layouts?: readonly KeyboardLayout[];
  /** Back or Escape on a key of the keyboard. */
  onBack?: () => void;
  variant?: CardVariant;
  /** Result cards per row. Default 4. */
  columns?: number;
  /** Artwork width of the result cards. Default 200 (poster) or 320 (landscape). */
  cardWidth?: number;
  /** Titles under the result cards. Default `true`: results are often unfamiliar, so they are named. */
  showText?: boolean;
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
  const height = () => props.height ?? 952;
  const keySize = 72;
  const layouts = untrack(() => props.layouts);
  const metrics = { keyWidth: keySize, keyHeight: keySize, gap: theme.spacing.xs };
  const keyboardWidth = layouts?.length ? layoutsWidth(layouts, metrics) : 6 * keySize + 5 * theme.spacing.xs;
  const edit = {
    onInput: (c: string) => props.onQueryChange(props.query + c),
    onDelete: () => props.onQueryChange(props.query.slice(0, -1)),
    onBack: () => props.onBack?.(),
  };
  const fieldHeight = lineOf(theme, "lg") + 2 * theme.spacing.sm;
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
          border={{ width: 2, color: theme.colors.border }}
          direction="row"
          align="center"
        >
          <Text {...textOf(theme, "lg", hasQuery() ? theme.colors.foreground : theme.colors.mutedForeground)} width={keyboardWidth - 2 * theme.spacing.md} maxLines={1}>
            {hasQuery() ? `${props.query}|` : (props.placeholder ?? "Search titles")}
          </Text>
        </Box>
        <Show
          when={layouts?.length}
          fallback={
            <OnScreenKeyboard
              keySize={keySize}
              autofocus={props.autofocus ?? true}
              onInput={edit.onInput}
              onDelete={edit.onDelete}
              onClear={() => props.onQueryChange("")}
              onBack={props.onBack}
            />
          }
        >
          <Keyboard
            layouts={layouts}
            panel={false}
            look={metrics}
            value={props.query}
            onValueChange={props.onQueryChange}
            onKeyDown={typingKeys(edit)}
            autofocus={props.autofocus ?? true}
          />
        </Show>
      </Box>
      <CardGrid
        title={props.resultsTitle ?? (hasQuery() ? `Results for "${props.query}"` : "Popular")}
        items={props.results}
        variant={props.variant}
        columns={props.columns ?? 4}
        cardWidth={props.cardWidth ?? (props.variant === "landscape" ? 320 : 200)}
        showText={props.showText ?? true}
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
