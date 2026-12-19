// vs: tvstack-reveal
// The tvstack app with the spring scroll (the remote's keys scroll lists on a spring that keeps its
// speed, so a held key glides on a slow TV): what the extension adds over the reveal it applies.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { springScroll } from "@tv-ui/adapter-tvstack/spring-scroll";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [springScroll({ settle: 700 })] });
