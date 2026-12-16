import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, IMAGE_RING_OVERLAP, List, darkTheme, type ScrollBarFeature, type ScrollBarSlot } from "@tv-ui/component";
import { cardRadius } from "../card";
import { ContentRail } from ".";
import { ContinueWatchingRail } from "../continue-watching";
import { focusMask } from "@tv-ui/component/list/focus-mask";

const items = [1, 2, 3, 4].map((i) => ({ id: i, title: `Title ${i}`, progress: i === 1 ? 0 : i === 4 ? 1 : 0.5 }));

test("Left and Right move between cards; Enter and focus report the item", async () => {
  const onSelect = vi.fn();
  const onFocusItem = vi.fn();
  const { root, host } = await mount(() => <ContentRail title="Trending" items={items} autofocus onSelect={onSelect} onFocusItem={onFocusItem} />);
  await Promise.resolve();
  expect(root.find((n) => n.kind === "text")!.text).toBe("Trending");
  expect(host.focused()!.label).toBe("Title 1");
  host.key("right");
  expect(host.focused()!.label).toBe("Title 2, 50% watched");
  expect(onFocusItem).toHaveBeenLastCalledWith(items[1], 1);
  host.key("enter");
  expect(onSelect).toHaveBeenCalledWith(items[1], 1);
  const list = root.find((n) => n.kind === "list")!;
  expect(list.orientation).toBe("horizontal");
  expect(list.props.scroll).toBe("auto");
});

test("rails stack: Up and Down move between them", async () => {
  const { host } = await mount(() => (
    <List orientation="vertical" autofocus>
      <ContentRail title="One" items={items.slice(0, 2)} />
      <ContentRail title="Two" items={items.slice(2)} />
    </List>
  ));
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Title 1");
  host.key("down");
  expect(host.focused()!.label).toBe("Title 3, 50% watched");
});

test("continue watching keeps started, unfinished items in landscape cards", async () => {
  const { root } = await mount(() => <ContinueWatchingRail items={items} />);
  const labels = [...root.walk()].filter((n) => n.kind === "focusable").map((n) => n.label);
  expect(labels).toEqual(["Title 2, 50% watched", "Title 3, 50% watched"]);
  expect(root.find((n) => n.kind === "text")!.text).toBe("Continue watching");
});

test("a scrollBar feature gets the row and the place under the cards; without one the rail is unchanged", async () => {
  const slots: ScrollBarSlot[] = [];
  const feature: ScrollBarFeature = (slot) => (slots.push(slot), <Box width={1} height={1} />);
  const { root } = await mount(() => <ContentRail title="Trending" x={64} width={1856} items={items} scrollBar={feature} />);
  await Promise.resolve();
  const slot = slots[0]!;
  expect(slot.orientation).toBe("horizontal");
  expect(slot.target()).toBe(root.find((n) => n.kind === "list"));
  expect([root.props.x, slot.x, slot.y, slot.width, slot.height]).toEqual([64, 0, 40 + 8, 1856, root.props.height - 48]);
  expect(root.children).toHaveLength(2);

  const { root: plain } = await mount(() => <ContentRail title="Trending" x={64} width={1856} items={items} />);
  expect(plain.props.direction).toBe("column");
  expect(plain.props.x).toBe(64);
});

test("items fetched again keep their cards by id: the focused card keeps the focus through a refresh, an append and a prepend", async () => {
  const page = (n: number, from = 0) => Array.from({ length: n }, (_, i) => ({ id: `m${from + i}`, title: `M${from + i}` }));
  const [items, setItems] = createSignal(page(4));
  const onFocusItem = vi.fn();
  const { host } = await mount(() => <ContentRail items={items()} autofocus onFocusItem={onFocusItem} />);
  await Promise.resolve();
  host.key("right");
  host.key("right");
  const card = host.focused()!;
  expect(card.label).toBe("M2");
  // The same items as new objects, then a next page, then one put in front.
  for (const next of [() => page(4), () => [...items(), ...page(4, 4)], () => [{ id: "new", title: "New" }, ...items()]]) {
    setItems(next());
    flush();
    await Promise.resolve();
    expect(host.focused()).toBe(card);
  }
  expect(items()).toHaveLength(9);
  host.key("right");
  expect(host.focused()!.label).toBe("M3");
  // The index reported is the card's place now.
  expect(onFocusItem).toHaveBeenLastCalledWith(expect.objectContaining({ id: "m3" }), 4);
});

test("a focus mask: the rail holds the focus at its place, the mask rings the artwork, and the cards draw no ring", async () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ id: i, title: `Card ${i}` }));
  const { root, host } = await mount(() => <ContentRail items={many} cardWidth={200} fixedFocus={1} focusMask={focusMask({ radius: 6 })} autofocus />);
  await Promise.resolve();
  const list = root.find((n) => n.kind === "list")!;
  expect(list.props.fixedFocus).toBe(1);
  const mask = list.parent!.children[1]!;
  expect([mask.get("x"), mask.get("width"), mask.get("height"), mask.get("radius")]).toEqual([0, 200, 300, 6]);
  host.key("right");
  host.key("right");
  host.key("right");
  expect(host.focused()!.label).toBe("Card 3");
  const step = mask.get("x") as number;
  expect(step).toBeGreaterThan(200);
  expect(list.scrollOffset).toBe(2 * step);
  // The card's artwork draws no ring of its own while focused: the mask draws it.
  const art = host.focused()!.find((n) => n !== host.focused() && n.props.style?.$focus?.border !== undefined)!;
  expect(art.props.style.$focus.border.width).toBe(0);
});

test("scrollPastEnd: the rail scrolls past its last card, so the mask holds still at the start to the end", async () => {
  const many = Array.from({ length: 6 }, (_, i) => ({ id: i, title: `Card ${i}` }));
  const { root, host } = await mount(() => <ContentRail items={many} cardWidth={200} fixedFocus scrollPastEnd focusMask={focusMask()} autofocus />);
  await Promise.resolve();
  const list = root.find((n) => n.kind === "list")!;
  expect(list.props.scrollPastEnd).toBe(true);
  const mask = list.parent!.children[1]!;
  expect(mask.get("x")).toBe(0);
  // Six cards fit on the stage, and still each one comes to the start.
  const steps: number[] = [];
  for (let i = 1; i < 6; i++) {
    host.key("right");
    expect(host.focused()!.label).toBe(`Card ${i}`);
    expect(mask.get("x")).toBe(0);
    steps.push(list.scrollOffset);
  }
  expect(steps[4]).toBe(5 * steps[0]!);
  expect(list.scrollMax).toBe(steps[4]);
});

test("a focus mask follows the cards' corners: their artwork's radius, with the ring right on their edge", async () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ id: i, title: `Card ${i}` }));
  const { root, host } = await mount(() => <ContentRail items={many} cardWidth={200} fixedFocus focusMask={focusMask()} autofocus />);
  await Promise.resolve();
  const mask = root.find((n) => n.kind === "list")!.parent!.children[1]!;
  const art = host.focused()!.find((n) => n !== host.focused() && n.get("radius") !== undefined)!;
  expect(mask.get("radius")).toBe(art.get("radius"));
  expect(mask.get("radius")).toBe(cardRadius(darkTheme));
  expect(mask.get("border")).toMatchObject({ width: darkTheme.focus.ringWidth, offset: -IMAGE_RING_OVERLAP });
});
