// The canvas the Live Texture previews draw: a waveform with a playhead, made with the page's own 2D
// context, as an app's player or editor would draw its frames.
import { numberToColor, type Color } from "@tv-ui/core";

/** Colors of the drawing, from the frame's theme. */
export interface WaveColors {
  back: Color;
  bar: Color;
  played: Color;
}

export interface Wave {
  /** Null where there is no DOM (the preview tests). */
  canvas: HTMLCanvasElement | null;
  /** Draws the wave with the playhead at `at`, from 0 to 1. */
  draw(at: number): void;
}

const BARS = 48;
/** The height of bar `i`, from 0 to 1. */
const level = (i: number) => 0.2 + 0.75 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21));

export function createWave(width: number, height: number, colors: WaveColors): Wave {
  // A build may have turned the theme's colors into numbers, which a canvas does not take.
  const [back, bar, played] = [colors.back, colors.bar, colors.played].map(numberToColor) as [Color, Color, Color];
  const canvas = globalThis.document?.createElement?.("canvas") ?? null;
  if (canvas) Object.assign(canvas, { width, height });
  const draw = (at: number) => {
    const c = canvas?.getContext("2d");
    if (!c) return;
    c.fillStyle = back;
    c.fillRect(0, 0, width, height);
    const step = width / BARS;
    for (let i = 0; i < BARS; i++) {
      const h = level(i) * height * 0.8;
      c.fillStyle = (i + 1) / BARS <= at ? played : bar;
      c.fillRect(i * step + step * 0.2, (height - h) / 2, step * 0.6, h);
    }
    c.fillStyle = played;
    c.fillRect(Math.min(width - 4, at * width), 0, 4, height);
  };
  draw(0);
  return { canvas, draw };
}
