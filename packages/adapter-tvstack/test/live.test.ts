import { createRenderer } from "@tv-stack/renderer";
import { runLive } from "../../../test/live";
import { render } from "../src";
import { liveTexture } from "../src/live-texture";
import { liveViewport } from "../src/live-viewport";
import { motion } from "../src/motion";

runLive("tvstack", {
  mount(ui, canvas) {
    const renderer = createRenderer({ canvas, imageWorker: false });
    const app = render(ui, renderer, { extensions: [liveTexture, liveViewport, motion] });
    return {
      dispose() {
        app.dispose();
        renderer.destroy();
      },
    };
  },
});
