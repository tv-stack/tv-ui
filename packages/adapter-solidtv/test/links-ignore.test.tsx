import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { Box, externalTarget, extendAdapter } from "@tv-ui/base";
import { Link } from "@tv-ui/base/link";
import { solidtv } from "../src";
import { links } from "../src/links";
import { layout, mountWithPointer } from "./harness";

test("links ignores events targeting external DOM elements when ignoreTarget is set", async () => {
  const open = vi.fn();
  vi.stubGlobal("open", open);
  const adapter = extendAdapter(solidtv, links);
  const pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <Link href="https://example.test/doc" label="Docs" x={0} y={0} width={200} height={60} onContextMenu={() => true} />
      </Box>
    ),
    { ignoreTarget: externalTarget() },
    adapter,
  );
  try {
    await pointer.wait(0);
    flush();
    layout(pointer.root, 0, 0);
    const linkNode = pointer.root.children[0] as any;
    await pointer.focus(linkNode);

    const externalTarget = { tagName: "DIV", closest: (s: string) => (s === "[data-tv-ui-ignore]" ? {} : null), hasAttribute: () => false };
    const win = pointer.window as EventTarget;

    // Ctrl+click on an external DOM element over the same coordinates must NOT open the canvas link.
    const ctrlClick = Object.assign(new Event("click", { cancelable: true }), {
      clientX: 50,
      clientY: 20,
      button: 0,
      ctrlKey: true,
    });
    Object.defineProperty(ctrlClick, "target", { value: externalTarget });
    win.dispatchEvent(ctrlClick);
    expect(open).not.toHaveBeenCalled();
    expect(ctrlClick.defaultPrevented).toBe(false);

    // Enter keydown targeting an external DOM editor must NOT be captured by holdLinkKey.
    const enter = Object.assign(new Event("keydown", { cancelable: true }), { key: "Enter", keyCode: 13 });
    Object.defineProperty(enter, "target", { value: externalTarget });
    Object.defineProperty(enter, "isTrusted", { value: true });
    win.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
  } finally {
    pointer.cleanup();
    vi.unstubAllGlobals();
  }
});
