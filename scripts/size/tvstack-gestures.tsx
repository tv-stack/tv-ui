// vs: plain-tvstack
// The plain tvstack app with the adapter's gestures extension (every finger of a pinch, the mouse and
// the wheel on a box, a picture viewer's): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { gestures } from "@tv-ui/adapter-tvstack/gestures";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [gestures] });
