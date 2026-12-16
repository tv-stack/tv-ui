// The styled Input and a styled TreeView: what the tree-view modules cost.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Box, Input, TreeView } from "@tv-ui/component";

createRenderer().render(() => (
  <Box direction="column">
    <Input label="Name" />
    <TreeView items={[{ value: "scene", label: "Scene", items: [{ value: "bg", label: "Background" }] }]} />
  </Box>
));
