import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { ColorPicker } from "./ColorPicker";

test("ColorPicker updates color via 2D area drag, hue bar, alpha bar, swatches, and keyboard", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await mount(() => (
    <ColorPicker
      width={200}
      areaHeight={100}
      defaultValue="#ff0000ff"
      swatches={["#00ff00ff", "#0000ffff"]}
      onValueChange={onValueChange}
    />
  ));
  const focusables = [...root.walk()].filter((n) => n.kind === "focusable");
  const svArea = focusables[0]!;
  const hueBar = focusables[1]!;
  const alphaBar = focusables[2]!;
  const swatchGreen = focusables.find((n) => n.label?.includes("#00FF00FF"))!;

  expect(svArea.cursor).toBe("crosshair");
  expect(hueBar.cursor).toBe("ew-resize");
  expect(alphaBar.cursor).toBe("ew-resize");

  // Drag SV area to top-left (s=0, v=1 -> white).
  expect(svArea.pointerDown(0, 0)).toBe(true);
  expect(host.cursor).toBe("crosshair");
  expect(onValueChange).toHaveBeenLastCalledWith("#ffffffff");
  svArea.pointerMove(200, 0);
  expect(onValueChange).toHaveBeenLastCalledWith("#ff0000ff");
  svArea.pointerUp(200, 0);
  expect(host.cursor).toBe("");

  // Hue bar drag to halfway (~180 deg -> cyan).
  hueBar.pointerDown(100, 10);
  expect(host.cursor).toBe("ew-resize");
  expect(onValueChange.mock.calls.at(-1)![0]).toMatch(/^#00f[ef]f[ef]ff$/);
  hueBar.pointerUp(100, 10);
  expect(host.cursor).toBe("");

  // Alpha bar keyboard Home -> 0 opacity.
  alphaBar.focus();
  expect(host.keyDown("Home")).toBe(true);
  expect(onValueChange.mock.calls.at(-1)![0]).toMatch(/00$/);

  // Swatch press selects exact swatch color.
  swatchGreen.focus();
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("#00ff00ff");
});

test("ColorPicker hex typing supports 6/8-digit colors without mid-typing overwrite and resets invalid drafts on blur", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await mount(() => (
    <ColorPicker width={240} areaHeight={120} defaultValue="#ff0000ff" onValueChange={onValueChange} />
  ));
  const hexInput = [...root.walk()].find((n) => n.kind === "focusable" && !!n.label?.startsWith("Color hex"))!;
  hexInput.focus();
  host.key("enter");
  // Clear and type a 6-digit hex character by character (#3b82f6).
  host.keyDown("a", { ctrl: true });
  host.type("#3b82f6");
  // Typing #3b8 must NOT overwrite with #33BB88FF mid-typing.
  expect(onValueChange).toHaveBeenLastCalledWith("#3b82f6ff");
  host.key("enter"); // submit / exit edit
  expect(hexInput.label).toContain("#3B82F6FF");

  // 3-digit shorthand commits on submit.
  host.key("enter");
  host.keyDown("a", { ctrl: true });
  host.type("#0f0");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("#00ff00ff");

  // Invalid draft reverts on blur/Escape.
  host.key("enter");
  host.keyDown("a", { ctrl: true });
  host.type("xyz");
  host.keyDown("Escape");
  expect(hexInput.label).toContain("#00FF00FF");
});

test("controlled ColorPicker does not desync when parent rejects onValueChange, and ignores NaN coordinates", async () => {
  const onValueChange = vi.fn();
  const { root } = await mount(() => (
    <ColorPicker width={200} areaHeight={100} value="#3b82f6ff" onValueChange={onValueChange} />
  ));
  const svArea = root.find((n) => n.kind === "focusable")!;
  svArea.pointerDown(0, 0);
  svArea.pointerUp(0, 0);
  expect(onValueChange).toHaveBeenCalledWith("#ffffffff");
  // Parent did not change `value`, so picker still displays #3B82F6FF.
  expect(svArea.label).toContain("#3B82F6FF");

  // Non-finite pointer coordinate must never leak NaN.
  const uncontrolled = await mount(() => <ColorPicker width={200} areaHeight={100} defaultValue="#3b82f6ff" />);
  const uSv = uncontrolled.root.find((n) => n.kind === "focusable")!;
  uSv.pointerDown(Number.NaN, Number.POSITIVE_INFINITY);
  uSv.pointerUp(Number.NaN, Number.POSITIVE_INFINITY);
  expect(uSv.label).toMatch(/#[0-9A-F]{8}/);
});
