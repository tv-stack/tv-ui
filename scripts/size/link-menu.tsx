// vs: links
// The Link with its own menu (the styled Menu, in the adapter's overlay, copying through its
// clipboard) on top of the links extension: what the menu adds.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { clipboard } from "@tv-ui/adapter-solidtv/clipboard";
import { links } from "@tv-ui/adapter-solidtv/links";
import { Input, Link, List } from "@tv-ui/component";
import { linkMenu } from "@tv-ui/component/link/menu";

createRendererWith([overlay, clipboard, links]).render(() => (
  <List>
    <Input label="Name" />
    <Link href="/help" menu={linkMenu()}>
      Help
    </Link>
  </List>
));
