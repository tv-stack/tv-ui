// vs: app-setup
// @tv-ui/app's live resize (`@tv-ui/app/viewport`) with the adapter's `liveViewport`: what following
// the window with no reload costs. No other app may hold it.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { liveViewport } from "@tv-ui/adapter-solidtv/live-viewport";
import { setupBrowser } from "@tv-ui/app";
import { createViewport } from "@tv-ui/app/viewport";
import { Button } from "@tv-ui/component";

setupBrowser({ reloadOnResize: false });
createRendererWith([liveViewport]).render(() => {
  createViewport({ desktop: true });
  return <Button>Play</Button>;
});
