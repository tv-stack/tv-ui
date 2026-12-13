import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { darkTheme } from "../theme";
import { Empty } from "./Empty";

const t = darkTheme;

test("icon, title, description and actions in the theme's look", async () => {
  const onBrowse = vi.fn();
  const { root, host } = await mount(() => (
    <Empty
      icon="?"
      title="No results"
      description="Try another search."
      autofocus
      speak
      actions={[{ label: "Clear search" }, { label: "Browse", onPress: onBrowse }]}
    />
  ));
  const [media, title, description, actions] = root.children;
  const circle = media!.children[0]!;
  expect(circle.get("width")).toBe(96);
  expect(circle.get("color")).toBe(t.colors.muted);
  expect(circle.children[0]!.text).toBe("?");
  expect(title!.props.fontSize).toBe(t.typography.lg.fontSize);
  expect(description!.props.color).toBe(t.colors.mutedForeground);
  expect(actions!.kind).toBe("list");
  // The first action has focus: the focus fill over its primary.
  expect(actions!.children[0]!.get("color")).toBe(t.colors.focus);
  expect(actions!.children[0]!.props.style.color).toBe(t.colors.primary);
  expect(actions!.children[1]!.get("color")).toBe(t.colors.secondary);
  expect(host.spoken).toEqual(["No results. Try another search."]);
  await Promise.resolve();
  expect(host.focused()?.label).toBe("Clear search");
  host.key("right");
  host.key("enter");
  expect(onBrowse).toHaveBeenCalledOnce();
});

test("appearances frame it; a long description wraps within the width", async () => {
  const outline = await mount(() => <Empty appearance="outline" title="Cloud storage is empty" width={600} />);
  expect(outline.root.get("border")).toEqual({ width: 2, color: t.colors.border });
  expect(outline.root.get("padding")).toBe(t.spacing.xl);
  const filled = await mount(() => (
    <Empty appearance="filled" size="sm" width={400} description="A description that is much longer than the width of this empty state." />
  ));
  expect(filled.root.get("color")).toBe(t.colors.surface);
  const description = filled.root.children[0]!;
  expect(description.props.width).toBe(400 - 2 * t.spacing.md);
  const plain = await mount(() => <Empty title="Short" />);
  expect(plain.root.children[0]!.props.width).toBeUndefined();
  expect(plain.root.get("border")).toEqual({ width: 0, color: t.colors.border });
});
