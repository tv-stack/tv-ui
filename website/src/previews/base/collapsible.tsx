// Live versions of the examples on docs/base/collapsible.
import { Accordion, Collapsible, Text } from "@tv-ui/base";
import { usePalette } from "./look";

export const usage = () => {
  const p = usePalette();
  return (
    <Collapsible
      width={480}
      defaultOpen
      autofocus
      label="Transform"
      triggerHeight={56}
      triggerStyle={{
        padding: [0, 20],
        radius: 10,
        color: p.fill,
        border: { width: 0, color: p.accent },
        $focus: { border: { width: 4, color: p.accent } },
      }}
      contentProps={{ padding: [16, 20], color: p.panel }}
      trigger={(s) => (
        <Text fontSize={28} color={p.text}>{`${s.open ? "–" : "+"}  Transform`}</Text>
      )}
    >
      <Text fontSize={24} color={p.subtle}>
        Position, scale and rotation controls.
      </Text>
    </Collapsible>
  );
};

export const accordion = () => {
  const p = usePalette();
  return (
    <Accordion
      width={480}
      gap={12}
      defaultValue={["transform"]}
      autofocus
      triggerHeight={54}
      triggerStyle={{
        padding: [0, 20],
        radius: 10,
        color: p.fill,
        border: { width: 0, color: p.accent },
        $focus: { border: { width: 4, color: p.accent } },
      }}
      contentProps={{ padding: [14, 20], color: p.panel }}
      renderTrigger={(item, s) => (
        <Text fontSize={26} color={p.text}>{`${s.open ? "–" : "+"}  ${item.label}`}</Text>
      )}
      items={[
        {
          value: "transform",
          label: "Transform",
          content: (
            <Text fontSize={24} color={p.subtle}>
              X: 0, Y: 0, Scale: 100%
            </Text>
          ),
        },
        {
          value: "effects",
          label: "Effects",
          content: (
            <Text fontSize={24} color={p.subtle}>
              Blur: 0px, Opacity: 100%
            </Text>
          ),
        },
        {
          value: "audio",
          label: "Audio",
          content: (
            <Text fontSize={24} color={p.subtle}>
              Gain: 0 dB
            </Text>
          ),
        },
      ]}
    />
  );
};
