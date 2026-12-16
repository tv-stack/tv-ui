import { createSignal, omit } from "solid-js";
import { stateLabel, focusFill, focusFills, focusRing, hoverTint, noRing } from "@tv-ui/core";
import { Box, Button, HOVER_TINT, Text, createToggle, useFocusVisible, type ButtonProps, type OmitProps, type ToggleStateProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export interface SwitchProps extends ToggleStateProps, OmitProps<ButtonProps, "children" | "onPress" | "label"> {
  /** Visible text beside the track, also announced with the state. */
  label: string;
  /**
   * How the row shows focus: `"fill"` takes the theme's focus fill (`colors.focus`, its label
   * `colors.focusForeground`), `"ring"` a `surface` fill and the focus ring outside it. Default: the
   * theme's `focus.buttons`.
   */
  focusStyle?: "fill" | "ring";
}

/** A styled on/off switch: label, then a track whose knob slides right when on. Focus fills the row (or rings it). */
export function Switch(props: SwitchProps) {
  const theme = useTheme();
  const c = theme.colors;
  const [on, toggle] = createToggle(props);
  const rest = omit(props, "pressed", "defaultPressed", "onPressedChange", "label", "states", "focusStyle", "onFocusChange", "onHover");
  const fills = () => focusFills(theme, props.focusStyle);
  const shown = useFocusVisible();
  const [focused, setFocused] = createSignal(false);
  const [hovered, setHovered] = createSignal(false);
  const text = theme.typography.md;
  const inset = 4;
  const trackHeight = text.lineHeight;
  const trackWidth = trackHeight * 2;
  const knob = trackHeight - 2 * inset;
  const motion = { duration: theme.motion.duration, easing: theme.motion.easing };
  const trackColor = () => {
    const base = on() ? c.primary : c.muted;
    return hovered() && !props.disabled ? hoverTint(base, c.foreground, c.background, HOVER_TINT) : base;
  };
  return (
    <Button
      style={{
        direction: "row",
        align: "center",
        gap: theme.spacing.md,
        padding: [theme.spacing.xs, theme.spacing.sm],
        // Base values for every key a state sets: leaving a state restores them from here.
        color: "#00000000",
        border: noRing(theme),
        alpha: 1,
        radius: theme.radius.md,
        // Hover tints only the switch track, leaving the label row transparent.
        $hover: {},
        $focus: fills() ? { color: focusFill(theme).fill } : { color: c.surface, border: focusRing(theme) },
        $disabled: { alpha: 0.4 },
      }}
      {...rest}
      states={{ ...props.states, $pressed: on() }}
      label={stateLabel(props.label, on())}
      onPress={toggle}
      onFocusChange={(has) => {
        setFocused(has);
        props.onFocusChange?.(has);
      }}
      onHover={(event) => {
        setHovered(!!event);
        props.onHover?.(event);
      }}
    >
      <Text fontFamily={theme.typography.fontFamily} fontSize={text.fontSize} lineHeight={text.lineHeight} color={fills() && focused() && shown() ? focusFill(theme).ink : c.foreground}>
        {props.label}
      </Text>
      <Box
        width={trackWidth}
        height={trackHeight}
        radius={theme.radius.full}
        color={trackColor()}
        transition={{ color: motion }}
      >
        <Box
          x={on() ? trackWidth - knob - inset : inset}
          y={inset}
          width={knob}
          height={knob}
          radius={theme.radius.full}
          color={on() ? c.primaryForeground : c.mutedForeground}
          transition={{ x: motion }}
        />
      </Box>
    </Button>
  );
}
