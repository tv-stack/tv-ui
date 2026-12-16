import { createSignal, omit } from "solid-js";
import { stateLabel, focusRing, hoverTint, noRing, type Color } from "@tv-ui/core";
import { Box, Button, HOVER_TINT, Text, createToggle, type ButtonProps, type OmitProps, type ToggleStateProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export interface CheckboxProps extends ToggleStateProps, OmitProps<ButtonProps, "children" | "onPress" | "label"> {
  /** Visible text beside the box, also announced with the state. */
  label: string;
}

const TRANSPARENT: Color = "#00000000";

/** A styled checkbox: an outlined box that fills, with an inner mark, when checked. */
export function Checkbox(props: CheckboxProps) {
  const theme = useTheme();
  const c = theme.colors;
  const [checked, toggle] = createToggle(props);
  const [hovered, setHovered] = createSignal(false);
  const rest = omit(props, "pressed", "defaultPressed", "onPressedChange", "label", "states", "onHover");
  const text = theme.typography.md;
  const box = text.lineHeight;
  const mark = box / 2;
  const isHovered = () => hovered() && !props.disabled;
  const tint = (color: Color) => hoverTint(color, c.foreground, c.background, HOVER_TINT);
  const boxColor = () => {
    const base = checked() ? c.primary : TRANSPARENT;
    return isHovered() ? tint(base) : base;
  };
  const borderColor = () => (checked() ? (isHovered() ? tint(c.primary) : c.primary) : isHovered() ? c.mutedForeground : c.border);
  return (
    <Button
      style={{
        direction: "row",
        align: "center",
        gap: theme.spacing.sm,
        padding: [theme.spacing.xs, theme.spacing.sm],
        // Base values for every key a state sets: leaving a state restores them from here.
        color: TRANSPARENT,
        border: noRing(theme),
        alpha: 1,
        radius: theme.radius.md,
        // Hover tints only the checkbox square, leaving the label row transparent.
        $hover: {},
        $focus: { color: c.surface, border: focusRing(theme) },
        $disabled: { alpha: 0.4 },
      }}
      {...rest}
      states={{ ...props.states, $pressed: checked() }}
      label={stateLabel(props.label, checked(), "checked")}
      onPress={toggle}
      onHover={(event) => {
        setHovered(!!event);
        props.onHover?.(event);
      }}
    >
      <Box
        width={box}
        height={box}
        radius={theme.radius.sm}
        color={boxColor()}
        border={{ width: 3, color: borderColor() }}
      >
        <Box
          x={(box - mark) / 2}
          y={(box - mark) / 2}
          width={mark}
          height={mark}
          radius={theme.radius.sm / 2}
          color={c.primaryForeground}
          alpha={checked() ? 1 : 0}
        />
      </Box>
      <Text fontFamily={theme.typography.fontFamily} fontSize={text.fontSize} lineHeight={text.lineHeight} color={c.foreground}>
        {props.label}
      </Text>
    </Button>
  );
}
