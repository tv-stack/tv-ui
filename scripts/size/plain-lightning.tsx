// A minimal app with the styled Input alone on @tv-ui/adapter-lightning: none of the adapter's
// extensions (each an opt-in subpath) nor any opt-in kit module may end up in it.
import { RendererMain } from "@lightningjs/renderer";
import { render } from "@tv-ui/adapter-lightning";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, new RendererMain({}, document.body));
