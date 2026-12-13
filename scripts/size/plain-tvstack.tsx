// A minimal app with the styled Input alone on @tv-ui/adapter-tvstack: none of the adapter's
// extensions (each an opt-in subpath) nor any opt-in kit module may end up in it.
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }));
