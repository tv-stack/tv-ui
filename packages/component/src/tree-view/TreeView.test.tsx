import { expect, test } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { darkTheme } from "../theme";
import { TreeView } from "./TreeView";

test("styled TreeView uses theme surface, focus fill, and no focus scaling", async () => {
  const { root } = await mount(() => (
    <TreeView
      defaultValue="a"
      items={[
        { value: "a", label: "Layer A" },
        { value: "b", label: "Layer B" },
      ]}
    />
  ));
  expect(root.get("color")).toBe(darkTheme.colors.surface);
  const rowA = root.find((n) => !!n.label?.startsWith("Layer A"))!;
  expect(rowA.get("color")).toBe(darkTheme.colors.muted);
  rowA.focus();
  expect(rowA.get("color")).toBe(darkTheme.colors.focus);
  expect(rowA.get("scale")).toBe(1);
});
