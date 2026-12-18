import { afterEach, expect, test, vi } from "vitest";
import { createComponent, flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, externalTarget } from "@tv-ui/base";
import { createStage } from "./stage";
import { setupBrowser } from "./browser";
import { createViewport, type ViewportOptions } from "./viewport";

const origAdd = globalThis.addEventListener;
const origRemove = globalThis.removeEventListener;
const origDocument = globalThis.document;
const origInnerWidth = Object.getOwnPropertyDescriptor(globalThis, "innerWidth");
const origInnerHeight = Object.getOwnPropertyDescriptor(globalThis, "innerHeight");
const origDpr = Object.getOwnPropertyDescriptor(globalThis, "devicePixelRatio");

afterEach(() => {
  globalThis.addEventListener = origAdd;
  globalThis.removeEventListener = origRemove;
  Object.defineProperty(globalThis, "document", { value: origDocument, configurable: true, writable: true });
  if (origInnerWidth) Object.defineProperty(globalThis, "innerWidth", origInnerWidth);
  else delete (globalThis as Record<string, unknown>).innerWidth;
  if (origInnerHeight) Object.defineProperty(globalThis, "innerHeight", origInnerHeight);
  else delete (globalThis as Record<string, unknown>).innerHeight;
  if (origDpr) Object.defineProperty(globalThis, "devicePixelRatio", origDpr);
  else delete (globalThis as Record<string, unknown>).devicePixelRatio;
});

function fakeWindow(w = 1440, h = 900) {
  const listeners = new Map<string, Set<(e: any) => void>>();
  Object.defineProperty(globalThis, "innerWidth", { value: w, configurable: true, writable: true });
  Object.defineProperty(globalThis, "innerHeight", { value: h, configurable: true, writable: true });
  Object.defineProperty(globalThis, "devicePixelRatio", { value: 2, configurable: true, writable: true });
  const dataset: Record<string, string> = {};
  Object.defineProperty(globalThis, "document", {
    value: { documentElement: { dataset } },
    configurable: true,
    writable: true,
  });
  globalThis.addEventListener = ((type: string, fn: any) => {
    let set = listeners.get(type);
    if (!set) listeners.set(type, (set = new Set()));
    set.add(fn);
  }) as any;
  globalThis.removeEventListener = ((type: string, fn: any) => {
    listeners.get(type)?.delete(fn);
  }) as any;
  return {
    dataset,
    emit(type: string, event: any) {
      for (const fn of [...(listeners.get(type) ?? [])]) fn(event);
    },
    count(type: string) {
      return listeners.get(type)?.size ?? 0;
    },
  };
}

test("createStage({ desktop: true }) returns 1:1 CSS pixels", () => {
  fakeWindow(1280, 720);
  expect(createStage({ desktop: true })).toEqual({ width: 1280, height: 720, ratio: 1, pixelRatio: 2 });
});

/** Runs `createViewport` in an app on the test adapter. */
async function start(options: ViewportOptions) {
  let vp!: ReturnType<typeof createViewport>;
  const app = await mount(() => {
    vp = createViewport(options);
    return createComponent(Box, {});
  });
  return { vp: () => vp(), host: app.host, stop: app.dispose };
}

const set = (values: Record<string, number>) => {
  for (const [name, value] of Object.entries(values)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
};

test("createViewport resizes the stage with the window and cleans up on dispose", async () => {
  const win = fakeWindow(1200, 800);
  const onResize = vi.fn();
  const { vp, host, stop } = await start({ desktop: true, onResize });
  // The start's stage may be another one: the app's is given at once.
  expect(host.viewport!()).toEqual({ width: 1200, height: 800 });
  expect(onResize).not.toHaveBeenCalled();
  set({ innerWidth: 1600, innerHeight: 900 });
  win.emit("resize", {});
  flush();
  expect(vp()).toEqual({ width: 1600, height: 900, ratio: 1, pixelRatio: 2 });
  expect(host.viewport!()).toEqual({ width: 1600, height: 900 });
  expect(host.viewportScale).toMatchObject({ ratio: 1, pixelRatio: 2 });
  expect(onResize).toHaveBeenCalledWith({ width: 1600, height: 900, ratio: 1, pixelRatio: 2 });
  win.emit("resize", {});
  expect(onResize).toHaveBeenCalledTimes(1);
  stop();
  expect(win.count("resize")).toBe(0);
});

test("createViewport follows another devicePixelRatio, which has no resize event", async () => {
  fakeWindow(1200, 800);
  const queries: { query: string; listeners: Set<() => void> }[] = [];
  vi.stubGlobal("matchMedia", (query: string) => {
    const listeners = new Set<() => void>();
    if (query.includes("dppx")) queries.push({ query, listeners });
    return { matches: false, addEventListener: (_: string, fn: () => void) => listeners.add(fn), removeEventListener: (_: string, fn: () => void) => listeners.delete(fn) };
  });
  const { vp, host, stop } = await start({ desktop: true, settle: 0 });
  for (const ratio of [1, 3]) {
    set({ devicePixelRatio: ratio });
    for (const fn of [...queries.at(-1)!.listeners]) fn();
    flush();
    expect(vp().pixelRatio).toBe(ratio);
    expect(host.viewportScale).toMatchObject({ pixelRatio: ratio });
    expect(queries.at(-1)!.query).toContain(`${ratio}dppx`);
  }
  stop();
  expect(queries.every((q) => q.listeners.size === 0)).toBe(true);
  vi.unstubAllGlobals();
});

test("createViewport draws sharp for a pinch once it settles, within ZOOM_MAX_PIXELS, and keeps the stage's size", async () => {
  vi.useFakeTimers();
  fakeWindow(1200, 800);
  const pinch = { scale: 1, listeners: new Set<() => void>() };
  const visualViewport = { get scale() { return pinch.scale; }, addEventListener: (_: string, fn: () => void) => pinch.listeners.add(fn), removeEventListener: (_: string, fn: () => void) => pinch.listeners.delete(fn) };
  vi.stubGlobal("window", { visualViewport, top: { visualViewport } });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const onResize = vi.fn();
  const { vp, host, stop } = await start({ desktop: true, onResize });
  const pinchTo = (scale: number) => {
    pinch.scale = scale;
    for (const fn of [...pinch.listeners]) fn();
  };
  // Every frame of the pinch: nothing is drawn again until it holds still.
  for (const scale of [1.2, 1.8, 2.5]) {
    pinchTo(scale);
    vi.advanceTimersByTime(50);
  }
  expect(onResize).not.toHaveBeenCalled();
  vi.advanceTimersByTime(150);
  flush();
  // 2 x 2.5 = 5 would be 6000x4000: held at 3840x2160 worth of pixels.
  expect(vp()).toEqual({ width: 1200, height: 800, ratio: 1, pixelRatio: Math.sqrt((3840 * 2160) / (1200 * 800)) });
  expect(host.viewportScale).toMatchObject({ pixelRatio: vp().pixelRatio });
  // A small pinch: twice the screen's own.
  pinchTo(1.2);
  vi.advanceTimersByTime(200);
  flush();
  expect(vp().pixelRatio).toBeCloseTo(2.4);
  // Let go back to 1: the canvas gives its pixels back.
  pinchTo(1);
  vi.advanceTimersByTime(200);
  flush();
  expect(vp().pixelRatio).toBe(2);
  expect(onResize).toHaveBeenCalledTimes(3);
  stop();
  expect(pinch.listeners.size).toBe(0);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("on a touch screen a new height alone keeps the stage; debounce waits for the last change", async () => {
  const win = fakeWindow(400, 800);
  vi.stubGlobal("navigator", { userAgent: "" });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)" }));
  const { vp, stop } = await start({});
  const before = vp();
  set({ innerHeight: 500 });
  win.emit("resize", {});
  expect(vp()).toBe(before);
  set({ innerWidth: 800, innerHeight: 400 });
  win.emit("resize", {});
  flush();
  expect(vp().width / vp().height).toBeCloseTo(2);
  stop();
  vi.unstubAllGlobals();

  vi.useFakeTimers();
  const later = fakeWindow(1200, 800);
  const onResize = vi.fn();
  const debounced = await start({ desktop: true, debounce: 100, onResize });
  for (const innerWidth of [1300, 1400]) {
    set({ innerWidth });
    later.emit("resize", {});
    vi.advanceTimersByTime(60);
  }
  expect(onResize).not.toHaveBeenCalled();
  vi.advanceTimersByTime(60);
  expect(onResize).toHaveBeenCalledTimes(1);
  expect(onResize.mock.calls[0]![0].width).toBe(1400);
  debounced.stop();
  vi.useRealTimers();
});

test("setupBrowser supports inputMode: false, preventZoom, and ignoreTarget", () => {
  const win = fakeWindow();
  win.dataset.input = "key";
  const stop = setupBrowser({ inputMode: false, preventZoom: true, reloadOnResize: false, ignoreTarget: externalTarget() });
  expect(win.dataset.input).toBeUndefined();

  // Ctrl+wheel prevented when preventZoom is true.
  const zoomPrevent = vi.fn();
  win.emit("wheel", { ctrlKey: true, target: { tagName: "CANVAS" }, preventDefault: zoomPrevent });
  expect(zoomPrevent).toHaveBeenCalledTimes(1);

  // External DOM target (e.g. code editor) is ignored for both keydown and wheel.
  const extKeyPrevent = vi.fn();
  win.emit("keydown", { key: "ArrowDown", target: { tagName: "DIV", closest: () => true }, preventDefault: extKeyPrevent });
  expect(extKeyPrevent).not.toHaveBeenCalled();

  const extWheelPrevent = vi.fn();
  win.emit("wheel", { ctrlKey: false, target: { tagName: "TEXTAREA" }, preventDefault: extWheelPrevent });
  expect(extWheelPrevent).not.toHaveBeenCalled();

  // Canvas keydown still prevented.
  const canvasKeyPrevent = vi.fn();
  win.emit("keydown", { key: "ArrowDown", target: { tagName: "CANVAS" }, preventDefault: canvasKeyPrevent });
  expect(canvasKeyPrevent).toHaveBeenCalledTimes(1);

  stop();
  expect(win.count("keydown")).toBe(0);
  expect(win.count("wheel")).toBe(0);
});

test("setupBrowser starts the app again when the screen's pixel ratio changes with no resize, and not when it holds", () => {
  vi.useFakeTimers();
  fakeWindow(1280, 720);
  const reload = vi.fn();
  vi.stubGlobal("location", { reload });
  const screen = new Set<() => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    addListener: (fn: () => void) => query.includes("dppx") && screen.add(fn),
    removeListener: (fn: () => void) => screen.delete(fn),
  }));
  const stop = setupBrowser({ inputMode: false });
  // The query fired, yet the ratio is the one at start: nothing.
  for (const fn of screen) fn();
  vi.advanceTimersByTime(400);
  expect(reload).not.toHaveBeenCalled();
  // The window moved to a 1x screen: the canvas is drawn again for it.
  set({ devicePixelRatio: 1 });
  for (const fn of screen) fn();
  vi.advanceTimersByTime(400);
  expect(reload).toHaveBeenCalledTimes(1);
  stop();
  expect(screen.size).toBe(0);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
