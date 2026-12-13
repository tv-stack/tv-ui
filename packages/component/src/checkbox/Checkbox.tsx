import { omit } from "solid-js";
import { stateLabel, focusRing, noRing } from "@tv-ui/core";
import { Box, Button, Text, createToggle, type ButtonProps, type OmitProps, type ToggleStateProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export interface CheckboxProps extends ToggleStateProps, OmitProps<ButtonProps, "children" | "onPress" | "label"> {
  /** Visible text beside the box, also announced with the state. */
  label: string;
}

/** A styled checkbox: an outlined box that fills, with an inner mark, when checked. */
export function Checkbox(props: CheckboxProps) {
  const theme = useTheme();
  const [checked, toggle] = createToggle(props);
  const rest = omit(props, "pressed", "defaultPressed", "onPressedChange", "label", "states");
  const text = theme.typography.md;
  const box = text.lineHeight;
  const mark = box / 2;
  return (
    <Button
      style={{
        direction: "row",
        align: "center",
        gap: theme.spacing.sm,
        padding: [theme.spacing.xs, theme.spacing.sm],
        // Base values for every key a state sets: leaving a state restores them from here.
        color: "#00000000",
        border: noRing(theme),
        alpha: 1,
        radius: theme.radius.md,
        $focus: { color: theme.colors.surface, border: focusRing(theme) },
        $disabled: { alpha: 0.4 },
      }}
      {...rest}
      states={{ ...props.states, $pressed: checked() }}
      label={stateLabel(props.label, checked(), "checked")}
      onPress={toggle}
    >
      <Box
        width={box}
        height={box}
        radius={theme.radius.sm}
        color={checked() ? theme.colors.primary : "#00000000"}
        border={{ width: 3, color: checked() ? theme.colors.primary : theme.colors.border }}
      >
        <Box
          x={(box - mark) / 2}
          y={(box - mark) / 2}
          width={mark}
          height={mark}
          radius={theme.radius.sm / 2}
          color={theme.colors.primaryForeground}
          alpha={checked() ? 1 : 0}
        />
      </Box>
      <Text fontFamily={theme.typography.fontFamily} fontSize={text.fontSize} lineHeight={text.lineHeight} color={theme.colors.foreground}>
        {props.label}
      </Text>
    </Button>
  );
}
