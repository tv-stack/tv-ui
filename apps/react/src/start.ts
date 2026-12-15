// The start both apps share: the font, the renderer on a 1920x1080 canvas covering the window, and the
// bench (`window.__bench`, or by itself with `?bench`).
import { createRenderer, type Renderer } from "@tv-stack/renderer";
import { setupBench } from "./bench";
import { BACKGROUND, STAGE, theme } from "./screen";

export async function start(app: string, mount: (renderer: Renderer) => { focused(): string | undefined; unmount(): void }): Promise<void> {
  const began = performance.now();
  const font = new FontFace(theme.typography.fontFamily, "url(fonts/Roboto-Regular.woff)");
  document.fonts.add(await font.load());
  const renderer = createRenderer({ ...STAGE, clearColor: BACKGROUND, target: document.getElementById("app")! });
  Object.assign(renderer.canvas.style, { display: "block", width: "100vw", height: "56.25vw" });
  const at = performance.now();
  const mounted = mount(renderer);
  // React makes its tree in a task of its own: the first frame that counts is the one with a focused card.
  const off = renderer.onFrame(() => {
    if (!mounted.focused()) return;
    off();
    setupBench(app, renderer, mounted, { mountMs: performance.now() - at, firstFrameMs: performance.now() - began });
  });
}
