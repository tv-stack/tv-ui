// Live versions of the examples on docs/base/live-texture.
import { For, createEffect, createSignal } from "solid-js";
import { Box, Button, LiveTexture, Text, createLiveSource, createLoop } from "@tv-ui/base";
import { createWave } from "../shared/wave";
import { useLook, usePalette } from "./look";

export const usage = () => {
  const p = usePalette();
  const wave = createWave(960, 360, { back: p.fill, bar: p.subtle, played: p.accent });
  const source = createLiveSource(wave.canvas);
  const at = createLoop(() => ({ period: 6000 }));
  createEffect(at, (phase) => {
    wave.draw(phase);
    source.update();
  });
  return <LiveTexture source={source} width={960} height={360} radius={24} />;
};

export const update = () => {
  const p = usePalette();
  const look = useLook(p);
  const wave = createWave(960, 240, { back: p.fill, bar: p.subtle, played: p.accent });
  const source = createLiveSource(wave.canvas);
  const [step, setStep] = createSignal(0);
  const next = () => {
    const to = (step() + 1) % 11;
    setStep(to);
    wave.draw(to / 10);
    source.update();
  };
  return (
    <Box direction="column" gap={32} align="start">
      <LiveTexture source={source} width={960} height={240} radius={16} />
      <Button autofocus label="Step" width={320} height={72} style={look} onPress={next}>
        <Text fontSize={30} color={p.text}>{`Step: ${step() * 10}%`}</Text>
      </Button>
    </Box>
  );
};

export const fit = () => {
  const p = usePalette();
  const wave = createWave(640, 240, { back: p.stage, bar: p.subtle, played: p.accent });
  wave.draw(0.5);
  const source = createLiveSource(wave.canvas);
  return (
    <Box direction="row" gap={40}>
      <For each={["contain", "cover", "fill"] as const}>
        {(mode) => (
          <Box direction="column" width={360} gap={16} align="center">
            <LiveTexture source={source} fit={mode} width={360} height={360} radius={16} color={p.line} />
            <Text fontSize={26} color={p.text}>
              {mode}
            </Text>
          </Box>
        )}
      </For>
    </Box>
  );
};

export const fallback = () => {
  const p = usePalette();
  return (
    <LiveTexture
      source={null}
      width={640}
      height={240}
      radius={16}
      color={p.fill}
      fallback={
        <Text x={24} y={24} fontSize={30} color={p.subtle}>
          No preview yet
        </Text>
      }
    />
  );
};
