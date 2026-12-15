import { omit, type Element } from "solid-js";
import { focusFill, focusFills, focusRing, noRing } from "@tv-ui/core";
import {
  Accordion as BaseAccordion,
  Box,
  Text,
  type AccordionItem,
  type AccordionProps as BaseAccordionProps,
  type BoxStyleSheet,
  type OmitProps,
} from "@tv-ui/base";
import { useTheme } from "../theme";

export type { AccordionItem } from "@tv-ui/base";

export interface AccordionProps
  extends OmitProps<BaseAccordionProps, "renderTrigger" | "triggerStyle" | "triggerTransition" | "triggerHeight" | "contentProps" | "motion"> {
  /** Header density from the theme's type scale. Default `"md"`. */
  size?: "sm" | "md" | "lg";
  /** Visual style of section headers. Default `"default"`. */
  variant?: "default" | "ghost" | "bordered";
  /** Focus look for headers: `"fill"` (default) or `"ring"`. */
  focusStyle?: "fill" | "ring";
  /** Animates content reveal using `theme.motion`. Default `true`. */
  animated?: boolean;
}

/**
 * A styled accordion of collapsible inspector sections with themed headers, focus fill, and
 * optional motion. Supports single-open and multi-open (`multiple`) modes.
 */
export function Accordion(props: AccordionProps): Element {
  const theme = useTheme();
  const c = theme.colors;
  const size = () => props.size ?? "md";
  const type = () => theme.typography[size()];
  const padX = () => theme.spacing.sm;
  const padY = () => theme.spacing.xs;
  const headerHeight = () => type().lineHeight + 2 * padY();
  const variant = () => props.variant ?? "default";
  const fills = () => focusFills(theme, props.focusStyle);
  const fill = () => focusFill(theme);

  const triggerStyle = (): BoxStyleSheet => ({
    color: variant() === "ghost" ? "#00000000" : c.surface,
    radius: theme.radius.sm,
    padding: [padY(), padX()],
    scale: 1,
    border: variant() === "bordered" ? { width: 1, color: c.border } : noRing(theme),
    $focus: fills()
      ? { color: fill().fill, scale: theme.focus.scale }
      : { color: c.muted, border: focusRing(theme), scale: theme.focus.scale },
    $hover: { color: c.muted },
    $disabled: { alpha: 0.4 },
  });

  const rest = omit(props, "size", "variant", "focusStyle", "animated", "gap");

  return (
    <BaseAccordion
      gap={props.gap ?? theme.spacing.xs}
      {...rest}
      triggerHeight={headerHeight()}
      triggerStyle={triggerStyle()}
      triggerTransition={{ color: theme.motion, scale: theme.motion }}
      motion={props.animated === false ? undefined : theme.motion}
      contentProps={{
        padding: [theme.spacing.sm, padX()],
        color: variant() === "ghost" ? "#00000000" : c.background,
      }}
      renderTrigger={(item: AccordionItem, state) => {
        const ink = () => (state.focused && fills() ? fill().ink : c.foreground);
        const markInk = () => (state.focused && fills() ? fill().ink : c.mutedForeground);
        return (
          <Box direction="row" align="center" justify="space-between" width={props.width ? Math.max(0, props.width - 2 * padX()) : undefined} grow={1}>
            <Box direction="row" align="center" gap={theme.spacing.xs}>
              <Text fontFamily={theme.typography.fontFamily} fontSize={type().fontSize} lineHeight={type().lineHeight} color={markInk()}>
                {state.open ? "–" : "+"}
              </Text>
              <Text fontFamily={theme.typography.fontFamily} fontSize={type().fontSize} lineHeight={type().lineHeight} color={ink()}>
                {item.label}
              </Text>
            </Box>
            {item.trailing}
          </Box>
        );
      }}
    />
  );
}
