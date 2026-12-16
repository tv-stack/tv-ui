import { describe, expect, it } from "vitest";
import { centerInMargin, keepInMargin, scrollMarginOf } from "./scroll-margin";

describe("scrollMarginOf", () => {
  it("reads a number as both sides and a side left out as 0", () => {
    expect(scrollMarginOf(undefined)).toEqual({ start: 0, end: 0, center: false });
    expect(scrollMarginOf(80)).toEqual({ start: 80, end: 80, center: false });
    expect(scrollMarginOf({ end: 120 })).toEqual({ start: 0, end: 120, center: false });
    expect(scrollMarginOf({ start: -5, end: 40 })).toEqual({ start: 0, end: 40, center: false });
    expect(scrollMarginOf({ start: 96, end: 160, align: "center" })).toEqual({ start: 96, end: 160, center: true });
  });
});

describe("centerInMargin", () => {
  // A 1080 view over a list whose last row ends at 3000 (2000 to scroll with a 80 end padding), margins 96 and 160.
  const center = (at: number, size: number) => centerInMargin(at, size, 1080, 2000, 96, 160, 3000 - 80);

  it("puts the focused row's middle at the view's middle, whatever its height", () => {
    expect(center(1000, 400)).toBe(1000 + 200 - 540);
    expect(center(1000, 237)).toBeCloseTo(1000 + 118.5 - 540);
    // One row and its gap further on, one step further.
    expect(center(1277, 237) - center(1000, 237)).toBeCloseTo(277);
  });

  it("never scrolls before the list's start", () => {
    expect(center(0, 400)).toBe(0);
    expect(center(300, 400)).toBe(0);
  });

  it("stops where the margins rest the last row: it keeps the room after it, not pulled to the middle", () => {
    // The last row ends at 2920: it rests 160 before the view's end, at 2920 + 160 - 1080.
    expect(center(2520, 400)).toBe(2000);
    expect(center(2300, 400)).toBe(1960);
    expect(center(2400, 400)).toBe(2000);
    expect(centerInMargin(2520, 400, 1080, 3000, 96, 160, 2920)).toBe(2000);
  });

  it("keeps the start of a row longer than the room between the margins in", () => {
    expect(center(1000, 900)).toBe(1000 - 96);
  });
});

describe("keepInMargin", () => {
  // A 1000 view over a 3000 list (2000 to scroll), 200 before and 150 after the focused item.
  const keep = (offset: number, at: number, size = 300) => keepInMargin(offset, at, size, 1000, 2000, 200, 150);

  it("leaves an item that sits between the margins where it is", () => {
    expect(keep(0, 300)).toBe(0);
    expect(keep(500, 800)).toBe(500);
  });

  it("scrolls down as little as it takes for the item to end `end` before the view's end", () => {
    // 600 to 900 ends 50 into the 150 after it: 50 more.
    expect(keep(0, 600)).toBe(50);
    expect(keep(0, 1400)).toBe(850);
  });

  it("scrolls up as little as it takes for the item to start `start` after the view's start", () => {
    expect(keep(850, 900)).toBe(700);
    expect(keep(850, 100)).toBe(0);
  });

  it("keeps the start of an item longer than the room between the margins in view", () => {
    expect(keepInMargin(0, 1200, 900, 1000, 2000, 200, 150)).toBe(1000);
  });

  it("stays within 0 and the list's end", () => {
    expect(keep(0, 0)).toBe(0);
    expect(keep(1800, 2700)).toBe(2000);
  });
});
