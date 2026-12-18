import { Show, createSignal, type Element } from "solid-js";
import { sideInset, withAlpha, type ScrollMargin } from "@tv-ui/core";
import { Box, List, Text, useScrollBar, useTheme, useViewport, type HostNode, type ScrollBarFeature } from "@tv-ui/component";
import { Artwork } from "../card";
import { textOf } from "../shared/style";
import { DETAIL_LINE, actionsHeight, detailPosterWidth, detailTextWidth } from "../shared/layout";

export interface TitleDetailProps {
  title: string;
  /** Backdrop image URL (16:9), drawn dimmed behind the whole screen. */
  backdrop?: string;
  /** Poster image URL (2:3), drawn beside the text. Leave it out for a text-only layout. */
  poster?: string;
  /** Facts in one line under the title: year, rating, runtime, seasons. */
  meta?: readonly string[];
  /** Genres, moods or tags, in a second, quieter line. */
  tags?: readonly string[];
  description?: string;
  /** Credits: "Starring …", "Created by …". */
  credits?: string;
  /** The main buttons (Play, Resume, My list, Trailer) in a horizontal `List`. */
  actions?: Element;
  /** The actions take focus when the screen mounts. Default `true`. */
  autofocus?: boolean;
  /**
   * More sections below the actions, such as an `EpisodeList` or a `ContentRail` of related titles.
   * Each is one stop for Up and Down.
   */
  children?: Element;
  /** Default: The stage's width (`useViewport`): 1920 on a TV. */
  width?: number;
  /** Default: The stage's height (`useViewport`): 1080 on a TV. */
  height?: number;
  /**
   * A scroll bar along the screen's right edge, for the pointer and the finger: `scrollBar()` from
   * `@tv-ui/component/scroll-bar`. With it, the page (the header and the sections) scrolls by the
   * wheel, the bar, a drag and a swipe when it is taller than the screen, and stops where the keys
   * stop; the backdrop stays. Default: the app's default bar (`ScrollBarProvider`'s `bar`), else none:
   * the page then scrolls only as the focus moves.
   */
  scrollBar?: ScrollBarFeature;
  /**
   * The room the page keeps between the focused row and the screen's top and bottom (inside the screen's inset) as the remote
   * moves the focus: a number for both, or `{ start, end }` (`start` above the row, clear of a header
   * over the page; `end` below it, a peek of the next row). Needs the adapter's `scrollMargin`
   * extension (`@tv-ui/adapter-<name>/scroll-margin`); without it the page scrolls as before. Default
   * none.
   */
  scrollMargin?: number | ScrollMargin;
}

/**
 * A title's page: backdrop, poster, title, facts, tags, synopsis, credits, the main actions, and
 * further sections (episodes, related titles). The header (with the actions) and each section are
 * rows of a vertical `List`: Up and Down move between them, and the page scrolls to keep the focused
 * row in view. With a scroll bar (`scrollBar`, or the app's default), the pointer and the finger
 * scroll it too.
 */
export function TitleDetail(props: TitleDetailProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const width = () => props.width ?? viewport().width;
  const height = () => props.height ?? viewport().height;
  // The screen's side inset: less on a phone held upright (`sideInset`).
  const inset = () => sideInset(theme, viewport().width);
  const posterWidth = () => detailPosterWidth(width());
  const textWidth = () => detailTextWidth(theme, width(), !!props.poster, inset());
  const bar = useScrollBar(() => props.scrollBar);
  // The page, for a scroll bar to follow.
  const [page, setPage] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  return (
    <Box width={width()} height={height()} color={theme.colors.background} clip>
      <Artwork src={props.backdrop} width={width()} height={height()} radius={0} color={theme.colors.background} />
      <Box width={width()} height={height()} color={withAlpha(theme.colors.background, 0.78)} />
      {/* The bottom padding: scrolled to its end in this clipping box, the last row keeps the inset below it. */}
      <List ref={setPage} orientation="vertical" x={inset()} y={inset()} width={width() - 2 * inset()} gap={theme.spacing.xl} padding={[0, 0, inset(), 0]} scroll="auto" scrollMargin={props.scrollMargin} autofocus={props.autofocus ?? true}>
        <Box direction="row" gap={theme.spacing.xl} width={width() - 2 * inset()}>
          <Show when={props.poster}>
            <Artwork src={props.poster} title={props.title} width={posterWidth()} height={posterWidth() * 1.5} />
          </Show>
          <Box direction="column" gap={theme.spacing.sm} width={textWidth()}>
            <Text {...textOf(theme, "display")} width={textWidth()} maxLines={2}>
              {props.title}
            </Text>
            <Show when={props.meta?.length}>
              <Text {...textOf(theme, "md", theme.colors.mutedForeground)}>{props.meta!.join(" · ")}</Text>
            </Show>
            <Show when={props.tags?.length}>
              <Text {...textOf(theme, "sm", theme.colors.mutedForeground)}>{props.tags!.join(", ")}</Text>
            </Show>
            <Show when={props.description}>
              <Text {...textOf(theme, "md")} width={Math.min(textWidth(), DETAIL_LINE)} maxLines={4}>
                {props.description}
              </Text>
            </Show>
            <Show when={props.credits}>
              <Text {...textOf(theme, "sm", theme.colors.mutedForeground)} width={Math.min(textWidth(), DETAIL_LINE)} maxLines={2}>
                {props.credits}
              </Text>
            </Show>
            <Show when={props.actions}>
              <List orientation="horizontal" height={actionsHeight(theme)} align="center">
                {props.actions}
              </List>
            </Show>
          </Box>
        </Box>
        {props.children}
      </List>
      {/* Over the screen's right edge, the whole height: the page scrolls inside this clipping box. */}
      <Show when={bar()}>
        {(feature) =>
          feature()({
            target: page,
            orientation: "vertical",
            x: 0,
            y: 0,
            get width() {
              return width();
            },
            get height() {
              return height();
            },
          })
        }
      </Show>
    </Box>
  );
}
