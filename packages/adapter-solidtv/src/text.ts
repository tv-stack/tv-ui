// Text for the solidtv adapter: measurement. Key events and the platform's text entry are the
// DOM helpers of @tv-ui/base, shared with the other adapters.
import { Config, getRenderer } from "@solidtv/solid";
import type { TextFont } from "@tv-ui/base";

export { toHostKey, openTextInput, type KeyLike } from "@tv-ui/base";

let context2d: CanvasRenderingContext2D | null | undefined;

/**
 * The width of `text` as @solidtv/renderer lays it out (its SDF or canvas font metrics), in stage
 * pixels. Before the font has loaded, and under the DOM renderer, a canvas measures it instead;
 * with no canvas at all, an estimate of half the font size per character.
 */
export function measureText(text: string, font: TextFont): number {
  if (text === "") return 0;
  const fontFamily = font.fontFamily ?? (Config.fontSettings.fontFamily as string | undefined) ?? "sans-serif";
  const fontSize = font.fontSize ?? (Config.fontSettings.fontSize as number | undefined) ?? 30;
  const renderer = getRenderer() as { measureText?: (props: object) => { w: number } | null } | undefined;
  const measured = typeof renderer?.measureText === "function" ? renderer.measureText({ text, fontFamily, fontSize }) : null;
  if (measured) return measured.w;
  if (context2d === undefined) {
    context2d =
      typeof document !== "undefined" && typeof document.createElement === "function" ? (document.createElement("canvas").getContext?.("2d") ?? null) : null;
  }
  if (context2d) {
    context2d.font = `${fontSize}px ${fontFamily}`;
    return context2d.measureText(text).width;
  }
  return [...text].length * fontSize * 0.5;
}
