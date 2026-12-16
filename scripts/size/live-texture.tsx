// vs: plain-button
// Plain styled Button with a LiveTexture and its adapter extension (`@tv-ui/adapter-solidtv/live-texture`).
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { liveTexture } from "@tv-ui/adapter-solidtv/live-texture";
import { Button, LiveTexture, createLiveSource } from "@tv-ui/component";

const preview = createLiveSource(document.createElement("canvas"));
createRendererWith([liveTexture]).render(() => (
  <>
    <LiveTexture source={preview} width={640} height={360} />
    <Button onPress={() => preview.update()}>Draw</Button>
  </>
));
