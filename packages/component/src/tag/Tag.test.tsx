import { expect, test } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { darkTheme } from "../theme";
import { Tag } from "./Tag";

test("a plain secondary tag in the md type size", async () => {
  const { root } = await mount(() => <Tag>Drama</Tag>);
  expect(root.kind).toBe("box");
  expect(root.get("color")).toBe(darkTheme.colors.secondary);
  expect(root.get("radius")).toBe(darkTheme.radius.sm);
  const text = root.find((n) => n.kind === "text")!;
  expect(text.text).toBe("Drama");
  expect(text.props.fontSize).toBe(darkTheme.typography.md.fontSize);
});

test("tones, outline, small, pill", async () => {
  const { root } = await mount(() => (
    <Tag tone="success" outline size="sm" pill>
      Completed
    </Tag>
  ));
  expect(root.get("color")).toBe("#00000000");
  expect(root.get("border")).toEqual({ width: 2, color: "#15803dff" });
  expect(root.get("radius")).toBe(darkTheme.radius.full);
  expect(root.find((n) => n.kind === "text")!.props.color).toBe("#15803dff");
});

test("a filter tag: the focus fill, no scale; selected turns primary with a check", async () => {
  const { root, host } = await mount(() => <Tag defaultPressed={false}>Comedy</Tag>);
  expect(root.kind).toBe("focusable");
  expect(root.label).toBe("Comedy, not selected");
  root.focus();
  expect(root.get("scale")).toBe(1);
  expect(root.get("color")).toBe(darkTheme.colors.focus);
  expect(root.find((n) => n.kind === "text")!.props.color).toBe(darkTheme.colors.focusForeground);
  expect(host.images).toHaveLength(0);
  host.key("enter");
  expect(root.props.style.color).toBe(darkTheme.colors.primary);
  expect(host.images).toHaveLength(1);
  expect(root.label).toBe("Comedy, selected");
});

test("removable: an × at the end", async () => {
  const { host } = await mount(() => <Tag onRemove={() => {}}>Ada</Tag>);
  expect(host.images).toHaveLength(1);
});
