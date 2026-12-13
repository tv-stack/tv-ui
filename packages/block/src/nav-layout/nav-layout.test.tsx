import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Button } from "@tv-ui/component";
import { SIDE_NAV_WIDTH } from "../side-nav";
import { NavLayout, navPageWidth } from ".";

const items = [
  { id: "home", label: "Home" },
  { id: "search", label: "Search" },
];

const screen = (position: "top" | "left", onActivate = vi.fn()) =>
  mount(() => (
    <NavLayout position={position} items={items} active="home" onActivate={onActivate} end={<Button label="Settings">⚙</Button>}>
      <Button autofocus>Play</Button>
      <Button>More</Button>
    </NavLayout>
  ));

test("NavLayout top: the bar is the page's first row, its end after the tabs", async () => {
  const { host } = await screen("top");
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Play");
  host.key("up");
  expect(host.focused()!.label).toBe("Home, current");
  host.key("right");
  host.key("right");
  expect(host.focused()!.label).toBe("Settings");
  host.key("down");
  expect(host.focused()!.label).toBe("Play");
});

test("NavLayout left: Left opens the menu, its end comes after the items and keeps it open, Right goes back", async () => {
  const onActivate = vi.fn();
  const { root, host } = await screen("left", onActivate);
  await Promise.resolve();
  const nav = root.find((n) => n.get("width") === SIDE_NAV_WIDTH)!;
  expect(host.focused()!.label).toBe("Play");
  host.key("down");
  expect(host.focused()!.label).toBe("More");
  host.key("left");
  expect(host.focused()!.label).toBe("Home, current");
  expect(nav.get("width")).toBe(360);
  host.key("down");
  host.key("enter");
  expect(onActivate).toHaveBeenCalledWith("search");
  host.key("down");
  expect(host.focused()!.label).toBe("Settings");
  expect(nav.get("width")).toBe(360);
  host.key("right");
  expect(host.focused()!.label).toBe("More");
  expect(nav.get("width")).toBe(SIDE_NAV_WIDTH);
});

test("navPageWidth: the menu on the left takes its collapsed width", () => {
  expect(navPageWidth("top", 1920)).toBe(1920);
  expect(navPageWidth(undefined, 1920)).toBe(1920);
  expect(navPageWidth("left", 1920)).toBe(1920 - SIDE_NAV_WIDTH);
});
