import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { fixedFocus } from "@tv-ui/adapter-tvstack/fixed-focus";
import { image } from "@tv-ui/adapter-tvstack/image";
import { STAGE, expose } from "./scene";

const renderer = createRenderer({ target: document.body, ...STAGE, ratio: (window as any).RATIO, clearColor: "#0b0e14ff" });
expose(
  (app) => render(app, renderer, { extensions: [image, fixedFocus] }),
  () => document.querySelector("canvas")!,
);
