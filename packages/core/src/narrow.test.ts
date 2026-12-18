import { expect, test } from "vitest";
import { INSET_SHARE, NARROW_TEXT, isNarrow, narrowTheme, sideInset } from "./narrow";
import type { ThemeTokens } from "./tokens";

const spacing = { xs: 8, sm: 16, md: 24, lg: 40, xl: 64 };

test("a screen's side inset is the widest spacing step at most a thirtieth of the stage", () => {
  expect(INSET_SHARE).toBe(30);
  // A TV or a desktop.
  expect(sideInset({ spacing }, 1920)).toBe(64);
  expect(sideInset({ spacing }, 2560)).toBe(64);
  // A tablet, a phone on its side.
  expect(sideInset({ spacing }, 1536)).toBe(40);
  expect(sideInset({ spacing }, 1200)).toBe(40);
  // A phone held upright.
  expect(sideInset({ spacing }, 1199)).toBe(24);
  expect(sideInset({ spacing }, 960)).toBe(24);
  expect(isNarrow({ spacing }, 960)).toBe(true);
  expect(isNarrow({ spacing }, 1536)).toBe(false);
  // A compact desktop theme on a 1:1 stage scales with its own steps.
  expect(sideInset({ spacing: { xs: 4, sm: 8, md: 12, lg: 20, xl: 32 } }, 1280)).toBe(32);
});

test("a narrow stage draws every text size a step larger; any other keeps the theme", () => {
  const theme = {
    spacing,
    typography: { fontFamily: "Roboto", sm: { fontSize: 24, lineHeight: 32 }, md: { fontSize: 30, lineHeight: 40 }, lg: { fontSize: 40, lineHeight: 52 } },
  } as unknown as ThemeTokens;
  expect(narrowTheme(theme, 1920)).toBe(theme);
  expect(narrowTheme(theme, 1536)).toBe(theme);
  const phone = narrowTheme(theme, 960);
  expect(NARROW_TEXT).toBe(1.25);
  expect(phone.typography).toEqual({ fontFamily: "Roboto", sm: { fontSize: 30, lineHeight: 40 }, md: { fontSize: 38, lineHeight: 50 }, lg: { fontSize: 50, lineHeight: 66 } });
  expect(phone.spacing).toBe(theme.spacing);
});
