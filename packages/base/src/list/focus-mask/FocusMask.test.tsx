import { expect, test } from "vitest";
import { createSignal, flush } from "solid-js";
import { createTestHost, mount, type TestNode } from "@tv-ui/adapter-test";
import { Box, Focusable, type FocusPlace } from "../../host";
import { Button } from "../../button";
import { List } from "../List";
import { FocusMask } from ".";

/** A row of ten 200-wide items, 20 apart, holding the focus at its second place, its mask, and a button below. */
async function fixedRow() {
  const [place, setPlace] = createSignal<FocusPlace | null>(null);
  const places: (FocusPlace | null)[] = [];
  const app = await mount(() => (
    <List orientation="vertical">
      <Box width={1000} height={200}>
        <List
          gap={20}
          width={1000}
          height={200}
          fixedFocus={1}
          onFocusPlace={(p) => {
            places.push(p);
            setPlace(p);
          }}
          autofocus
        >
          {Array.from({ length: 10 }, (_, i) => (
            <Focusable label={`Item ${i}`} width={200} height={200} />
          ))}
        </List>
        <FocusMask place={place()} border={{ width: 4, color: "#ffffffff", offset: 3 }} radius={12} />
      </Box>
      <Button label="Below" />
    </List>
  ));
  await Promise.resolve();
  const row = app.root.children[0]!;
  const [list, mask] = row.children as [TestNode, TestNode];
  return { ...app, list, mask, places };
}

test("the mask sits at the focused item and holds still while the row scrolls under it", async () => {
  const { host, list, mask } = await fixedRow();
  expect(host.focused()?.label).toBe("Item 0");
  expect([mask.get("x"), mask.get("width"), mask.get("height"), mask.get("alpha")]).toEqual([0, 200, 200, 1]);
  expect(mask.get("border")).toEqual({ width: 4, color: "#ffffffff", offset: 3 });
  // The first place shows without a slide.
  expect(mask.props.transition.x.duration).toBe(0);
  // To the slot: the mask slides there.
  host.key("right");
  expect(mask.get("x")).toBe(220);
  expect(mask.props.transition.x.duration).toBe(200);
  expect(list.scrollOffset).toBe(0);
  // Past it: the row scrolls, the mask stays.
  for (let i = 2; i <= 6; i++) {
    host.key("right");
    expect(host.focused()?.label).toBe(`Item ${i}`);
    expect(list.scrollOffset).toBe((i - 1) * 220);
    expect(mask.get("x")).toBe(220);
  }
  // At the end the row cannot scroll further: the mask moves on.
  host.key("right");
  expect(list.scrollOffset).toBe(1180);
  expect(mask.get("x")).toBe(7 * 220 - 1180);
});

test("the mask hides when the focus leaves the row, keeps its place, and focus given at once lands without a slide", async () => {
  const { host, list, mask, places } = await fixedRow();
  host.key("right");
  host.key("right");
  host.key("down");
  expect(host.focused()?.label).toBe("Below");
  expect(places.at(-1)).toBeNull();
  expect(mask.get("alpha")).toBe(0);
  expect(mask.get("x")).toBe(220);
  host.key("up");
  expect(host.focused()?.label).toBe("Item 2");
  expect(mask.get("alpha")).toBe(1);
  host.focus(list.children[9]!, { instant: true });
  expect(places.at(-1)).toMatchObject({ x: 9 * 220 - 1180, instant: true });
  expect(mask.get("x")).toBe(9 * 220 - 1180);
  expect(mask.props.transition.x.duration).toBe(0);
});

test("the mask hides while the pointer is in use (the focus look is off), and shows again", async () => {
  const [visible, setVisible] = createSignal(true);
  const host = createTestHost();
  host.focusVisible = visible;
  const [place, setPlace] = createSignal<FocusPlace | null>(null);
  const { root } = await mount(
    () => (
      <Box width={1000} height={200}>
        <List gap={20} fixedFocus onFocusPlace={setPlace} autofocus>
          <Focusable label="A" width={200} height={200} />
          <Focusable label="B" width={200} height={200} />
        </List>
        <FocusMask place={place()} color="#ffffff33" />
      </Box>
    ),
    host,
  );
  await Promise.resolve();
  const mask = root.children[1]!;
  expect(mask.get("alpha")).toBe(1);
  setVisible(false);
  flush();
  expect(mask.get("alpha")).toBe(0);
  setVisible(true);
  flush();
  expect(mask.get("alpha")).toBe(1);
});
