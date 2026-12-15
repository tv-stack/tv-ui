// vs: reveal
// The reveal app with scroll margins (a List's `scrollMargin`: the focused row keeps the room it asks
// for from the view's top and bottom): what the extension adds over the reveal it applies.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scrollMargin } from "@tv-ui/adapter-solidtv/scroll-margin";
import { Button } from "@tv-ui/component";

createRendererWith([scrollMargin]).render(() => <Button>Play</Button>);
