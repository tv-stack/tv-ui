// vs: plain-tvstack
// Plain styled Input on @tv-ui/adapter-tvstack with a LiveTexture and its opt-in extension
// (@tv-stack/renderer/dynamic-texture itself is external here: about 1.5 KB gzip more).
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { liveTexture } from "@tv-ui/adapter-tvstack/live-texture";
import { Input, LiveTexture, createLiveSource } from "@tv-ui/component";

const preview = createLiveSource(document.createElement("canvas"));
render(
  () => (
    <>
      <LiveTexture source={preview} width={640} height={360} />
      <Input label="Name" onValueChange={() => preview.update()} />
    </>
  ),
  createRenderer(),
  { extensions: [liveTexture] },
);
