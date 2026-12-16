import { expect, test } from "vitest";
import { clampSplitSize, splitPaneLabel, splitPaneSizes, stepSplitSize } from "./split-pane";

test("clampSplitSize enforces min, max, and minSecond within available space", () => {
  expect(clampSplitSize(50, { total: 1000, min: 200, max: 600, minSecond: 200, handleSize: 8 })).toBe(200);
  expect(clampSplitSize(700, { total: 1000, min: 200, max: 600, minSecond: 200, handleSize: 8 })).toBe(600);
  expect(clampSplitSize(900, { total: 1000, min: 100, minSecond: 300, handleSize: 8 })).toBe(692);
});

test("splitPaneSizes returns first, second and handle summing to total", () => {
  const sizes = splitPaneSizes(320, { total: 1200, min: 200, minSecond: 200, handleSize: 8 });
  expect(sizes).toEqual({ first: 320, second: 872, handle: 8 });
  expect(sizes.first + sizes.second + sizes.handle).toBe(1200);
});

test("stepSplitSize steps and clamps cleanly", () => {
  const bounds = { total: 800, min: 100, max: 500, handleSize: 8 };
  expect(stepSplitSize(200, 16, bounds)).toBe(216);
  expect(stepSplitSize(105, -20, bounds)).toBe(100);
  expect(stepSplitSize(490, 50, bounds)).toBe(500);
});

test("splitPaneLabel announces percentage of total", () => {
  expect(splitPaneLabel("Sidebar", 300, 1000)).toBe("Sidebar, 30%");
  expect(splitPaneLabel("Sidebar", 0, 0)).toBe("Sidebar, 0%");
});

test("clampSplitSize never overflows small or zero containers and guards NaN", () => {
  expect(clampSplitSize(200, { total: 100, min: 200, handleSize: 8 })).toBe(92);
  expect(clampSplitSize(200, { total: 0, min: 200, handleSize: 8 })).toBe(0);
  expect(clampSplitSize(Number.NaN, { total: 500, min: 100, handleSize: 8 })).toBe(100);
});
