// vs: plain-lightning
import { RendererMain } from "@lightningjs/renderer";
import { render } from "@tv-ui/adapter-lightning";
import { overlay } from "@tv-ui/adapter-lightning/overlay";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, new RendererMain({}, document.body), { extensions: [overlay] });
