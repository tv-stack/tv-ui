import { describe, expect, test } from "vitest";
import {
  paceSpringScroll,
  springScrollChase,
  springScrollOf,
  stepSpringScroll,
  type SpringScrollPace,
  type SpringScrollState,
} from "./spring-scroll";

describe("spring scroll", () => {
  test("a settle time maps to a critically damped spring; the presets are 700 and 400 ms", () => {
    expect(springScrollOf("soft")).toEqual({ stiffness: 400, damping: 40 });
    expect(springScrollOf(400)).toEqual(springScrollOf("firm"));
    expect(springScrollOf(10)).toEqual(springScrollOf(50));
  });

  test("a step rests on its target without passing it", () => {
    const s: SpringScrollState = { at: 0, velocity: 0 };
    let t = 0;
    let low = 0;
    while (!stepSpringScroll(s, -400, springScrollOf(700), 16) && t < 3000) {
      low = Math.min(low, s.at);
      t += 16;
    }
    expect(s.at).toBe(-400);
    expect(low).toBeGreaterThanOrEqual(-400);
    expect(t).toBeLessThan(900);
  });

  const after = (frames: number[]) => {
    const s: SpringScrollState = { at: 0, velocity: 0 };
    for (const f of frames) stepSpringScroll(s, -1000, springScrollOf(700), f);
    return s.at;
  };

  test("one long frame among 16 ms frames moves it as 34 ms would", () => {
    expect(after([16, 16, 16, 200])).toBeCloseTo(after([16, 16, 16, 34]), 6);
  });

  test("when every frame is long, it keeps to the clock", () => {
    // 100 ms frames for 600 ms move it about as far as 16 ms frames for the same time.
    expect(Math.abs(after(Array(6).fill(100) as number[]) - after(Array(37).fill(16) as number[]))).toBeLessThan(60);
  });

  test("the pace of a held key's targets, with one key's two targets counted once and a pause resetting it", () => {
    let p: SpringScrollPace | undefined;
    p = paceSpringScroll(p, 0, 0);
    p = paceSpringScroll(p, -300, 100);
    expect(p.speed).toBe(3000);
    p = paceSpringScroll(p, -460, 110); // a second key in one long frame: counted with the next
    p = paceSpringScroll(p, -760, 200);
    expect(p.speed).toBe((3000 + 4600) / 2);
    p = paceSpringScroll(p, -1060, 900);
    expect(p.speed).toBe(0);
  });

  test("a key that sends the list on twice counts once, to its last target", () => {
    let p: SpringScrollPace | undefined;
    // To the start of a long grid, then to its focused row: a row of 400 px a key.
    for (let k = 0; k < 6; k++) {
      p = paceSpringScroll(p, k ? -72 : -8152, k * 100);
      p = paceSpringScroll(p, -400 * k, k * 100, true);
      expect(p.speed).toBe(k ? 4000 : 0);
    }
    // One not counted (two keys in one frame) stays so when it sends the list on again.
    p = paceSpringScroll(p, -72, 510);
    p = paceSpringScroll(p, -2400, 510, true);
    expect(p).toMatchObject({ speed: 4000, to: -2000 });
  });

  test("a chasing spring trails a held key by no more than maxLag, and rests sooner once let go", () => {
    expect(springScrollChase(springScrollOf(700), 0)).toEqual(springScrollOf(700));
    const run = (maxLag: number) => {
      const s: SpringScrollState = { at: 0, velocity: 0 };
      let p: SpringScrollPace | undefined;
      let to = 0;
      let lag = 0;
      let t = 0;
      // 28 keys 50 ms apart, 300 px each, on 100 ms frames.
      for (let k = 0; k < 28; k++) {
        to -= 300;
        p = paceSpringScroll(p, to, k * 50);
        if (k % 2 === 1) {
          stepSpringScroll(s, to, springScrollChase(springScrollOf(700), p.speed, maxLag), 100);
          t = k * 50;
          lag = Math.max(lag, s.at - to);
        }
      }
      const spring = springScrollChase(springScrollOf(700), p!.speed, maxLag);
      let rest = 0;
      while (!stepSpringScroll(s, to, spring, 100)) rest += 100;
      return { lag, rest, t };
    };
    const loose = run(Infinity);
    const held = run(400);
    const tight = run(200);
    expect(held.lag).toBeLessThanOrEqual(400);
    expect(tight.lag).toBeLessThanOrEqual(200);
    expect(loose.lag).toBeGreaterThan(held.lag);
    expect(held.rest).toBeLessThan(loose.rest);
  });
});
