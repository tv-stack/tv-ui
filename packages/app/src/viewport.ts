// Reactive viewport resizing for desktop and fluid apps (`reloadOnResize: false`). Opt-in subpath
// `@tv-ui/app/viewport` (and re-exported from `@tv-ui/app`): an app that reloads on resize pays
// nothing for it.
import { createSignal, onCleanup, type Accessor } from "solid-js";
import { createStage, type Stage, type StageOptions } from "./stage";

export interface ViewportOptions extends StageOptions {
  /** Custom stage computation for the current window. Default: `createStage({ desktop })`. */
  compute?: () => Stage;
  /** Debounce window resize events in milliseconds. Default `0` (immediate). */
  debounce?: number;
  /** Called whenever the stage size, scale ratio or pixel ratio changes (e.g. to call `renderer.resize`). */
  onResize?: (stage: Stage) => void;
}

const sameStage = (a: Stage, b: Stage) =>
  a.width === b.width && a.height === b.height && a.ratio === b.ratio && a.pixelRatio === b.pixelRatio;

/**
 * Tracks the window's stage reactively without reloading the page (pair with
 * `browser: { reloadOnResize: false }`). Updates the returned signal and invokes `onResize`
 * whenever the stage dimensions or pixel ratio change. Call inside a reactive owner; cleans up its
 * resize listener automatically.
 */
export function createViewport(options: ViewportOptions = {}): Accessor<Stage> {
  const compute = options.compute ?? (() => createStage({ desktop: options.desktop }));
  let last = compute();
  const [current, setCurrent] = createSignal<Stage>(last, { ownedWrite: true });

  if (typeof addEventListener === "function") {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      const next = compute();
      if (sameStage(last, next)) return;
      last = next;
      setCurrent(next);
      options.onResize?.(next);
    };
    const onResize = () => {
      const delay = options.debounce ?? 0;
      if (delay <= 0) return update();
      clearTimeout(timer);
      timer = setTimeout(update, delay);
    };
    addEventListener("resize", onResize);
    onCleanup(() => {
      clearTimeout(timer);
      removeEventListener("resize", onResize);
    });
  }

  return current;
}

/**
 * Resizes a renderer that exposes a live `resize(width, height, ratio)` method (such as
 * `@tv-stack/renderer` with live resize support) and syncs its canvas CSS size. Returns `true` if
 * the renderer supported `resize`, or `false` otherwise.
 */
export function resizeRenderer(renderer: unknown, next: Stage): boolean {
  const r = renderer as {
    resize?: (width: number, height: number, ratio?: number) => void;
    canvas?: { style?: { width?: string; height?: string } };
  } | null;
  if (typeof r?.resize !== "function") return false;
  r.resize(next.width, next.height, next.ratio * next.pixelRatio);
  if (r.canvas?.style) {
    r.canvas.style.width = `${next.width * next.ratio}px`;
    r.canvas.style.height = `${next.height * next.ratio}px`;
  }
  return true;
}
