// Live versions of the examples on docs/component/live-texture.
import { createEffect, createSignal } from "solid-js";
import { Box, Button, LiveTexture, Text, createLiveSource, useTheme } from "@tv-ui/component";
import { createLoop } from "@tv-ui/base";
import { createWave } from "../shared/wave";

const useWave = (width: number, height: number) => {
  const c = useTheme().colors;
  return createWave(width, height, { back: c.muted, bar: c.mutedForeground, played: c.primary });
};

export const usage = () => {
  const wave = useWave(960, 360);
  const source = createLiveSource(wave.canvas);
  const at = createLoop(() => ({ period: 6000 }));
  createEffect(at, (phase) => {
    wave.draw(phase);
    source.update();
  });
  return <LiveTexture source={source} width={960} height={360} />;
};

export const player = () => {
  const wave = useWave(1200, 280);
  const source = createLiveSource(wave.canvas);
  const [playing, setPlaying] = createSignal(true);
  const at = createLoop(() => ({ period: 8000, running: playing() }));
  createEffect(at, (phase) => {
    wave.draw(phase);
    source.update();
  });
  return (
    <Box direction="column" gap={32} align="start">
      <LiveTexture source={source} width={1200} height={280} />
      <Box direction="row" gap={24} align="center">
        <Button autofocus onPress={() => setPlaying(!playing())}>
          {playing() ? "Pause" : "Play"}
        </Button>
        <Text fontSize={30}>Podcast, episode 12</Text>
      </Box>
    </Box>
  );
};

export const round = () => {
  const theme = useTheme();
  const wave = useWave(320, 320);
  wave.draw(0.6);
  const source = createLiveSource(wave.canvas);
  return (
    <Box direction="row" gap={40} align="center">
      <LiveTexture source={source} width={320} height={320} radius={0} />
      <LiveTexture source={source} width={320} height={320} />
      <LiveTexture source={source} width={320} height={320} radius={160} color={theme.colors.surface} />
    </Box>
  );
};
