import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Button } from "@tv-ui/component";
import { SIDE_NAV_WIDTH } from "../../side-nav";
import { NavLayout } from "..";
import { NAV_RAIL_OPEN_WIDTH, NavRailButton, navRail } from ".";

const items = [
  { id: "home", label: "Home" },
  { id: "search", label: "Search" },
];

const screen = (onActivate = vi.fn(), onSettings = vi.fn()) =>
  mount(() => (
    <NavLayout
      position="left"
      rail={navRail({ expandLabel: "Open", collapseLabel: "Close" })}
      items={items}
      active="home"
      onActivate={onActivate}
      end={<NavRailButton icon="⚙" label="Settings" onPress={onSettings} />}
    >
      <Button autofocus>Play</Button>
      <Button>More</Button>
    </NavLayout>
  ));

/** The rail's panel: the box that changes width. */
const panelOf = (root: Awaited<ReturnType<typeof screen>>["root"]) => root.find((n) => n.kind === "scope" && n.get("clip") === true)!;

test("navRail: collapsed by default, the page beside it never moves", async () => {
  const { root, host } = await screen();
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Play");
  expect(panelOf(root).get("width")).toBe(SIDE_NAV_WIDTH);
});

test("navRail: Left opens it on the current item, Down reaches the end and the toggle, Right closes it back to the page", async () => {
  const { root, host } = await screen();
  await Promise.resolve();
  host.key("down");
  expect(host.focused()!.label).toBe("More");
  host.key("left");
  expect(host.focused()!.label).toBe("Home, current");
  expect(panelOf(root).get("width")).toBe(NAV_RAIL_OPEN_WIDTH);
  host.key("down");
  host.key("down");
  expect(host.focused()!.label).toBe("Settings");
  host.key("down");
  expect(host.focused()!.label).toBe("Close");
  host.key("right");
  expect(host.focused()!.label).toBe("More");
  expect(panelOf(root).get("width")).toBe(SIDE_NAV_WIDTH);
});

test("navRail: Back closes it; the toggle closes it from inside", async () => {
  const { root, host } = await screen();
  await Promise.resolve();
  host.key("left");
  host.keyDown("Back");
  expect(host.focused()!.label).toBe("Play");
  expect(panelOf(root).get("width")).toBe(SIDE_NAV_WIDTH);
  host.key("left");
  host.key("down");
  host.key("down");
  host.key("down");
  expect(host.focused()!.label).toBe("Close");
  // Keys come in tasks of their own: the turn in which the focus came into the rail is over.
  await Promise.resolve();
  host.key("enter");
  expect(host.focused()!.label).toBe("Play");
});

test("navRail: choosing another section closes it and leaves the focus to that section's screen; the current one goes back to the page", async () => {
  const onActivate = vi.fn();
  const { root, host } = await screen(onActivate);
  await Promise.resolve();
  host.key("left");
  host.key("down");
  host.key("enter");
  expect(onActivate).toHaveBeenCalledWith("search");
  expect(host.focused()!.label).toBe("Search");
  expect(panelOf(root).get("width")).toBe(SIDE_NAV_WIDTH);
  host.key("up");
  expect(panelOf(root).get("width")).toBe(NAV_RAIL_OPEN_WIDTH);
  host.key("enter");
  expect(onActivate).toHaveBeenLastCalledWith("home");
  expect(host.focused()!.label).toBe("Play");
});
