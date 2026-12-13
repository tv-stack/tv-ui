// Starts the demo: the renderer on a stage that covers the window (1920x1080 or more; on a phone, sized
// for the phone, see ./desktop), the theme's
// font, the shaders for rounded corners and borders, and the focus manager that turns keys into navigation.
import { Config, activeElement, loadFonts } from "@solidtv/solid";
import { hasTouch, setupDesktop, stage } from "./desktop";
import { useFocusManager } from "@solidtv/solid/primitives";
import { registerDefaultShaders } from "@solidtv/solid/shaders";
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { hover } from "@tv-ui/adapter-solidtv/hover";
import { reveal } from "@tv-ui/adapter-solidtv/reveal";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { dragScroll } from "@tv-ui/adapter-solidtv/drag-scroll";
import { nearestVisible } from "@tv-ui/adapter-solidtv/focus-entry";
import { focusVisible } from "@tv-ui/adapter-solidtv/focus-visible";
import { touch } from "@tv-ui/adapter-solidtv/touch";
import { darkTheme, usePointer } from "@tv-ui/component";
import { App } from "./App";
import { Router, appRoot } from "./router";

Config.rendererOptions = { appWidth: stage.width, appHeight: stage.height, deviceLogicalPixelRatio: stage.ratio, devicePhysicalPixelRatio: stage.pixelRatio };
Config.fontSettings.fontFamily = darkTheme.typography.fontFamily;

// `reveal` brings the focus into view however it lands (focus given back to a far card) and lets a long
// grid make only the rows near the view; a TV needs it too. `scroll` gives the desktop's scroll bars (see ./scrollbars) the mouse and the wheel; `dragScroll`
// lets the mouse or a finger drag the lists whose bar asks for it (the desktop's and the phone's do).
// On anything with a touch screen (a phone, a tablet, a laptop with a touch screen beside its mouse),
// `touch` makes a finger work as in a native app: a tap presses with no hover look, a swipe scrolls and
// glides, and the page neither pans nor zooms; the mouse goes on working beside it. A TV gets neither.
// `nearestVisible`: after the pointer scrolled a rail, a grid or the page, a key into it lands on the
// card that shows nearest the focus instead of scrolling back to the one the list remembered, and an
// arrow from a row scrolled out of view focuses the nearest row that shows, with no jump back.
// `focusVisible`: while the mouse or a finger is in use the focus ring hides (focus stays put), and the
// next key shows it again. It runs only once the pointer moves: a TV remote's keys never hide it.
const extensions = [reveal, hover, scroll, dragScroll, nearestVisible, focusVisible, ...(hasTouch() ? [touch] : [])];
const { render, renderer } = createRendererWith(extensions, undefined, "app");
registerDefaultShaders(renderer as Parameters<typeof registerDefaultShaders>[0]);

// Roboto 400 from public/fonts: an MSDF atlas for WebGL, the web font for the Canvas2D fallback.
const fonts = `${appRoot}fonts/Roboto-Regular`;
const family = darkTheme.typography.fontFamily;
if ("getCapabilities" in renderer && renderer.getCapabilities().renderMode === "canvas") {
  await renderer.loadFont("canvas", { fontFamily: family, fontUrl: `${fonts}.woff` });
} else {
  await loadFonts([{ type: "msdf", fontFamily: family, atlasUrl: `${fonts}.png`, atlasDataUrl: `${fonts}.json` }]);
}

// Arrows, Enter and Backspace belong to the remote: keep the browser from scrolling or navigating.
addEventListener("keydown", (e) => {
  if (e.key.startsWith("Arrow") || e.key === "Enter" || e.key === " " || e.key === "Backspace") e.preventDefault();
});

render(() => {
  useFocusManager();
  setupDesktop();
  // A mouse or a pointer remote works too: hover shows a hover look and leaves the key focus alone,
  // a click focuses and presses, the wheel scrolls what has a scroll bar and steps the other lists.
  usePointer();
  return <Router>{(props) => <App>{props.children}</App>}</Router>;
});

// For end-to-end checks: the focused node.
Object.assign(globalThis, { __active: activeElement });
