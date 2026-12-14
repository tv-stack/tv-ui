// The plain component app with the truncate extension: text cut by `maxLines` keeps every character
// that fits before the ellipsis, measured by the renderer's font. What it adds over plain-component.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { truncate } from "@tv-ui/adapter-solidtv/truncate";
import { Input } from "@tv-ui/component";

createRendererWith([truncate]).render(() => <Input label="Name" />);
