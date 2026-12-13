// Starts the app with @tv-ui/app's defaults (see the "New app" docs page): the stage covering the
// window (1920x1080 or more; on a phone, sized for the phone), the theme's font, the adapter's
// extensions for the remote, the mouse and touch, the browser setup, the router's frame with Back,
// scroll bars and the focus given back.
import { startSolidTV } from "@tv-ui/app/solidtv";
import { darkTheme } from "@tv-ui/component";
import { Router, nav } from "./router";
import { showScrollBars } from "./state";

const { render } = await startSolidTV({ theme: darkTheme });

render(() => (
  <Router>
    {(props) => (
      <nav.Frame theme={darkTheme} showScrollBars={showScrollBars()}>
        {props.children}
      </nav.Frame>
    )}
  </Router>
));
