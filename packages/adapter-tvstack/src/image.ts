// The image extension: the kit's `Image` host component (what Image, Avatar and Icon draw pictures
// with), as under adapter-solidtv. Opt-in: `render(app, renderer, { extensions: [image] })`, from
// `@tv-ui/adapter-tvstack/image`. Renderer gaps it fills here (the pinned renderer has the first three
// since stack PR #13; this module gets simpler once it uses them): `fit` (`contain`, `cover`), `onLoad` and
// `onError` (the browser loads the image once more to learn them), and an SVG and a tint, which the
// renderer cannot draw (an SVG is drawn to a bitmap at the box's size times the stage's pixel ratio,
// a tint into the bitmap).
import { createRenderEffect, untrack, type Element } from "solid-js";
import { Node } from "@tv-stack/renderer";
import type { HostAdapter, HostAdapterExtension, HostImageProps } from "@tv-ui/base";
import { KitNode, call, internalOf, probeImage } from "./kit";
import { globalScope } from "@tv-ui/core";

/** Adds `Image`: what the kit's Image, Avatar and Icon draw pictures with. */
export const image: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  function Image(props: HostImageProps & Record<string, any>): Element {
    return untrack(() => {
      const node = new KitNode();
      const picture = new Node();
      const m = k.made("image", props, node);
      node.insert(picture);
      k.styleBox(node, m, props);
      let natural: { width: number; height: number } | null = null;
      let fitMode: "fill" | "contain" | "cover" = "fill";
      let current: string | undefined;
      const fit = () => {
        node.clip = fitMode === "cover";
        picture.radius = node._radius;
        if (!natural || fitMode === "fill") return picture.set({ x: 0, y: 0, w: node._w, h: node._h });
        const s = (fitMode === "contain" ? Math.min : Math.max)(node._w / natural.width, node._h / natural.height);
        const w = natural.width * s;
        const h = natural.height * s;
        picture.set({ x: (node._w - w) / 2, y: (node._h - h) / 2, w, h });
      };
      // A node's color is a fill drawn under its image, never a tint: the picture keeps no color (a
      // tinted icon would show a square), and a tint is drawn into the bitmap here.
      let loaded: { img: HTMLImageElement; src: string; svg: boolean } | null = null;
      let tint = "#ffffffff";
      const paint = () => {
        if (!loaded) return;
        const { img, src, svg } = loaded;
        const plain = /^#ffffff(ff)?$/i.test(tint);
        // An SVG is drawn at its box's size times the device pixels per stage pixel (never below 1),
        // as @solidtv/renderer draws one, so thin strokes stay sharp on a high-density screen.
        const ratio = svg ? Math.max(1, k.stage.ratio ?? globalScope.devicePixelRatio ?? 1) : 1;
        if (svg || !plain) picture.src = rasterize(img, svg ? Math.ceil(picture._w * ratio) : img.naturalWidth || picture._w, svg ? Math.ceil(picture._h * ratio) : img.naturalHeight || picture._h, plain ? null : tint) ?? src;
        else picture.src = src;
      };
      createRenderEffect(
        () => [props.src, !!props.svg, props.width ?? props.style?.width, props.height ?? props.style?.height, props.fit ?? "fill"] as const,
        ([src, svg, , , mode]) => {
          current = src;
          fitMode = mode;
          natural = null;
          loaded = null;
          fit();
          picture.src = null;
          if (!src) return;
          const isSvg = svg || /\.svg(\?|#|$)/i.test(src) || src.startsWith("data:image/svg");
          if (!isSvg && /^#ffffff(ff)?$/i.test(tint)) picture.src = src;
          probeImage(
            src,
            (img) => {
              if (current !== src) return;
              natural = { width: img.naturalWidth || node._w, height: img.naturalHeight || node._h };
              fit();
              loaded = { img, src, svg: isSvg };
              paint();
              call(() => props.onLoad?.(natural!));
            },
            () => current === src && call(() => props.onError?.(new Error(`image failed to load: ${src}`))),
          );
        },
      );
      createRenderEffect(
        () => (props.color ?? props.style?.color ?? "#ffffffff") as string,
        (color) => {
          if (color === tint) return;
          tint = color;
          paint();
        },
      );
      return node as unknown as Element;
    });
  }
  return { ...adapter, Image: Image as HostAdapter["Image"] };
};

/**
 * Draws `img` to a bitmap of `w` by `h`, multiplied by `tint` when one is given (its alpha kept), as
 * a data URL. Null when the canvas cannot be read back (a cross-origin image without CORS).
 */
function rasterize(img: HTMLImageElement, w: number, h: number, tint: string | null = null): string | null {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const g = canvas.getContext("2d");
  if (!g) return null;
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  if (tint) {
    // The tint multiplies the colors, then the image's own alpha (times the tint's) cuts it out again.
    g.globalCompositeOperation = "multiply";
    g.fillStyle = tint.length === 9 ? tint.slice(0, 7) : tint;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.globalCompositeOperation = "destination-in";
    g.globalAlpha = tint.length === 9 ? Number.parseInt(tint.slice(7), 16) / 255 : 1;
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
  }
  try {
    return canvas.toDataURL();
  } catch {
    return null;
  }
}
