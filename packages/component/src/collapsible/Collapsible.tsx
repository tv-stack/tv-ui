import { omit, type Element } from "solid-js";
import { focusFill, focusFills, focusRing, noRing } from "@tv-ui/core";
import {
  Box,
  Collapsible as BaseCollapsible,
  Text,
  type BoxStyleSheet,
  type CollapsibleProps as BaseCollapsibleProps,
  type OmitProps,
} from "@tv-ui/base";
import { useTheme } from "../theme";

export type { CollapsibleTriggerState, CollapsibleWords } from "@tv-ui/base";

export interface CollapsibleProps extends OmitProps<BaseCollapsibleProps, "trigger" | "triggerStyle" | "triggerTransition" | "triggerHeight" | "contentProps" | "motion"> {
  /** Header title text, also used as the accessible label unless `label` is set. */
  title: string;
  /** Optional element rendered at the right end of the header (e.g. a reset button or badge). */
  trailing?: Element;
  /** Header density from the theme's type scale. Default `"md"`. */
  size?: "sm" | "md" | "lg";
  /** Visual style of the section frame. Default `"default"`. */
  variant?: "default" | "ghost" | "bordered";
  /** Focus look for the header trigger: `"fill"` (default) or `"ring"`. */
  focusStyle?: "fill" | "ring";
  /** Animates content reveal using `theme.motion`. Default `true`. */
  animated?: boolean;
}

/**
 * A styled collapsible inspector section: a button-like header with a disclosure mark (`+` / `–`),
 * optional trailing slot, and themed body container. Follows `focus.buttons` (focus fill by
 * default, no focus scaling).
 */
export function Collapsible(props: CollapsibleProps): Element {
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

  const triggerStyle = (): BoxStyleSheet => {
    const baseColor = variant() === "ghost" ? "#00000000" : c.surface;
    return {
      color: baseColor,
      radius: theme.radius.sm,
      padding: [padY(), padX()],
      scale: 1,
      border: variant() === "bordered" ? { width: 1, color: c.border } : noRing(theme),
      $focus: fills()
        ? { color: fill().fill, scale: theme.focus.scale }
        : { color: c.muted, border: focusRing(theme), scale: theme.focus.scale },
      $hover: { color: c.muted },
      $disabled: { alpha: 0.4 },
    };
  };

  const rest = omit(props, "title", "trailing", "size", "variant", "focusStyle", "animated", "label");

  return (
    <BaseCollapsible
      {...rest}
      label={props.label ?? props.title}
      triggerHeight={headerHeight()}
      triggerStyle={triggerStyle()}
      triggerTransition={{ color: theme.motion, scale: theme.motion }}
      motion={props.animated === false ? undefined : theme.motion}
      contentProps={{
        padding: [theme.spacing.sm, padX()],
        color: variant() === "ghost" ? "#00000000" : c.background,
      }}
      trigger={(state) => {
        const ink = () => (state.focused && fills() ? fill().ink : c.foreground);
        const markInk = () => (state.focused && fills() ? fill().ink : c.mutedForeground);
        return (
          <Box direction="row" align="center" justify="space-between" width={props.width ? Math.max(0, props.width - 2 * padX()) : undefined} grow={1}>
            <Box direction="row" align="center" gap={theme.spacing.xs}>
              <Text fontFamily={theme.typography.fontFamily} fontSize={type().fontSize} lineHeight={type().lineHeight} color={markInk()}>
                {state.open ? "–" : "+"}
              </Text>
              <Text fontFamily={theme.typography.fontFamily} fontSize={type().fontSize} lineHeight={type().lineHeight} color={ink()}>
                {props.title}
              </Text>
            </Box>
            {props.trailing}
          </Box>
        );
      }}
    />
  );
}
