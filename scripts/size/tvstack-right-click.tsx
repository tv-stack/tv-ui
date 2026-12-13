// vs: plain-tvstack
// The plain tvstack app with the adapter's right-click extension (onContextMenu): what the extension adds.
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { rightClick } from "@tv-ui/adapter-tvstack/right-click";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [rightClick] });
