// Live versions of the examples on the FPS counter page (docs/fps).
import { createSignal, onCleanup } from "solid-js";
import { Box, Button, Text, useTheme } from "@tv-ui/component";
import { FpsMeter, type FpsPosition } from "@tv-ui/app/fps";

const corners: FpsPosition[] = ["top-right", "bottom-right", "bottom-left", "top-left"];

/** Spends `ms` of every animation frame doing nothing useful, as a heavy screen would. */
function useBusyFrames(ms: () => number) {
  let handle = 0;
  const step = () => {
    const until = performance.now() + ms();
    while (performance.now() < until) {
      // Busy.
    }
    handle = requestAnimationFrame(step);
  };
  const [busy, setBusy] = createSignal(false);
  const toggle = () => {
    if (busy()) cancelAnimationFrame(handle);
    else handle = requestAnimationFrame(step);
    setBusy(!busy());
  };
  onCleanup(() => busy() && cancelAnimationFrame(handle));
  return { busy, toggle };
}

export const usage = () => {
  const theme = useTheme();
  const [on, setOn] = createSignal(true);
  const [corner, setCorner] = createSignal(0);
  return (
    <Box width={1920} height={1080}>
      <Box x={96} y={420} direction="column" gap={32}>
        <Text fontSize={theme.typography.lg.fontSize} lineHeight={theme.typography.lg.lineHeight} color={theme.colors.foreground}>
          {`FPS counter: ${on() ? corners[corner()] : "off"}`}
        </Text>
        <Box direction="row" gap={24}>
          <Button autofocus onPress={() => setOn(!on())}>
            {on() ? "Turn off" : "Turn on"}
          </Button>
          <Button onPress={() => setCorner((corner() + 1) % corners.length)}>Next corner</Button>
        </Box>
      </Box>
      <FpsMeter enabled={on()} position={corners[corner()]} />
    </Box>
  );
};

export const graph = () => {
  const theme = useTheme();
  const load = useBusyFrames(() => 40);
  return (
    <Box width={1920} height={1080}>
      <Box x={96} y={420} direction="column" gap={32}>
        <Text fontSize={theme.typography.lg.fontSize} lineHeight={theme.typography.lg.lineHeight} color={theme.colors.foreground}>
          {load.busy() ? "Every frame takes 40 ms longer" : "Frames as they come"}
        </Text>
        <Button autofocus onPress={load.toggle}>
          {load.busy() ? "Stop the load" : "Load every frame"}
        </Button>
      </Box>
      <FpsMeter graph position="top-left" />
    </Box>
  );
};
