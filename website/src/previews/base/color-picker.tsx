// Live versions of the examples on docs/base/color-picker.
import { createSignal } from "solid-js";
import { Box, ColorPicker, Text, type Color } from "@tv-ui/base";
import { usePalette } from "./look";

export const usage = () => {
  const p = usePalette();
  const [color, setColor] = createSignal<Color>("#3b82f6ff");
  return (
    <Box direction="row" gap={32} align="start">
      <ColorPicker
        width={340}
        areaHeight={160}
        value={color()}
        onValueChange={setColor}
        swatches={["#ef4444ff", "#f59e0bff", "#22c55eff", "#3b82f6ff", "#a855f7ff"]}
        autofocus
        look={{
          areaStyle: { radius: 8, border: { width: 0, color: p.accent }, $focus: { border: { width: 4, color: p.accent } } },
          barStyle: { radius: 6, border: { width: 0, color: p.accent }, $focus: { border: { width: 4, color: p.accent } } },
          swatchStyle: { radius: 6, border: { width: 0, color: p.accent }, $focus: { border: { width: 4, color: p.accent } } },
          checkerColors: [p.fill, p.line],
          input: {
            height: 44,
            padding: [0, 12],
            fontSize: 22,
            lineHeight: 28,
            textColor: p.text,
            caretColor: p.accent,
            style: { color: p.panel, radius: 8, border: { width: 2, color: p.line }, $focus: { border: { width: 4, color: p.accent } } },
          },
        }}
      />
      <Box direction="column" gap={12}>
        <Box width={96} height={96} radius={12} color={color()} border={{ width: 2, color: p.line }} />
        <Text fontSize={24} color={p.text}>
          {color().toUpperCase()}
        </Text>
      </Box>
    </Box>
  );
};
