// Live versions of the examples on docs/base/progress.
import { Box, Button, List, Progress, ProgressCircle, Text, createProgress, type BoxStyle, type ProgressStateProps } from "@tv-ui/base";
import { createTicker } from "../ticker";
import { useLook, usePalette, type Palette } from "./look";

const bars = (p: Palette) => ({
  track: { color: p.fill, radius: 999 } as BoxStyle,
  indicator: { color: p.accent, radius: 999 } as BoxStyle,
});

export const usage = () => {
  const p = usePalette();
  const { track, indicator } = bars(p);
  return (
    <Box direction="column" gap={40}>
      <Progress label="Downloading" value={25} width={800} height={12} track={track} indicator={indicator} />
      <Progress label="Downloading" value={60} width={800} height={12} track={track} indicator={indicator} />
      <Progress label="Downloading" value={100} width={800} height={12} track={track} indicator={indicator} />
    </Box>
  );
};

export const live = () => {
  const p = usePalette();
  const { track, indicator } = bars(p);
  const look = useLook(p);
  const download = createTicker();
  return (
    <List orientation="vertical" gap={40} autofocus>
      <Progress label="Downloading" value={download.value()} announceEvery={0.25} width={800} height={12} track={track} indicator={indicator} />
      <Button label={download.running() ? "Pause" : "Resume"} onPress={download.toggle} width={240} height={64} style={look}>
        <Text fontSize={30} color={p.text}>
          {download.running() ? "Pause" : "Resume"}
        </Text>
      </Button>
    </List>
  );
};

export const buffer = () => {
  const p = usePalette();
  const { track } = bars(p);
  const playback = createTicker(1, 200, 100, 20);
  return (
    <Progress
      label="Playback"
      value={playback.value()}
      buffer={Math.min(100, playback.value() + 30)}
      width={1200}
      height={8}
      track={track}
      indicator={{ color: "#ef4444ff", radius: 999 }}
      bufferIndicator={{ color: p.subtle, radius: 999 }}
    />
  );
};

export const steps = () => {
  const p = usePalette();
  const { track } = bars(p);
  const story = createTicker(1, 60);
  return <Progress value={story.value()} steps={5} stepGap={12} width={1200} height={8} track={track} indicator={{ color: p.text, radius: 999 }} />;
};

export const indeterminate = () => {
  const p = usePalette();
  const { track, indicator } = bars(p);
  return (
    <Box direction="column" gap={40}>
      <Progress label="Connecting" indeterminate width={800} height={12} track={track} indicator={indicator} />
      <Progress label="Connecting" indeterminate animated={false} width={800} height={12} track={track} indicator={indicator} />
    </Box>
  );
};

export const circle = () => {
  const p = usePalette();
  const upload = createTicker(1, 80);
  return (
    <Box direction="row" gap={80} align="center">
      <ProgressCircle value={upload.value()} size={160} dots={16} track={{ color: p.fill }} indicator={{ color: p.accent }}>
        <Text fontSize={36} color={p.text}>{`${upload.value()}%`}</Text>
      </ProgressCircle>
      <ProgressCircle indeterminate size={96} track={{ color: p.fill }} indicator={{ color: p.text }} />
    </Box>
  );
};

/** A progress of your own on createProgress: a row of episode tiles that fill in turn. */
function Episodes(props: ProgressStateProps) {
  const p = usePalette();
  const state = createProgress(props);
  return (
    <Box direction="column" gap={16}>
      <Text fontSize={30} color={p.text}>
        {state.text()}
      </Text>
      <Box direction="row" gap={12}>
        {Array.from({ length: 8 }, (_, i) => (
          <Box width={96} height={54} radius={8} color={state.fraction() * 8 > i ? p.accent : p.fill} />
        ))}
      </Box>
    </Box>
  );
}

export const custom = () => {
  const season = createTicker(1, 600, 8);
  return <Episodes label="Season 1" value={season.value()} max={8} valueText={(v) => `${v} of 8 episodes`} />;
};
