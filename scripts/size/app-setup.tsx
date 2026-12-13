// vs: plain-button
// An app with @tv-ui/app's start that every renderer shares: the stage and the browser setup (input
// modes, the remote's keys, the wheel, the reload on resize), with the styled Button. What they cost.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { setupBrowser, stage } from "@tv-ui/app";
import { Button } from "@tv-ui/component";

createRenderer({ appWidth: stage.width, appHeight: stage.height }).render(() => {
  setupBrowser();
  return <Button>Play</Button>;
});
