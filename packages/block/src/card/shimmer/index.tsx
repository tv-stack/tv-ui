// Opt-in: a shimmer over a card's artwork while its image loads. Its own module, so an app whose
// cards keep the still skeleton color (the default) pays nothing for it.
import { withAlpha, type Color } from "@tv-ui/core";
import { Skeleton } from "@tv-ui/base";
import { useTheme } from "@tv-ui/component";
import type { ArtworkLoading } from "../Artwork";

export interface ArtworkShimmerOptions {
  /** `shimmer`: a lighter band sweeps across the artwork. `pulse`: it breathes. Default `shimmer`. Under reduced motion a shimmer pulses. */
  animation?: "shimmer" | "pulse";
  /** One sweep (or one breath), in milliseconds. Default 1600 for a shimmer, 2000 for a pulse. */
  period?: number;
  /** Color of the band. Default the theme's `colors.foreground` at 8%, as the styled Skeleton draws it. */
  highlight?: Color;
}

/**
 * An {@link ArtworkLoading} for `Card`, `ContentRail`, `CardGrid` and `Artwork`: while an image
 * loads, the artwork's placeholder shimmers like a Skeleton, in the same color; it stops the moment
 * the image shows, and a failed image keeps the still placeholder. It runs a frame loop per loading
 * card, so it is opt-in: the default is a still fill, which costs nothing per frame.
 *
 * ```tsx
 * <ContentRail items={movies} artworkLoading={artworkShimmer()} />
 * ```
 */
export function artworkShimmer(options: ArtworkShimmerOptions = {}): ArtworkLoading {
  return (props) => {
    const theme = useTheme();
    return (
      <Skeleton
        animation={options.animation ?? "shimmer"}
        period={options.period}
        width={props.width}
        height={props.height}
        // The placeholder under it already draws the color: the shimmer adds only its band (and a pulse its breath).
        color={props.color}
        radius={props.radius}
        highlight={options.highlight ?? withAlpha(theme.colors.foreground, 0.08)}
      />
    );
  };
}
