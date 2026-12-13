import { expect, test, vi } from "vitest";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { darkTheme } from "../theme";
import { Select } from "./Select";
import { selectSearch } from "./search";

const c = darkTheme.colors;
const t = darkTheme.typography;
const settle = () => new Promise((r) => setTimeout(r, 0));
const texts = (node: TestNode) => [...node.walk()].filter((n) => n.kind === "text").map((n) => n.text);

test("a framed field with its label and help; the menu is a surface card with the focus fill on the focused option", async () => {
  const { root, host } = await mount(() => (
    <Select autofocus label="Language" description="Used for menus" items={["English", "Deutsch"]} defaultValue="English" size="lg" />
  ));
  await Promise.resolve();
  expect(texts(root)).toEqual(["Language", "English", "Used for menus"]);
  const field = root.children[1]!;
  expect(field.kind).toBe("focusable");
  expect(field.get("height")).toBe(t.lg.lineHeight + 2 * darkTheme.spacing.xs);
  expect(field.get("width")).toBe(480);
  expect(field.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: c.ring, offset: 3 });
  host.key("enter");
  await settle();
  const card = host.overlays[0]!.children[0]!;
  expect(card.get("color")).toBe(c.surface);
  expect(card.get("border")).toEqual({ width: 2, color: c.border });
  const option = [...card.walk()].find((n) => n.kind === "focusable")!;
  expect(host.focused()).toBe(option);
  expect(option.children[0]!.get("color")).toBe(c.focus);
  expect(option.get("height")).toBe(t.lg.lineHeight + darkTheme.spacing.sm);
});

test("an error turns the frame red and replaces the help; disabled dims it", async () => {
  const { root } = await mount(() => <Select items={["A"]} description="Help" error="Pick one" disabled />);
  expect(texts(root)).toEqual(["", "Pick one"]);
  expect(root.children[0]!.get("border")).toEqual({ width: 2, color: c.destructive });
  expect(root.get("alpha")).toBe(0.4);
});

test("the styled search field filters the options", async () => {
  const onValueChange = vi.fn();
  const { host } = await mount(() => <Select autofocus items={["Apple", "Banana", "Cherry"]} search={selectSearch()} onValueChange={onValueChange} />);
  await Promise.resolve();
  host.key("enter");
  await settle();
  host.type("an");
  await settle();
  const rows = [...host.overlays[0]!.walk()].filter((n) => n.kind === "focusable");
  expect(rows.slice(1).map((r) => r.label)).toEqual(["Banana, 1 of 1"]);
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("Banana", { value: "Banana", label: "Banana" });
});
