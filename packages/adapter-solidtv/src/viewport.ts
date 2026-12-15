// The stage's size, which blocks lay out to (`useViewport`), and menus and dialogs place themselves on.
import { createSignal, runWithOwner } from "solid-js";
import { Config, rootNode } from "@solidtv/solid";

let signal: ReturnType<typeof createSignal<{ width: number; height: number } | null>> | undefined;
const tracked = () => (signal ??= runWithOwner(null, () => createSignal<{ width: number; height: number } | null>(null))!);

/** Updates the reactive stage size reported by {@link viewport}, for apps that resize without reloading. */
export function setViewport(width: number, height: number): void {
  const [, set] = tracked();
  runWithOwner(null, () => set({ width, height }));
}

/**
 * The stage's size: any live size set through {@link setViewport}, else the app's top node, else
 * the renderer's options, else 1920x1080.
 */
export function viewport(): { width: number; height: number } {
  const live = signal?.[0]();
  if (live) return live;
  const options = Config.rendererOptions as { appWidth?: number; appHeight?: number } | undefined;
  return {
    width: rootNode?.width || options?.appWidth || 1920,
    height: rootNode?.height || options?.appHeight || 1080,
  };
}
