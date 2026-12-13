// vs: plain-tvstack
// The plain tvstack app with the adapter's clipboard extension (the page's clipboard): what the extension adds.
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { clipboard } from "@tv-ui/adapter-tvstack/clipboard";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [clipboard] });
