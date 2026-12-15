import type { LiveSource, LiveTextureSource } from "../host";

/**
 * A pixel source an app draws into: give it to one or more `LiveTexture` components, and call
 * `update()` after each change. Nothing is uploaded between two updates.
 *
 * ```tsx
 * const preview = createLiveSource(canvas);
 * <LiveTexture source={preview} width={960} height={540} />;
 * drawFrame(canvas);
 * preview.update();
 * ```
 */
export function createLiveSource(source: LiveTextureSource | null = null): LiveSource {
  let current = source;
  const listeners = new Set<() => void>();
  return {
    get source() {
      return current;
    },
    update(next) {
      if (next !== undefined) current = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

/** Whether `source` is a {@link LiveSource}, and not the pixels themselves. */
export const isLiveSource = (source: LiveSource | LiveTextureSource): source is LiveSource => "subscribe" in source;

type Frames = (callback: (time: number) => void) => () => void;

const isVideo = (source: LiveTextureSource): source is HTMLVideoElement => "videoWidth" in source;

/**
 * Calls `update` whenever `source` has new pixels by itself, and returns what stops it. A video: at
 * each frame it presents (`requestVideoFrameCallback`; where a browser has none, at each drawn frame
 * its time moved), so a paused one costs nothing, and once it can draw, has sought or has another
 * size. An image that still loads: once it has. With `every`, any source: at every frame drawn.
 */
export function followSource(source: LiveTextureSource, every: boolean, frames: Frames, update: () => void): () => void {
  const stops: (() => void)[] = [];
  const on = (target: EventTarget, ...types: string[]) => {
    for (const type of types) {
      target.addEventListener(type, update);
      stops.push(() => target.removeEventListener(type, update));
    }
  };
  if (isVideo(source)) {
    on(source, "loadeddata", "seeked", "resize");
    if (every) {
      if (typeof source.requestVideoFrameCallback === "function") {
        let handle = 0;
        const next = () => {
          handle = source.requestVideoFrameCallback(() => {
            next();
            update();
          });
        };
        next();
        stops.push(() => source.cancelVideoFrameCallback(handle));
      } else {
        let time = -1;
        stops.push(
          frames(() => {
            if (source.currentTime === time) return;
            time = source.currentTime;
            update();
          }),
        );
      }
    }
  } else {
    if ("naturalWidth" in source && !source.complete) on(source, "load");
    if (every) stops.push(frames(update));
  }
  return () => {
    for (const stop of stops) stop();
  };
}
