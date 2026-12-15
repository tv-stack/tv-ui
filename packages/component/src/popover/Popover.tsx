import { omit, type Element } from "solid-js";
import { borderWidth } from "@tv-ui/core";
import { type OmitProps, Popover as BasePopover, type PopoverProps as BasePopoverProps } from "@tv-ui/base";
import { useTheme } from "../theme";
import { CloseButton, createSections } from "../overlay";
import { Box, FocusScope, Text } from "@tv-ui/base";

export interface PopoverProps extends OmitProps<BasePopoverProps, "children"> {
  /** A heading at the top. */
  title?: string;
  /** A × button beside the title. Default `false`. */
  closeButton?: boolean;
  children?: Element;
  /** Fades in and out with the theme's motion: `false` for none. Default `true`. */
  animated?: boolean;
}

/**
 * A styled popover: a surface panel beside its trigger with an optional title and close button.
 * Quick settings, filters, details, a menu of your own. It takes the focus, keeps the arrows inside,
 * and closes on Back, Escape or a press elsewhere, giving the focus back to its trigger.
 */
export function Popover(props: PopoverProps) {
  const theme = useTheme();
  const rest = omit(props, "title", "closeButton", "children", "animated");
  const pad = theme.spacing.md;
  const width = () => props.width ?? 480;
  const type = theme.typography;
  const sections = createSections(2);
  return (
    <BasePopover
      motion={props.animated === false ? undefined : { duration: theme.motion.duration, easing: theme.motion.easing }}
      color={theme.colors.surface}
      radius={theme.radius.lg}
      border={{ width: borderWidth(theme), color: theme.colors.border }}
      padding={pad}
      gap={theme.spacing.sm}
      announce={props.title}
      autofocus={() => sections.focusFirst([1, 0])}
      {...rest}
      width={width()}
      onKeyDown={(e) => props.onKeyDown?.(e) === true || sections.onKeyDown(e)}
    >
      {(props.title || props.closeButton) && (
        <FocusScope direction="row" align="center" width={width() - 2 * pad} {...sections.part(0)}>
          <Box grow={1} height={type.md.lineHeight}>
            {props.title && (
              <Text fontFamily={type.fontFamily} fontSize={type.md.fontSize} lineHeight={type.md.lineHeight} color={theme.colors.surfaceForeground}>
                {props.title}
              </Text>
            )}
          </Box>
          {props.closeButton && <CloseButton />}
        </FocusScope>
      )}
      <FocusScope direction="column" gap={theme.spacing.sm} width={width() - 2 * pad} {...sections.part(1)}>
        {props.children}
      </FocusScope>
    </BasePopover>
  );
}
