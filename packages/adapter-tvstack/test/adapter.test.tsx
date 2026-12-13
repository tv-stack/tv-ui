import { describe, expect, test } from "vitest";
import { flush } from "solid-js";
import { Box, List, Text, Button, type HostLayout } from "@tv-ui/base";
import type { Node } from "@tv-stack/renderer";
import { kitChildren, metaOf } from "../src";
import { mount } from "./harness";

const key = (k: string) => ({ key: k, shift: false, ctrl: false, alt: false, meta: false, repeat: false });

describe("adapter-tvstack", () => {
  test("an outer ring is a node outside the box: offset + width past each edge, its corners following, no layout change", async () => {
    const ring = { width: 4, color: "#3b82f6ff" as const, offset: 3 };
    const { adapter, root, dispose } = await mount(() => (
      <List gap={20} height={100}>
        <Button label="A" width={200} height={100} style={{ radius: 12, border: { ...ring, width: 0 }, $focus: { border: ring } }} />
        <Button label="B" width={200} height={100} style={{ radius: 12, border: { ...ring, width: 0 }, $focus: { border: ring } }} />
      </List>
    ));
    const [a, b] = kitChildren(root) as [Node & { ring: Node | null }, Node];
    adapter.focus(root);
    flush();
    adapter.flushLayout();
    const r = a.ring!;
    expect(r.parent).toBe(a);
    expect([r._x, r._y, r._w, r._h, r._radius, r._borderWidth, r.hidden]).toEqual([-7, -7, 214, 114, 19, 4, false]);
    // The box keeps its own border off, its size, and its neighbour's place; the ring is no kit child.
    expect([a._borderWidth, a._w, b._x]).toEqual([0, 200, 220]);
    expect(kitChildren(a).filter((c) => metaOf(c))).toHaveLength(0);
    adapter.keyDown(key("ArrowRight"));
    flush();
    expect(r.hidden).toBe(true);
    dispose();
  });

  test("a rail past the stage's end scrolls its content to the focused card, and stops where the end mirrors its inset", async () => {
    const { adapter, root, dispose } = await mount(() => (
      <List x={64} gap={20}>
        {Array.from({ length: 10 }, (_, i) => (
          <Button label={`Card ${i}`} width={300} height={100} />
        ))}
      </List>
    ));
    const content = metaOf(root)!.content!;
    // Ten cards of 300 and nine gaps of 20: the list takes its content's size.
    expect(root._w).toBe(3180);
    adapter.focus(root);
    flush();
    expect(content._x).toBe(0);
    adapter.keyDown(key("ArrowRight"));
    flush();
    // `auto`: the focused card where the first one starts.
    expect(content._x).toBe(-320);
    for (let i = 0; i < 9; i++) adapter.keyDown(key("ArrowRight"));
    flush();
    // At the end: the last card ends 64 before the stage's end (1920 - 64 * 2 = 1792 shows).
    expect(content._x).toBe(-(3180 - 1792));
    dispose();
  });

  test("scroll none keeps the content still; edge moves it as little as it takes", async () => {
    const make = (scroll: "none" | "edge") =>
      mount(() => (
        <List width={1000} scroll={scroll}>
          {Array.from({ length: 5 }, (_, i) => (
            <Button label={`${i}`} width={300} height={100} />
          ))}
        </List>
      ));
    const none = await make("none");
    none.adapter.focus(none.root);
    for (let i = 0; i < 4; i++) none.adapter.keyDown(key("ArrowRight"));
    flush();
    expect(metaOf(none.root)!.content!._x).toBe(0);
    none.dispose();
    const edge = await make("edge");
    edge.adapter.focus(edge.root);
    for (let i = 0; i < 4; i++) edge.adapter.keyDown(key("ArrowRight"));
    flush();
    // The fourth card (900 to 1200) ends at the view's end: 200 back. The fifth: 500.
    expect(metaOf(edge.root)!.content!._x).toBe(-500);
    edge.dispose();
  });

  test("onLayout reports the width a grow box got", async () => {
    const seen: HostLayout[] = [];
    const { dispose } = await mount(() => (
      <Box direction="row" width={500} height={50}>
        <Box width={100} height={50} />
        <Box grow={1} height={50} onLayout={(l) => seen.push(l)} />
      </Box>
    ));
    expect(seen.at(-1)).toEqual({ x: 100, y: 0, width: 400, height: 50 });
    dispose();
  });

  test("Text wraps at its width, is white by default, and follows its children", async () => {
    let name = "Ada";
    const { root, dispose } = await mount(() => (
      <Box width={300} height={100}>
        <Text width={200} maxLines={2}>
          {name}
        </Text>
      </Box>
    ));
    const text = kitChildren(root)[0]!;
    expect(text.text).toBe("Ada");
    expect(text._w).toBe(200);
    expect(text._maxLines).toBe(2);
    expect(text._color).toBe(0xffffffff);
    void name;
    dispose();
  });

  test("leaving a state restores the base look; a border not in the base goes away", async () => {
    const { adapter, root, dispose } = await mount(() => (
      <List width={400} height={100}>
        <Button label="A" width={100} height={100} style={{ color: "#262626ff", $focus: { color: "#3b82f6ff", border: { width: 4, color: "#ffffffff" } } }} />
        <Button label="B" width={100} height={100} />
      </List>
    ));
    const a = kitChildren(root)[0]!;
    adapter.focus(root);
    flush();
    expect(a._borderWidth).toBe(4);
    adapter.keyDown(key("ArrowRight"));
    flush();
    expect(a._color).toBe(0x262626ff);
    expect(a._borderWidth).toBe(0);
    dispose();
  });
});
