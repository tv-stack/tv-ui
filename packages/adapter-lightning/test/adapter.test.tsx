import { describe, expect, test } from "vitest";
import { createSignal, flush } from "solid-js";
import { Box, Button, List, Text, type HostLayout } from "@tv-ui/base";
import type { INode, ITextNode } from "@lightningjs/renderer";
import { kitChildren, metaOf } from "../src";
import { mount, type FakeShader } from "./harness";

const key = (k: string) => ({ key: k, shift: false, ctrl: false, alt: false, meta: false, repeat: false });

describe("adapter-lightning", () => {
  test("an outer ring uses Lightning's RoundedWithBorder shader with align outside and gap, moving nothing", async () => {
    const ring = { width: 4, color: "#3b82f6ff" as const, offset: 3 };
    const { adapter, root, dispose } = await mount(() => (
      <List gap={20} height={100}>
        <Button label="A" width={200} height={100} style={{ radius: 12, border: { ...ring, width: 0 }, $focus: { border: ring } }} />
        <Button label="B" width={200} height={100} style={{ radius: 12, border: { ...ring, width: 0 }, $focus: { border: ring } }} />
      </List>
    ));
    const [a, b] = kitChildren(root) as [INode, INode];
    adapter.focus(root);
    flush();
    adapter.flushLayout();
    const s = a.shader as unknown as FakeShader;
    expect(s.shaderKey).toBe("RoundedWithBorder");
    expect(s.props).toEqual({
      radius: 12,
      "border-w": 4,
      "border-color": 0x3b82f6ff,
      "border-align": "outside",
      "border-gap": 3,
    });
    expect([a.w, b.x]).toEqual([200, 220]);
    adapter.keyDown(key("ArrowRight"));
    flush();
    expect((a.shader as unknown as FakeShader).shaderKey).toBe("Rounded");
    expect((b.shader as unknown as FakeShader).shaderKey).toBe("RoundedWithBorder");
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
    expect(metaOf(root)!.w).toBe(3180);
    adapter.focus(root);
    flush();
    expect(content.x).toBe(0);
    adapter.keyDown(key("ArrowRight"));
    flush();
    expect(content.x).toBe(-320);
    for (let i = 0; i < 9; i++) adapter.keyDown(key("ArrowRight"));
    flush();
    expect(content.x).toBe(-(3180 - 1792));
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
    expect(metaOf(none.root)!.content!.x).toBe(0);
    none.dispose();
    const edge = await make("edge");
    edge.adapter.focus(edge.root);
    for (let i = 0; i < 4; i++) edge.adapter.keyDown(key("ArrowRight"));
    flush();
    expect(metaOf(edge.root)!.content!.x).toBe(-500);
    edge.dispose();
  });

  test("onLayout reports the width a grow box got and shrinks when the parent shrinks", async () => {
    const [w, setW] = createSignal(500);
    const seen: HostLayout[] = [];
    const { settle, dispose } = await mount(() => (
      <Box direction="row" width={w()} height={50}>
        <Box width={100} height={50} />
        <Box grow={1} height={50} onLayout={(l) => seen.push(l)} />
      </Box>
    ));
    expect(seen.at(-1)).toEqual({ x: 100, y: 0, width: 400, height: 50 });
    setW(300);
    await settle();
    expect(seen.at(-1)).toEqual({ x: 100, y: 0, width: 200, height: 50 });
    dispose();
  });

  test("Text wraps at its width, is white by default, and sets contain width", async () => {
    const { root, dispose } = await mount(() => (
      <Box width={300} height={100}>
        <Text width={200} maxLines={2}>
          Ada
        </Text>
      </Box>
    ));
    const text = kitChildren(root)[0] as unknown as ITextNode;
    expect(text.text).toBe("Ada");
    expect(text.contain).toBe("width");
    expect(text.maxWidth).toBe(200);
    expect(text.maxLines).toBe(2);
    expect(text.color).toBe(0xffffffff);
    dispose();
  });

  test("leaving a state restores the base look; a border not in the base goes away", async () => {
    const { adapter, root, dispose } = await mount(() => (
      <List width={400} height={100}>
        <Button label="A" width={100} height={100} style={{ color: "#262626ff", $focus: { color: "#3b82f6ff", border: { width: 4, color: "#ffffffff" } } }} />
        <Button label="B" width={100} height={100} />
      </List>
    ));
    const [a] = kitChildren(root);
    adapter.focus(root);
    flush();
    expect(a!.color).toBe(0x3b82f6ff);
    expect((a!.shader as unknown as FakeShader).shaderKey).toBe("Border");
    adapter.keyDown(key("ArrowRight"));
    flush();
    expect(a!.color).toBe(0x262626ff);
    expect(a!.shader).toBeNull();
    dispose();
  });

  test("rotation is applied natively to Lightning nodes", async () => {
    const { root, dispose } = await mount(() => <Box width={100} height={100} rotation={Math.PI / 4} />);
    expect(root.rotation).toBeCloseTo(Math.PI / 4);
    dispose();
  });
});
