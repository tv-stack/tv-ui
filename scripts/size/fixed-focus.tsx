// vs: plain-button
// The plain Button app with the adapter's fixed focus (a list with `fixedFocus` keeps the focus at one
// place and scrolls under it, and reports where it shows): what the extension adds.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { fixedFocus } from "@tv-ui/adapter-solidtv/fixed-focus";
import { Button } from "@tv-ui/component";

createRendererWith([fixedFocus]).render(() => <Button>Play</Button>);
