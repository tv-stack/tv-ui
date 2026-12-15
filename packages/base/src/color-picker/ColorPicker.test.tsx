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
