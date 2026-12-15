// The styled Input with a styled Link beside it: what the Link costs, with no extension and no menu.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Input, Link, List } from "@tv-ui/component";

createRenderer().render(() => (
  <List>
    <Input label="Name" />
    <Link href="/help">Help</Link>
  </List>
));
