// vs: link
// The Link app with the adapter's links extension (middle click, Ctrl/Cmd/Shift+click, OK held, the
// link under the pointer; it applies right-click): what the extension adds.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { links } from "@tv-ui/adapter-solidtv/links";
import { Input, Link, List } from "@tv-ui/component";

createRendererWith([links]).render(() => (
  <List>
    <Input label="Name" />
    <Link href="/help">Help</Link>
  </List>
));
