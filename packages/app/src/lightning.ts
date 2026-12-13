// The app's start on @tv-ui/adapter-lightning: @lightningjs/renderer on the stage (./stage), WebGL
// with Canvas2D fallback, the theme's font (MSDF for WebGL, web font for Canvas2D), the pointer and
// the browser setup. One call:
//
//   const { render } = await startLightning();
//   render(() => <AppFrame><Home /></AppFrame>);
import { RendererMain, type RendererMainSettings } from "@lightningjs/renderer";
import { SdfTextRenderer, WebGlRenderer } from "@lightningjs/renderer/webgl";
import { CanvasRenderer, CanvasTextRenderer } from "@lightningjs/renderer/canvas";
import { render as renderLightning, type LightningOptions, type Stage as LightningStage } from "@tv-ui/adapter-lightning";
import { focusScope } from "@tv-ui/adapter-lightning/focus-scope";
import { hover } from "@tv-ui/adapter-lightning/hover";
import { reveal } from "@tv-ui/adapter-lightning/reveal";
import { scroll } from "@tv-ui/adapter-lightning/scroll";
import { dragScroll } from "@tv-ui/adapter-lightning/drag-scroll";
import { nearestVisible } from "@tv-ui/adapter-lightning/focus-entry";
import { focusVisible } from "@tv-ui/adapter-lightning/focus-visible";
import { touch } from "@tv-ui/adapter-lightning/touch";
import { usePointer, type HostAdapterExtension } from "@tv-ui/base";
import { darkTheme } from "@tv-ui/component";
import { colorToNumber, type Color } from "@tv-ui/core";
import type { Element } from "solid-js";
import { appRoot, setupBrowser, type BrowserOptions } from "./browser";
import { hasTouch, stage as defaultStage, type Stage } from "./stage";

/** The default extensions, by name, as on @tv-ui/adapter-solidtv (`SolidTVDefault`). */
export type LightningDefault = "focusScope" | "reveal" | "hover" | "scroll" | "dragScroll" | "nearestVisible" | "focusVisible" | "touch";

/**
 * The adapter's extensions an app gets by default, the same as `solidTVDefaults` and
 * `tvStackDefaults` and in the same order: `focusScope`, `reveal`, `hover`, `scroll`, `dragScroll`,
 * `nearestVisible`, `focusVisible`, and `touch` on anything with a touch screen.
 */
export function lightningDefaults(off: readonly LightningDefault[] = []): HostAdapterExtension[] {
  const all: [LightningDefault, HostAdapterExtension][] = [
    ["focusScope", focusScope],
    ["reveal", reveal],
    ["hover", hover],
    ["scroll", scroll],
    ["dragScroll", dragScroll],
    ["nearestVisible", nearestVisible],
    ["focusVisible", focusVisible],
    ["touch", touch],
  ];
  return all.filter(([name]) => !off.includes(name) && (name !== "touch" || hasTouch())).map(([, ext]) => ext);
}

/** A font as the app's start loads it. */
export interface LightningFont {
  /** The family name the theme's text asks for. Default the theme's `typography.fontFamily`. */
  family?: string;
  /**
   * The font's files without their extension: `<url>.json` and `<url>.png` (MSDF atlas, for WebGL)
   * and `<url>.woff` (for Canvas2D). Default `fonts/Roboto-Regular` under `root`.
   */
  url?: string;
}

export interface LightningStartOptions {
  /** The app's theme: its font family is the adapter's default and its background the clear color. Default `darkTheme`. */
  theme?: { typography: { fontFamily: string }; colors: { background: Color } };
  /** The stage to draw. Default this window's (`stage` from `@tv-ui/app`). */
  stage?: Stage;
  /** The fonts to load before the app draws. Default one: the theme's family from {@link LightningFont.url}. */
  fonts?: readonly LightningFont[];
  /** The URL the app is served from, ending in "/": where the default font is. Default `appRoot()`. */
  root?: string;
  /** Default extensions to leave out, by name: `off: ["touch", "focusVisible"]`. Their code stays in the bundle. */
  off?: readonly LightningDefault[];
  /** Replaces the default extensions (see {@link lightningDefaults}): only these apply. */
  extensions?: readonly HostAdapterExtension[];
  /** Extensions to add after the defaults (`overlay`, `image`, `clipboard`, ...). */
  add?: readonly HostAdapterExtension[];
  /** The adapter's own options (announcer, animate, scrollDuration). */
  adapter?: Omit<LightningOptions, "fontFamily">;
  /** `@lightningjs/renderer`'s own settings. Stage size and pixel ratios are the start's. */
  renderer?: Partial<Omit<RendererMainSettings, "appWidth" | "appHeight" | "deviceLogicalPixelRatio" | "devicePhysicalPixelRatio">>;
  /** The browser setup (`setupBrowser`); `false` leaves the browser alone. */
  browser?: BrowserOptions | false;
  /** The mouse, a pointer remote and a finger (`usePointer`). Default `true`. */
  pointer?: boolean;
  /** The element (or its id) the canvas goes in. Default `"app"`, else the body. */
  target?: HTMLElement | string;
}

function hasWebGl(): boolean {
  if (typeof document === "undefined") return false;
  const probe = document.createElement("canvas").getContext("webgl");
  if (!probe) return false;
  probe.getExtension("WEBGL_lose_context")?.loseContext();
  return true;
}

/**
 * Starts `@lightningjs/renderer` for the app's stage (WebGL when available, else Canvas2D) and
 * preloads its fonts. Resolves to `render`, which mounts the app with the pointer and browser setup,
 * and the renderer.
 */
export async function startLightning(options: LightningStartOptions = {}) {
  const stage = options.stage ?? defaultStage;
  const theme = options.theme ?? darkTheme;
  const family = theme.typography.fontFamily;
  const useWebGl = options.renderer?.renderEngine ? options.renderer.renderEngine === WebGlRenderer : hasWebGl();

  const target = typeof options.target === "string" ? (document.getElementById(options.target) ?? document.body) : (options.target ?? document.getElementById("app") ?? document.body);
  const renderer = new RendererMain(
    {
      clearColor: colorToNumber(theme.colors.background),
      renderEngine: useWebGl ? WebGlRenderer : CanvasRenderer,
      fontEngines: useWebGl ? [SdfTextRenderer, CanvasTextRenderer] : [CanvasTextRenderer],
      ...options.renderer,
      appWidth: stage.width,
      appHeight: stage.height,
      deviceLogicalPixelRatio: stage.ratio,
      devicePhysicalPixelRatio: stage.pixelRatio,
    },
    target,
  );

  const root = options.root ?? appRoot();
  for (const font of options.fonts ?? [{}]) {
    const fontFamily = font.family ?? family;
    const url = font.url ?? `${root}fonts/Roboto-Regular`;
    if (useWebGl) await renderer.stage.preloadFont("sdf", { fontFamily, atlasUrl: `${url}.png`, atlasDataUrl: `${url}.json` });
    else await renderer.stage.preloadFont("canvas", { fontFamily, fontUrl: `${url}.woff` });
  }

  const extensions = [...(options.extensions ?? lightningDefaults(options.off)), ...(options.add ?? [])];
  const render = (app: () => Element) => {
    const adapterOptions = { ...options.adapter, fontFamily: family, extensions } as LightningOptions;
    const mounted = renderLightning(
      () => {
        if (options.browser !== false) setupBrowser(options.browser);
        if (options.pointer !== false) usePointer();
        return app();
      },
      renderer as unknown as LightningStage,
      adapterOptions,
    );
    Object.assign(globalThis, { __active: () => mounted.activeNode?.() ?? null, __app: mounted, __renderer: renderer });
    return mounted;
  };
  return { render, renderer, stage };
}
