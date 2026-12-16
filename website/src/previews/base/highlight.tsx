// Live versions of the examples on docs/base/highlight.
import { withAlpha } from "@tv-ui/core";
import { Box, Highlight, Text } from "@tv-ui/base";
import { usePalette } from "./look";

export const usage = () => {
  const p = usePalette();
  return (
    <Box direction="column" gap={28}>
      <Box direction="row" align="center" gap={28}>
        <Highlight type="highlight" color={withAlpha(p.accent, 0.35)} textColor={p.text} radius={6} fontSize={30} lineHeight={40}>
          Highlight
        </Highlight>
        <Highlight type="circle" color="#f59e0bff" textColor={p.text} fontSize={30} lineHeight={40}>
          Circle
        </Highlight>
        <Highlight type="box" color={p.accent} textColor={p.text} radius={6} fontSize={30} lineHeight={40}>
          Box
        </Highlight>
        <Highlight type="bracket" color="#16a34aff" textColor={p.text} fontSize={30} lineHeight={40}>
          Bracket
        </Highlight>
      </Box>
      <Box direction="row" align="center" gap={28}>
        <Highlight type="crossed-off" color="#dc2626ff" textColor={p.text} fontSize={30} lineHeight={40}>
          Crossed-off
        </Highlight>
        <Highlight type="strike-through" color="#dc2626ff" textColor={p.text} fontSize={30} lineHeight={40}>
          Strike-through
        </Highlight>
        <Highlight type="underline" color={p.accent} textColor={p.text} fontSize={30} lineHeight={40}>
          Underline
        </Highlight>
      </Box>
    </Box>
  );
};

export const options = () => {
  const p = usePalette();
  return (
    <Box direction="row" align="center" gap={28}>
      <Highlight type="bracket" brackets="left" color={p.accent} textColor={p.text} strokeWidth={4} padding={[6, 14]} animated={false}>
        Left bracket
      </Highlight>
      <Highlight type="underline" color="#f59e0bff" textColor={p.text} strokeWidth={5} animated={false}>
        Thick underline
      </Highlight>
      <Highlight type="box" color={p.accent} radius={8} padding={[6, 12]} animated={false}>
        <Box direction="row" align="center" gap={8}>
          <Box width={12} height={12} radius={6} color="#16a34aff" />
          <Text fontSize={30} lineHeight={40} color={p.text}>
            Custom child
          </Text>
        </Box>
      </Highlight>
    </Box>
  );
};
