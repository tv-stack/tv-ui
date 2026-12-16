import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { hoverTint } from "@tv-ui/core";
import { HOVER_TINT, usePointer } from "@tv-ui/base";
import { mount } from "@tv-ui/adapter-test";
import { ThemeProvider, darkTheme } from "../theme";
import { Checkbox } from "./Checkbox";

const c = darkTheme.colors;

test("uncontrolled checkbox checks on Enter", async () => {
  const { root } = await mount(() => <Checkbox label="Remember me" />);
  const box = root.children[0]!;
  const mark = box.children[0]!;
  expect(root.label).toBe("Remember me, not checked");
  expect(box.get("border")).toEqual({ width: 3, color: c.border });
  expect(mark.get("alpha")).toBe(0);
  root.press();
  flush();
  expect(root.label).toBe("Remember me, checked");
  expect(box.get("color")).toBe(c.primary);
  expect(mark.get("alpha")).toBe(1);
  expect(root.children[1]!.text).toBe("Remember me");
});

test("controlled checkbox follows its owner", async () => {
  const [checked, setChecked] = createSignal(true);
  const onPressedChange = vi.fn();
  const { root } = await mount(() => <Checkbox label="HDR" pressed={checked()} onPressedChange={onPressedChange} />);
  root.press();
  flush();
  expect(onPressedChange).toHaveBeenLastCalledWith(false);
  expect(root.label).toBe("HDR, checked");
  setChecked(false);
  flush();
  expect(root.label).toBe("HDR, not checked");
});

test("hover keeps the outer row transparent and tints only the checkbox square", async () => {
  const onHover = vi.fn();
  const { root } = await mount(() => {
    usePointer();
    return (
      <ThemeProvider theme={darkTheme}>
        <Checkbox label="Remember me" onHover={onHover} />
      </ThemeProvider>
    );
  });
  const box = root.children[0]!;
  expect(root.props.style.$hover).toEqual({});
  expect(root.get("color")).toBe("#00000000");

  root.hover({ x: 10, y: 10 });
  expect(onHover).toHaveBeenLastCalledWith(expect.objectContaining({ x: 10, y: 10 }));
  expect(root.get("color")).toBe("#00000000");
  expect(box.get("color")).toBe(hoverTint("#00000000", c.foreground, c.background, HOVER_TINT));
  expect(box.get("border")).toEqual({ width: 3, color: c.mutedForeground });

  // Checked while hovered tints the primary box fill and border.
  root.press();
  flush();
  const tintedPrimary = hoverTint(c.primary, c.foreground, c.background, HOVER_TINT);
  expect(box.get("color")).toBe(tintedPrimary);
  expect(box.get("border")).toEqual({ width: 3, color: tintedPrimary });

  root.hover(null);
  expect(onHover).toHaveBeenLastCalledWith(null);
  expect(box.get("color")).toBe(c.primary);
  expect(box.get("border")).toEqual({ width: 3, color: c.primary });
});
