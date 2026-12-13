import { focusRing, noRing } from "@tv-ui/core";
import { omit } from "solid-js";
import { Rating as BaseRating, type Color, type OmitProps, type RatingProps as BaseRatingProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export { RatingPip, RatingStar, type RatingItemProps, type RatingStateProps } from "@tv-ui/base";

export type RatingSize = "sm" | "md" | "lg";

export interface RatingProps extends OmitProps<BaseRatingProps, "size" | "spacing" | "emptyColor" | "inset" | "style"> {
  /** Item size from the theme's type scale (its line height). Default `"md"`. */
  size?: RatingSize | number;
  /** A full item's color. Default `colors.primary`. */
  color?: Color;
}

/**
 * A styled rating: items from the theme's type scale, filled in `colors.primary` (or `color`) on
 * `colors.muted`. With focus the row shows the focus ring and a `colors.surface` fill.
 */
export function Rating(props: RatingProps) {
  const theme = useTheme();
  const c = theme.colors;
  const size = () => (typeof props.size === "number" ? props.size : theme.typography[props.size ?? "md"].lineHeight);
  const rest = omit(props, "size", "color");
  return (
    <BaseRating
      style={{
        color: "#00000000",
        border: noRing(theme),
        alpha: 1,
        $focus: { color: c.surface, border: focusRing(theme) },
        $disabled: { alpha: 0.4 },
      }}
      radius={theme.radius.md}
      {...rest}
      size={size()}
      spacing={Math.round(size() / 4)}
      inset={theme.spacing.xs}
      color={props.color ?? c.primary}
      emptyColor={c.muted}
    />
  );
}
