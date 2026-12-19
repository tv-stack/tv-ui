// vs: plain-tvstack
// The plain tvstack app and an Image: the Image module, and the adapter's image extension (fit,
// tint, load events and SVG, which the renderer lacks).
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { image } from "@tv-ui/adapter-tvstack/image";
import { Box, Image, Input } from "@tv-ui/component";

render(
  () => (
    <Box direction="column">
      <Input label="Name" />
      <Image src="poster.jpg" alt="Poster" width={320} height={180} />
    </Box>
  ),
  createRenderer({ target: document.body }),
  { extensions: [image] },
);
