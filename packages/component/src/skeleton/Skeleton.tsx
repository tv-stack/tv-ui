import { For, omit, type Element } from "solid-js";
import { focusRing, noRing, skeletonColor, withAlpha } from "@tv-ui/core";
import { Box, Skeleton as BaseSkeleton, type OmitProps, type SkeletonProps as BaseSkeletonProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type SkeletonShape = "rect" | "circle" | "text";
export type SkeletonSize = "sm" | "md" | "lg";

export interface SkeletonProps extends OmitProps<BaseSkeletonProps, "color" | "highlight" | "style"> {
  /** `rect`: a block with the theme's corners. `circle`: an avatar (`width` is its diameter). `text`: one line of type. Default `rect`. */
  shape?: SkeletonShape;
  /** The type size a `text` line stands for. Default `"md"`. */
  size?: SkeletonSize;
  /** `subtle`: half as strong, for placeholders on a surface. Default `"default"`. */
  variant?: "default" | "subtle";
}

/**
 * A styled loading placeholder in `colors.secondary` ({@link skeletonColor}): a block, a circle or a line of text that pulses
 * (or shimmers) until the content arrives. A `focusable` one shows the focus ring.
 */
export function Skeleton(props: SkeletonProps): Element {
  const theme = useTheme();
  const rest = omit(props, "shape", "size", "variant", "height");
  const shape = () => props.shape ?? "rect";
  const type = () => theme.typography[props.size ?? "md"];
  const height = () => props.height ?? (shape() === "circle" ? props.width : shape() === "text" ? type().fontSize : undefined);
  const radius = () => (shape() === "circle" ? theme.radius.full : shape() === "text" ? theme.radius.sm : theme.radius.md);
  const color = () => (props.variant === "subtle" ? withAlpha(skeletonColor(theme), 0.5) : skeletonColor(theme));
  return (
    <BaseSkeleton
      style={{
        color: color(),
        radius: radius(),
        scale: 1,
        border: noRing(theme),
        $focus: { scale: theme.focus.scale, border: focusRing(theme) },
      }}
      transition={{ scale: { duration: theme.motion.duration, easing: theme.motion.easing } }}
      highlight={withAlpha(theme.colors.foreground, 0.08)}
      {...rest}
      height={height()}
    />
  );
}

export interface SkeletonTextProps extends OmitProps<SkeletonProps, "shape" | "height" | "children" | "focusable"> {
  /** How many lines. Default 3. */
  lines?: number;
  /** Width of the last line, as a share of `width`. Default 0.6. */
  lastLine?: number;
  /** Width of every line. Default 640. */
  width?: number;
}

/** A paragraph of placeholder lines, spaced like the type size they stand for, the last one shorter. */
export function SkeletonText(props: SkeletonTextProps): Element {
  const theme = useTheme();
  const rest = omit(props, "lines", "lastLine", "width", "x", "y", "alpha", "hidden");
  const type = () => theme.typography[props.size ?? "md"];
  const count = () => Math.max(1, Math.floor(props.lines ?? 3));
  const width = () => props.width ?? 640;
  return (
    <Box x={props.x} y={props.y} alpha={props.alpha} hidden={props.hidden} direction="column" gap={type().lineHeight - type().fontSize}>
      <For each={Array.from({ length: count() }, (_, i) => i)} keyed={false}>
        {(_, i) => <Skeleton {...rest} shape="text" width={i === count() - 1 && count() > 1 ? Math.round(width() * (props.lastLine ?? 0.6)) : width()} />}
      </For>
    </Box>
  );
}
