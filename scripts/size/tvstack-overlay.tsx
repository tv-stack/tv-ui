// vs: plain-tvstack
// The plain tvstack app with the adapter's overlay extension (overlays drawn above the app): what the extension adds.
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { overlay } from "@tv-ui/adapter-tvstack/overlay";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [overlay] });
