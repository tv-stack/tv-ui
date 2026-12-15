// The app's start on @tv-ui/adapter-solidtv: the renderer on the stage (./stage), the theme's font,
// the shaders for rounded corners and borders, the focus manager, the pointer, the browser setup and
// the adapter's extensions an app wants by default. One call:
//
//   const { render } = await startSolidTV();
//   render(() => <Router>{(p) => <nav.Frame>{p.children}</nav.Frame>}</Router>);
import { Config, activeElement, loadFonts } from "@solidtv/solid";
import { useFocusManager, type KeyEventLike, type KeyEventTarget } from "@solidtv/solid/primitives";
import { registerDefaultShaders } from "@solidtv/solid/shaders";
import { isExternalTarget, usePointer, type HostAdapterExtension, type TargetFilter } from "@tv-ui/base";
import { darkTheme } from "@tv-ui/component";
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { hover } from "@tv-ui/adapter-solidtv/hover";
import { reveal } from "@tv-ui/adapter-solidtv/reveal";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { dragScroll } from "@tv-ui/adapter-solidtv/drag-scroll";
import { nearestVisible } from "@tv-ui/adapter-solidtv/focus-entry";
import { focusVisible } from "@tv-ui/adapter-solidtv/focus-visible";
import { touch } from "@tv-ui/adapter-solidtv/touch";
import { truncate } from "@tv-ui/adapter-solidtv/truncate";
import type { Element } from "solid-js";
import { appRoot, setupBrowser, type BrowserOptions } from "./browser";
import { hasTouch, stage as defaultStage, type Stage } from "./stage";

/** The default extensions, by name: what each one is for is on the `@tv-ui/app` docs page. */
export type SolidTVDefault = "focusScope" | "reveal" | "hover" | "scroll" | "dragScroll" | "nearestVisible" | "focusVisible" | "touch" | "truncate";

/**
 * The adapter's extensions an app gets by default, in the order they apply: `focusScope` (the focused
 * node and the kit's tree, for the focus memory and the frame's Back), `reveal` (focus that lands far
 * away is scrolled into view; a long grid makes only the rows near the view), `hover`, `scroll` (the
 * scroll bars, the wheel), `dragScroll` (a press or a swipe drags a list), `nearestVisible` (a key into
 * a list the pointer scrolled lands on what shows), `focusVisible` (the focus ring hides while the
 * pointer is in use), `touch` on anything with a touch screen, and `truncate` (text cut by `maxLines`
 * keeps every character that fits before the ellipsis). A TV runs none of the pointer's.
 */
export function solidTVDefaults(off: readonly SolidTVDefault[] = []): HostAdapterExtension[] {
  const all: [SolidTVDefault, HostAdapterExtension][] = [
    ["focusScope", focusScope],
    ["reveal", reveal],
    ["hover", hover],
    ["scroll", scroll],
    ["dragScroll", dragScroll],
    ["nearestVisible", nearestVisible],
    ["focusVisible", focusVisible],
    ["touch", touch],
    ["truncate", truncate],
  ];
  return all.filter(([name]) => !off.includes(name) && (name !== "touch" || hasTouch())).map(([, ext]) => ext);
}

/**
 * The renderer's options for `stage`, as {@link startSolidTV} sets them: the stage's size and pixel
 * ratios, and `textBaselineMode: "cap"`, which puts each text line's cap height in the middle of the
 * line, so a label is optically centered in its box (a button, a tag), as on @tv-stack/renderer.
 */
export function solidTVRendererOptions(stage: Stage) {
  return {
    appWidth: stage.width,
    appHeight: stage.height,
    deviceLogicalPixelRatio: stage.ratio,
    devicePhysicalPixelRatio: stage.pixelRatio,
    textBaselineMode: "cap" as const,
  };
}

/** A font as the app's start loads it. */
export interface AppFont {
  /** The family name the theme's text asks for. Default the theme's `typography.fontFamily`. */
  family?: string;
  /**
   * The font's files without their extension: `<url>.json` and `<url>.png` (an MSDF atlas, for WebGL)
   * and `<url>.woff` (for the Canvas2D fallback). Default `fonts/Roboto-Regular` under `root`, which the
   * Vite preset serves and copies into the build.
   */
  url?: string;
}

export interface SolidTVStartOptions {
  /** The app's theme: its font family is the renderer's default. Default `darkTheme`. */
  theme?: { typography: { fontFamily: string } };
  /** The stage to draw. Default this window's (`stage` from `@tv-ui/app`). */
  stage?: Stage;
  /** The fonts to load before the app draws. Default one: the theme's family from {@link AppFont.url}. */
  fonts?: readonly AppFont[];
  /** The URL the app is served from, ending in "/": where the default font is. Default `appRoot()`. */
  root?: string;
  /** Default extensions to leave out, by name: `off: ["touch", "focusVisible"]`. Their code stays in the bundle. */
  off?: readonly SolidTVDefault[];
  /** Replaces the default extensions: only these apply, so only their code is bundled with what you import. */
  extensions?: readonly HostAdapterExtension[];
  /** Extensions to add after the defaults (`overlay`, `image`, `clipboard`, ...). */
  add?: readonly HostAdapterExtension[];
  /** The browser setup (`setupBrowser`); `false` leaves the browser alone. */
  browser?: BrowserOptions | false;
  /**
   * Ignores keyboard, pointer and wheel events whose DOM target matches this filter (e.g. an
   * embedded DOM code editor). Applied to `setupBrowser`, `usePointer` and the focus manager.
   */
  ignoreTarget?: TargetFilter;
  /** The mouse, a pointer remote and a finger (`usePointer`). Default `true`. */
  pointer?: boolean;
  /** The element (or its id) the canvas goes in. Default `"app"`. */
  target?: HTMLElement | string;
}

function filteredDocument(ignoreTarget?: TargetFilter): KeyEventTarget | undefined {
  if (!ignoreTarget || typeof document === "undefined") return undefined;
  const map = new Map<(e: KeyEventLike) => void, (e: Event) => void>();
  return {
    addEventListener(type, listener) {
      const wrapped = (e: Event) => {
        if (!isExternalTarget(e.target, ignoreTarget)) listener(e as unknown as KeyEventLike);
      };
      map.set(listener, wrapped);
      document.addEventListener(type, wrapped);
    },
    removeEventListener(type, listener) {
      const wrapped = map.get(listener);
      if (!wrapped) return;
      map.delete(listener);
      document.removeEventListener(type, wrapped);
    },
  };
}

/**
 * Starts the renderer for the app's stage and loads its fonts. Resolves to `render`, which mounts the
 * app with the focus manager, the pointer and the browser setup, and the renderer.
 */
export async function startSolidTV(options: SolidTVStartOptions = {}) {
  const stage = options.stage ?? defaultStage;
  const family = (options.theme ?? darkTheme).typography.fontFamily;
  Config.rendererOptions = solidTVRendererOptions(stage);
  Config.fontSettings.fontFamily = family;
  const extensions = [...(options.extensions ?? solidTVDefaults(options.off)), ...(options.add ?? [])];
  const created = createRendererWith(extensions, undefined, options.target ?? "app");
  const { renderer } = created;
  registerDefaultShaders(renderer as Parameters<typeof registerDefaultShaders>[0]);

  const root = options.root ?? appRoot();
  const canvas = "getCapabilities" in renderer && renderer.getCapabilities().renderMode === "canvas";
  for (const font of options.fonts ?? [{}]) {
    const fontFamily = font.family ?? family;
    const url = font.url ?? `${root}fonts/Roboto-Regular`;
    if (canvas) await (renderer as { loadFont(kind: "canvas", o: object): Promise<void> }).loadFont("canvas", { fontFamily, fontUrl: `${url}.woff` });
    else await loadFonts([{ type: "msdf", fontFamily, atlasUrl: `${url}.png`, atlasDataUrl: `${url}.json` }]);
  }

  // For end-to-end checks: the focused node (its `announce` is its label).
  Object.assign(globalThis, { __active: activeElement });

  const ignoreTarget = options.ignoreTarget ?? (options.browser ? options.browser.ignoreTarget : undefined);
  const render = (app: () => Element) =>
    created.render(() => {
      useFocusManager(undefined, filteredDocument(ignoreTarget));
      if (options.browser !== false) setupBrowser(ignoreTarget ? { ...options.browser, ignoreTarget } : options.browser);
      if (options.pointer !== false) usePointer(ignoreTarget ? { ignoreTarget } : undefined);
      return app();
    });
  return { render, renderer, stage };
}
