import { describe, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { createTestHost, mount } from "@tv-ui/adapter-test";
import { Box, type HostLinks } from "../host";
import { Link, LinkProvider } from "./Link";
import { linkMenu } from "./menu";
import { LinkStatus } from "./status";

const URL_OUT = "https://other.test/page";

function fakeLinks(windows = true, share = false) {
  const [hovered, setHovered] = createSignal<string | null>(null);
  const links: HostLinks & { setHovered: (href: string | null) => void } = {
    open: vi.fn(),
    windows,
    canShare: () => share,
    share: vi.fn(async () => {}),
    hovered,
    setHovered: (href) => void setHovered(href),
  };
  return links;
}

// The menu opens on the next flush, and takes focus a microtask later.
const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await Promise.resolve();
    flush();
  }
};

describe("Link", () => {
  test("it is announced as a link, carries its href, and OK calls onPress first: true keeps it from opening", async () => {
    const onPress = vi.fn(() => true);
    const navigate = vi.fn();
    const { root, host } = await mount(() => (
      <LinkProvider navigate={navigate}>
        <Link href="/title/1" label="Title 1" onPress={onPress} />
      </LinkProvider>
    ));
    expect(root.label).toBe("Title 1, link");
    expect(root.props.href).toBe("/title/1");
    root.focus();
    host.key("enter");
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  test("a path of the app's own goes through the provider's navigate; a URL out of it through its open, else the adapter's links", async () => {
    const navigate = vi.fn();
    const open = vi.fn(() => true);
    const inside = await mount(() => (
      <LinkProvider navigate={navigate} open={open} base="https://app.test/home">
        <Link href="/title/1" label="Title 1" />
      </LinkProvider>
    ));
    inside.root.focus();
    inside.host.key("enter");
    expect(navigate).toHaveBeenCalledWith("/title/1");
    inside.dispose();
    const outside = await mount(() => (
      <LinkProvider navigate={navigate} open={open} base="https://app.test/home">
        <Link href={URL_OUT} label="Out" />
      </LinkProvider>
    ));
    outside.root.focus();
    outside.host.key("enter");
    expect(open).toHaveBeenCalledWith(URL_OUT, "self");
    outside.dispose();
    const host = createTestHost();
    const links = fakeLinks();
    host.links = links;
    const plain = await mount(() => <Link href={URL_OUT} target="_blank" label="Out" />, host);
    plain.root.focus();
    plain.host.key("enter");
    expect(links.open).toHaveBeenCalledWith(URL_OUT, "tab");
  });

  test("Ctrl or Cmd+OK opens a new tab and Shift+OK a new window where the platform has them; on a TV they press", async () => {
    const host = createTestHost();
    const links = fakeLinks(true);
    host.links = links;
    const onPress = vi.fn(() => true);
    const { root } = await mount(() => <Link href={URL_OUT} label="Out" onPress={onPress} />, host);
    root.focus();
    host.keyDown("Enter", { ctrl: true });
    expect(links.open).toHaveBeenLastCalledWith(URL_OUT, "tab");
    host.keyDown("Enter", { meta: true });
    expect(links.open).toHaveBeenLastCalledWith(URL_OUT, "tab");
    host.keyDown("Enter", { shift: true });
    expect(links.open).toHaveBeenLastCalledWith(URL_OUT, "window");
    expect(onPress).not.toHaveBeenCalled();
    const tv = createTestHost();
    tv.links = fakeLinks(false);
    const onTvPress = vi.fn(() => true);
    const t = await mount(() => <Link href={URL_OUT} label="Out" onPress={onTvPress} />, tv);
    t.root.focus();
    tv.keyDown("Enter", { ctrl: true });
    expect(onTvPress).toHaveBeenCalledTimes(1);
  });

  test("a disabled link presses nothing", async () => {
    const onPress = vi.fn();
    const { root, host } = await mount(() => <Link href="/x" label="X" disabled onPress={onPress} />);
    root.focus();
    host.key("enter");
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe("link menu", () => {
  const setup = async (links: HostLinks | undefined, options: Parameters<typeof linkMenu>[0] = {}) => {
    const host = createTestHost();
    if (links) host.links = links;
    const onPress = vi.fn(() => true);
    const mounted = await mount(() => <Link href={URL_OUT} label="Out" text="Other page" onPress={onPress} menu={linkMenu(options)} />, host);
    mounted.root.focus();
    const items = () => (host.overlays[0] ? [...host.overlays[0].walk()].filter((n) => n.kind === "focusable") : []);
    const labels = () => items().map((n) => n.label).filter(Boolean);
    const item = (label: string) => items().find((n) => n.label === label)!;
    return { ...mounted, onPress, labels, item };
  };

  test("the Menu key opens it under the link, with what the platform can do; its items open, copy and share", async () => {
    const links = fakeLinks(true, true);
    const { host, root, labels, item, onPress } = await setup(links);
    expect(host.keyDown("ContextMenu")).toBe(true);
    await settle();
    expect(labels()).toEqual(["Open link", "Open in new tab", "Open in new window", "Copy link address", "Copy link text", "Share…"]);
    expect(host.focused() === item("Open link")).toBe(true);
    item("Open in new window").press();
    await settle();
    expect(links.open).toHaveBeenCalledWith(URL_OUT, "window");
    expect(host.focused()).toBe(root);
    host.keyDown("F10", { shift: true });
    await settle();
    item("Copy link text").press();
    await settle();
    expect(host.clipboardData.text).toBe("Other page");
    root.contextMenu(5, 5);
    await settle();
    item("Copy link address").press();
    await settle();
    expect(host.clipboardData.text).toBe(URL_OUT);
    root.contextMenu(5, 5);
    await settle();
    item("Share…").press();
    expect(links.share).toHaveBeenCalledWith({ url: URL_OUT, title: "Other page" });
    await settle();
    root.contextMenu(5, 5);
    await settle();
    item("Open link").press();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test("on a TV (no tabs) and without the extension it offers no new tab, window or share; the app's items come after a separator", async () => {
    const tv = await setup(fakeLinks(false, false), { items: (link) => [{ label: `Add ${link.text}`, onSelect() {} }], labels: { open: "Mở liên kết" } });
    tv.host.keyDown("ContextMenu");
    await settle();
    expect(tv.labels()).toEqual(["Mở liên kết", "Copy link address", "Copy link text", "Add Other page"]);
    tv.host.keyDown("Back");
    await settle();
    expect(tv.host.overlays).toHaveLength(0);
    expect(tv.host.focused()).toBe(tv.root);
    tv.dispose();
    const none = await setup(undefined, { commands: ["open", "copyLink"] });
    none.host.keyDown("ContextMenu");
    await settle();
    expect(none.labels()).toEqual(["Open link", "Copy link address"]);
  });
});

describe("link status", () => {
  test("it shows the address of the link under the pointer, and nothing otherwise", async () => {
    const host = createTestHost();
    const links = fakeLinks();
    host.links = links;
    const { root } = await mount(
      () => (
        <Box>
          <Link href={URL_OUT} label="Out" />
          <LinkStatus />
        </Box>
      ),
      host,
    );
    const texts = () => [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
    expect(texts()).toEqual([]);
    links.setHovered(URL_OUT);
    flush();
    expect(texts()).toContain(URL_OUT);
    links.setHovered(null);
    flush();
    expect(texts()).not.toContain(URL_OUT);
  });
});
