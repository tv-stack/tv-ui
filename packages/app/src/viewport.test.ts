import { afterEach, expect, test, vi } from "vitest";
import { createRoot, flush } from "solid-js";
import { createStage } from "./stage";
import { setupBrowser } from "./browser";
import { createViewport, resizeRenderer } from "./viewport";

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

test("createViewport tracks window resizes reactively and cleans up on dispose", () => {
  const win = fakeWindow(1200, 800);
  const onResize = vi.fn();
  let vp!: ReturnType<typeof createViewport>;
  const stop = createRoot((dispose) => {
    vp = createViewport({ desktop: true, onResize });
    return dispose;
  });
  expect(vp()).toEqual({ width: 1200, height: 800, ratio: 1, pixelRatio: 2 });
  Object.defineProperty(globalThis, "innerWidth", { value: 1600, configurable: true, writable: true });
  Object.defineProperty(globalThis, "innerHeight", { value: 900, configurable: true, writable: true });
  win.emit("resize", {});
  flush();
  expect(vp()).toEqual({ width: 1600, height: 900, ratio: 1, pixelRatio: 2 });
  expect(onResize).toHaveBeenCalledWith({ width: 1600, height: 900, ratio: 1, pixelRatio: 2 });
  expect(win.count("resize")).toBe(1);
  stop();
  expect(win.count("resize")).toBe(0);
});

test("resizeRenderer updates renderer dimensions and canvas CSS size when supported", () => {
  const resize = vi.fn();
  const style = { width: "", height: "" };
  expect(resizeRenderer({ resize, canvas: { style } }, { width: 1440, height: 900, ratio: 1, pixelRatio: 2 })).toBe(true);
  expect(resize).toHaveBeenCalledWith(1440, 900, 2);
  expect(style).toEqual({ width: "1440px", height: "900px" });
  expect(resizeRenderer({}, { width: 1440, height: 900, ratio: 1, pixelRatio: 2 })).toBe(false);
});

test("setupBrowser supports inputMode: false, preventZoom, and ignoreTarget", () => {
  const win = fakeWindow();
  win.dataset.input = "key";
  const stop = setupBrowser({ inputMode: false, preventZoom: true, reloadOnResize: false, ignoreTarget: true });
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
