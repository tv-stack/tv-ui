import { afterEach, expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { createScrollBarSetting } from "./scroll-bars";

afterEach(() => vi.unstubAllGlobals());

test("the scroll bar setting is kept in storage, and lasts without it", () => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
  const [on, setOn] = createScrollBarSetting("test.bars");
  expect(on()).toBe(true);
  setOn(false);
  flush();
  expect(on()).toBe(false);
  expect(store.get("test.bars")).toBe("off");
  expect(createScrollBarSetting("test.bars")[0]()).toBe(false);
  vi.stubGlobal("localStorage", undefined);
  const [kept, set] = createScrollBarSetting("test.bars");
  expect(kept()).toBe(true);
  set(false);
  flush();
  expect(kept()).toBe(false);
});
