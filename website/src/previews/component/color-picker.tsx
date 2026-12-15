// Live versions of the examples on docs/component/color-picker.
import { createSignal } from "solid-js";
import { Box, ColorPicker, Text, useTheme, type Color } from "@tv-ui/component";

export const usage = () => {
  const theme = useTheme();
  const [color, setColor] = createSignal<Color>("#3b82f6ff");
  return (
    <Box direction="row" gap={32} align="start">
      <ColorPicker
        value={color()}
        onValueChange={setColor}
        swatches={["#ef4444ff", "#f59e0bff", "#22c55eff", "#3b82f6ff", "#a855f7ff"]}
        autofocus
      />
      <Box direction="column" gap={12}>
        <Box width={96} height={96} radius={theme.radius.md} color={color()} border={{ width: 1, color: theme.colors.border }} />
        <Text fontSize={theme.typography.sm.fontSize} color={theme.colors.mutedForeground}>
          {color().toUpperCase()}
        </Text>
      </Box>
    </Box>
  );
};

export const compact = () => {
  const [color, setColor] = createSignal<Color>("#22c55eff");
  return <ColorPicker size="sm" alpha={false} value={color()} onValueChange={setColor} autofocus />;
};
