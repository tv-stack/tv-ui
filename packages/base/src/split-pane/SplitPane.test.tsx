import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box } from "../host";
import { SplitPane } from "./SplitPane";

test("horizontal split lays out panes and resizes by pointer drag and keyboard arrows", async () => {
  const onSizeChange = vi.fn();
  const { root, host } = await mount(() => (
    <SplitPane
      width={1000}
      height={600}
      defaultSize={300}
      minSize={150}
      maxSize={700}
      handleSize={8}
      label="Inspector splitter"
      onSizeChange={onSizeChange}
      first={<Box />}
      second={<Box />}
    />
  ));
  const [first, handle, second] = root.children;
  expect(first!.get("width")).toBe(300);
  expect(handle!.get("width")).toBe(8);
  expect(second!.get("width")).toBe(692);
  expect(handle!.cursor).toBe("col-resize");
  expect(handle!.label).toBe("Inspector splitter, 30%");

  // Pointer drag holds col-resize cursor and releases on pointerUp.
  expect(handle!.pointerDown(4, 100)).toBe(true);
  expect(host.cursor).toBe("col-resize");
  handle!.pointerMove(54, 100);
  expect(first!.get("width")).toBe(350);
  expect(second!.get("width")).toBe(642);
  expect(onSizeChange).toHaveBeenLastCalledWith(350);
  handle!.pointerUp(54, 100);
  expect(host.cursor).toBe("");

  // Keyboard arrows, Shift+arrows, Home and End.
  handle!.focus();
  expect(host.keyDown("ArrowRight")).toBe(true);
  expect(first!.get("width")).toBe(366);
  expect(host.keyDown("ArrowLeft", { shift: true })).toBe(true);
  expect(first!.get("width")).toBe(302);
  expect(host.keyDown("Home")).toBe(true);
  expect(first!.get("width")).toBe(150);
  expect(host.keyDown("End")).toBe(true);
  expect(first!.get("width")).toBe(700);
});

test("vertical split uses row-resize cursor and Up/Down arrows; controlled size and disabled work", async () => {
  const [size, setSize] = createSignal(200);
  const { root, host } = await mount(() => (
    <SplitPane
      orientation="vertical"
      width={800}
      height={600}
      size={size()}
      onSizeChange={setSize}
      minSize={100}
      minSecondSize={150}
      handleSize={10}
      first={<Box />}
      second={<Box />}
    />
  ));
  const [first, handle, second] = root.children;
  expect(handle!.cursor).toBe("row-resize");
  expect(first!.get("height")).toBe(200);
  expect(second!.get("height")).toBe(390);

  handle!.focus();
  expect(host.keyDown("ArrowDown")).toBe(true);
  expect(size()).toBe(216);
  expect(host.keyDown("End")).toBe(true);
  // Clamped by minSecondSize (600 - 10 - 150 = 440).
  expect(size()).toBe(440);
  flush();
  expect(first!.get("height")).toBe(440);
  expect(second!.get("height")).toBe(150);

  const disabledMount = await mount(() => (
    <SplitPane width={600} height={400} defaultSize={200} disabled first={<Box />} second={<Box />} />
  ));
  const disabledHandle = disabledMount.root.children[1]!;
  expect(disabledHandle.disabled).toBe(true);
  expect(disabledHandle.cursor).toBeUndefined();
  expect(disabledHandle.pointerDown(2, 20)).toBe(false);
});
