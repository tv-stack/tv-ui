// The styled Input with Collapsible and Accordion: what the collapsible modules cost.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Accordion, Box, Collapsible, Input, Text } from "@tv-ui/component";

createRenderer().render(() => (
  <Box direction="column">
    <Input label="Name" />
    <Collapsible title="Transform">
      <Text>Controls</Text>
    </Collapsible>
    <Accordion items={[{ value: "a", label: "Audio", content: <Text>Gain</Text> }]} />
  </Box>
));
