// vs: plain-tvstack
// The plain tvstack app with the adapter's scroll extension (scroll bars and the wheel; reveal included): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { scroll } from "@tv-ui/adapter-tvstack/scroll";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [scroll] });
