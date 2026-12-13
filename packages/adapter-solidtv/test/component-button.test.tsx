import { afterEach, describe, expect, test, vi } from "vitest";
import { View, type ElementNode } from "@solidtv/solid";
import { host, mountWithPointer } from "./harness";
import { darkTheme } from "@tv-ui/component";
import { Button } from "@tv-ui/component";

const enter = (el: ElementNode) => (el.onEnter as Function).call(el, {}, el, el);
const c = darkTheme.colors;

test("primary md button: theme colors, size, focus style, label and Enter", () => {
  const onPress = vi.fn();
  const el = host(() => <Button onPress={onPress}>Play</Button>);
  expect(el.color).toBe(c.primary);
  expect(el.height).toBe(darkTheme.typography.md.lineHeight + 2 * darkTheme.spacing.xs);
  expect(el.style?.$focus).toMatchObject({ scale: 1, border: { color: c.ring } });
  expect(el.announce).toBe("Play");
  enter(el);
  expect(onPress).toHaveBeenCalledOnce();
  const text = el.children[0] as ElementNode;
  expect(text.color).toBe(c.primaryForeground);
  expect(text.text).toBe("Play");
});

test("variants and sizes map to tokens", () => {
  const danger = host(() => <Button variant="danger" size="lg">Delete</Button>);
  expect(danger.color).toBe(c.destructive);
  expect(danger.height).toBe(darkTheme.typography.lg.lineHeight + 2 * darkTheme.spacing.xs);
  const ghost = host(() => <Button variant="ghost" label="Back to home">Back</Button>);
  expect(ghost.color).toBe("#00000000");
  expect(ghost.announce).toBe("Back to home");
});

test("fits its text unless a width is given", () => {
  const fit = host(() => <Button>Play</Button>);
  expect(fit.style?.justifyContent).toBe("flexStart");
  const fixed = host(() => <Button width={320}>Play</Button>);
  expect(fixed.style?.justifyContent).toBe("center");
});

describe("pointer", () => {
  let pointer: ReturnType<typeof mountWithPointer>;
  afterEach(() => pointer.cleanup());

  const mount = (props: { disabled?: boolean; onPress?: () => void }) => {
    const refs: ElementNode[] = [];
    pointer = mountWithPointer(() => (
      <View width={600} height={100}>
        <Button ref={(el) => (refs[0] = el)} width={200}>Back</Button>
        <Button ref={(el) => (refs[1] = el)} x={300} width={200} {...props}>Play</Button>
      </View>
    ));
    return refs as [ElementNode, ElementNode];
  };

  test("hover marks the button; the focused one keeps its focus style", async () => {
    const [back, play] = mount({});
    await pointer.focus(back);
    await pointer.move(400, 20);
    expect(pointer.active()).toBe(back);
    expect(back.states.has("$focus")).toBe(true);
    expect(play.states.has("$hover")).toBe(true);
    expect(play.states.has("$focus")).toBe(false);
  });

  test("click presses it", async () => {
    const onPress = vi.fn();
    mount({ onPress });
    await pointer.move(400, 20);
    await pointer.click(400, 20);
    expect(onPress).toHaveBeenCalledOnce();
  });

  test("a disabled button ignores hover and click", async () => {
    const onPress = vi.fn();
    const [back] = mount({ disabled: true, onPress });
    await pointer.focus(back);
    await pointer.move(400, 20);
    await pointer.click(400, 20);
    expect(pointer.active()).toBe(back);
    expect(onPress).not.toHaveBeenCalled();
  });
});
