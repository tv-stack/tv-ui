// vs: app-frame
// @tv-ui/app's frame with the FPS counter (`@tv-ui/app/fps`) in it: what the counter costs an app
// that turns it on. No other app may hold it.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { AppFrame } from "@tv-ui/app/frame";
import { FpsMeter } from "@tv-ui/app/fps";
import { Button } from "@tv-ui/component";

createRenderer().render(() => (
  <AppFrame onBack={() => false}>
    <Button>Play</Button>
    <FpsMeter graph />
  </AppFrame>
));
