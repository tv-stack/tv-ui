import { expect, test } from "vitest";
import { createFrameMeter } from "./fps";

/** Feeds `n` frames `step` ms apart from `from`; returns the time of the last one and how many reports came out. */
function feed(meter: ReturnType<typeof createFrameMeter>, from: number, n: number, step: number) {
  let reports = 0;
  let t = from;
  for (let i = 0; i < n; i++) {
    t += step;
    if (meter.frame(t)) reports++;
  }
  return { t, reports };
}

test("a steady 60 Hz reports 60 fps about four times a second, its min 60 and its worst frame one frame long", () => {
  const meter = createFrameMeter();
  meter.frame(0);
  const { reports } = feed(meter, 0, 120, 1000 / 60);
  expect(reports).toBeGreaterThanOrEqual(7);
  expect(meter.stats.fps).toBeCloseTo(60, 0);
  expect(meter.stats.minFps).toBeCloseTo(60, 0);
  expect(meter.stats.worstMs).toBeCloseTo(16.7, 1);
});

test("nothing is reported before the first interval closes", () => {
  const meter = createFrameMeter({ interval: 250 });
  expect(meter.frame(0)).toBe(false);
  expect(feed(meter, 0, 10, 16).reports).toBe(0);
  expect(meter.stats.fps).toBe(0);
});

test("a stutter shows as the worst frame and the min fps over the window, then ages out", () => {
  const meter = createFrameMeter({ interval: 250, window: 1000 });
  meter.frame(0);
  let { t } = feed(meter, 0, 60, 1000 / 60);
  // One 200 ms frame.
  t += 200;
  meter.frame(t);
  t = feed(meter, t, 15, 1000 / 60).t;
  expect(meter.stats.worstMs).toBe(200);
  expect(meter.stats.lastWorstMs).toBeLessThanOrEqual(200);
  expect(meter.stats.minFps).toBeLessThan(40);
  expect(meter.stats.fps).toBeLessThan(55);
  // A second and a half later it is out of the window.
  feed(meter, t, 90, 1000 / 60);
  expect(meter.stats.worstMs).toBeCloseTo(16.7, 1);
  expect(meter.stats.minFps).toBeCloseTo(60, 0);
  expect(meter.stats.lastWorstMs).toBeCloseTo(16.7, 1);
});

test("30 Hz reads 30 fps; reset starts over", () => {
  const meter = createFrameMeter({ interval: 500 });
  meter.frame(0);
  feed(meter, 0, 60, 1000 / 30);
  expect(meter.stats.fps).toBeCloseTo(30, 0);
  expect(meter.stats.worstMs).toBeCloseTo(33.3, 1);
  meter.reset();
  expect(meter.stats.fps).toBe(0);
  expect(meter.frame(5000)).toBe(false);
  feed(meter, 5000, 30, 1000 / 60);
  expect(meter.stats.fps).toBeCloseTo(60, 0);
});
