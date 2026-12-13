import { describe, expect, test } from "vitest";
import { flush } from "solid-js";
import { createTestHost, mount } from "@tv-ui/adapter-test";
import { Box, Button } from "../../index";
import { Dialog, type DialogDrag } from "../index";
import { Sheet } from "../../sheet";
import { dragCloses, dragToClose } from "./index";

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};

async function open(drag: DialogDrag, ui: "dialog" | "sheet" = "dialog") {
  const host = createTestHost();
  const m = await mount(
    () => (
      <Box>
        {ui === "dialog" ? (
          <Dialog width={800} height={400} drag={drag} trigger={(d) => <Button label="Open" width={100} height={50} onPress={d.open} />}>
            <Button label="Inside" width={100} height={50} />
          </Dialog>
        ) : (
          <Sheet side="right" size={500} drag={drag} trigger={(d) => <Button label="Open" width={100} height={50} onPress={d.open} />}>
            <Button label="Inside" width={100} height={50} />
          </Sheet>
        )}
      </Box>
    ),
    host,
  );
  const trigger = m.root.find((n) => n.label === "Open")!;
  trigger.focus();
  trigger.press();
  await settle();
  const panel = () => host.overlays[1]!;
  const pill = () => panel().find((n) => n.label === "Close");
  return { host, trigger, panel, pill };
}

describe("dragToClose", () => {
  test("closes past the distance, or on a fast flick; springs back otherwise", () => {
    expect(dragCloses(250, 0)).toBe(true);
    expect(dragCloses(100, 0)).toBe(false);
    expect(dragCloses(100, 2)).toBe(true);
    expect(dragCloses(100, -2)).toBe(false);
    expect(dragCloses(50, 0, 40)).toBe(true);
  });

  test("on a TV with only its remote it changes nothing: a centered dialog, no pill", async () => {
    const { panel, pill } = await open(dragToClose({ touch: false, pointer: false }));
    expect([panel().props.x, panel().props.y]).toEqual([560, 340]);
    expect(pill()).toBeUndefined();
  });

  test("on a touch screen the dialog docks at the bottom with a pill; a short drag springs back", async () => {
    const { host, panel, pill } = await open(dragToClose({ touch: true }));
    expect([panel().props.x, panel().props.y, panel().props.width]).toEqual([0, 680, 1920]);
    expect(host.focused()?.label).toBe("Inside");
    const p = pill()!;
    expect(p.pointerDown(400, 10, { pointerType: "touch" })).toBe(true);
    p.pointerMove(400, 60);
    expect(panel().children[0]!.get("y")).toBe(50);
    // The finger holds still before it lifts: no flick.
    p.pointerMove(400, 10);
    p.pointerUp(400, 10);
    expect(panel().children[0]!.get("y")).toBe(0);
    expect(host.overlays).toHaveLength(2);
  });

  test("a drag past the distance closes it and focus goes back to the trigger", async () => {
    const { host, panel, pill } = await open(dragToClose({ touch: true }));
    const p = pill()!;
    p.pointerDown(400, 10, { pointerType: "touch" });
    p.pointerMove(400, 150);
    // The pill moved down with the panel: the finger at 310 is 170 down its own row.
    p.pointerMove(400, 170);
    expect(panel().children[0]!.get("y")).toBe(300);
    p.pointerUp(400, 170);
    await settle();
    // It falls away for 220 ms (focus is already back), then unmounts.
    expect(panel().children[0]!.props.transition?.y).toEqual({ duration: 220, easing: [0.4, 0, 1, 1] });
    await new Promise((r) => setTimeout(r, 260));
    await settle();
    expect(host.overlays).toHaveLength(0);
    expect(host.focused()?.label).toBe("Open");
  });

  test("with a mouse the dialog stays centered with the pill; the mouse drags it down and it closes", async () => {
    const { host, panel, pill } = await open(dragToClose({ touch: false, pointer: true }));
    expect([panel().props.x, panel().props.y, panel().props.width]).toEqual([560, 340, 800]);
    expect(host.focused()?.label).toBe("Inside");
    const p = pill()!;
    expect(p.pointerDown(400, 10)).toBe(true);
    p.pointerMove(400, 60);
    expect(panel().children[0]!.get("y")).toBe(50);
    p.pointerMove(400, 10);
    p.pointerUp(400, 10);
    expect(panel().children[0]!.get("y")).toBe(0);
    p.pointerDown(400, 10);
    p.pointerMove(400, 150);
    p.pointerMove(400, 170);
    p.pointerUp(400, 170);
    await new Promise((r) => setTimeout(r, 260));
    await settle();
    expect(host.overlays).toHaveLength(0);
    expect(host.focused()?.label).toBe("Open");
  });

  test("a tap on the pill closes it, as OK does", async () => {
    const { host, pill } = await open(dragToClose({ touch: true }));
    pill()!.click(400, 10, { pointerType: "touch" });
    await settle();
    expect(host.overlays).toHaveLength(0);
    expect(host.focused()?.label).toBe("Open");
  });

  test("a sheet becomes a bottom sheet with the pill", async () => {
    const { panel, pill } = await open(dragToClose({ touch: true }), "sheet");
    expect([panel().props.x, panel().props.y, panel().props.width, panel().props.height]).toEqual([0, 580, 1920, 500]);
    expect(pill()).toBeDefined();
  });

  test("with a mouse a sheet is a bottom sheet with the pill too", async () => {
    const { panel, pill } = await open(dragToClose({ touch: false, pointer: true }), "sheet");
    expect([panel().props.x, panel().props.y, panel().props.width]).toEqual([0, 580, 1920]);
    expect(pill()).toBeDefined();
  });

  test("under reduced motion a dialog only fades", async () => {
    const host = createTestHost();
    host.setReducedMotion(true);
    await mount(
      () => (
        <Box>
          <Dialog defaultOpen motion={{ duration: 200 }} entrance="scale" width={600} drag={dragToClose({ touch: true })}>
            <Button label="Inside" width={100} height={50} />
          </Dialog>
        </Box>
      ),
      host,
    );
    const panel = host.overlays[1]!.children[0]!;
    expect(panel.get("scale")).toBe(1);
    expect(panel.get("y")).toBe(0);
    expect(panel.props.transition).toEqual({ alpha: { duration: 200 }, scale: { duration: 200 }, y: { duration: 200 } });
  });
});
