import { describe, expect, test } from "vitest";
import {
  HIGHLIGHT_DEFAULTS,
  HIGHLIGHT_TYPES,
  highlightBracketLip,
  highlightCircleSvg,
  highlightCrossSvg,
  highlightPadding,
  highlightProgress,
  highlightRange,
} from "./highlight-mark";

describe("highlightPadding", () => {
  test("provides symmetric vertical defaults for all 7 types so inline rows stay aligned", () => {
    for (const type of HIGHLIGHT_TYPES) {
      const p = highlightPadding(undefined, type);
      expect(p.top).toBe(p.bottom);
      expect(p.left).toBeGreaterThanOrEqual(0);
      expect(p.right).toBeGreaterThanOrEqual(0);
    }
  });

  test("keeps the undrawn side tight for single-sided brackets", () => {
    const left = highlightPadding(undefined, "bracket", "left");
    expect(left.left).toBeGreaterThan(left.right);
    const right = highlightPadding(undefined, "bracket", "right");
    expect(right.right).toBeGreaterThan(right.left);
    const both = highlightPadding(undefined, "bracket", "both");
    expect(both.left).toBe(both.right);
  });

  test("normalizes number, 2-tuple and 4-tuple padding and clamps negatives", () => {
    expect(highlightPadding(8)).toEqual({ top: 8, right: 8, bottom: 8, left: 8 });
    expect(highlightPadding(-4)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
    expect(highlightPadding([4, 12])).toEqual({ top: 4, right: 12, bottom: 4, left: 12 });
    expect(highlightPadding([1, 2, 3, 4])).toEqual({ top: 1, right: 2, bottom: 3, left: 4 });
    expect(highlightPadding([-1, 2, -3, 4])).toEqual({ top: 0, right: 2, bottom: 0, left: 4 });
  });
});

describe("highlightProgress", () => {
  test("waits during delay, eases over duration, and clamps at 1", () => {
    expect(highlightProgress(0, { duration: 400, delay: 100 })).toBe(0);
    expect(highlightProgress(100, { duration: 400, delay: 100 })).toBe(0);
    const mid = highlightProgress(300, { duration: 400, delay: 100, easing: "linear" });
    expect(mid).toBeCloseTo(0.5, 4);
    const easedMid = highlightProgress(300, { duration: 400, delay: 100, easing: "ease-out" });
    expect(easedMid).toBeGreaterThan(0.5);
    expect(easedMid).toBeLessThan(1);
    expect(highlightProgress(500, { duration: 400, delay: 100 })).toBe(1);
    expect(highlightProgress(900, { duration: 400, delay: 100 })).toBe(1);
  });

  test("handles zero duration cleanly", () => {
    expect(highlightProgress(0, { duration: 0, delay: 0 })).toBe(1);
    expect(highlightProgress(50, { duration: 0, delay: 100 })).toBe(0);
    expect(highlightProgress(100, { duration: 0, delay: 100 })).toBe(1);
  });

  test("uses defaults when options are omitted", () => {
    expect(highlightProgress(0)).toBe(0);
    expect(highlightProgress(HIGHLIGHT_DEFAULTS.duration)).toBe(1);
  });
});

describe("highlightRange", () => {
  test("maps progress into sub-ranges and clamps", () => {
    expect(highlightRange(0.25, 0, 0.5)).toBeCloseTo(0.5, 4);
    expect(highlightRange(0.1, 0.5, 1)).toBe(0);
    expect(highlightRange(0.9, 0, 0.5)).toBe(1);
    expect(highlightRange(0.5, 0.5, 0.5)).toBe(1);
  });
});

describe("highlightBracketLip", () => {
  test("scales with height and clamps for narrow boxes", () => {
    expect(highlightBracketLip(200, 48, 3)).toBe(12);
    expect(highlightBracketLip(200, 24, 3)).toBe(6);
    expect(highlightBracketLip(10, 48, 3)).toBe(5);
  });
});

describe("SVG generators", () => {
  test("highlightCircleSvg builds a crisp white oval SVG matching dimensions", () => {
    const svg = highlightCircleSvg(180, 52, 3);
    expect(svg).toContain('width="180" height="52" viewBox="0 0 180 52"');
    expect(svg).toContain('stroke="#fff"');
    expect(svg).toContain('stroke-width="3"');
    expect(svg).toContain("<path d=\"M ");
  });

  test("highlightCrossSvg builds single strokes and full X", () => {
    const s1 = highlightCrossSvg(120, 44, 4, 1);
    const s2 = highlightCrossSvg(120, 44, 4, 2);
    const both = highlightCrossSvg(120, 44, 4, "both");
    expect(s1.match(/<line /g)?.length).toBe(1);
    expect(s2.match(/<line /g)?.length).toBe(1);
    expect(both.match(/<line /g)?.length).toBe(2);
    expect(both).toContain('width="120" height="44" viewBox="0 0 120 44"');
    expect(both).toContain('stroke="#fff"');
  });
});
