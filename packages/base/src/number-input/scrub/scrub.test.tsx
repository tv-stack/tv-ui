import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { NumberInput } from "../NumberInput";
import { numberScrub } from "./index";

test("numberScrub drags horizontally on the field with ew-resize cursor; plain click still edits", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await mount(() => (
    <NumberInput label="Opacity" defaultValue={50} min={0} max={100} step={1} scrub={numberScrub({ sensitivity: 4 })} onValueChange={onValueChange} />
  ));
  const field = root.find((n) => n.kind === "focusable" && !!n.label?.startsWith("Opacity"))!;
  expect(field.cursor).toBe("ew-resize");

  // Drag past threshold scrubs the value and holds ew-resize cursor.
  expect(field.pointerDown(10, 10)).toBe(true);
  field.pointerMove(30, 10); // +20px / 4 = +5
  expect(host.cursor).toBe("ew-resize");
  expect(onValueChange).toHaveBeenLastCalledWith(55);
  field.pointerUp(30, 10);
  expect(host.cursor).toBe("");
  expect(host.textInput).toBeUndefined();

  // Plain click (no drag past threshold) opens text editing.
  field.click(10, 10);
  expect(host.textInput).toBeDefined();
});

test("numberScrub handle wraps a label and supports Shift fine / Alt coarse modifiers", async () => {
  let value = 10;
  const scrub = numberScrub({ sensitivity: 4 });
  const { root, host } = await mount(() =>
    scrub.handle(
      {
        value: () => value,
        setValue: (v) => {
          if (v !== null) value = v;
        },
        range: () => ({ min: 0, max: 100, step: 1 }),
        disabled: () => false,
        readOnly: () => false,
        label: () => "Scale",
      },
      null,
    ),
  );
  expect(root.cursor).toBe("ew-resize");
  expect(root.label).toBe("Scrub Scale");

  root.pointerDown(0, 0, { alt: true });
  root.pointerMove(8, 0); // 2 steps * 10 = +20
  expect(host.cursor).toBe("ew-resize");
  expect(value).toBe(30);
  root.pointerUp(8, 0);
  expect(host.cursor).toBe("");
});

test("numberScrub re-anchors cleanly when Shift toggles mid-drag, syncs fine decimals to text, and switches cursor when editing", async () => {
  const onValueChange = vi.fn();
  const { root } = await mount(() => (
    <NumberInput label="Opacity" defaultValue={50} min={0} max={100} step={1} scrub={numberScrub({ sensitivity: 4 })} onValueChange={onValueChange} />
  ));
  const field = root.find((n) => n.kind === "focusable" && !!n.label?.startsWith("Opacity"))!;
  expect(field.cursor).toBe("ew-resize");

  // Drag +100px -> +25 (value becomes 75), then hold Shift and drag +4px -> 75.1 (never snaps back to 52.5!).
  field.pointerDown(0, 10);
  field.pointerMove(100, 10);
  expect(onValueChange).toHaveBeenLastCalledWith(75);
  field.pointerMove(100, 10, { shift: true });
  field.pointerMove(104, 10, { shift: true });
  expect(onValueChange).toHaveBeenLastCalledWith(75.1);
  // Displayed label/text agrees with emitted fine value.
  expect(field.label).toContain("75.1");
  field.pointerUp(104, 10);

  // Entering text editing switches cursor to "text".
  field.click(10, 10);
  expect(field.cursor).toBe("text");
});
