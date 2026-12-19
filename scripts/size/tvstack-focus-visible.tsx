// vs: plain-tvstack
// The plain tvstack app with the adapter's focus-visible extension (the focus look hides under the pointer): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { focusVisible } from "@tv-ui/adapter-tvstack/focus-visible";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [focusVisible] });
