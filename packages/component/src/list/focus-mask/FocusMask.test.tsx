import { expect, test } from "vitest";
import { createSignal } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Box, Focusable, IMAGE_RING_OVERLAP, List, ThemeProvider, darkTheme, focusRing, lightTheme, type FocusPlace } from "@tv-ui/component";
import { FocusMask, focusMask, maskRing } from ".";

async function row(theme = darkTheme) {
  const [place, setPlace] = createSignal<FocusPlace | null>(null);
  const { root, host } = await mount(() => (
    <ThemeProvider theme={theme}>
      <Box width={1000} height={200}>
        <List gap={20} fixedFocus onFocusPlace={setPlace} autofocus>
          <Focusable label="A" width={200} height={300} />
          <Focusable label="B" width={200} height={300} />
        </List>
        <FocusMask place={place()} />
      </Box>
    </ThemeProvider>
  ));
  await Promise.resolve();
  const box = root.find((n) => n.kind === "box" && n.children.length === 2)!;
  const [, mask] = box.children as [TestNode, TestNode];
  return { host, mask };
}

test("the theme's focus ring around the item (no gap), its medium radius and its motion; nothing scales", async () => {
  for (const theme of [darkTheme, lightTheme]) {
    const { mask } = await row(theme);
    expect(mask.get("border")).toEqual({ ...focusRing(theme), offset: -IMAGE_RING_OVERLAP });
    expect(mask.get("radius")).toBe(theme.radius.md);
    expect(mask.get("scale") ?? 1).toBe(1);
    expect([mask.get("x"), mask.get("width"), mask.get("height")]).toEqual([0, 200, 300]);
  }
});

test("focusMask() draws a block's List with fixedFocus and the mask over it, with its options and the slot's size", async () => {
  const { root, host } = await mount(() =>
    focusMask({ radius: 4 })({
      list: (fixed) => (
        <List gap={20} autofocus {...fixed}>
          <Focusable label="A" width={200} height={300} />
          <Focusable label="B" width={200} height={300} />
        </List>
      ),
      height: 120,
    }),
  );
  await Promise.resolve();
  const [list, mask] = root.children as [TestNode, TestNode];
  expect(list.props.fixedFocus).toBe(true);
  expect(mask.get("border")).toEqual(maskRing(darkTheme));
  expect([mask.get("x"), mask.get("width"), mask.get("radius"), mask.get("height")]).toEqual([0, 200, 4, 120]);
  host.key("right");
  expect(host.focused()?.label).toBe("B");
  expect(mask.get("x")).toBe(220);
  expect(mask.props.transition.x).toEqual({ duration: darkTheme.motion.duration, easing: darkTheme.motion.easing });
});

test("the mask follows the block's corners, keeps the theme's when the block knows none, and the options' win", async () => {
  const radiusOf = async (feature: ReturnType<typeof focusMask>, radius?: number) => {
    const { root } = await mount(() => feature({ list: (fixed) => <List autofocus {...fixed}><Focusable label="A" width={200} height={300} /></List>, radius }));
    await Promise.resolve();
    return (root.children[1] as TestNode).get("radius");
  };
  expect(await radiusOf(focusMask(), 20)).toBe(20);
  expect(await radiusOf(focusMask())).toBe(darkTheme.radius.md);
  expect(await radiusOf(focusMask({ radius: 4 }), 20)).toBe(4);
});

test("an inner theme ring stays inside the mask", () => {
  const inner = { ...darkTheme, focus: { ...darkTheme.focus, ring: "inner" as const } };
  expect(maskRing(inner)).toEqual(focusRing(inner));
  expect(maskRing(inner).offset).toBeUndefined();
});
