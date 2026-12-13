// vs: plain-lightning
import { RendererMain } from "@lightningjs/renderer";
import { render } from "@tv-ui/adapter-lightning";
import { focusVisible } from "@tv-ui/adapter-lightning/focus-visible";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, new RendererMain({}, document.body), { extensions: [focusVisible] });
