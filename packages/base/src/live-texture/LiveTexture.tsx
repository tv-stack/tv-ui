import { Show, createEffect, createMemo, omit, type Element } from "solid-js";
import { Box, HostLiveTexture, useHasLiveTexture, useHost, type BoxProps, type ImageFit, type LiveSource, type LiveTextureSource, type OmitProps } from "../host";
import { createLiveSource, followSource, isLiveSource } from "./live-source";

export interface LiveTextureProps extends OmitProps<BoxProps, "children"> {
  /**
   * The pixels to draw: a canvas, an `OffscreenCanvas`, an `ImageBitmap`, a video or a loaded image,
   * or a {@link LiveSource} (`createLiveSource`) whose `update()` says when they changed. `null` or
   * `undefined` draws the fallback.
   */
  source?: LiveSource | LiveTextureSource | null;
  /** How the pixels fill the box. Default `"contain"`: all of them show, in their own shape. */
  fit?: ImageFit;
  /**
   * Uploads the source by itself, with no `update()`: a video at each frame it presents, anything
   * else at every frame the platform draws. Default `true` for a video (a paused one costs nothing),
   * `false` for the rest.
   */
  live?: boolean;
  /** What the picture shows: kept for the app's own label (a LiveTexture is not focusable and is not announced). */
  alt?: string;
  /** Drawn in place of the pixels when there is no source, or the adapter draws no live textures. */
  fallback?: Element;
}

/**
 * Live pixels in a box: the page's own canvas, bitmap or video, drawn by the renderer with the rest of
 * the app, fitted with `fit` and with its corners rounded by `radius`. The box's `color` shows around
 * and under them. They are uploaded in place when they change and freed when the box unmounts. Not
 * focusable: to press it, put it in a Button. Needs the adapter's `liveTexture` extension.
 */
export function LiveTexture(props: LiveTextureProps) {
  const supported = useHasLiveTexture();
  const host = useHost();
  // Pixels given as they are get a source of their own, kept while they are the same.
  const source = createMemo(() => {
    const given = props.source;
    return !given ? null : isLiveSource(given) ? given : createLiveSource(given);
  });
  createEffect(
    () => {
      const live = supported ? source() : null;
      const pixels = live?.source;
      return live && pixels ? { live, pixels, every: props.live ?? "videoWidth" in pixels } : null;
    },
    (f) => {
      if (f) return followSource(f.pixels, f.every, (callback) => frames(host.frames?.bind(host), callback), () => f.live.update());
    },
  );
  const rest = omit(props, "source", "fit", "live", "alt", "fallback");
  return (
    <Box {...rest}>
      <Show when={supported && source()} fallback={props.fallback}>
        {(live) => (
          <HostLiveTexture
            source={live()}
            fit={props.fit ?? "contain"}
            width={props.width ?? props.style?.width}
            height={props.height ?? props.style?.height}
            radius={props.radius ?? props.style?.radius}
          />
        )}
      </Show>
    </Box>
  );
}

/** The adapter's frame clock, else the browser's. */
function frames(clock: ((callback: (time: number) => void) => () => void) | undefined, callback: (time: number) => void): () => void {
  if (clock) return clock(callback);
  let handle = 0;
  const step = (time: number) => {
    handle = requestAnimationFrame(step);
    callback(time);
  };
  handle = requestAnimationFrame(step);
  return () => cancelAnimationFrame(handle);
}
