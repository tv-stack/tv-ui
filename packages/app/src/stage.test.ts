import { expect, test } from "vitest";
import { TOUCH_MAX_DPR, TV_MAX_PIXELS, pixelRatioFor, stageFor } from "./stage";

test("a TV or a desktop fits 1920x1080: the window's spare side grows the stage", () => {
  expect(stageFor(1920, 1080, false)).toEqual({ ratio: 1, width: 1920, height: 1080 });
  expect(stageFor(1280, 720, false)).toEqual({ ratio: 2 / 3, width: 1920, height: 1080 });
  const wide = stageFor(2560, 1080, false);
  expect(wide.ratio).toBe(1);
  expect(wide.width).toBe(2560);
  const tall = stageFor(1280, 1024, false);
  expect(tall.width).toBe(1920);
  expect(tall.height).toBeCloseTo(1536);
});

test("a phone lays out at half a CSS pixel per stage pixel, at least 960x540", () => {
  const turned = stageFor(844, 390, true);
  expect(turned.ratio).toBe(0.5);
  expect(turned.width).toBe(1688);
  expect(turned.height).toBe(780);
  const upright = stageFor(390, 844, true);
  expect(upright.width).toBeCloseTo(960);
  expect(upright.height).toBeGreaterThan(2000);
});

test("the canvas keeps the screen's pixel ratio on a desktop, at most 2 and 2560x1440 pixels on a phone", () => {
  expect(pixelRatioFor(1920, 1080, 1.5, false)).toBe(1.5);
  expect(pixelRatioFor(390, 844, 3, true)).toBe(TOUCH_MAX_DPR);
  const tablet = pixelRatioFor(1366, 1024, 2, true);
  expect(tablet * tablet * 1366 * 1024).toBeLessThanOrEqual(2560 * 1440 + 1);
  expect(pixelRatioFor(400, 300, 1, true)).toBe(1);
});

test("a TV draws at most 1920x1080 device pixels, whatever device pixel ratio it says", () => {
  expect(pixelRatioFor(1920, 1080, 2, false, true)).toBe(1);
  expect(pixelRatioFor(960, 540, 2, false, true)).toBe(2);
  expect(pixelRatioFor(1280, 720, 2, false, true) ** 2 * 1280 * 720).toBeCloseTo(TV_MAX_PIXELS);
  expect(pixelRatioFor(1920, 1080, 1, false, true)).toBe(1);
});
