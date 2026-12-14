// vs: fixed-focus
// The fixed-focus app with scrolling past the end (a list with `fixedFocus` and `scrollPastEnd` runs on
// until its last child sits at the fixed place): what the extension adds over fixed focus alone.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scrollPastEnd } from "@tv-ui/adapter-solidtv/scroll-past-end";
import { Button } from "@tv-ui/component";

createRendererWith([scrollPastEnd]).render(() => <Button>Play</Button>);
