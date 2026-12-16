// Live versions of the examples on docs/component/collapsible.
import { Accordion, Box, Collapsible, Text, useTheme } from "@tv-ui/component";

export const usage = () => {
  const theme = useTheme();
  return (
    <Box direction="column" gap={16}>
      <Collapsible title="Transform" width={480} defaultOpen autofocus>
        <Text fontSize={theme.typography.sm.fontSize} color={theme.colors.mutedForeground}>
          X: 0, Y: 0, Width: 1920, Height: 1080
        </Text>
      </Collapsible>
      <Collapsible title="Effects" width={480} variant="bordered">
        <Text fontSize={theme.typography.sm.fontSize} color={theme.colors.mutedForeground}>
          Blur and color grading controls.
        </Text>
      </Collapsible>
    </Box>
  );
};

export const accordion = () => {
  const theme = useTheme();
  return (
    <Accordion
      width={480}
      defaultValue={["transform"]}
      autofocus
      items={[
        {
          value: "transform",
          label: "Transform",
          content: (
            <Text fontSize={theme.typography.sm.fontSize} color={theme.colors.mutedForeground}>
              Position, size and rotation
            </Text>
          ),
        },
        {
          value: "appearance",
          label: "Appearance",
          content: (
            <Text fontSize={theme.typography.sm.fontSize} color={theme.colors.mutedForeground}>
              Fill, stroke and opacity
            </Text>
          ),
        },
        {
          value: "audio",
          label: "Audio",
          content: (
            <Text fontSize={theme.typography.sm.fontSize} color={theme.colors.mutedForeground}>
              Volume and fade curves
            </Text>
          ),
        },
      ]}
    />
  );
};
