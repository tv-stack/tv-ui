// Opt-in reactive viewport resizing: `createRendererWith([liveViewport], options, target)`, from
// `@tv-ui/adapter-solidtv/live-viewport`. Pair with `@tv-ui/app/viewport`'s `createViewport` so
// desktop apps can resize without reloading the page; TV apps pay nothing for it.
import { createSignal, runWithOwner } from "solid-js";
import type { HostAdapterExtension } from "@tv-ui/base";
import { viewport, viewportHook } from "./viewport";

/** Adds reactive `viewport()` subscription and `setViewport(width, height)` to the solidtv adapter. */
export const liveViewport: HostAdapterExtension = (adapter) => {
  const [size, setSize] = runWithOwner(null, () => createSignal<{ width: number; height: number } | null>(null))!;
  // Subscribes callers on the very first `viewport()` read before any `setViewport()` call.
  viewportHook.read = size;
  return {
    ...adapter,
    viewport,
    setViewport(width: number, height: number) {
      runWithOwner(null, () => setSize({ width, height }));
    },
  };
};
