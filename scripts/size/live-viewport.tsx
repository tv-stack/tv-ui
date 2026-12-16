// vs: plain-button
// Plain styled Button with the opt-in liveViewport extension (`@tv-ui/adapter-solidtv/live-viewport`).
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { liveViewport } from "@tv-ui/adapter-solidtv/live-viewport";
import { Button } from "@tv-ui/component";

createRendererWith([liveViewport]).render(() => <Button>Play</Button>);
