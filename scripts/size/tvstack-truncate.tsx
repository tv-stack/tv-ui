// vs: plain-tvstack
// The plain tvstack app with the adapter's truncate extension (text cut by `maxLines` keeps every character that fits before the ellipsis): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { truncate } from "@tv-ui/adapter-tvstack/truncate";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [truncate] });
