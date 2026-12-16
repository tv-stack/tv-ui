// The styled Input and a styled SplitPane: what the split-pane modules cost.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Box, Input, SplitPane } from "@tv-ui/component";

createRenderer().render(() => (
  <Box direction="column">
    <Input label="Name" />
    <SplitPane width={800} height={400} defaultSize={300} first={<Box />} second={<Box />} />
  </Box>
));
