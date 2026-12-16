// Starts the app with @tv-ui/app's defaults (see the "New app" docs page): the stage covering the
// window (1920x1080 or more; on a phone, sized for the phone), the theme's font, the adapter's
// extensions for the remote, the mouse and touch, the browser setup, the router's frame with Back,
// scroll bars and the focus given back. Plus the adapter's fixed focus: the rails keep the focus at
// their first place and one focus mask draws its ring, hugging the picture.
import { startSolidTV } from "@tv-ui/app/solidtv";
import { fixedFocus } from "@tv-ui/adapter-solidtv/fixed-focus";
import { darkTheme } from "@tv-ui/component";
import { Router, nav } from "./router";
import { showScrollBars } from "./state";

const { render } = await startSolidTV({ theme: darkTheme, add: [fixedFocus] });

render(() => (
  <Router>
    {(props) => (
      <nav.Frame theme={darkTheme} showScrollBars={showScrollBars()}>
        {props.children}
      </nav.Frame>
    )}
  </Router>
));
