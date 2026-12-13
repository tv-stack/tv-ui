import { afterEach, describe, expect, test, vi } from "vitest";
import { View, type ElementNode } from "@solidtv/solid";
import { host, mountWithPointer } from "./harness";
import { Button } from "@tv-ui/base";
import { List, VirtualList } from "@tv-ui/base";

const items = () => [<View width={10} height={10} />, <View width={10} height={10} />];

test("horizontal list is a Row: Left/Right navigate, gap and selected pass through", () => {
  const el = host(() => <List gap={12} selected={1}>{items()}</List>);
  expect(typeof el.onRight).toBe("function");
  expect(el.onDown).toBeUndefined();
  expect(el.gap).toBe(12);
  expect(el.selected).toBe(1);
});

test("vertical list is a Column: Up/Down navigate", () => {
  const el = host(() => <List orientation="vertical">{items()}</List>);
  expect(typeof el.onDown).toBe("function");
  expect(el.onRight).toBeUndefined();
  expect(el.flexDirection).toBe("column");
});

describe("pointer", () => {
  let pointer: ReturnType<typeof mountWithPointer>;
  afterEach(() => pointer.cleanup());

  const cell = (props: { disabled?: boolean; onPress?: () => void } = {}) => <Button width={100} height={100} {...props} />;

  test("hover marks an item without selecting it; the arrows go on from the focus, a click moves it", async () => {
    let list!: ElementNode;
    pointer = mountWithPointer(() => (
      <List ref={list} gap={0} width={400} height={100}>
        {cell()}
        {cell()}
        {cell()}
        {cell()}
      </List>
    ));
    await pointer.focus(list);
    expect(list.selected).toBe(0);
    await pointer.move(250, 50);
    expect(list.selected).toBe(0);
    expect(pointer.active()).toBe(list.children[0]);
    expect(list.children[2]!.states.has("$hover")).toBe(true);
    // Right moves on from the focus, not from the hovered item.
    await pointer.key("ArrowRight", 39);
    expect(pointer.active()).toBe(list.children[1]);
    // A click focuses the item under the pointer; the next arrow goes on from there.
    await pointer.click(250, 50);
    expect(pointer.active()).toBe(list.children[2]);
    expect(list.selected).toBe(2);
    await pointer.key("ArrowRight", 39);
    expect(pointer.active()).toBe(list.children[3]);
  });

  test("click presses the item under the pointer", async () => {
    const onPress = vi.fn();
    pointer = mountWithPointer(() => (
      <List gap={0} width={300} height={100}>
        {cell()}
        {cell({ onPress })}
      </List>
    ));
    await pointer.move(150, 50);
    await pointer.click(150, 50);
    expect(onPress).toHaveBeenCalledOnce();
  });

  test("a disabled item ignores hover and click", async () => {
    let list!: ElementNode;
    const onPress = vi.fn();
    pointer = mountWithPointer(() => (
      <List ref={list} gap={0} width={300} height={100}>
        {cell()}
        {cell({ disabled: true, onPress })}
      </List>
    ));
    await pointer.focus(list);
    await pointer.move(150, 50);
    await pointer.click(150, 50);
    expect(list.selected).toBe(0);
    expect(onPress).not.toHaveBeenCalled();
  });

  test("the wheel moves a vertical list like Up/Down", async () => {
    let list!: ElementNode;
    pointer = mountWithPointer(() => (
      <List ref={list} orientation="vertical" gap={0} width={100} height={300}>
        {cell()}
        {cell()}
        {cell()}
      </List>
    ));
    await pointer.focus(list);
    await pointer.wheel(0, 120);
    expect(list.selected).toBe(1);
    await pointer.wheel(0, 120);
    expect(list.selected).toBe(2);
    await pointer.wheel(0, -120);
    expect(list.selected).toBe(1);
    expect(pointer.active()).toBe(list.children[1]);
  });

  test("a sideways wheel moves a horizontal list like Left/Right", async () => {
    let list!: ElementNode;
    pointer = mountWithPointer(() => (
      <List ref={list} gap={0} width={300} height={100}>
        {cell()}
        {cell()}
        {cell()}
      </List>
    ));
    await pointer.focus(list);
    await pointer.wheel(120, 0);
    expect(list.selected).toBe(1);
    await pointer.wheel(-120, 0);
    expect(list.selected).toBe(0);
  });

  // Every item in the window: without a renderer, a list cannot mount new items as it scrolls.
  test("the wheel steps a vertical VirtualList like Up/Down", async () => {
    let list!: ElementNode;
    pointer = mountWithPointer(() => (
      <VirtualList orientation="vertical" ref={list} each={[0, 1, 2]} displaySize={3} width={100} height={300}>
        {() => cell()}
      </VirtualList>
    ));
    await pointer.focus(list);
    await pointer.wheel(0, 120);
    await pointer.wheel(0, 120);
    expect(list.selected).toBe(2);
    expect(pointer.active()).toBe(list.children[2]);
  });

  test("a sideways wheel steps a horizontal VirtualList like Left/Right", async () => {
    let list!: ElementNode;
    pointer = mountWithPointer(() => (
      <VirtualList ref={list} each={[0, 1, 2]} displaySize={3} width={300} height={100}>
        {() => cell()}
      </VirtualList>
    ));
    await pointer.focus(list);
    await pointer.wheel(120, 0);
    expect(list.selected).toBe(1);
  });
});
