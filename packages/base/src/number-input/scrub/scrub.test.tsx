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
