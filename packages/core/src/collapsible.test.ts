import { expect, test } from "vitest";
import { collapsibleLabel, toggleAccordionItem } from "./collapsible";

test("collapsibleLabel formats expanded and collapsed states", () => {
  expect(collapsibleLabel("Transform", true)).toBe("Transform, expanded");
  expect(collapsibleLabel("Transform", false)).toBe("Transform, collapsed");
  expect(collapsibleLabel("", true)).toBe("expanded");
});

test("toggleAccordionItem handles single and multiple modes", () => {
  expect(toggleAccordionItem([], "a")).toEqual(["a"]);
  expect(toggleAccordionItem(["a"], "b")).toEqual(["b"]);
  expect(toggleAccordionItem(["a"], "a")).toEqual([]);
  expect(toggleAccordionItem(["a"], "a", { collapsible: false })).toEqual(["a"]);
  expect(toggleAccordionItem(["a"], "b", { multiple: true })).toEqual(["a", "b"]);
  expect(toggleAccordionItem(["a", "b"], "a", { multiple: true })).toEqual(["b"]);
});
