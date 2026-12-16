import { afterEach, describe, expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { View, type ElementNode } from "@solidtv/solid";
import { hoverTint } from "@tv-ui/core";
import { HOVER_TINT, extendAdapter } from "@tv-ui/base";
import { ThemeProvider, darkTheme, Switch } from "@tv-ui/component";
import { solidtv } from "../src";
import { hover } from "../src/hover";
import { host, mountWithPointer } from "./harness";

const enter = (el: ElementNode) => (el.onEnter as Function).call(el, {}, el, el);
const c = darkTheme.colors;

test("Enter switches it on: track color, knob position, state and announcement follow", () => {
  const onPressedChange = vi.fn();
  const el = host(() => <Switch label="Autoplay" onPressedChange={onPressedChange} />);
  const track = el.children[1] as ElementNode;
  const knob = track.children[0] as ElementNode;
  expect(el.announce).toBe("Autoplay, off");
  expect(track.color).toBe(c.muted);
  const offX = knob.x;

  enter(el);
  flush();
  expect(onPressedChange).toHaveBeenLastCalledWith(true);
  expect(el.states.has("$pressed")).toBe(true);
  expect(el.announce).toBe("Autoplay, on");
  expect(track.color).toBe(c.primary);
  expect(knob.x).toBeGreaterThan(offX);
});

test("disabled switch ignores Enter and is skipped by navigation", () => {
  const onPressedChange = vi.fn();
  const el = host(() => <Switch label="Autoplay" disabled onPressedChange={onPressedChange} />);
  enter(el);
  expect(onPressedChange).not.toHaveBeenCalled();
  expect(el.skipFocus).toBe(true);
});

describe("pointer", () => {
  let pointer: ReturnType<typeof mountWithPointer>;
  afterEach(() => pointer.cleanup());

  const mount = (props: { disabled?: boolean; onPressedChange?: (v: boolean) => void }) => {
    const refs: ElementNode[] = [];
    pointer = mountWithPointer(
      () => (
        <ThemeProvider theme={darkTheme}>
          <View width={800} height={100}>
            <Switch ref={(el) => (refs[0] = el)} label="Subtitles" width={300} height={60} />
            <Switch ref={(el) => (refs[1] = el)} label="HDR" x={400} width={300} height={60} {...props} />
          </View>
        </ThemeProvider>
      ),
      {},
      extendAdapter(solidtv, hover),
    );
    return refs as [ElementNode, ElementNode];
  };

  test("hover marks it, leaves the row transparent, tints only the track, and leaves focus where it was", async () => {
    const [first, second] = mount({});
    const track = second.children[1] as ElementNode;
    await pointer.focus(first);
    await pointer.move(500, 30);
    expect(pointer.active()).toBe(first);
    expect(second.states.has("$hover")).toBe(true);
    expect(second.color).toBe("#00000000");
    expect(track.color).toBe(hoverTint(c.muted, c.foreground, c.background, HOVER_TINT));
    pointer.mouseOut();
    expect(track.color).toBe(c.muted);
  });

  test("click flips it, as Enter does", async () => {
    const onPressedChange = vi.fn();
    const [, second] = mount({ onPressedChange });
    await pointer.move(500, 30);
    await pointer.click(500, 30);
    expect(onPressedChange).toHaveBeenLastCalledWith(true);
    expect(second.announce).toBe("HDR, on");
    await pointer.click(500, 30);
    expect(second.announce).toBe("HDR, off");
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
