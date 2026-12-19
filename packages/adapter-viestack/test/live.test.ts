import { createRenderer } from "@js-stack/renderer";
import { runLive } from "../../../test/live";
import { render } from "../src";
import { liveTexture } from "../src/live-texture";
import { backdrop } from "../src/backdrop";
import { liveViewport } from "../src/live-viewport";
import { motion } from "../src/motion";
import { focusScope } from "../src/focus-scope";
import { fixedFocus } from "../src/fixed-focus";
import { overlay } from "../src/overlay";
import { reveal } from "../src/reveal";
import { scrollMargin } from "../src/scroll-margin";
import { springScroll } from "../src/spring-scroll";

runLive("viestack", {
  mount(ui, canvas) {
    const renderer = createRenderer({ canvas, imageWorker: false });
    const app = render(ui, renderer, { extensions: [liveTexture, backdrop, liveViewport, motion, reveal, overlay, focusScope, fixedFocus, scrollMargin, springScroll()] });
    return {
      dispose() {
        app.dispose();
        renderer.destroy();
      },
    };
  },
});
