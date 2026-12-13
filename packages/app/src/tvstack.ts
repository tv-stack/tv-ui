// The app's start on @tv-ui/adapter-tvstack: @tv-stack/renderer on the stage (./stage), the theme's
// font, the pointer and the browser setup. One call:
//
//   const { render } = await startTvStack();
//   render(() => <AppFrame><Home /></AppFrame>);
import { createRenderer, type Renderer, type RendererOptions } from "@tv-stack/renderer";
import { render as renderTvStack, type TvStackOptions } from "@tv-ui/adapter-tvstack";
import { usePointer, type HostAdapterExtension } from "@tv-ui/base";
import { darkTheme } from "@tv-ui/component";
import type { Element } from "solid-js";
import { appRoot, setupBrowser, type BrowserOptions } from "./browser";
import { stage as defaultStage, type Stage } from "./stage";

/**
 * The adapter's extensions an app gets by default. @tv-ui/adapter-tvstack builds focus, scopes,
 * overlays, images and the pointer into its core today, so the list is empty; it takes the same set
 * as `solidTVDefaults` as the adapter splits them into extensions.
 */
export function tvStackDefaults(): HostAdapterExtension[] {
  return [];
}

export interface TvStackStartOptions {
  /** The app's theme: its font family is the adapter's default. Default `darkTheme`. */
  theme?: { typography: { fontFamily: string }; colors: { background: string } };
  /** The stage to draw. Default this window's (`stage` from `@tv-ui/app`). */
  stage?: Stage;
  /** The font's web font (`.woff`), loaded before the app draws: Canvas2D draws the text. Default `fonts/Roboto-Regular.woff` under `root`. */
  fontUrl?: string;
  /** The URL the app is served from, ending in "/": where the default font is. Default `appRoot()`. */
  root?: string;
  /** Replaces the default extensions (see {@link tvStackDefaults}). */
  extensions?: readonly HostAdapterExtension[];
  /** Extensions to add after the defaults. */
  add?: readonly HostAdapterExtension[];
  /** The adapter's own options (announcer, animate, scrollDuration). */
  adapter?: Omit<TvStackOptions, "fontFamily">;
  /** @tv-stack/renderer's own options (budgets, workers). The stage's size, ratio and canvas are the start's. */
  renderer?: Omit<RendererOptions, "width" | "height" | "ratio">;
  /** The browser setup (`setupBrowser`); `false` leaves the browser alone. */
  browser?: BrowserOptions | false;
  /** The mouse, a pointer remote and a finger (`usePointer`). Default `true`. */
  pointer?: boolean;
  /** The element (or its id) the canvas goes in. Default `"app"`, else the body. */
  target?: HTMLElement | string;
}

/**
 * Starts @tv-stack/renderer for the app's stage, its canvas covering the window, and loads the font.
 * Resolves to `render`, which mounts the app with the pointer and the browser setup, and the renderer.
 */
export async function startTvStack(options: TvStackStartOptions = {}) {
  const stage = options.stage ?? defaultStage;
  const theme = options.theme ?? darkTheme;
  const family = theme.typography.fontFamily;
  const fontUrl = options.fontUrl ?? `${options.root ?? appRoot()}fonts/Roboto-Regular.woff`;
  const font = new FontFace(family, `url(${fontUrl})`);
  document.fonts.add(await font.load());

  const target = typeof options.target === "string" ? document.getElementById(options.target) : (options.target ?? document.getElementById("app"));
  const renderer: Renderer = createRenderer({
    clearColor: theme.colors.background,
    ...options.renderer,
    target: target ?? document.body,
    width: stage.width,
    height: stage.height,
    ratio: stage.ratio * stage.pixelRatio,
  });
  const canvas = (renderer as { canvas?: HTMLCanvasElement }).canvas;
  if (canvas) Object.assign(canvas.style, { width: `${stage.width * stage.ratio}px`, height: `${stage.height * stage.ratio}px` });

  const extensions = [...(options.extensions ?? tvStackDefaults()), ...(options.add ?? [])];
  const render = (app: () => Element) => {
    const adapterOptions = { ...options.adapter, fontFamily: family, extensions } as TvStackOptions;
    const mounted = renderTvStack(
      () => {
        if (options.browser !== false) setupBrowser(options.browser);
        if (options.pointer !== false) usePointer();
        return app();
      },
      renderer,
      adapterOptions,
    );
    // For end-to-end checks: the focused node.
    Object.assign(globalThis, { __active: () => mounted.activeNode?.() ?? null, __app: mounted, __renderer: renderer });
    return mounted;
  };
  return { render, renderer, stage };
}
