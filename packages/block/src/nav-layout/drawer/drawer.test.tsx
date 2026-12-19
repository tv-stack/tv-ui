import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createTestHost, mount, type TestNode } from "@tv-ui/adapter-test";
import { Button } from "@tv-ui/component";
import { NavLayout } from "..";
import { navDrawer } from ".";

const items = [
  { id: "home", label: "Home" },
  { id: "genres", label: "Genres" },
];

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** A phone held upright (960 wide) or a TV (1920). */
const screen = async (width: number, onActivate = vi.fn()) => {
  const host = createTestHost();
  host.setViewport(width, width === 960 ? 1800 : 1080);
  const mounted = await mount(
    () => (
      <NavLayout
        drawer={navDrawer({ menuLabel: "Menu", closeLabel: "Close" })}
        items={items}
        active="home"
        onActivate={onActivate}
        end={[<Button label="Search">S</Button>, <Button label="Settings">⚙</Button>]}
      >
        <Button autofocus>Play</Button>
      </NavLayout>
    ),
    host,
  );
  await Promise.resolve();
  return mounted;
};

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};
const walk = (node: TestNode, out: TestNode[] = []): TestNode[] => {
  out.push(node);
  node.children.forEach((c) => walk(c, out));
  return out;
};
const labels = (root: TestNode) =>
  walk(root)
    .filter((n) => n.kind === "focusable")
    .map((n) => n.props.label as string);
const byLabel = (root: TestNode, label: string) => root.find((n) => n.kind === "focusable" && n.props.label === label)!;

test("navDrawer: on a wide stage the bar keeps its tabs and has no menu button", async () => {
  const { root } = await screen(1920);
  expect(labels(root)).toContain("Home, current");
  expect(labels(root)).not.toContain("Menu");
});

test("navDrawer: on a narrow stage the bar shows its end then the menu button at the right edge, and no tabs", async () => {
  const { root, host } = await screen(960);
  expect(labels(root)).not.toContain("Home, current");
  host.key("up");
  expect(host.focused()!.label).toBe("Search");
  host.key("right");
  host.key("right");
  expect(host.focused()!.label).toBe("Menu");
});

test("navDrawer: the menu button opens the drawer on the current item; an item activates and closes it", async () => {
  const onActivate = vi.fn();
  const { root, host } = await screen(960, onActivate);
  byLabel(root, "Menu").click();
  await settle();
  expect(host.focused()!.label).toBe("Home, current");
  host.key("down");
  expect(host.focused()!.label).toBe("Genres");
  host.key("enter");
  expect(onActivate).toHaveBeenCalledWith("genres");
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
  expect(labels(root)).not.toContain("Genres");
});

test("navDrawer: Back, a press outside and a swipe to the left close it", async () => {
  const { root, host } = await screen(960);
  const open = async () => {
    byLabel(root, "Menu").click();
    await settle();
    expect(labels(root)).toContain("Genres");
  };
  const closed = async () => {
    await vi.advanceTimersByTimeAsync(1000);
    await settle();
    expect(labels(root)).not.toContain("Genres");
  };
  await open();
  host.keyDown("Back");
  await closed();
  expect(host.focused()!.label).toBe("Menu");
  await open();
  host.pressOutside();
  await closed();
  await open();
  // A tap that does not move presses the row; a swipe to the left closes the drawer.
  const row = byLabel(root, "Genres");
  row.pointerDown(200, 20, { pointerType: "touch" });
  row.pointerMove(150, 22, { pointerType: "touch" });
  row.pointerMove(60, 24, { pointerType: "touch" });
  row.pointerUp(60, 24);
  await closed();
  await open();
  // On its empty space too.
  const space = byLabel(root, "Close");
  space.pointerDown(300, 900, { pointerType: "touch" });
  space.pointerMove(200, 900, { pointerType: "touch" });
  space.pointerUp(100, 900);
  await closed();
});

test("navDrawer: a tap on an item activates it", async () => {
  const onActivate = vi.fn();
  const { root } = await screen(960, onActivate);
  byLabel(root, "Menu").click();
  await settle();
  byLabel(root, "Genres").click(10, 10, { pointerType: "touch" });
  expect(onActivate).toHaveBeenCalledWith("genres");
});
