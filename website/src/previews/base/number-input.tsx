// Live versions of the examples on docs/base/number-input.
import { NumberInput, type NumberInputProps } from "@tv-ui/base";
import { numberScrub } from "@tv-ui/base/number-input/scrub";
import { useLook, usePalette, type Palette } from "./look";

// The docs' base examples are unstyled; previews add this one look so the field and its focus show.
const field = (p: Palette) =>
  ({
    padding: [12, 20],
    color: p.fill,
    radius: 12,
    border: { width: 2, color: p.line },
    $focus: { border: { width: 4, color: p.accent } },
    $disabled: { alpha: 0.4 },
  }) satisfies NumberInputProps["style"];

const text = (p: Palette) =>
  ({
    fontSize: 30,
    lineHeight: 40,
    textColor: p.text,
    caretColor: p.accent,
  }) as const;

// The − and + buttons: the theme's fill, the accent color while focused.
const stepper = (p: Palette) => ({
  ...useLook(p),
  $focus: { color: p.accent, border: { width: 0, color: p.accent } },
});

export const usage = () => {
  const p = usePalette();
  return <NumberInput autofocus label="Copies" defaultValue={1} min={1} max={9} style={field(p)} stepperStyle={stepper(p)} {...text(p)} />;
};

export const decimals = () => {
  const p = usePalette();
  return <NumberInput autofocus label="Speed" defaultValue={1} min={0.25} max={2} step={0.25} style={field(p)} stepperStyle={stepper(p)} {...text(p)} />;
};

export const custom = () => {
  const p = usePalette();
  return (
    <NumberInput
      autofocus
      label="Temperature"
      defaultValue={21.5}
      step={0.5}
      min={16}
      max={30}
      width={440}
      height={72}
      stepperSize={72}
      stepperStyle={{
        ...useLook(p),
        radius: 36,
        $focus: {
          color: "#a855f7ff",
          border: { width: 0, color: "#a855f7ff" },
        },
      }}
      stepperLabels={["Cooler", "Warmer"]}
      style={field(p)}
      {...text(p)}
    />
  );
};

export const scrub = () => {
  const p = usePalette();
  return (
    <NumberInput
      autofocus
      label="Opacity"
      defaultValue={75}
      min={0}
      max={100}
      step={1}
      scrub={numberScrub()}
      style={field(p)}
      stepperStyle={stepper(p)}
      {...text(p)}
    />
  );
};
