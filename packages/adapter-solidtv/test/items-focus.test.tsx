// New items keep the focus. A CardGrid keeps its rows and cards by place: new items (a next page
// appended, a list refreshed) fill the cards already made, so the focused card keeps its node and the
// remote keeps working; a focused card that goes (fewer items) gives the focus to its row's list, or
// the last row's. A ContentRail keeps a card per id: a next page mapped to new objects keeps them all.
import { afterEach, expect, test } from "vitest";
import { createSignal, flush } from "solid-js";
import type { ElementNode } from "@solidtv/solid";
import { Button, extendAdapter } from "@tv-ui/base";
import { CardGrid } from "@tv-ui/block/grid";
import { ContentRail } from "@tv-ui/block/rail";
import { mountWithPointer } from "./harness";
import { solidtv } from "../src";
import { focusScope } from "../src/focus-scope";

let pointer: ReturnType<typeof mountWithPointer>;
afterEach(() => pointer.cleanup());

const items = Array.from({ length: 9 }, (_, i) => ({ id: `t${i}`, title: `Title ${i}` }));
const label = () => pointer.active()?.announce;

async function mountGrid(list: () => typeof items, renderItem?: boolean) {
  pointer = mountWithPointer(
    () => (
      <CardGrid
        autofocus
        items={list()}
        columns={3}
        cardWidth={200}
        renderItem={renderItem ? (item) => <Button label={item.title} width={200} height={100} /> : undefined}
      />
    ),
    {},
    extendAdapter(solidtv, focusScope),
  );
  await pointer.wait(50);
}

test("appending a page keeps the focused card, and the keys go on into the new cards", async () => {
  const [list, setList] = createSignal(items.slice(0, 5));
  await mountGrid(list);
  await pointer.key("ArrowDown", 40);
  await pointer.key("ArrowRight", 39);
  const card = pointer.active();
  expect(label()).toBe("Title 4");
  setList(items);
  flush();
  await pointer.wait(50);
  expect(pointer.active()).toBe(card);
  expect((card as ElementNode).destroyed).not.toBe(true);
  await pointer.key("ArrowRight", 39);
  expect(label()).toBe("Title 5");
  await pointer.key("ArrowDown", 40);
  expect(label()).toBe("Title 8");
});

test("fewer items: the focus goes to the last row, in its column", async () => {
  const [list, setList] = createSignal(items);
  await mountGrid(list);
  await pointer.key("ArrowDown", 40);
  await pointer.key("ArrowDown", 40);
  await pointer.key("ArrowRight", 39);
  expect(label()).toBe("Title 7");
  setList(items.slice(0, 5));
  flush();
  await pointer.wait(50);
  expect(label()).toBe("Title 4");
  await pointer.key("ArrowLeft", 37);
  expect(label()).toBe("Title 3");
});

test("renderItem: a new item in the focused place gives the focus back to its row", async () => {
  const [list, setList] = createSignal(items);
  await mountGrid(list, true);
  await pointer.key("ArrowDown", 40);
  await pointer.key("ArrowRight", 39);
  expect(label()).toBe("Title 4");
  setList(items.map((i) => (i.id === "t4" ? { id: "x", title: "X" } : i)));
  flush();
  await pointer.wait(50);
  expect(label()).toBe("X");
  await pointer.key("ArrowRight", 39);
  expect(label()).toBe("Title 5");
});

test("a rail: a next page of new objects keeps the focused card and the scroll, and Right goes on into it", async () => {
  // As an app maps its data to cards: new objects each time.
  const [count, setCount] = createSignal(6);
  const cards = () => items.concat(items).slice(0, count()).map((item, i) => ({ ...item, id: `c${i}`, title: `Card ${i}` }));
  pointer = mountWithPointer(() => <ContentRail x={64} autofocus items={cards()} cardWidth={300} />, {}, extendAdapter(solidtv, focusScope));
  await pointer.wait(50);
  for (let i = 0; i < 5; i++) await pointer.key("ArrowRight", 39);
  const card = pointer.active() as ElementNode;
  expect(label()).toBe("Card 5");
  // The card's box, in the rail's list.
  const box = card.parent!;
  const list = box.parent!;
  const at = [list.x, list.y];
  setCount(12);
  flush();
  await pointer.wait(50);
  expect(pointer.active()).toBe(card);
  expect(list.children).toHaveLength(12);
  expect(list.children.indexOf(box)).toBe(5);
  // No jump: the row stays where it was.
  expect([list.x, list.y]).toEqual(at);
  await pointer.key("ArrowRight", 39);
  expect(label()).toBe("Card 6");
});
