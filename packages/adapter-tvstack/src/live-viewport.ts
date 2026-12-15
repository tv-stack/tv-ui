// Opt-in reactive viewport resizing: `render(app, renderer, { extensions: [liveViewport] })`, from
// `@tv-ui/adapter-tvstack/live-viewport`. Pair with `@tv-ui/app/viewport`'s `createViewport` so
// desktop apps can resize without reloading the page; TV apps pay nothing for it.
import { createSignal } from "solid-js";
import type { HostAdapterExtension } from "@tv-ui/base";
import { call, internalOf } from "./kit";

/** Adds reactive `viewport()` subscription and `setViewport(width, height)` to the tvstack adapter. */
export const liveViewport: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  const [size, setSize] = createSignal<{ width: number; height: number } | null>(null, { ownedWrite: true });
  // Subscribes callers on the very first `viewport()` read before any `setViewport()` call.
  k.viewport = () => size() ?? { width: k.stage.width, height: k.stage.height };
  return {
    ...adapter,
    viewport: () => k.viewport(),
    setViewport(width: number, height: number) {
      call(() => setSize({ width, height }));
      k.flushLayout();
    },
  };
};
