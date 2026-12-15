import { Config } from "@solidtv/solid";
import { registerDefaultShaders } from "@solidtv/solid/shaders";
import { runLive } from "../../../test/live";
import { createRendererWith } from "../src";
import { liveTexture } from "../src/live-texture";
import { liveViewport } from "../src/live-viewport";
import { motion } from "../src/motion";
import { reveal } from "../src/reveal";

runLive("solidtv", {
  mount(ui, canvas) {
    const options = { canvas, appWidth: 1920, appHeight: 1080, deviceLogicalPixelRatio: 1, devicePhysicalPixelRatio: 1, numImageWorkers: 0 };
    Config.rendererOptions = options;
    const { render, renderer } = createRendererWith([liveTexture, liveViewport, motion, reveal], options, { appendChild() {} } as unknown as HTMLElement);
    registerDefaultShaders(renderer as Parameters<typeof registerDefaultShaders>[0]);
    const dispose = render(ui) as unknown as { dispose?: () => void } | (() => void);
    return {
      dispose() {
        if (typeof dispose === "function") dispose();
        else dispose?.dispose?.();
        (renderer as unknown as { destroy?(): void }).destroy?.();
      },
    };
  },
});
