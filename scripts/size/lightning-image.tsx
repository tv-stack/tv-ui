// vs: plain-lightning
import { RendererMain } from "@lightningjs/renderer";
import { render } from "@tv-ui/adapter-lightning";
import { image } from "@tv-ui/adapter-lightning/image";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, new RendererMain({}, document.body), { extensions: [image] });
