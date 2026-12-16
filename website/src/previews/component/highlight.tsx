// Live versions of the examples on docs/component/highlight.
import { createSignal } from "solid-js";
import { Box, Button, Highlight, List, Text, useTheme } from "@tv-ui/component";

export const usage = () => (
  <Box direction="column" gap={28}>
    <Box direction="row" align="center" gap={28}>
      <Highlight type="highlight">Highlight</Highlight>
      <Highlight type="circle" tone="warning">
        Circle
      </Highlight>
      <Highlight type="box" tone="info">
        Box
      </Highlight>
      <Highlight type="bracket" tone="success">
        Bracket
      </Highlight>
    </Box>
    <Box direction="row" align="center" gap={28}>
      <Highlight type="crossed-off" tone="danger">
        Crossed-off
      </Highlight>
      <Highlight type="strike-through" tone="danger">
        Strike-through
      </Highlight>
      <Highlight type="underline">Underline</Highlight>
    </Box>
  </Box>
);

export const inline = () => {
  const theme = useTheme();
  const md = theme.typography.md;
  return (
    <Box direction="column" gap={24}>
      <Box direction="row" align="center" gap={10}>
        <Text fontFamily={theme.typography.fontFamily} fontSize={md.fontSize} lineHeight={md.lineHeight} color={theme.colors.foreground}>
          Watch the
        </Text>
        <Highlight type="circle" tone="warning">
          premiere
        </Highlight>
        <Text fontFamily={theme.typography.fontFamily} fontSize={md.fontSize} lineHeight={md.lineHeight} color={theme.colors.foreground}>
          tonight in
        </Text>
        <Highlight type="underline">4K HDR</Highlight>
      </Box>
      <Box direction="row" align="center" gap={12}>
        <Text fontFamily={theme.typography.fontFamily} fontSize={md.fontSize} lineHeight={md.lineHeight} color={theme.colors.mutedForeground}>
          Season Pass:
        </Text>
        <Highlight type="crossed-off" tone="danger">
          $14.99
        </Highlight>
        <Highlight type="highlight" tone="success">
          $9.99
        </Highlight>
      </Box>
    </Box>
  );
};

export const brackets = () => (
  <Box direction="row" align="center" gap={32}>
    <Highlight type="bracket" brackets="both">
      Both sides
    </Highlight>
    <Highlight type="bracket" brackets="left" tone="success">
      Left only
    </Highlight>
    <Highlight type="bracket" brackets="right" tone="warning">
      Right only
    </Highlight>
  </Box>
);

export const sizes = () => (
  <Box direction="row" align="center" gap={28}>
    <Highlight type="underline" size="sm">
      Small
    </Highlight>
    <Highlight type="box" size="md" tone="info">
      Medium
    </Highlight>
    <Highlight type="circle" size="lg" tone="warning">
      Large
    </Highlight>
  </Box>
);

export const interactive = () => {
  const [active, setActive] = createSignal(true);
  return (
    <List orientation="vertical" gap={32} autofocus>
      <Box direction="row" align="center" gap={24}>
        <Highlight type="highlight" active={active()} duration={400} delay={0}>
          New
        </Highlight>
        <Highlight type="circle" tone="warning" active={active()} duration={500} delay={150}>
          Featured
        </Highlight>
        <Highlight type="underline" tone="success" active={active()} duration={400} delay={300}>
          Top Pick
        </Highlight>
      </Box>
      <Button variant="secondary" onPress={() => setActive((v) => !v)}>
        {active() ? "Hide annotations" : "Draw annotations"}
      </Button>
    </List>
  );
};
