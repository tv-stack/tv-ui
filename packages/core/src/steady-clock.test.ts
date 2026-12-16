import { describe, expect, test } from "vitest";
import { createSteadyClock } from "./steady-clock";

const TICK = 1000 / 60;

/** The clock's time for each frame, given the gaps before them. */
function run(count: number, gap: (i: number) => number) {
  const clock = createSteadyClock();
  let told = 0;
  return Array.from({ length: count }, (_, i) => {
    told += gap(i);
    return { told, time: clock(told) };
  });
}
const steps = (frames: { time: number }[]) => frames.slice(1).map((f, i) => f.time - frames[i]!.time);
const at50 = (i: number) => (i % 5 === 4 ? 2 * TICK : TICK);

describe("createSteadyClock", () => {
  for (const [name, gap] of [
    ["60 Hz", () => TICK],
    ["50 Hz", () => 20],
    ["30 Hz", () => 2 * TICK],
    ["every third frame twice as long", (i: number) => (i % 3 === 2 ? 2 * TICK : TICK)],
    ["single frames dropped", (i: number) => (i % 17 === 5 || i % 23 === 11 ? 2 * TICK : TICK)],
    ["a stall", (i: number) => (i === 60 ? 400 : TICK)],
  ] as const)
    test(`keeps to the frames' own times: ${name}`, () => {
      for (const f of run(200, gap)) expect(f.time).toBe(f.told);
    });

  test("50 pictures a second told at 60: 20 ms a picture after three rounds, with no drift in ten minutes", () => {
    const frames = run(30000, at50);
    for (const step of steps(frames.slice(20))) expect(Math.abs(step - 20)).toBeLessThan(0.5);
    for (const f of frames) expect(Math.abs(f.told - f.time)).toBeLessThan(8);
  });

  test("a screen a little off 50 (its count slips past the browser's) and missed pictures keep the even step", () => {
    for (const [rate, missed] of [[49.95, 0], [50.05, 0], [50, 37]] as const) {
      const shown: number[] = [];
      for (let k = 0; shown.length < 5000; k++) if (!missed || shown.length < 20 || k % missed) shown.push((k * 1000) / rate);
      const told = shown.map((s) => Math.floor(s / TICK + 1e-6) * TICK);
      const frames = run(5000, (i) => told[i]! - (told[i - 1] ?? 0));
      steps(frames).slice(20).forEach((step, i) => expect(Math.abs(step - (shown[i + 21]! - shown[i + 20]!))).toBeLessThan(0.7));
    }
  });

  test("back at 60 a second, or after a stall, it is on the frames' own times again and never went back", () => {
    for (const gap of [(i: number) => (i < 100 ? at50(i) : TICK), (i: number) => (i < 100 ? at50(i) : i === 100 ? 500 : TICK)]) {
      const frames = run(200, gap);
      for (const step of steps(frames)) expect(step).toBeGreaterThanOrEqual(0);
      for (const f of frames.slice(110)) expect(f.time).toBe(f.told);
    }
  });
});
