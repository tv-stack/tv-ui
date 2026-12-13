import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { ThemeProvider, darkTheme } from "@tv-ui/component";
import { Artwork, Card, cardHeight, cardLabel, cardSize } from ".";

const item = { id: 1, title: "Harbor Lights", subtitle: "S1 · E2", image: "poster.jpg", progress: 0.42 };
const focusable = (root: TestNode) => root.find((n) => n.kind === "focusable")!;

test("sizes: posters are 2:3, landscape cards 16:9", () => {
  expect(cardSize("poster")).toEqual({ width: 240, height: 360 });
  expect(cardSize("landscape", 320)).toEqual({ width: 320, height: 180 });
  expect(cardHeight(darkTheme, "poster")).toBe(360);
  // The artwork, the title and the subtitle, with a gap between each.
  expect(cardHeight(darkTheme, "landscape")).toBe(225 + 2 * darkTheme.spacing.xs + 2 * darkTheme.typography.sm.lineHeight);
});

test("a theme with focus.scale above 1 makes the focused card grow", async () => {
  const grow = { ...darkTheme, focus: { ...darkTheme.focus, scale: 1.08 } };
  const { root } = await mount(() => (
    <ThemeProvider theme={grow}>
      <Card item={item} />
    </ThemeProvider>
  ));
  const tile = focusable(root);
  tile.focus();
  expect(tile.get("scale")).toBe(1.08);
});

test("label: title, subtitle and progress", () => {
  expect(cardLabel(item)).toBe("Harbor Lights, S1 · E2, 42% watched");
  expect(cardLabel({ id: 2, title: "Quiet Field" })).toBe("Quiet Field");
});

test("a poster card: focus draws the ring without scaling, Enter presses, progress bar drawn", async () => {
  const onPress = vi.fn();
  const { root } = await mount(() => <Card item={item} onPress={onPress} />);
  const tile = focusable(root);
  expect(tile.label).toBe(cardLabel(item));
  expect(tile.get("scale")).toBe(1);
  tile.focus();
  expect(tile.get("scale")).toBe(1);
  // The card draws nothing itself (no border, no fill: no quad); the placeholder and the image, given
  // the card's states, draw the ring.
  expect(tile.get("border")).toBeUndefined();
  const frame = root.find((n) => n.props.color === darkTheme.colors.muted)!;
  const sheet = frame.props.style as { $focus: { border: unknown } };
  expect(sheet.$focus.border).toEqual({ width: darkTheme.focus.ringWidth, color: darkTheme.colors.ring, offset: 3 });
  const image = root.find((n) => n.props.src === item.image)!;
  expect(image.props.style).toBe(sheet);
  // Once the image shows, the placeholder is let go: the card draws the image alone.
  (image.props.onEvent as { loaded: () => void }).loaded();
  flush();
  expect(root.find((n) => n.props.color === darkTheme.colors.muted)).toBeUndefined();
  tile.press();
  expect(onPress).toHaveBeenCalledOnce();
  const fill = root.find((n) => n.props.color === darkTheme.colors.ring);
  expect(fill!.props.width).toBe(Math.round(240 * 0.42));
});

test("a landscape card shows its title and subtitle under the artwork", async () => {
  const { root } = await mount(() => <Card variant="landscape" item={item} />);
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["Harbor Lights", "S1 · E2"]);
});

test("artwork: the image passes through as src over the placeholder; the title shows without an image", async () => {
  const { root } = await mount(() => <Artwork src="a.jpg" title="Night Train" width={300} height={200} />);
  // The placeholder fill shows until the image does (the test adapter loads no image).
  expect(root.get("color")).toBe(darkTheme.colors.muted);
  expect(root.find((n) => n.props.src === "a.jpg")).toBeTruthy();
  expect(root.find((n) => n.kind === "text")).toBeUndefined();
  const { root: plain } = await mount(() => <Artwork title="Night Train" width={300} height={200} />);
  expect(plain.find((n) => n.kind === "text")!.text).toBe("Night Train");
});
