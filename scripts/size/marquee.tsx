// The styled Input plus a Marquee: one line that scrolls while active when it is too wide.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Input, Marquee } from "@tv-ui/component";

createRenderer().render(() => (
  <>
    <Input label="Name" />
    <Marquee width={300}>The Hunger Games: Sunrise on the Reaping</Marquee>
  </>
));
