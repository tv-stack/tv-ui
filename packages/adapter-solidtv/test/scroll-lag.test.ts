// A held key's eased scroll trails its target by at most SCROLL_LAG steps (`trailAtMost`). The shared
// feature suite runs this adapter on a tree with no renderer, where every scroll lands at once, so the
// ease's start is checked here on a node whose renderer node is still on its way.
import { afterEach, describe, expect, test } from "vitest";
import { Config, type ElementNode } from "@solidtv/solid";
import { SCROLL_LAG } from "@tv-ui/core";
import { trailAtMost } from "../src/reveal";

const was = Config.animationsEnabled;
afterEach(() => void (Config.animationsEnabled = was));

/** A list whose node holds its last target (`x`) and whose renderer node draws at `drawn`. */
const list = (target: number, drawn: number) => ({ rendered: true, x: target, lng: { x: drawn } }) as unknown as ElementNode & { lng: { x: number } };

describe("trailAtMost", () => {
  test("brings a scroll that trails further than SCROLL_LAG steps to that lag behind its next target", () => {
    Config.animationsEnabled = true;
    const node = list(-600, 0);
    trailAtMost(node, "x", -800);
    expect(node.lng.x).toBe(-800 + SCROLL_LAG * 200);
  });
  test("leaves a scroll within the lag, one that turns back, and any while transitions are off", () => {
    Config.animationsEnabled = true;
    const near = list(-200, -100);
    trailAtMost(near, "x", -400);
    expect(near.lng.x).toBe(-100);
    const back = list(-600, -300);
    trailAtMost(back, "x", -400);
    expect(back.lng.x).toBe(-300);
    Config.animationsEnabled = false;
    const off = list(-600, 0);
    trailAtMost(off, "x", -800);
    expect(off.lng.x).toBe(0);
  });
});
