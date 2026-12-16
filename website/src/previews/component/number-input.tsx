// Live versions of the examples on docs/component/number-input.
import { createSignal } from "solid-js";
import { Box, List, NumberInput, Text, useTheme } from "@tv-ui/component";
import { numberScrub } from "@tv-ui/component/number-input/scrub";

function Caption(props: { children: string }) {
  const theme = useTheme();
  return (
    <Text fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
      {props.children}
    </Text>
  );
}

export const usage = () => <NumberInput autofocus label="Copies" defaultValue={1} min={1} max={9} />;

export const controlled = () => {
  const [age, setAge] = createSignal<number | null>(18);
  return (
    <Box direction="column" gap={24}>
      <NumberInput autofocus label="Age" value={age()} onValueChange={setAge} min={0} max={120} />
      <Caption>{age() === null ? "No age" : `Age: ${age()}`}</Caption>
    </Box>
  );
};

export const range = () => (
  <List orientation="vertical" gap={24} autofocus>
    <NumberInput label="Volume (0 to 100, step 5)" defaultValue={50} min={0} max={100} step={5} largeStep={4} />
    <NumberInput label="Speed (step 0.25)" defaultValue={1} min={0.25} max={2} step={0.25} />
  </List>
);

export const format = () => (
  <List orientation="vertical" gap={24} autofocus>
    <NumberInput label="Price" prefix="$" defaultValue={1499.5} decimals={2} separator="," min={0} width={400} />
    <NumberInput label="Distance" suffix="km" defaultValue={12.5} step={0.1} min={0} width={400} />
  </List>
);

export const sizes = () => (
  <List orientation="vertical" gap={24} autofocus>
    <NumberInput size="sm" label="Small" defaultValue={1} width={280} />
    <NumberInput label="Medium (default)" defaultValue={2} width={320} />
    <NumberInput size="lg" label="Large" defaultValue={3} width={360} />
  </List>
);

export const states = () => (
  <List orientation="vertical" gap={24} autofocus>
    <NumberInput label="Seats" description="Up to 8 per order" defaultValue={2} min={1} max={8} />
    <NumberInput label="Tickets" defaultValue={12} error="At most 10 tickets" />
    <NumberInput label="Read-only" defaultValue={4} readOnly />
    <NumberInput label="Disabled" defaultValue={4} disabled />
  </List>
);

export const plain = () => (
  <Box direction="column" gap={24}>
    <NumberInput autofocus label="Channel" defaultValue={101} min={1} max={999} steppers={false} arrowKeys="always" width={240} />
    <Caption>Up and Down change the channel without editing</Caption>
  </Box>
);

export const events = () => {
  const [log, setLog] = createSignal("Nothing yet");
  return (
    <Box direction="column" gap={24}>
      <NumberInput autofocus label="Quantity" defaultValue={1} min={0} max={20} onValueChange={(v) => setLog(`Value: ${v ?? "empty"}`)} />
      <Caption>{log()}</Caption>
    </Box>
  );
};

export const scrub = () => (
  <Box direction="column" gap={24}>
    <NumberInput autofocus label="Opacity" suffix="%" defaultValue={75} min={0} max={100} step={1} scrub={numberScrub()} width={320} />
    <Caption>Drag horizontally on the label or field (Shift for fine, Alt for coarse)</Caption>
  </Box>
);
