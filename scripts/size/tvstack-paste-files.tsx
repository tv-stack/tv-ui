// vs: plain-tvstack
// The plain tvstack app with the adapter's paste-files extension (pasted files): what the extension adds.
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { pasteFiles } from "@tv-ui/adapter-tvstack/paste-files";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [pasteFiles] });
