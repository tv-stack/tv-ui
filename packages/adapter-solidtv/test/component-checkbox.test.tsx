import { afterEach, describe, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { View, type ElementNode } from "@solidtv/solid";
import { host, mountWithPointer } from "./harness";
import { darkTheme } from "@tv-ui/component";
import { Checkbox } from "@tv-ui/component";

const enter = (el: ElementNode) => (el.onEnter as Function).call(el, {}, el, el);
const c = darkTheme.colors;

test("uncontrolled checkbox checks on Enter", () => {
  const el = host(() => <Checkbox label="Remember me" />);
  const box = el.children[0] as ElementNode;
  const mark = box.children[0] as ElementNode;
  expect(el.announce).toBe("Remember me, not checked");
  expect(mark.alpha).toBe(0);
  enter(el);
  flush();
  expect(el.announce).toBe("Remember me, checked");
  expect(box.color).toBe(c.primary);
  expect(mark.alpha).toBe(1);
});

test("controlled checkbox follows its owner", () => {
  const [checked, setChecked] = createSignal(true);
  const onPressedChange = vi.fn();
  const el = host(() => (
    <Checkbox label="HDR" pressed={checked()} onPressedChange={onPressedChange} />
  ));
  enter(el);
  flush();
  expect(onPressedChange).toHaveBeenLastCalledWith(false);
  expect(el.announce).toBe("HDR, checked");
  setChecked(false);
  flush();
  expect(el.announce).toBe("HDR, not checked");
});

describe("pointer", () => {
  let pointer: ReturnType<typeof mountWithPointer>;
  afterEach(() => pointer.cleanup());

  const mount = (props: { disabled?: boolean; onPressedChange?: (v: boolean) => void }) => {
    const refs: ElementNode[] = [];
    pointer = mountWithPointer(() => (
      <View width={800} height={100}>
        <Checkbox ref={(el) => (refs[0] = el)} label="Subtitles" width={300} height={60} />
        <Checkbox ref={(el) => (refs[1] = el)} label="HDR" x={400} width={300} height={60} {...props} />
      </View>
    ));
    return refs as [ElementNode, ElementNode];
  };

  test("hover marks it and leaves the focus where it was", async () => {
    const [first, second] = mount({});
    await pointer.focus(first);
    await pointer.move(500, 30);
    expect(pointer.active()).toBe(first);
    expect(second.states.has("$hover")).toBe(true);
  });

  test("click flips it, as Enter does", async () => {
    const onPressedChange = vi.fn();
    const [, second] = mount({ onPressedChange });
    await pointer.move(500, 30);
    await pointer.click(500, 30);
    expect(onPressedChange).toHaveBeenLastCalledWith(true);
    expect(second.announce).toBe("HDR, checked");
    await pointer.click(500, 30);
    expect(second.announce).toBe("HDR, not checked");
  });

  test("a disabled one ignores hover and click", async () => {
    const onPressedChange = vi.fn();
    const [first, second] = mount({ disabled: true, onPressedChange });
    await pointer.focus(first);
    await pointer.move(500, 30);
    await pointer.click(500, 30);
    expect(pointer.active()).toBe(first);
    expect(onPressedChange).not.toHaveBeenCalled();
    expect(second.states.has("$pressed")).toBe(false);
  });
});
