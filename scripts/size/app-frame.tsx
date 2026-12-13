// vs: plain-button
// @tv-ui/app's frame around a Button: the theme, the default scroll bars and Back. The bars' code
// comes with it (none is drawn on a TV); the router and the focus memory do not.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { AppFrame } from "@tv-ui/app/frame";
import { Button } from "@tv-ui/component";

createRenderer().render(() => (
  <AppFrame onBack={() => false}>
    <Button>Play</Button>
  </AppFrame>
));
