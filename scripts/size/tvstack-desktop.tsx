// vs: plain-tvstack
// The plain tvstack app with the adapter's opt-in desktop extension: what it adds, with the focus
// scope it brings.
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { desktop } from "@tv-ui/adapter-tvstack/desktop";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [desktop] });
