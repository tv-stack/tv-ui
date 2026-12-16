import { expect, test } from "vitest";
import { colorToNumber, hoverTint, mixColor } from "./color";

test("mixColor moves a color toward another, keeps its form, and tints a transparent one", () => {
  expect(mixColor("#000000ff", "#ffffffff", 0.12)).toBe("#1f1f1fff");
  expect(mixColor(0x000000ff, "#ffffffff", 0.5)).toBe(0x808080ff);
  expect(mixColor("#00000000", "#fafafaff", 0.12)).toBe("#fafafa1f");
  expect(mixColor("#3b82f6ff", "#3b82f6ff", 0.3)).toBe("#3b82f6ff");
});

test("hoverTint moves a fill away from what it is close to: a dark one lightens, a light one darkens", () => {
  expect(hoverTint("#171717ff", "#fafafaff", "#0a0a0aff", 0.12)).toBe(mixColor("#171717ff", "#fafafaff", 0.12));
  expect(hoverTint("#fafafaff", "#fafafaff", "#0a0a0aff", 0.12)).toBe(mixColor("#fafafaff", "#0a0a0aff", 0.12));
  expect(hoverTint("#00000000", "#fafafaff", "#0a0a0aff", 0.12)).toBe("#fafafa1f");
  expect(hoverTint(0x171717ff, "#fafafaff", "#0a0a0aff", 0.12)).toBe(colorToNumber(mixColor("#171717ff", "#fafafaff", 0.12)));
});
