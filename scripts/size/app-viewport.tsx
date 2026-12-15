// vs: app-setup
// @tv-ui/app's reactive viewport hook (`@tv-ui/app/viewport`): what live resize tracking costs
// when an app disables reload-on-resize. No other app may hold it.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { setupBrowser } from "@tv-ui/app";
import { createViewport, resizeRenderer } from "@tv-ui/app/viewport";
import { Button } from "@tv-ui/component";

setupBrowser({ reloadOnResize: false, inputMode: false });
const { render, renderer } = createRenderer();
render(() => {
  const vp = createViewport({ desktop: true, onResize: (next) => void resizeRenderer(renderer, next) });
  return <Button width={Math.min(200, vp().width)}>Play</Button>;
});
