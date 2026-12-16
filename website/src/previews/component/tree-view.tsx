// Live versions of the examples on docs/component/tree-view.
import { createSignal } from "solid-js";
import { Box, Button, Text, TreeView, useTheme, type TreeViewItem } from "@tv-ui/component";

const layers: TreeViewItem[] = [
  {
    value: "scene",
    label: "Intro Scene",
    items: [
      { value: "bg", label: "Background" },
      { value: "title", label: "Main Title" },
      { value: "logo", label: "Logo" },
    ],
  },
  {
    value: "audio",
    label: "Audio",
    items: [{ value: "music", label: "Soundtrack" }],
  },
];

export const usage = () => {
  const theme = useTheme();
  const [selected, setSelected] = createSignal("title");
  return (
    <Box direction="row" gap={32} align="start">
      <TreeView width={380} items={layers} value={selected()} onValueChange={setSelected} defaultExpanded={["scene"]} autofocus />
      <Text fontSize={theme.typography.sm.fontSize} color={theme.colors.mutedForeground}>{`Selected: ${selected()}`}</Text>
    </Box>
  );
};

export const multiAndTrailing = () => {
  const theme = useTheme();
  const [selected, setSelected] = createSignal<string[]>(["bg"]);
  const [locked, setLocked] = createSignal<string[]>([]);
  const toggleLock = (v: string) => setLocked((l) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]));
  return (
    <Box direction="row" gap={32} align="start">
      <TreeView
        width={420}
        size="sm"
        items={layers}
        selectionMode="multiple"
        selected={selected()}
        onSelectedChange={setSelected}
        defaultExpanded={["scene"]}
        trailingWidth={84}
        autofocus
        trailing={(item) => (
          <Button size="sm" variant="ghost" onPress={() => toggleLock(item.value)}>
            {locked().includes(item.value) ? "Locked" : "Lock"}
          </Button>
        )}
      />
      <Text fontSize={theme.typography.sm.fontSize} color={theme.colors.mutedForeground}>{`Selected: ${selected().join(", ")}`}</Text>
    </Box>
  );
};
