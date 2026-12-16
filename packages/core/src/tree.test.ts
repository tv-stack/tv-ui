import { expect, test } from "vitest";
import { toggleTreeSelection, treeNodeLabel } from "./tree";

test("toggleTreeSelection handles single, multiple ctrl, shift range and none modes", () => {
  const order = ["a", "b", "c", "d"];
  expect(toggleTreeSelection(["a"], "b", { mode: "none" })).toEqual([]);
  expect(toggleTreeSelection(["a"], "b", { mode: "single" })).toEqual(["b"]);
  expect(toggleTreeSelection(["a"], "c", { mode: "multiple", ctrl: true })).toEqual(["a", "c"]);
  expect(toggleTreeSelection(["a", "c"], "a", { mode: "multiple", ctrl: true })).toEqual(["c"]);
  expect(toggleTreeSelection(["a"], "c", { mode: "multiple", shift: true, anchor: "a", visibleOrder: order })).toEqual(["a", "b", "c"]);
  expect(toggleTreeSelection(["d"], "b", { mode: "multiple", shift: true, anchor: "d", visibleOrder: order })).toEqual(["b", "c", "d"]);
});

test("treeNodeLabel announces level, expansion, and selection", () => {
  expect(treeNodeLabel("Video", { depth: 0, hasChildren: true, expanded: true, selected: true })).toBe("Video, level 1, expanded, selected");
  expect(treeNodeLabel("Clip 1", { depth: 1, hasChildren: false, expanded: false, selected: false })).toBe("Clip 1, level 2");
});
