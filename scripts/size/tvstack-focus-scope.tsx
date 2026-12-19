// vs: plain-tvstack
// The plain tvstack app with the adapter's focus-scope extension (focus held in a layer): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { focusScope } from "@tv-ui/adapter-tvstack/focus-scope";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [focusScope] });
