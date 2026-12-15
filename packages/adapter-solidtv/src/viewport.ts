// The stage's size, which blocks lay out to (`useViewport`), and menus and dialogs place themselves on.
import { Config, rootNode } from "@solidtv/solid";

/** Hook filled by the opt-in `liveViewport` extension (`./live-viewport`) for reactive resizes. */
export const viewportHook: { read?: () => { width: number; height: number } | null } = {};

/**
 * The stage's size: any live size from `liveViewport`, else the app's top node, else the
 * renderer's options, else 1920x1080. Fixed on a TV unless `liveViewport` is installed.
 */
export function viewport(): { width: number; height: number } {
  const live = viewportHook.read?.();
  if (live) return live;
  const options = Config.rendererOptions as { appWidth?: number; appHeight?: number } | undefined;
  return {
    width: rootNode?.width || options?.appWidth || 1920,
    height: rootNode?.height || options?.appHeight || 1080,
  };
}
