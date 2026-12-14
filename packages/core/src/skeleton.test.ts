import { expect, test } from "vitest";
import { skeletonColor } from "./skeleton";
import type { ThemeTokens } from "./tokens";

test("the skeleton color is the theme's secondary fill", () => {
  const theme = { colors: { secondary: "#333333ff" } } as unknown as ThemeTokens;
  expect(skeletonColor(theme)).toBe("#333333ff");
});
