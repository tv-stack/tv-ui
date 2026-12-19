import { Show, createMemo, omit, untrack, type Component } from "solid-js";
import { Box, Focusable, Text, useTheme, type Color, type FocusableProps, type OmitProps, type ThemeTokens, imageRing, noImageRing, pictureHover } from "@tv-ui/component";
import { motionOf, textOf } from "../shared/style";
import { CardArtwork, type ArtworkLoading } from "./Artwork";

/** What a card shows. Blocks that list cards take items of this shape (or a type extending it). */
export interface CardItem {
  id: string | number;
  title: string;
  /** Poster or thumbnail URL. */
  image?: string;
  /** A second line: a year, a genre, "S1 · E3", a time left. */
  subtitle?: string;
  /** How much has been watched, from 0 to 1: draws a progress bar on the artwork. */
  progress?: number;
}

export type CardVariant = "poster" | "landscape";

export interface CardProps extends OmitProps<FocusableProps, "children" | "width" | "height"> {
  item: CardItem;
  /** `poster` is 2:3 and shows its text on the artwork; `landscape` is 16:9 with the title and subtitle below. Default `poster`. */
  variant?: CardVariant;
  /** Artwork width. Default 240 (poster) or 400 (landscape). */
  width?: number;
  /** Shows the title and subtitle under the artwork. Default `true` for landscape, `false` for poster. */
  showText?: boolean;
  /**
   * Draws the focus ring around the artwork while focused. `false` leaves it to a focus mask that
   * draws it for the whole row (a rail with `focusMask`). Read once. Default `true`.
   */
  ring?: boolean;
  /**
   * The artwork's fill while its image loads, when it fails and when there is none. Default the
   * skeleton color (`skeletonColor`), never white.
   */
  artworkColor?: Color;
  /** Drawn over the artwork while its image loads: `artworkShimmer()` from `@tv-ui/block/card/shimmer`. Default none (a still fill). */
  artworkLoading?: ArtworkLoading;
  /**
   * Moves the title sideways while the card is focused or hovered, when it is too long for the card:
   * `titleMarquee()` from `@tv-ui/block/card/marquee`. Read once. Default none: the title is cut with
   * an ellipsis.
   */
  titleMarquee?: TitleMarquee;
}

/**
 * A card title that moves while the card is focused or hovered, built by `titleMarquee()` from
 * `@tv-ui/block/card/marquee`. Called once per card with the card's props: returns the handlers the
 * card puts on its focusable (they call the card's own `onFocusChange` and `onHover`) and the title line.
 */
export type TitleMarquee = (card: Pick<FocusableProps, "onFocusChange" | "onHover">) => {
  focusable: Pick<FocusableProps, "onFocusChange" | "onHover">;
  Title: Component<{ children: string; width: number }>;
};

/** Default artwork width of each variant, in stage pixels. */
export const CARD_WIDTH: Record<CardVariant, number> = { poster: 240, landscape: 400 };

/** The artwork size of a card: 2:3 for posters, 16:9 for landscape. */
export function cardSize(variant: CardVariant = "poster", width = CARD_WIDTH[variant]): { width: number; height: number } {
  return { width, height: Math.round(variant === "poster" ? width * 1.5 : (width * 9) / 16) };
}

/** What the announcer reads for a card: title, subtitle and how much was watched. */
export function cardLabel(item: CardItem): string {
  const parts = [item.title];
  if (item.subtitle) parts.push(item.subtitle);
  if (item.progress !== undefined && item.progress > 0) parts.push(`${Math.round(Math.min(1, item.progress) * 100)}% watched`);
  return parts.join(", ");
}

/** The full height a card takes (artwork plus its text lines), for laying out rails and grids. */
export function cardHeight(theme: ReturnType<typeof useTheme>, variant: CardVariant = "poster", width?: number, showText = variant === "landscape"): number {
  const art = cardSize(variant, width).height;
  if (!showText) return art;
  // The artwork, the title and the subtitle, with the card's gap between each.
  return art + 2 * theme.spacing.xs + textOf(theme, "sm").lineHeight! * 2;
}

/** The corner radius of a card's artwork (`radius.md`): what its ring, and a focus mask over a row of cards, follow. */
export const cardRadius = (theme: ThemeTokens): number => theme.radius.md;

/**
 * A focusable poster or thumbnail: artwork with a focus ring (it grows only with a theme `focus.scale` above 1), an optional progress
 * bar, and the title and subtitle under it. Enter calls `onPress`.
 */
export function Card(props: CardProps) {
  const theme = useTheme();
  const rest = omit(props, "item", "variant", "width", "showText", "label", "ring", "artworkColor", "artworkLoading", "titleMarquee", "alpha");
  const marquee = untrack(() => props.titleMarquee)?.(props);
  const variant = () => props.variant ?? "poster";
  const size = () => cardSize(variant(), props.width);
  const showText = () => props.showText ?? variant() === "landscape";
  const progress = () => Math.max(0, Math.min(1, props.item.progress ?? 0));
  const barHeight = () => Math.max(4, theme.spacing.xs / 2);
  // The card draws nothing itself (no fill, no border, so the renderer makes no quad for it): its
  // states go to the artwork (its placeholder, then its image), which draws the ring and the hover look.
  const tile = {
    scale: 1,
    alpha: 1,
    $focus: { scale: theme.focus.scale },
    $hover: {},
    $disabled: { alpha: 0.4 },
  };
  // Made again only when a theme that changes (`liveTheme`) switches: a static theme reads plain objects.
  const ring = untrack(() => props.ring) !== false;
  const frame = createMemo(() => ({
    border: noImageRing(theme),
    alpha: 1,
    $focus: { border: ring ? imageRing(theme) : noImageRing(theme) },
    // The picture's hover look (`pictureHover`): it fades a step, or with an outline hover theme a thinner
    // ring in the hover color hugs it as the focus ring does. Base values above give it back.
    $hover: pictureHover(theme),
  }));
  return (
    // Disabled, a list's arrows skip the whole card (@solidtv/solid reads the list's own child; other adapters look inside).
    // `textGroup`: the title and subtitle show together, never the subtitle alone while the title waits to be drawn (@js-stack/renderer).
    <Box direction="column" gap={theme.spacing.xs} width={size().width} alpha={props.alpha} {...({ textGroup: true, get skipFocus() { return !!props.disabled; } } as object)}>
      <Focusable
        style={tile}
        {...({ forwardStates: true } as object)}
        transition={{ scale: motionOf(theme) }}
        width={size().width}
        height={size().height}
        label={props.label ?? cardLabel(props.item)}
        {...rest}
        {...marquee?.focusable}
      >
        <CardArtwork
          src={props.item.image}
          title={showText() ? undefined : props.item.title}
          width={size().width}
          height={size().height}
          radius={cardRadius(theme)}
          color={props.artworkColor}
          loading={props.artworkLoading}
          frame={frame()}
        />
        <Show when={progress() > 0}>
          <Box x={0} y={size().height - barHeight()} width={size().width} height={barHeight()} color={theme.colors.secondary}>
            <Box width={Math.round(size().width * progress())} height={barHeight()} color={theme.colors.ring} />
          </Box>
        </Show>
      </Focusable>
      <Show when={showText()}>
        {marquee ? (
          <marquee.Title width={size().width}>{props.item.title}</marquee.Title>
        ) : (
          <Text {...textOf(theme, "sm")} width={size().width} maxLines={1}>
            {props.item.title}
          </Text>
        )}
        <Text {...textOf(theme, "sm", theme.colors.mutedForeground)} width={size().width} maxLines={1}>
          {props.item.subtitle ?? ""}
        </Text>
      </Show>
    </Box>
  );
}
