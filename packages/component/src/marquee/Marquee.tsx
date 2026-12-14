import { omit, type Element } from "solid-js";
import { Marquee as BaseMarquee, type Color, type OmitProps, type MarqueeProps as BaseMarqueeProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type MarqueeSize = "sm" | "md" | "lg";

export interface MarqueeProps extends OmitProps<BaseMarqueeProps, "fontFamily" | "fontSize" | "lineHeight" | "color"> {
  /** Type size from the theme. Default `"md"`. */
  size?: MarqueeSize;
  /** Text color. Default `colors.foreground`. */
  color?: Color;
}

/**
 * Styled one-line text in the theme's type that scrolls sideways while `active` when it is too wide
 * for its `width`: a focused or hovered title cut with an ellipsis can be read in full. Text that fits
 * never moves. See the base `Marquee` for the timing.
 */
export function Marquee(props: MarqueeProps): Element {
  const theme = useTheme();
  const rest = omit(props, "size", "color");
  const type = () => theme.typography[props.size ?? "md"];
  return <BaseMarquee {...rest} fontFamily={theme.typography.fontFamily} fontSize={type().fontSize} lineHeight={type().lineHeight} color={props.color ?? theme.colors.foreground} />;
}
