// The styled Input plus a Highlight: text annotations with the image extension for circle and crossed-off.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { image } from "@tv-ui/adapter-solidtv/image";
import { Highlight, Input } from "@tv-ui/component";

createRendererWith([image]).render(() => (
  <>
    <Input label="Name" />
    <Highlight type="circle">Premiere</Highlight>
  </>
));
