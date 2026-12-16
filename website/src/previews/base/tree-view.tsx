// Live versions of the examples on docs/base/tree-view.
import { createSignal } from "solid-js";
import { Box, Button, Text, TreeView, type TreeViewItem } from "@tv-ui/base";
import { usePalette } from "./look";

const layers: TreeViewItem[] = [
  {
    value: "scene",
    label: "Intro Scene",
    items: [
      { value: "bg", label: "Background" },
      { value: "title", label: "Main Title" },
      { value: "badge", label: "Logo Badge" },
    ],
  },
  {
    value: "audio",
    label: "Audio Track",
    items: [{ value: "voice", label: "Voiceover" }],
  },
];

export const usage = () => {
  const p = usePalette();
  const [selected, setSelected] = createSignal("title");
  return (
    <Box direction="row" gap={32} align="start">
      <TreeView
        width={380}
        items={layers}
        value={selected()}
        onValueChange={setSelected}
        defaultExpanded={["scene"]}
        autofocus
        textColor={p.text}
        selectedTextColor={p.text}
        mutedTextColor={p.subtle}
        focusTextColor={p.onAccent}
        itemStyle={(s) => ({
          radius: 8,
          color: s.selected ? p.fill : "#00000000",
          $focus: { color: p.accent },
        })}
      />
      <Text fontSize={24} color={p.subtle}>{`Selected: ${selected()}`}</Text>
    </Box>
  );
};

export const trailing = () => {
  const p = usePalette();
  const [hidden, setHidden] = createSignal<string[]>([]);
  const toggle = (v: string) => setHidden((l) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]));
  return (
    <TreeView
      width={420}
      items={layers}
      defaultValue="bg"
      defaultExpanded={["scene"]}
      trailingWidth={72}
      autofocus
      textColor={p.text}
      mutedTextColor={p.subtle}
      focusTextColor={p.onAccent}
      itemStyle={(s) => ({
        radius: 8,
        color: s.selected ? p.fill : "#00000000",
        $focus: { color: p.accent },
      })}
      trailing={(item) => (
        <Button
          width={64}
          height={36}
          label={`Toggle ${item.label}`}
          style={{
            radius: 6,
            color: p.panel,
            direction: "row",
            justify: "center",
            align: "center",
            $focus: { color: p.accent },
          }}
          onPress={() => toggle(item.value)}
        >
          <Text fontSize={18} color={p.text}>
            {hidden().includes(item.value) ? "Off" : "On"}
          </Text>
        </Button>
      )}
    />
  );
};
