import { expect, test } from "vitest";
import { scrubNumber } from "./index";

test("scrubNumber steps horizontally, clamps, and honors shift/alt precision", () => {
  expect(scrubNumber(10, 12, { step: 1 })).toBe(13);
  expect(scrubNumber(10, -20, { step: 1, min: 8 })).toBe(8);
  expect(scrubNumber(10, 40, { step: 1, max: 15 })).toBe(15);
  expect(scrubNumber(10, 12, { step: 1 }, { shift: true })).toBe(10.3);
  expect(scrubNumber(10, 8, { step: 1 }, { alt: true })).toBe(30);
});
