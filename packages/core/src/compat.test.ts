import { describe, expect, it } from "vitest";
import { globalScope, matchAll, microtask, padStart } from "./compat";

describe("compat", () => {
  it("microtask runs after the current task, before a timer", async () => {
    const order: string[] = [];
    setTimeout(() => order.push("timer"), 0);
    microtask(() => order.push("micro"));
    order.push("now");
    await new Promise((r) => setTimeout(r, 5));
    expect(order).toEqual(["now", "micro", "timer"]);
  });

  it("globalScope is the global object", () => {
    expect(globalScope).toBe(globalThis);
  });

  it("padStart pads at the start up to the length, and leaves a longer text as it is", () => {
    expect(padStart("7", 2, "0")).toBe("07");
    expect(padStart("ff", 8, "0")).toBe("000000ff");
    expect(padStart("123", 2, "0")).toBe("123");
  });

  it("matchAll gives every match with its index, as String.prototype.matchAll does", () => {
    const found = matchAll("a1 b22 c333", /([a-z])(\d+)/g);
    expect(found.map((m) => [m[0], m[1], m.index])).toEqual([
      ["a1", "a", 0],
      ["b22", "b", 3],
      ["c333", "c", 7],
    ]);
    expect(matchAll("abc", /x*/g).length).toBe(4);
    expect(matchAll("aXbX", /X/).map((m) => m.index)).toEqual([1, 3]);
  });
});
