// vs: plain-tvstack
// The whole default setup on @tv-ui/adapter-tvstack: startTvStack (the stage, the font, the default
// extensions: focus scope, reveal, hover, scroll, drag, nearest visible, focus visible, touch, truncate, overlay) and the
// frame, with an Input. What an app pays for every default at once.
import { startTvStack } from "@tv-ui/app/tvstack";
import { AppFrame } from "@tv-ui/app/frame";
import { Input } from "@tv-ui/component";

const { render } = await startTvStack();
render(() => (
  <AppFrame>
    <Input label="Name" />
  </AppFrame>
));
