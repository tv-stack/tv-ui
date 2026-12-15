import { describe, expect, test } from "vitest";
import { SCROLL_LAG, catchUp } from "./scroll-lag";

describe("catchUp", () => {
  test("keeps a scroll that trails its target by at most the lag", () => {
    expect(catchUp(-150, -100, -200)).toBe(-150);
    expect(catchUp(0, -100, -200)).toBe(0);
  });
  test("brings a scroll that trails further to the lag behind its target", () => {
    expect(catchUp(100, -100, -200)).toBe(-200 + SCROLL_LAG * 100);
    expect(catchUp(-500, 300, 400)).toBe(400 - SCROLL_LAG * 100);
  });
  test("keeps a scroll that turns back or does not move", () => {
    expect(catchUp(-150, -200, -100)).toBe(-150);
    expect(catchUp(500, -100, -100)).toBe(500);
  });
  test("takes another lag", () => {
    expect(catchUp(0, -100, -200, 1)).toBe(-100);
  });
});
