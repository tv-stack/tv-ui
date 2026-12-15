import { expect, test } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Box } from "@tv-ui/base";
import { darkTheme } from "../theme";
import { SplitPane } from "./SplitPane";

test("styled SplitPane applies theme border and focus tokens without focus scaling", async () => {
  const { root } = await mount(() => (
    <SplitPane width={800} height={500} defaultSize={300} first={<Box />} second={<Box />} />
  ));
  const handle = root.children[1]!;
  expect(handle.get("color")).toBe(darkTheme.colors.border);
  expect(handle.get("scale")).toBe(1);
  handle.focus();
  expect(handle.get("color")).toBe(darkTheme.colors.focus);
  expect(handle.get("scale")).toBe(1);
});
