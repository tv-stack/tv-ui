// vs: plain-tvstack
// The plain tvstack app with the adapter's fixed focus extension (a list with `fixedFocus` keeps the focus at one place and scrolls under it): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { fixedFocus } from "@tv-ui/adapter-tvstack/fixed-focus";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [fixedFocus] });
