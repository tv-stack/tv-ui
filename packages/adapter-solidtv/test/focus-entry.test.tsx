// Focus that lands without a list's own key scroll is brought into view: a key that enters a rail the
// wheel scrolled, focus given to a far row of a page. A key goes on from the focused item even when
// the pointer scrolled it away. With the `nearestVisible` extension, a key into a rail the pointer
// scrolled focuses what shows there instead, an arrow from a row the pointer scrolled out of view
// focuses the nearest row that shows in full, and nothing scrolls back.
import { afterEach, expect, test, vi } from "vitest";
import { flush } from "solid-js";
import type { ElementNode } from "@solidtv/solid";
import { Box, Button, List, extendAdapter, type HostAdapter } from "@tv-ui/base";
import { ScrollBar } from "@tv-ui/base/scroll-bar";
import { mountWithPointer } from "./harness";
import { solidtv } from "../src";
import { scroll } from "../src/scroll";
import { nearestVisible } from "../src/focus-entry";
import { setKeyEntry } from "../src/scroll";
import { focusVisible } from "../src/focus-visible";

let pointer: ReturnType<typeof mountWithPointer>;
afterEach(() => {
  pointer.cleanup();
  // The extension sets the scroll extension's key entry for the app; the next test starts without it.
  setKeyEntry(undefined);
});

/** A remote key: the window hears it first (the scroll extension), then the focus manager, unless it was taken. */
async function press(key: string, keyCode: number) {
  const e = Object.assign(new Event("keydown", { cancelable: true }), { key, keyCode });
  Object.defineProperty(e, "isTrusted", { value: true });
  (pointer.window as EventTarget).dispatchEvent(e);
  if (!e.defaultPrevented) await pointer.key(key, keyCode);
  await pointer.wait(400);
}
const DOWN = ["ArrowDown", 40] as const;

/** Two rails of eight cards (`width` wide, `step` apart) in a page; returns the rails and the page. */
function rails(adapter: HostAdapter, width = 400, step = 500) {
  let frameTime = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((frameTime += 16)), 16));
  vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
  const lists: ElementNode[] = [];
  let page!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <List ref={page} orientation="vertical" gap={0} width={1920} height={800} scroll="edge">
          {[0, 1].map((r) => (
            <Box y={r * 400} width={1920} height={400}>
              <List ref={(n) => (lists[r] = n as ElementNode)} gap={step - width} width={8 * step} height={400} scroll="auto">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  // The x a flex layout gives each card (the harness lays out without writing it).
                  <Button label={`Card ${r}.${i}`} x={i * step} width={width} height={400} />
                ))}
              </List>
              <ScrollBar target={() => lists[r]} orientation="horizontal" y={384} width={1920} />
            </Box>
          ))}
        </List>
      </Box>
    ),
    {},
    adapter,
  );
  return { top: lists[0]!, bottom: lists[1]!, page };
}

/** Scrolls a rail sideways with the wheel, by `by` pixels: the lower one (at 600), or the one at `y`. */
async function wheelRail(by: number, y = 600) {
  await pointer.move(960, y);
  const e = Object.assign(new Event("wheel"), { deltaX: by, deltaY: 0, deltaMode: 0, wheelDeltaX: -by, clientX: 960, clientY: y, pageX: 960, pageY: y });
  (pointer.window as EventTarget).dispatchEvent(e);
  // A new wheel gesture next time.
  await pointer.wait(400);
}

/** Where a node starts on the stage, sideways: its list's place plus its own. */
const stageX = (card: ElementNode) => (card.parent!.x ?? 0) + (card.x ?? 0);
const xOf = (list: ElementNode) => list.x ?? 0;

test("a key into a rail the wheel scrolled focuses the card it remembered and scrolls it to where keys rest it", async () => {
  const { top, bottom } = rails(extendAdapter(solidtv, scroll));
  await pointer.focus(top.children[0] as ElementNode);
  await wheelRail(1200);
  expect(xOf(bottom)).toBe(-1200);
  await press(...DOWN);
  const card = pointer.active()!;
  expect(card).toBe(bottom.children[0]);
  // A rail that keeps the focused card at its start (`auto`) brings it back there: fully in view.
  expect(xOf(bottom)).toBe(0);
  expect(stageX(card)).toBeGreaterThanOrEqual(0);
  expect(stageX(card) + card.width).toBeLessThanOrEqual(1920);
});

test("with nearestVisible, the key focuses the card that shows nearest the focus, and the rail stays where the wheel left it", async () => {
  const { top, bottom } = rails(extendAdapter(solidtv, scroll, nearestVisible));
  await pointer.focus(top.children[0] as ElementNode);
  await wheelRail(1200);
  await press(...DOWN);
  const card = pointer.active()!;
  expect(xOf(bottom)).toBe(-1200);
  // Cards 3 (1500 - 1200 = 300) to 5 show in full; card 3 is the nearest to card 0 above.
  expect(card).toBe(bottom.children[3]);
  expect(stageX(card)).toBe(300);
  // The next key moves on as keys do.
  await press("ArrowRight", 39);
  expect(pointer.active()).toBe(bottom.children[4]);
});

test("with nearestVisible, a rail with no card in full view falls back to the remembered card, scrolled into place", async () => {
  // Cards 1800 wide, 1900 apart: scrolled by 1000, card 0 shows from -1000 and card 1 from 900, both cut.
  const { top, bottom } = rails(extendAdapter(solidtv, scroll, nearestVisible), 1800, 1900);
  await pointer.focus(top.children[0] as ElementNode);
  await wheelRail(1000);
  expect(xOf(bottom)).toBe(-1000);
  await press(...DOWN);
  expect(pointer.active()).toBe(bottom.children[0]);
  expect(xOf(bottom)).toBe(0);
});

/** A page of five 400-tall rows of one button each, in a 1080-tall stage. */
function page(adapter: HostAdapter) {
  let frameTime = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((frameTime += 16)), 16));
  vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
  let list!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <List ref={list} orientation="vertical" gap={0} width={1920} height={2000} scroll="edge">
          {[0, 1, 2, 3, 4].map((i) => (
            <Button label={`Row ${i}`} y={i * 400} width={1920} height={400} />
          ))}
        </List>
        <ScrollBar target={() => list} x={1904} height={1080} />
      </Box>
    ),
    {},
    adapter,
  );
  return list;
}

test("focus given to a far row (focus memory, useFocus) scrolls the page to show it, and the next arrow goes on from it", async () => {
  const list = page(solidtv);
  await pointer.focus(list.children[0] as ElementNode);
  solidtv.focus(list.children[4] as ElementNode);
  flush();
  await pointer.wait(50);
  // Edge scrolling: as little as it takes, so the row ends at the stage's end.
  expect(list.y).toBe(-920);
  expect(list.selected).toBe(4);
  await pointer.key("ArrowUp", 38);
  expect(pointer.active()).toBe(list.children[3]);
});

/** Scrolls the page down with the wheel, by `by` pixels. */
async function wheelPage(by: number) {
  await pointer.move(960, 500);
  (pointer.window as EventTarget).dispatchEvent(Object.assign(new Event("wheel"), { deltaX: 0, deltaY: by, deltaMode: 0, wheelDeltaY: -by, clientX: 960, clientY: 500, pageX: 960, pageY: 500 }));
  await pointer.wait(400);
}

/** Whether a node shows in full on the 1920x1080 stage, given where its list is. */
const shownInFull = (node: ElementNode) => {
  const x = (node.parent!.x ?? 0) + (node.x ?? 0);
  const y = (node.parent!.y ?? 0) + (node.y ?? 0);
  return x >= 0 && x + node.width <= 1920 && y >= 0 && y + node.height <= 1080;
};

test("by default, Down from a focused row the wheel scrolled away goes to the row below and scrolls the page to it", async () => {
  const list = page(extendAdapter(solidtv, scroll));
  await pointer.focus(list.children[0] as ElementNode);
  await wheelPage(900);
  expect(list.y ?? 0).toBe(-900);
  await press(...DOWN);
  // Not back to row 0 first, and not to the row that shows (3): the row below the focus.
  expect(pointer.active()).toBe(list.children[1]);
  expect(shownInFull(pointer.active()!)).toBe(true);
  await press(...DOWN);
  expect(pointer.active()).toBe(list.children[2]);
});

const UP = ["ArrowUp", 38] as const;
const LEFT = ["ArrowLeft", 37] as const;
const RIGHT = ["ArrowRight", 39] as const;

test("with nearestVisible, Down from a row the wheel scrolled above the view focuses the first row that shows in full, and the page stays", async () => {
  const list = page(extendAdapter(solidtv, scroll, nearestVisible));
  await pointer.focus(list.children[0] as ElementNode);
  await wheelPage(900);
  await press(...DOWN);
  // Row 2 (-100 to 300) is cut at the top; row 3 (300 to 700) is the first in full.
  expect(pointer.active()).toBe(list.children[3]);
  expect(list.y ?? 0).toBe(-900);
  // The next key goes on as keys do: row 4, scrolled into view.
  await press(...DOWN);
  expect(pointer.active()).toBe(list.children[4]);
  expect(shownInFull(pointer.active()!)).toBe(true);
});

test("with nearestVisible, Up from a row the wheel scrolled below the view focuses the last row that shows in full, and the page stays", async () => {
  const list = page(extendAdapter(solidtv, scroll, nearestVisible));
  solidtv.focus(list.children[4] as ElementNode);
  flush();
  await pointer.wait(400);
  expect(list.y).toBe(-920);
  await wheelPage(-920);
  expect(list.y ?? 0).toBe(0);
  await press(...UP);
  // Rows 0 and 1 show in full, row 2 (800 to 1200) is cut: row 1 is the last in full.
  expect(pointer.active()).toBe(list.children[1]);
  expect(list.y ?? 0).toBe(0);
  await press(...UP);
  expect(pointer.active()).toBe(list.children[0]);
});

test("with nearestVisible, a key that points away from the view focuses the row that shows nearest the focus too", async () => {
  // Up with the focus above the view: the first row in full, not the row above the focus.
  let list = page(extendAdapter(solidtv, scroll, nearestVisible));
  await pointer.focus(list.children[1] as ElementNode);
  await wheelPage(900);
  await press(...UP);
  expect(pointer.active()).toBe(list.children[3]);
  expect(list.y ?? 0).toBe(-900);
  pointer.cleanup();
  // Down with the focus below the view: the last row in full.
  list = page(extendAdapter(solidtv, scroll, nearestVisible));
  solidtv.focus(list.children[4] as ElementNode);
  flush();
  await pointer.wait(400);
  await wheelPage(-920);
  await press(...DOWN);
  expect(pointer.active()).toBe(list.children[1]);
  expect(list.y ?? 0).toBe(0);
});

test("with nearestVisible, a row that is only partly out of view counts as out of view; with no row in full view, the key goes on as by default", async () => {
  let list = page(extendAdapter(solidtv, scroll, nearestVisible));
  await pointer.focus(list.children[0] as ElementNode);
  // Row 0 shows from -100: cut, so Down takes the first row in full, row 1 (300 to 700).
  await wheelPage(100);
  await press(...DOWN);
  expect(pointer.active()).toBe(list.children[1]);
  expect(list.y ?? 0).toBe(-100);
  pointer.cleanup();
  // Rows 1700 tall in a 1080 stage: none shows in full.
  let frameTime = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((frameTime += 16)), 16));
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <List ref={list} orientation="vertical" gap={0} width={1920} height={5100} scroll="edge">
          {[0, 1, 2].map((i) => (
            <Button label={`Row ${i}`} y={i * 1700} width={1920} height={1700} />
          ))}
        </List>
        <ScrollBar target={() => list} x={1904} height={1080} />
      </Box>
    ),
    {},
    extendAdapter(solidtv, scroll, nearestVisible),
  );
  await pointer.focus(list.children[0] as ElementNode);
  await wheelPage(2000);
  await press(...DOWN);
  expect(pointer.active()).toBe(list.children[1]);
});

/** Six rows of six cards (400 wide, 480 apart, 300 tall), each row a rail with a bar, in a page. */
function grid(adapter: HostAdapter) {
  let frameTime = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((frameTime += 16)), 16));
  vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
  let list!: ElementNode;
  const rows: ElementNode[] = [];
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <List ref={list} orientation="vertical" gap={0} width={1920} height={1800} scroll="edge">
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <Box y={r * 300} width={1920} height={300}>
              <List ref={(n) => (rows[r] = n as ElementNode)} gap={80} width={2880} height={300} scroll="auto">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Button label={`Card ${r}.${i}`} x={i * 480} width={400} height={300} />
                ))}
              </List>
              <ScrollBar target={() => rows[r]} orientation="horizontal" y={284} width={1920} />
            </Box>
          ))}
        </List>
        <ScrollBar target={() => list} x={1904} height={1080} />
      </Box>
    ),
    {},
    adapter,
  );
  return { list, rows };
}

test("with nearestVisible, Left and Right from a row the wheel scrolled away focus the nearest row that shows: the card it remembers, else the one in the focus's column", async () => {
  for (const [key, kept, card] of [
    // Row 3 remembers card 0, which shows: where a key into it lands.
    [LEFT, 0, 0],
    // Row 3 remembers card 5 (2400 to 2800), off the stage: the card in the focus's column.
    [RIGHT, 5, 2],
  ] as const) {
    const { list, rows } = grid(extendAdapter(solidtv, scroll, nearestVisible));
    rows[3]!.selected = kept;
    await pointer.focus(rows[0]!.children[2] as ElementNode);
    await wheelPage(700);
    // Row 2 shows from -100 (cut); row 3 (200 to 500) is the nearest in full.
    await press(key[0], key[1]);
    expect(pointer.active()).toBe(rows[3]!.children[card]);
    expect(list.y ?? 0).toBe(-700);
    pointer.cleanup();
  }
});

test("with nearestVisible, the card nearest the focus's column that shows in full, in a rail the wheel scrolled too", async () => {
  const { list, rows } = grid(extendAdapter(solidtv, scroll, nearestVisible));
  await pointer.focus(rows[0]!.children[3] as ElementNode);
  // Row 2 (600 to 900 on the stage) scrolled sideways by 500: cards 2 to 4 show in full.
  await wheelRail(500, 750);
  expect(xOf(rows[2]!)).toBe(-500);
  // Then the page by 500: row 1 is cut at the top, row 2 (100 to 400) is the first in full.
  await wheelPage(500);
  await press(...DOWN);
  // Card 4 (1920 - 500 = 1420) is the nearest to card 3 above (1440); card 3 is at 940.
  expect(pointer.active()).toBe(rows[2]!.children[4]);
  expect(xOf(rows[2]!)).toBe(-500);
  expect(list.y ?? 0).toBe(-500);
});

test("with nearestVisible and focusVisible, the key that moves to the row that shows brings the ring back in the same press", async () => {
  const list = page(extendAdapter(solidtv, scroll, nearestVisible, focusVisible));
  await pointer.focus(list.children[0] as ElementNode);
  await wheelPage(900);
  expect((list.children[0] as ElementNode).states.has("$focus")).toBe(false);
  await press(...DOWN);
  const row = pointer.active()!;
  expect(row).toBe(list.children[3]);
  expect(row.states.has("$focus")).toBe(true);
});

for (const [mode, extensions] of [
  ["by default", [scroll]],
  ["with nearestVisible", [scroll, nearestVisible]],
] as const) {
  test(`${mode}, Down from a card the wheel scrolled out of its rail goes to the row below, its card in full view`, async () => {
    const { top, bottom } = rails(extendAdapter(solidtv, ...extensions));
    await pointer.focus(top.children[1] as ElementNode);
    await wheelRail(1200, 200);
    expect(xOf(top)).toBe(-1200);
    await press(...DOWN);
    // The lower rail was not scrolled: its remembered card, in both modes.
    expect(pointer.active()).toBe(bottom.children[0]);
    expect(shownInFull(pointer.active()!)).toBe(true);
  });

  test(`${mode}, Right from a card the wheel scrolled out of its rail: its neighbour scrolled into view, or with nearestVisible the card that shows nearest, in place`, async () => {
    const { top } = rails(extendAdapter(solidtv, ...extensions));
    await pointer.focus(top.children[1] as ElementNode);
    await wheelRail(1200, 200);
    await press("ArrowRight", 39);
    // With nearestVisible: card 1 (at -700) is off the stage's start, so card 3 (300), the first that
    // shows in full, is the nearest; the key lands there and the rail stays where the wheel left it.
    expect(pointer.active()).toBe(top.children[extensions.length > 1 ? 3 : 2]);
    expect(shownInFull(pointer.active()!)).toBe(true);
    if (extensions.length > 1) expect(xOf(top)).toBe(-1200);
  });

  test(`${mode}, OK on a card the wheel scrolled away brings it back into view and presses nothing`, async () => {
    const list = page(extendAdapter(solidtv, ...extensions));
    await pointer.focus(list.children[0] as ElementNode);
    await wheelPage(900);
    await press("Enter", 13);
    expect(pointer.active()).toBe(list.children[0]);
    expect(list.y ?? 0).toBe(0);
  });
}

test("Down from a card the wheel scrolled away, into a rail the wheel scrolled too: the remembered card in place, or with nearestVisible the card that shows nearest", async () => {
  for (const [extensions, card, x] of [
    [[scroll], 0, 0],
    // The focus (card 0, at -1200) is off the stage: card 3, the first that shows in full, is the nearest.
    [[scroll, nearestVisible], 3, -1200],
  ] as const) {
    const { top, bottom } = rails(extendAdapter(solidtv, ...extensions));
    await pointer.focus(top.children[0] as ElementNode);
    await wheelRail(1200, 200);
    await wheelRail(1200);
    await press(...DOWN);
    expect(pointer.active()).toBe(bottom.children[card]);
    expect(xOf(bottom)).toBe(x);
    expect(shownInFull(pointer.active()!)).toBe(true);
    pointer.cleanup();
    setKeyEntry(undefined);
  }
});
