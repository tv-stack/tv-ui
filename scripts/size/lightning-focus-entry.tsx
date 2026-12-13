// vs: plain-lightning
import { RendererMain } from "@lightningjs/renderer";
import { render } from "@tv-ui/adapter-lightning";
import { scroll } from "@tv-ui/adapter-lightning/scroll";
import { nearestVisible } from "@tv-ui/adapter-lightning/focus-entry";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, new RendererMain({}, document.body), { extensions: [scroll, nearestVisible] });
