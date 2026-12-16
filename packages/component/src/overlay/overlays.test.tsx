import { afterEach, describe, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Box, List, Text } from "@tv-ui/base";
import { Button } from "../button";
import { ThemeProvider, darkTheme, lightTheme } from "../theme";
import { Dialog } from "../dialog";
import { AlertDialog } from "../alert-dialog";
import { Sheet } from "../sheet";
import { Popover } from "../popover";
import { Tooltip } from "../tooltip";
import { Toaster, createToaster, toastColor } from "../notification";

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};
const panelOf = (host: { overlays: TestNode[] }, i = 1) => host.overlays[i]!.children[0]!;

afterEach(() => vi.useRealTimers());

describe("styled Dialog", () => {
  test("the theme's surface, a scrim, a title and a close button; focus starts in the footer; Up and Down move between header and footer", async () => {
    const { host } = await mount(() => (
      <ThemeProvider theme={lightTheme}>
        <Dialog
          defaultOpen
          animated={false}
          title="Rename"
          description="Give this profile a new name."
          footer={
            <>
              <Button variant="secondary">Cancel</Button>
              <Button>Save</Button>
            </>
          }
        >
          <Text>Body</Text>
        </Dialog>
      </ThemeProvider>
    ));
    await settle();
    const [scrim, layer] = host.overlays;
    expect(scrim!.children[0]!.get("color")).toBe("#000000b3");
    const panel = layer!.children[0]!;
    expect(panel.get("color")).toBe(lightTheme.colors.surface);
    expect(panel.get("radius")).toBe(lightTheme.radius.lg);
    expect(layer!.props.width).toBe(880);
    // Focus starts in the body, else the footer: the × comes last.
    expect(host.focused()?.label).toBe("Cancel");
    host.key("up");
    expect(host.focused()?.label).toBe("Close");
    host.key("down");
    expect(host.focused()?.label).toBe("Cancel");
    host.key("right");
    expect(host.focused()?.label).toBe("Save");
    host.key("up");
    expect(host.focused()?.label).toBe("Close");
    // The × is a vector icon, centered both ways in its button, never a glyph of the font.
    const close = host.focused()!;
    expect(close.find((n) => n.kind === "text")).toBeUndefined();
    expect(host.images.some((image) => close.find((n) => n === image))).toBe(true);
    host.key("enter");
    await settle();
    expect(host.overlays).toHaveLength(0);
  });

  test("focus starts on the body's first focusable; Up and Down go body, footer, header", async () => {
    const { host } = await mount(() => (
      <Dialog defaultOpen animated={false} title="Rename" footer={<Button>Save</Button>}>
        <Button variant="secondary">Field</Button>
      </Dialog>
    ));
    await settle();
    expect(host.focused()?.label).toBe("Field");
    host.key("down");
    expect(host.focused()?.label).toBe("Save");
    host.key("up");
    expect(host.focused()?.label).toBe("Field");
    host.key("up");
    expect(host.focused()?.label).toBe("Close");
  });

  test("a scrolling body: Up and Down scroll it, then hand on to the buttons", async () => {
    const { host } = await mount(() => (
      <Dialog defaultOpen animated={false} closeButton={false} title="Terms" bodyHeight={200} footer={<Button>Accept</Button>}>
        <Box height={500} width={10} />
      </Dialog>
    ));
    await settle();
    expect(host.focused()?.label).toBe("Terms");
    const content = host.focused()!.children[0]!;
    // A layout pass: 500 tall content in a 200 tall view.
    content.layout({ height: 500 });
    host.key("down");
    expect(content.props.y).toBe(-80);
    for (let i = 0; i < 5; i++) host.key("down");
    expect(content.props.y).toBe(-300);
    host.key("down");
    expect(host.focused()?.label).toBe("Accept");
  });
});

describe("styled AlertDialog", () => {
  test("Cancel takes the focus; a danger action; an async confirm keeps it open until it settles", async () => {
    let finish!: (v: boolean | void) => void;
    const onConfirm = vi.fn(() => new Promise<boolean | void>((r) => (finish = r)));
    const onCancel = vi.fn();
    const { host } = await mount(() => (
      <AlertDialog defaultOpen animated={false} title="Delete?" variant="danger" confirmLabel="Delete" onConfirm={onConfirm} onCancel={onCancel} />
    ));
    await settle();
    expect(host.focused()?.label).toBe("Cancel");
    host.key("right");
    const del = host.focused()!;
    expect(del.label).toBe("Delete");
    expect(del.props.style.color).toBe(darkTheme.colors.destructive);
    expect(del.get("color")).toBe(darkTheme.colors.focus);
    host.key("enter");
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(host.overlays).toHaveLength(2);
    // Back waits for the action.
    host.keyDown("Back");
    await settle();
    expect(host.overlays).toHaveLength(2);
    finish();
    await settle();
    expect(host.overlays).toHaveLength(0);
    expect(onCancel).not.toHaveBeenCalled();
  });

  test("Back cancels; without a cancel label there is one button", async () => {
    const onCancel = vi.fn();
    const { host } = await mount(() => <AlertDialog defaultOpen animated={false} title="Saved" cancelLabel={false} onCancel={onCancel} />);
    await settle();
    expect(host.focused()?.label).toBe("OK");
    host.keyDown("Back");
    expect(onCancel).toHaveBeenCalledOnce();
  });

  test("the × button cancels, with the reason \"dismiss\"", async () => {
    const onCancel = vi.fn();
    const onClose = vi.fn();
    const { host } = await mount(() => <AlertDialog defaultOpen animated={false} closeButton title="Clear?" onCancel={onCancel} onClose={onClose} />);
    await settle();
    host.key("up");
    expect(host.focused()?.label).toBe("Close");
    host.key("enter");
    await settle();
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledWith("dismiss");
  });

  test("focusConfirm puts the focus on the main action", async () => {
    const { host } = await mount(() => <AlertDialog defaultOpen animated={false} title="Update now?" focusConfirm confirmLabel="Update" />);
    await settle();
    expect(host.focused()?.label).toBe("Update");
  });
});

test("styled Sheet: along the right edge in the theme's surface; top and bottom span the stage", async () => {
  const [side, setSide] = createSignal<"right" | "bottom">("right");
  const { host } = await mount(() => (
    <Box>
      <Sheet defaultOpen animated={false} side={side()} title="Filters">
        <Button>Apply</Button>
      </Sheet>
    </Box>
  ));
  await settle();
  const layer = host.overlays[1]!;
  expect([layer.props.x, layer.props.width]).toEqual([1920 - 640, 640]);
  expect(layer.children[0]!.get("color")).toBe(darkTheme.colors.surface);
  setSide("bottom");
  flush();
  expect([layer.props.y, layer.props.width, layer.props.height]).toEqual([1080 - 400, 1920, 400]);
});

test("styled Popover: a title and a close button above its content; focus starts in the content", async () => {
  const { root, host } = await mount(() => (
    <Popover title="Audio" closeButton animated={false} trigger={(p) => <Button onPress={p.toggle}>Audio</Button>}>
      <List orientation="vertical">
        <Button>English</Button>
        <Button>Français</Button>
      </List>
    </Popover>
  ));
  root.focus();
  host.key("enter");
  await settle();
  const panel = panelOf(host, 0);
  expect(panel.get("color")).toBe(darkTheme.colors.surface);
  // Focus starts in the content; Up from its top reaches the × beside the title.
  expect(host.focused()?.label).toBe("English");
  host.key("down");
  host.key("up");
  host.key("up");
  expect(host.focused()?.label).toBe("Close");
  host.key("down");
  expect(host.focused()?.label).toBe("English");
});

test("styled Tooltip: fits the text, in inverted colors, with a shortcut", async () => {
  vi.useFakeTimers();
  const { root, host } = await mount(() => (
    <Tooltip content="Search" shortcut="S" animated={false}>
      <Button>Find</Button>
    </Tooltip>
  ));
  root.focus();
  await vi.advanceTimersByTimeAsync(600);
  flush();
  const bubble = host.overlays[0]!.children[0]!;
  expect(bubble.get("color")).toBe(darkTheme.colors.foreground);
  // "Search" at 24px is 72 wide in the test adapter, "S" 12, plus the key's frame and the padding.
  expect(host.overlays[0]!.props.width).toBe(72 + 12 + 16 + 16 + 32);
  expect(host.spoken).toContain("Search");
});

test("styled Toaster: a card per toast with the type's color, progress, an action and a close button", async () => {
  const toaster = createToaster({ duration: false });
  const onRetry = vi.fn();
  const { host } = await mount(() => (
    <Box>
      <Toaster toaster={toaster} />
    </Box>
  ));
  toaster.error("The upload stopped.", { title: "Upload failed", progress: 0.5, action: { label: "Retry", onPress: onRetry } });
  flush();
  await settle();
  const card = host.overlays[0]!.find((n) => n.kind === "box" && n.props.radius === darkTheme.radius.lg)!;
  expect(card.get("color")).toBe(darkTheme.colors.surface);
  expect(card.children[0]!.get("color")).toBe(darkTheme.colors.destructive);
  const retry = host.overlays[0]!.find((n) => n.label === "Retry")!;
  retry.click();
  expect(onRetry).toHaveBeenCalledOnce();
  expect(toaster.toasts()).toHaveLength(0);
  expect(toastColor({ ...darkTheme, colors: { ...darkTheme.colors, success: "#00ff00ff" } }, "success")).toBe("#00ff00ff");
  expect(toastColor(darkTheme, "neutral")).toBeUndefined();
});
