import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Icon, darkTheme, type Color } from "@tv-ui/component";
import { search } from "@tv-ui/component/icons";
import { TopNav } from ".";
import { SideNav } from "../side-nav";

const items = [
  { id: "home", label: "Home" },
  { id: "movies", label: "Movies" },
  { id: "series", label: "Series", disabled: true },
  { id: "search", label: "Search" },
];

test("TopNav: enters on the active tab, skips disabled ones, Enter activates", async () => {
  const onActivate = vi.fn();
  const { host } = await mount(() => <TopNav items={items} active="movies" autofocus onActivate={onActivate} />);
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Movies, current");
  expect(host.focused()!.get("color")).toBe(darkTheme.colors.focus);
  expect(host.focused()!.find((n) => n.kind === "text")!.props.color).toBe(darkTheme.colors.focusForeground);
  host.key("right");
  expect(host.focused()!.label).toBe("Search");
  host.key("enter");
  expect(onActivate).toHaveBeenCalledWith("search");
});

test("TopNav: activateOnFocus switches without Enter", async () => {
  const onActivate = vi.fn();
  const { host } = await mount(() => <TopNav items={items} active="home" activateOnFocus autofocus onActivate={onActivate} />);
  await Promise.resolve();
  host.key("right");
  expect(onActivate).toHaveBeenLastCalledWith("movies");
});

test("SideNav: widens while an item has focus and shows labels", async () => {
  const { root, host } = await mount(() => <SideNav items={items} active="home" collapsedWidth={100} expandedWidth={300} />);
  expect(root.get("width")).toBe(100);
  const labels = () => [...root.walk()].filter((n) => n.kind === "text" && n.text === "Movies").map((n) => n.props.alpha);
  expect(labels()).toEqual([0]);
  root.find((n) => n.kind === "list")!.focus();
  expect(host.focused()!.label).toBe("Home, current");
  expect(root.get("width")).toBe(300);
  expect(labels()).toEqual([1]);
  host.key("down");
  expect(host.focused()!.label).toBe("Movies");
  expect(root.get("width")).toBe(300);
  host.setFocused(null);
  expect(root.get("width")).toBe(100);
});

test("SideNav: icons default to the label's first letter", async () => {
  const { root } = await mount(() => <SideNav items={[{ id: "a", label: "account" }, { id: "b", label: "Browse", icon: "Br" }]} />);
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["A", "account", "Br", "Browse"]);
});

test("a vector icon draws as the item's own icon, never as text, in the label's color: before the label at the top, in the glyph's place on the side", async () => {
  const sizes: number[] = [];
  const icon = (p: { color: Color; size: number }) => (sizes.push(p.size), <Icon icon={search} color={p.color} size={p.size} />);
  const withIcon = [{ id: "home", label: "Home" }, { id: "search", label: "Search", icon }];
  const top = await mount(() => <TopNav items={withIcon} active="home" autofocus />);
  await Promise.resolve();
  const tab = [...top.root.walk()].find((n) => n.label === "Search")!;
  expect(tab.children.map((n) => n.kind)).toEqual(["image", "text"]);
  expect([...top.root.walk()].filter((n) => n.kind === "text").map((n) => n.text)).toEqual(["Home", "Search"]);
  expect(tab.children[0]!.props.color).toBe(darkTheme.colors.mutedForeground);
  top.host.key("right");
  // Focused, the icon takes the label's ink, the same node.
  expect(tab.children[0]!.props.color).toBe(darkTheme.colors.focusForeground);
  expect(sizes).toEqual([darkTheme.typography.md.fontSize]);
  const side = await mount(() => <SideNav items={withIcon} active="home" />);
  expect([...side.root.walk()].filter((n) => n.kind === "text").map((n) => n.text)).toEqual(["H", "Home", "Search"]);
});
