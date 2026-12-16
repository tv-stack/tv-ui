import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { hoverTint } from "@tv-ui/core";
import { HOVER_TINT, usePointer } from "@tv-ui/base";
import { mount } from "@tv-ui/adapter-test";
import { ThemeProvider, darkTheme } from "../theme";
import { Switch } from "./Switch";

const c = darkTheme.colors;

test("Enter switches it on: track color, knob position, state and announcement follow", async () => {
  const onPressedChange = vi.fn();
  const { root } = await mount(() => <Switch label="Autoplay" onPressedChange={onPressedChange} />);
  const [label, track] = root.children as [typeof root, typeof root];
  const knob = track.children[0]!;
  expect(label.text).toBe("Autoplay");
  expect(root.label).toBe("Autoplay, off");
  expect(track.get("color")).toBe(c.muted);
  expect(track.props.transition).toEqual({ color: { duration: darkTheme.motion.duration, easing: darkTheme.motion.easing } });
  const offX = knob.get("x")!;

  root.press();
  flush();
  expect(onPressedChange).toHaveBeenLastCalledWith(true);
  expect(root.states.has("$pressed")).toBe(true);
  expect(root.label).toBe("Autoplay, on");
  expect(track.get("color")).toBe(c.primary);
  expect(knob.get("x")).toBeGreaterThan(offX);
});

test("focus fills the row; with focusStyle ring, the surface and the ring outside", async () => {
  const fill = await mount(() => <Switch label="Autoplay" />);
  fill.root.focus();
  expect(fill.root.get("color")).toBe(c.focus);
  expect(fill.root.find((n) => n.kind === "text")!.props.color).toBe(c.focusForeground);
  const { root } = await mount(() => <Switch label="Autoplay" focusStyle="ring" />);
  expect(root.get("color")).toBe("#00000000");
  root.focus();
  expect(root.get("color")).toBe(c.surface);
  expect(root.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: c.ring, offset: 3 });
});

test("disabled switch ignores Enter and cannot take focus", async () => {
  const onPressedChange = vi.fn();
  const { root } = await mount(() => <Switch label="Autoplay" disabled onPressedChange={onPressedChange} />);
  root.press();
  expect(onPressedChange).not.toHaveBeenCalled();
  expect(root.focusable).toBe(false);
  expect(root.get("alpha")).toBe(0.4);
});

test("hover keeps the outer row transparent and tints only the switch track", async () => {
  const onHover = vi.fn();
  const { root } = await mount(() => {
    usePointer();
    return (
      <ThemeProvider theme={darkTheme}>
        <Switch label="Autoplay" onHover={onHover} />
      </ThemeProvider>
    );
  });
  const [, track] = root.children as [typeof root, typeof root];
  // Outer row suppresses Focusable's default hover tint so the label+track block never gets a fill.
  expect(root.props.style.$hover).toEqual({});
  expect(root.get("color")).toBe("#00000000");
  expect(track.get("color")).toBe(c.muted);

  root.hover({ x: 10, y: 10 });
  expect(onHover).toHaveBeenLastCalledWith(expect.objectContaining({ x: 10, y: 10 }));
  expect(root.get("color")).toBe("#00000000");
  expect(track.get("color")).toBe(hoverTint(c.muted, c.foreground, c.background, HOVER_TINT));

  // Toggling on while hovered tints the on track color too.
  root.press();
  flush();
  expect(track.get("color")).toBe(hoverTint(c.primary, c.foreground, c.background, HOVER_TINT));

  root.hover(null);
  expect(onHover).toHaveBeenLastCalledWith(null);
  expect(track.get("color")).toBe(c.primary);
});
