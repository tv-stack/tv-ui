import { describe, expect, it } from "vitest";
import { keepInMargin, scrollMarginOf } from "./scroll-margin";

describe("scrollMarginOf", () => {
  it("reads a number as both sides and a side left out as 0", () => {
    expect(scrollMarginOf(undefined)).toEqual({ start: 0, end: 0 });
    expect(scrollMarginOf(80)).toEqual({ start: 80, end: 80 });
    expect(scrollMarginOf({ end: 120 })).toEqual({ start: 0, end: 120 });
    expect(scrollMarginOf({ start: -5, end: 40 })).toEqual({ start: 0, end: 40 });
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
