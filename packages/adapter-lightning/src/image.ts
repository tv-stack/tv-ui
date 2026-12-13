// The image extension: the kit's `Image` host component (what Image, Avatar and Icon draw pictures
// with), drawn natively by @lightningjs/renderer's ImageTexture (`resizeMode`, SVG, color tint,
// `loaded` and `failed` events). Opt-in: `render(app, renderer, { extensions: [image] })`, from
// `@tv-ui/adapter-lightning/image`.
import { createRenderEffect, onCleanup, untrack, type Element } from "solid-js";
import type { HostAdapter, HostAdapterExtension, HostImageProps } from "@tv-ui/base";
import { call, internalOf, resolveSrc } from "./kit";

interface Payload {
  type?: string;
  dimensions?: { w: number; h: number };
  error?: Error;
}

/** Adds `Image`: what the kit's Image, Avatar and Icon draw pictures with. */
export const image: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  function Image(props: HostImageProps & Record<string, any>): Element {
    return untrack(() => {
      const node = k.createBox(0xffffffff);
      const m = k.made("image", props, node);
      k.styleBox(node, m, props);
      const onLoaded = (_n: unknown, payload: Payload) => {
        const size = payload?.dimensions;
        if (payload?.type === "texture" && size) call(() => props.onLoad?.({ width: size.w, height: size.h }));
      };
      const onFailed = (_n: unknown, payload: Payload) => {
        call(() => props.onError?.(payload?.error ?? new Error("image failed to load")));
      };
      node.on("loaded", onLoaded);
      node.on("failed", onFailed);
      onCleanup(() => {
        node.off("loaded", onLoaded);
        node.off("failed", onFailed);
      });
      createRenderEffect(
        () => [props.src, !!props.svg, props.fit ?? "fill"] as const,
        ([src, svg, fit]) => {
          const isSvg = svg || (!!src && (/\.svg(\?|#|$)/i.test(src) || src.startsWith("data:image/svg")));
          const nextType = isSvg ? "svg" : null;
          if (node.imageType !== nextType) {
            node.src = null;
            node.imageType = nextType;
          }
          node.textureOptions = fit === "contain" || fit === "cover" ? { resizeMode: { type: fit } } : {};
          node.src = resolveSrc(src);
        },
      );
      return node as unknown as Element;
    });
  }
  return { ...adapter, Image: Image as HostAdapter["Image"] };
};
