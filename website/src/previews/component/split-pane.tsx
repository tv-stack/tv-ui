// Live versions of the examples on docs/component/split-pane.
import { createSignal } from "solid-js";
import { Box, SplitPane, Text, useTheme } from "@tv-ui/component";

export const usage = () => {
  const theme = useTheme();
  const [size, setSize] = createSignal(280);
  return (
    <Box direction="column" gap={16}>
      <SplitPane
        width={760}
        height={260}
        size={size()}
        onSizeChange={setSize}
        minSize={140}
        maxSize={560}
        autofocus
        first={
          <Box width={760} height={260} padding={20} color={theme.colors.surface}>
            <Text fontSize={theme.typography.md.fontSize} color={theme.colors.foreground}>{`Layers (${size()}px)`}</Text>
          </Box>
        }
        second={
          <Box width={760} height={260} padding={20} color={theme.colors.muted}>
            <Text fontSize={theme.typography.md.fontSize} color={theme.colors.foreground}>
              Stage
            </Text>
          </Box>
        }
      />
    </Box>
  );
};

export const vertical = () => {
  const theme = useTheme();
  return (
    <SplitPane
      orientation="vertical"
      width={720}
      height={320}
      defaultSize={170}
      minSize={90}
      minSecondSize={90}
      autofocus
      first={
        <Box width={720} height={320} padding={20} color={theme.colors.surface}>
          <Text fontSize={theme.typography.md.fontSize} color={theme.colors.foreground}>
            Preview
          </Text>
        </Box>
      }
      second={
        <Box width={720} height={320} padding={20} color={theme.colors.muted}>
          <Text fontSize={theme.typography.md.fontSize} color={theme.colors.foreground}>
            Timeline
          </Text>
        </Box>
      }
    />
  );
};
