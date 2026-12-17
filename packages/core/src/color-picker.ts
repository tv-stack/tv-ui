// HSV, HSL and Hex color conversion math for ColorPicker. Plain functions, no Solid.
import type { Color } from "./tokens";
import { colorToRgba } from "./color";
import { padStart } from "./compat";

/** Hue (`0..360`), Saturation (`0..1`), Value/Brightness (`0..1`), Alpha (`0..1`). */
export interface HsvColor {
  h: number;
  s: number;
  v: number;
  a: number;
}

/** Hue (`0..360`), Saturation (`0..1`), Lightness (`0..1`), Alpha (`0..1`). */
export interface HslColor {
  h: number;
  s: number;
  l: number;
  a: number;
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
const wrapHue = (h: number) => {
  if (!Number.isFinite(h)) return 0;
  const m = h % 360;
  return m < 0 ? m + 360 : m;
};
const hex2 = (c: number) => padStart(Math.round(clamp01(c) * 255).toString(16), 2, "0");

/** Converts normalized `[r, g, b, a]` channels (each `0..1`) to an 8-digit `#rrggbbaa` {@link Color}. */
export function rgbaToColor(r: number, g: number, b: number, a = 1): Color {
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${hex2(a)}`;
}

/** Clamps and wraps an {@link HsvColor} safely (non-finite values default to 0). */
export function normalizeHsv(hsv: HsvColor): HsvColor {
  return { h: wrapHue(hsv.h), s: clamp01(hsv.s), v: clamp01(hsv.v), a: clamp01(hsv.a) };
}

/** Converts an {@link HsvColor} to an 8-digit `#rrggbbaa` {@link Color}. */
export function hsvToColor(hsv: HsvColor): Color {
  const { h, s, v, a } = normalizeHsv(hsv);
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbaToColor(r + m, g + m, b + m, a);
}

/** Converts an 8-digit `#rrggbbaa` {@link Color} to {@link HsvColor}. */
export function colorToHsv(color: Color): HsvColor {
  const [r, g, b, a] = colorToRgba(color);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  return { h: wrapHue(h), s: max === 0 ? 0 : d / max, v: max, a };
}

/** Converts {@link HsvColor} to {@link HslColor}. */
export function hsvToHsl(hsv: HsvColor): HslColor {
  const s = clamp01(hsv.s);
  const v = clamp01(hsv.v);
  const l = v * (1 - s / 2);
  const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
  return { h: wrapHue(hsv.h), s: clamp01(sl), l: clamp01(l), a: clamp01(hsv.a) };
}

/** Converts {@link HslColor} to {@link HsvColor}. */
export function hslToHsv(hsl: HslColor): HsvColor {
  const s = clamp01(hsl.s);
  const l = clamp01(hsl.l);
  const v = l + s * Math.min(l, 1 - l);
  const sv = v === 0 ? 0 : 2 * (1 - l / v);
  return { h: wrapHue(hsl.h), s: clamp01(sv), v: clamp01(v), a: clamp01(hsl.a) };
}

/** Converts an {@link HslColor} to an 8-digit `#rrggbbaa` {@link Color}. */
export function hslToColor(hsl: HslColor): Color {
  return hsvToColor(hslToHsv(hsl));
}

/** Converts an 8-digit `#rrggbbaa` {@link Color} to {@link HslColor}. */
export function colorToHsl(color: Color): HslColor {
  return hsvToHsl(colorToHsv(color));
}

/**
 * Parses a hex color string (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, with or without leading `#`)
 * into a lowercase 8-digit `#rrggbbaa` {@link Color}, or returns `null` if invalid.
 */
export function parseHexColor(input: string, fallbackAlpha = 1): Color | null {
  const raw = input.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]+$/.test(raw)) return null;
  if (raw.length === 3) {
    const [r, g, b] = raw;
    return `#${r}${r}${g}${g}${b}${b}${hex2(fallbackAlpha)}`.toLowerCase() as Color;
  }
  if (raw.length === 4) {
    const [r, g, b, a] = raw;
    return `#${r}${r}${g}${g}${b}${b}${a}${a}`.toLowerCase() as Color;
  }
  if (raw.length === 6) {
    return `#${raw}${hex2(fallbackAlpha)}`.toLowerCase() as Color;
  }
  if (raw.length === 8) {
    return `#${raw}`.toLowerCase() as Color;
  }
  return null;
}

/** Formats an 8-digit `#rrggbbaa` {@link Color} as `#RRGGBB` or `#RRGGBBAA` (uppercase). */
export function formatHexColor(color: Color, includeAlpha = true): string {
  const clean = color.toUpperCase();
  return includeAlpha ? clean : clean.slice(0, 7);
}

/** Pure spectrum colors across `[0, 360)` for rendering a hue bar with plain boxes. */
export function hueStops(steps = 24): Color[] {
  const count = Math.max(6, Math.round(steps));
  const out: Color[] = [];
  for (let i = 0; i < count; i++) out.push(hsvToColor({ h: (i / count) * 360, s: 1, v: 1, a: 1 }));
  return out;
}

/** Accessible label for a color picker: `"Fill color, #3B82F6FF"`. */
export function colorPickerLabel(label: string, color: Color, includeAlpha = true): string {
  const hex = formatHexColor(color, includeAlpha);
  return label ? `${label}, ${hex}` : hex;
}
