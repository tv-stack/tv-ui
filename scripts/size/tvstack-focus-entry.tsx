// vs: plain-tvstack
// The plain tvstack app with the adapter's scroll and nearestVisible extensions (a key lands on what shows): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { scroll } from "@tv-ui/adapter-tvstack/scroll";
import { nearestVisible } from "@tv-ui/adapter-tvstack/focus-entry";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [scroll, nearestVisible] });
