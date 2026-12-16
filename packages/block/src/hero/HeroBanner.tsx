import { For, Show, type Element } from "solid-js";
import { withAlpha } from "@tv-ui/core";
import { Box, List, Text, useTheme, useViewport } from "@tv-ui/component";
import { Artwork } from "../card";
import { textOf } from "../shared/style";
import { HERO_HEIGHT, actionsHeight, heroContentWidth } from "../shared/layout";

// Without gradient fills, a scrim is twelve thin bands of the background (7% each), stacked and
// each one wider, so the text side is darkened to about 58% and the shade fades out to the right.
const STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export interface HeroBannerProps {
  title: string;
  /** Backdrop image URL (16:9). */
  image?: string;
  /** A short line above the title: "New season", "Featured". */
  eyebrow?: string;
  /** Facts shown in one line under the title, joined by " · ": year, rating, runtime, genre. */
  meta?: readonly string[];
  description?: string;
  /** The buttons (usually kit `Button`s). They sit in a horizontal `List`: Left and Right move between them. */
  actions?: Element;
  /** Default: The stage's width (`useViewport`): 1920 on a TV. */
  width?: number;
  /** Default 640. */
  height?: number;
  /** Text column width. Default 960, or the banner's width less its insets when that is narrower (a phone's stage). */
  contentWidth?: number;
  /** The actions take focus when the banner mounts. */
  autofocus?: boolean;
}

/**
 * The featured title at the top of a screen: a full-bleed backdrop under a scrim, an eyebrow, a big
 * title, a facts line, a short description and a row of actions.
 */
export function HeroBanner(props: HeroBannerProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const width = () => props.width ?? viewport().width;
  const height = () => props.height ?? HERO_HEIGHT;
  const inset = theme.spacing.xl;
  const contentWidth = () => heroContentWidth(theme, width(), props.contentWidth);
  return (
    <Box width={width()} height={height()}>
      <Artwork src={props.image} width={width()} height={height()} radius={0} color={theme.colors.surface} />
      {/*
        Scrims keep the text readable on any backdrop. The host components have no gradient, so each
        is a stack of bands that fade out in steps: from the left edge behind the text, and from the
        bottom edge into the content below.
      */}
      <For each={STEPS}>
        {(i) => <Box width={contentWidth() + 2 * inset + i * inset} height={height()} color={withAlpha(theme.colors.background, 0.07)} />}
      </For>
      <For each={STEPS}>
        {(i) => <Box y={height() - ((i + 1) * theme.spacing.lg) / 2} width={width()} height={((i + 1) * theme.spacing.lg) / 2} color={withAlpha(theme.colors.background, 0.065)} />}
      </For>
      <Box x={inset} y={inset} width={contentWidth()} height={height() - 2 * inset} direction="column" justify="end" gap={theme.spacing.sm}>
        <Show when={props.eyebrow}>
          <Text {...textOf(theme, "sm", theme.colors.mutedForeground)}>{props.eyebrow!.toUpperCase()}</Text>
        </Show>
        <Text {...textOf(theme, "display")} width={contentWidth()} maxLines={2}>
          {props.title}
        </Text>
        <Show when={props.meta?.length}>
          <Text {...textOf(theme, "sm", theme.colors.mutedForeground)}>{props.meta!.join(" · ")}</Text>
        </Show>
        <Show when={props.description}>
          <Text {...textOf(theme, "md")} width={contentWidth()} maxLines={3}>
            {props.description}
          </Text>
        </Show>
        <Show when={props.actions}>
          <List autofocus={props.autofocus} height={actionsHeight(theme)} align="center">
            {props.actions}
          </List>
        </Show>
      </Box>
    </Box>
  );
}

/** Facts as one line: `metaLine(["2024", "PG", "1h 52m"])` is "2024 · PG · 1h 52m". */
export const metaLine = (meta: readonly (string | number | undefined | false)[]): string => meta.filter((m) => m !== undefined && m !== false && m !== "").join(" · ");
