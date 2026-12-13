import { afterEach, describe, expect, test, vi } from "vitest";
import { View, type ElementNode } from "@solidtv/solid";
import { host, mountWithPointer } from "./harness";
import { Button } from "@tv-ui/component";
import { darkTheme } from "@tv-ui/component";
import { List } from "@tv-ui/component";

const items = () => [<View width={10} height={10} />, <View width={10} height={10} />];

test("uses the theme's spacing and keeps an explicit gap", () => {
  const themed = host(() => <List>{items()}</List>);
  expect(themed.gap).toBe(darkTheme.spacing.md);
  expect(typeof themed.onRight).toBe("function");
  const custom = host(() => <List orientation="vertical" gap={4}>{items()}</List>);
  expect(custom.gap).toBe(4);
  expect(typeof custom.onDown).toBe("function");
});

describe("pointer", () => {
  let pointer: ReturnType<typeof mountWithPointer>;
  afterEach(() => pointer.cleanup());

  // Buttons 200 wide, laid out with the theme's gap: item i starts at i * (200 + gap).
  const step = 200 + darkTheme.spacing.md;
  const mount = (orientation: "horizontal" | "vertical", props: { disabled?: boolean; onPress?: () => void } = {}) => {
    let list!: ElementNode;
    pointer = mountWithPointer(() => (
      <List ref={list} orientation={orientation} width={3 * step} height={3 * step}>
        <Button width={200} height={200}>One</Button>
        <Button width={200} height={200} {...props}>Two</Button>
        <Button width={200} height={200}>Three</Button>
      </List>
    ));
    return list;
  };

  test("hover marks the item under the pointer without focusing or selecting it", async () => {
    const list = mount("horizontal");
    await pointer.focus(list);
    await pointer.move(2 * step + 50, 50);
    expect(list.selected).toBe(0);
    expect(pointer.active()).toBe(list.children[0]);
    expect(list.children[2]!.states.has("$hover")).toBe(true);
  });

  test("hover, arrows and clicks mixed: focus moves only by key or click", async () => {
    const list = mount("vertical");
    await pointer.focus(list);
    await pointer.move(50, 2 * step + 50);
    await pointer.key("ArrowDown", 40);
    expect(pointer.active()).toBe(list.children[1]);
    // The pointer rests on Three: a real key took its hover look away, the next move brings it back.
    expect(list.children[2]!.states.has("$hover")).toBe(false);
    await pointer.move(50, 2 * step + 60);
    expect(list.children[2]!.states.has("$hover")).toBe(true);
    await pointer.key("ArrowUp", 38);
    expect(pointer.active()).toBe(list.children[0]);
    await pointer.click(50, 2 * step + 60);
    expect(pointer.active()).toBe(list.children[2]);
    // Focused while hovered: the ring wins (its state is the later one).
    const states = [...list.children[2]!.states];
    expect(states.indexOf("$focus")).toBeGreaterThan(states.indexOf("$hover"));
    await pointer.key("ArrowUp", 38);
    expect(pointer.active()).toBe(list.children[1]);
  });

  test("click presses the item under the pointer", async () => {
    const onPress = vi.fn();
    mount("horizontal", { onPress });
    await pointer.move(step + 50, 50);
    await pointer.click(step + 50, 50);
    expect(onPress).toHaveBeenCalledOnce();
  });

  test("a disabled item ignores hover and click", async () => {
    const onPress = vi.fn();
    const list = mount("horizontal", { disabled: true, onPress });
    await pointer.focus(list);
    await pointer.move(step + 50, 50);
    await pointer.click(step + 50, 50);
    expect(list.selected).toBe(0);
    expect(onPress).not.toHaveBeenCalled();
  });

  test("the wheel moves a vertical list like Up/Down, skipping a disabled item", async () => {
    const list = mount("vertical", { disabled: true });
    await pointer.focus(list);
    await pointer.wheel(0, 120);
    expect(list.selected).toBe(2);
    await pointer.wheel(0, -120);
    expect(list.selected).toBe(0);
  });

  test("a sideways wheel moves a horizontal list like Left/Right", async () => {
    const list = mount("horizontal");
    await pointer.focus(list);
    await pointer.wheel(120, 0);
    expect(list.selected).toBe(1);
  });
});
