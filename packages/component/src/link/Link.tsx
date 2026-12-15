import { focusRing, noRing } from "@tv-ui/core";
import { omit, type Element } from "solid-js";
import { Box, Link as BaseLink, Text, useMeasureText, type LinkProps as BaseLinkProps, type OmitProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export { LinkProvider, useOpenLink, type LinkHandlers, type LinkMenuContext, type LinkMenuFeature, type LinkMenuParts, type LinkOpen, type LinkProviderProps, type LinkTarget } from "@tv-ui/base";

/** The type size: `sm`, `md` (the default) or `lg`. */
export type LinkSize = "sm" | "md" | "lg";

export interface LinkProps extends OmitProps<BaseLinkProps, "children"> {
  /** The link's text. Also announced (followed by ", link") and copied by "Copy link text", unless `label` or `text` is set. */
  children: string;
  size?: LinkSize;
  /** Draws the line under the text. Default `true`. */
  underline?: boolean;
}

/**
 * A link with the theme's look: its text in `colors.foreground` over a line, at the type size. It
 * shows focus with the theme's outer ring (never a scale), and hover with the shared hover ring.
 */
export function Link(props: LinkProps): Element {
  const theme = useTheme();
  const measure = useMeasureText();
  const type = () => theme.typography[props.size ?? "md"];
  const padX = () => theme.spacing.xs;
  const line = 2;
  const textWidth = () => Math.ceil(measure(props.children, { fontFamily: theme.typography.fontFamily, fontSize: type().fontSize }));
  const rest = omit(props, "children", "size", "underline", "label", "text");
  return (
    <BaseLink
      width={textWidth() + 2 * padX()}
      height={type().lineHeight + line * 2}
      style={{
        radius: theme.radius.sm,
        // Base values for every key a state sets: leaving a state restores them from here.
        scale: 1,
        alpha: 1,
        border: noRing(theme),
        $focus: { scale: theme.focus.scale, border: focusRing(theme) },
        $disabled: { alpha: 0.4 },
      }}
      label={props.label ?? props.children}
      text={props.text ?? props.children}
      {...rest}
    >
      <Text x={padX()} fontFamily={theme.typography.fontFamily} fontSize={type().fontSize} lineHeight={type().lineHeight} color={theme.colors.foreground}>
        {props.children}
      </Text>
      {props.underline !== false ? <Box x={padX()} y={type().lineHeight} width={textWidth()} height={line} color={theme.colors.foreground} /> : undefined}
    </BaseLink>
  );
}
