import { expect, test } from "vitest";
import { colorPickerLabel, colorToHsl, colorToHsv, formatHexColor, hslToColor, hsvToColor, hueStops, parseHexColor } from "./color-picker";

test("hsvToColor and colorToHsv round-trip primaries and grays", () => {
  expect(hsvToColor({ h: 0, s: 1, v: 1, a: 1 })).toBe("#ff0000ff");
  expect(hsvToColor({ h: 120, s: 1, v: 1, a: 1 })).toBe("#00ff00ff");
  expect(hsvToColor({ h: 240, s: 1, v: 1, a: 0.5 })).toBe("#0000ff80");
  expect(hsvToColor({ h: 180, s: 0, v: 0, a: 1 })).toBe("#000000ff");
  expect(hsvToColor({ h: 180, s: 0, v: 1, a: 1 })).toBe("#ffffffff");
  const hsv = colorToHsv("#3b82f6ff");
  expect(hsvToColor(hsv)).toBe("#3b82f6ff");
});

test("hslToColor and colorToHsl round-trip cleanly", () => {
  expect(hslToColor({ h: 0, s: 1, l: 0.5, a: 1 })).toBe("#ff0000ff");
  expect(hslToColor({ h: 217, s: 0.91, l: 0.6, a: 1 })).toMatch(/^#[0-9a-f]{8}$/);
  const hsl = colorToHsl("#22c55eff");
  expect(hslToColor(hsl)).toBe("#22c55eff");
});

test("parseHexColor handles 3, 4, 6 and 8 digit hex with or without #", () => {
  expect(parseHexColor("#f0a")).toBe("#ff00aaff");
  expect(parseHexColor("f0a8")).toBe("#ff00aa88");
  expect(parseHexColor("#3b82f6")).toBe("#3b82f6ff");
  expect(parseHexColor("3b82f6", 0.5)).toBe("#3b82f680");
  expect(parseHexColor("#3B82F6CC")).toBe("#3b82f6cc");
  expect(parseHexColor("not-a-color")).toBeNull();
  expect(parseHexColor("#12345")).toBeNull();
});

test("formatHexColor, hueStops and colorPickerLabel", () => {
  expect(formatHexColor("#3b82f6ff", true)).toBe("#3B82F6FF");
  expect(formatHexColor("#3b82f6ff", false)).toBe("#3B82F6");
  expect(hueStops(12)).toHaveLength(12);
  expect(hueStops(12)[0]).toBe("#ff0000ff");
  expect(colorPickerLabel("Accent", "#3b82f6ff", false)).toBe("Accent, #3B82F6");
});
