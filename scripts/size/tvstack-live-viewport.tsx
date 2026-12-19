// vs: plain-tvstack
// Plain styled Input on @tv-ui/adapter-tvstack with the opt-in liveViewport extension.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { liveViewport } from "@tv-ui/adapter-tvstack/live-viewport";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer(), { extensions: [liveViewport] });
