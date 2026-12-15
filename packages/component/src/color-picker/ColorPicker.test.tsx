import { expect, test } from "vitest";
import { focusRing } from "@tv-ui/core";
import { mount } from "@tv-ui/adapter-test";
import { darkTheme } from "../theme";
import { ColorPicker } from "./ColorPicker";

test("styled ColorPicker applies theme surface, outer focus ring, and no focus scaling", async () => {
  const { root } = await mount(() => <ColorPicker defaultValue="#3b82f6ff" />);
  expect(root.get("color")).toBe(darkTheme.colors.surface);
  const svArea = root.find((n) => n.kind === "focusable")!;
  svArea.focus();
  expect(svArea.get("border")).toEqual(focusRing(darkTheme));
  expect(svArea.get("scale")).toBe(1);
});
