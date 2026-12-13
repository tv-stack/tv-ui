// vs: plain-lightning
// The whole default setup on @tv-ui/adapter-lightning: startLightning (the stage, the font, the
// default extensions: focus scope, reveal, hover, scroll, drag, nearest visible, focus visible,
// touch) and the frame, with an Input. What an app pays for every default at once.
import { startLightning } from "@tv-ui/app/lightning";
import { AppFrame } from "@tv-ui/app/frame";
import { Input } from "@tv-ui/component";

const { render } = await startLightning();
render(() => (
  <AppFrame>
    <Input label="Name" />
  </AppFrame>
));
