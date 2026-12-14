import { describe, expect, test } from "vitest";
import { MARQUEE_DEFAULTS, marqueeCycle, marqueeOffset, marqueeOverflows, marqueeStarted, marqueeTravel } from "./marquee";

describe("marquee", () => {
  const long = {
    textWidth: 500,
    width: 300,
    speed: 100,
    delay: 1000,
    pause: 500,
  };

  test("text that fits never moves", () => {
    const fits = { textWidth: 300, width: 300 };
    expect(marqueeOverflows(300.4, 300)).toBe(false);
    expect(marqueeTravel(fits)).toBe(0);
    expect(marqueeCycle(fits)).toBe(0);
    for (const t of [0, 500, 5000, 60_000]) expect(marqueeOffset(t, fits)).toBe(0);
    expect(marqueeStarted(5000, fits)).toBe(false);
  });

  test("gap: rests for the delay, moves at the speed, then the copy takes the start again", () => {
    expect(marqueeTravel(long)).toBe(500 + MARQUEE_DEFAULTS.gap);
    expect(marqueeCycle(long)).toBe(1000 + 5640 + 500);
    expect(marqueeOffset(999, long)).toBe(0);
    expect(marqueeStarted(999, long)).toBe(false);
    expect(marqueeStarted(1000, long)).toBe(true);
    expect(marqueeOffset(1500, long)).toBeCloseTo(50);
    expect(marqueeOffset(1508, long)).toBeCloseTo(50.8);
    expect(marqueeOffset(1000 + 5639, long)).toBeCloseTo(563.9);
    // The end of a pass is the start again, and the next pass waits for the delay.
    expect(marqueeOffset(1000 + 5640 + 100, long)).toBe(0);
    expect(marqueeOffset(7140 + 500, long)).toBe(0);
    expect(marqueeOffset(7140 + 1500, long)).toBeCloseTo(50);
  });

  test("reset: moves until the end shows, rests there, then starts over", () => {
    const reset = { ...long, loop: "reset" as const };
    expect(marqueeTravel(reset)).toBe(200);
    expect(marqueeCycle(reset)).toBe(1000 + 2000 + 500);
    expect(marqueeOffset(2000, reset)).toBeCloseTo(100);
    expect(marqueeOffset(3200, reset)).toBe(200);
    expect(marqueeOffset(3500, reset)).toBe(0);
    expect(marqueeOffset(3500 + 1500, reset)).toBeCloseTo(50);
  });

  test("a longer line takes longer at the same speed", () => {
    expect(marqueeCycle({ ...long, textWidth: 1000 })).toBeGreaterThan(marqueeCycle(long));
  });
});
