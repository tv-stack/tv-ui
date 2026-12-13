// vs: plain-lightning
import { RendererMain } from "@lightningjs/renderer";
import { render } from "@tv-ui/adapter-lightning";
import { scroll } from "@tv-ui/adapter-lightning/scroll";
import { dragScroll } from "@tv-ui/adapter-lightning/drag-scroll";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, new RendererMain({}, document.body), { extensions: [scroll, dragScroll] });
