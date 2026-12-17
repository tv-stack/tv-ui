// vs: reveal
// The reveal app with the spring scroll (the remote's keys scroll lists on a spring that keeps its
// speed, so a held key glides on a slow TV): what the extension adds over the reveal it applies.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { springScroll } from "@tv-ui/adapter-solidtv/spring-scroll";
import { Button } from "@tv-ui/component";

createRendererWith([springScroll({ settle: 700 })]).render(() => <Button>Play</Button>);
