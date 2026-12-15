// vs: links
// The link chip (the address of the link under the pointer) on top of the links extension: what it adds.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { links } from "@tv-ui/adapter-solidtv/links";
import { Box, Input, Link, List } from "@tv-ui/component";
import { LinkStatus } from "@tv-ui/component/link/status";

createRendererWith([links]).render(() => (
  <Box>
    <List>
      <Input label="Name" />
      <Link href="/help">Help</Link>
    </List>
    <LinkStatus />
  </Box>
));
