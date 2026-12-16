// The styled Input and a styled ColorPicker: what the color-picker modules cost.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Box, ColorPicker, Input } from "@tv-ui/component";

createRenderer().render(() => (
  <Box direction="column">
    <Input label="Name" />
    <ColorPicker defaultValue="#3b82f6ff" swatches={["#ef4444ff", "#22c55eff"]} />
  </Box>
));
