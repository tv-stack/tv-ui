// Live versions of the examples on docs/base/split-pane.
import { createSignal } from "solid-js";
import { Box, SplitPane, Text } from "@tv-ui/base";
import { usePalette } from "./look";

export const usage = () => {
  const p = usePalette();
  const [size, setSize] = createSignal(260);
  return (
    <Box direction="column" gap={16}>
      <SplitPane
        width={760}
        height={260}
        size={size()}
        onSizeChange={setSize}
        minSize={140}
        maxSize={560}
        handleSize={10}
        autofocus
        handleStyle={{
          color: p.line,
          $focus: { color: p.accent },
          $pressed: { color: p.accent },
        }}
        first={
          <Box width={760} height={260} padding={20} color={p.panel}>
            <Text fontSize={28} color={p.text}>{`Left pane (${size()}px)`}</Text>
          </Box>
        }
        second={
          <Box width={760} height={260} padding={20} color={p.fill}>
            <Text fontSize={28} color={p.text}>
              Right pane
            </Text>
          </Box>
        }
      />
    </Box>
  );
};

export const vertical = () => {
  const p = usePalette();
  return (
    <SplitPane
      orientation="vertical"
      width={720}
      height={320}
      defaultSize={160}
      minSize={80}
      minSecondSize={80}
      handleSize={10}
      autofocus
      handleStyle={{
        color: p.line,
        $focus: { color: p.accent },
        $pressed: { color: p.accent },
      }}
      first={
        <Box width={720} height={320} padding={20} color={p.panel}>
          <Text fontSize={28} color={p.text}>
            Canvas
          </Text>
        </Box>
      }
      second={
        <Box width={720} height={320} padding={20} color={p.fill}>
          <Text fontSize={28} color={p.text}>
            Timeline
          </Text>
        </Box>
      }
    />
  );
};
