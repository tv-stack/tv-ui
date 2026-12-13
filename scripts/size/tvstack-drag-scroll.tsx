// vs: plain-tvstack
// The plain tvstack app with the adapter's scroll and drag-scroll extensions (press and drag, the glide): what the extension adds.
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { scroll } from "@tv-ui/adapter-tvstack/scroll";
import { dragScroll } from "@tv-ui/adapter-tvstack/drag-scroll";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [scroll, dragScroll] });
