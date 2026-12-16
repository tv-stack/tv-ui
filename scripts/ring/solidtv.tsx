import { Config } from "@solidtv/solid";
import { registerDefaultShaders } from "@solidtv/solid/shaders";
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { fixedFocus } from "@tv-ui/adapter-solidtv/fixed-focus";
import { image } from "@tv-ui/adapter-solidtv/image";
import { useFocusManager } from "@solidtv/solid/primitives";
import { STAGE, expose } from "./scene";

Config.rendererOptions = { appWidth: STAGE.width, appHeight: STAGE.height, deviceLogicalPixelRatio: (window as any).RATIO, devicePhysicalPixelRatio: 1 };
const app = document.body.appendChild(document.createElement("div"));
app.id = "app";
const { renderer, render } = createRendererWith([image, fixedFocus], undefined, "app");
registerDefaultShaders(renderer as Parameters<typeof registerDefaultShaders>[0]);
expose(
  (app) => render(() => (useFocusManager(), app())),
  () => document.querySelector("canvas")!,
);
