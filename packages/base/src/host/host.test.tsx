import { expect, test } from "vitest";
import { createRoot } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, Focusable, Text, useAnnounce, useFocus, usePointer, useHost } from "./index";
import { ThemeProvider, type ThemeTokens } from "../theme";

test("useHost throws a clear message without an adapter", () => {
  createRoot(() => expect(() => useHost()).toThrow(/no adapter/));
});

test("Box and Text render through the adapter with their props", async () => {
  const { root } = await mount(() => (
    <Box direction="row" gap={8} color="#000000ff">
      <Text fontSize={30}>Hello {"world"}</Text>
    </Box>
  ));
  expect(root.kind).toBe("box");
  expect(root.get("direction")).toBe("row");
  const text = root.children[0]!;
  expect(text.kind).toBe("text");
  expect(text.text).toBe("Hello world");
  expect(text.props.fontSize).toBe(30);
});

test("announce, focus and pointer go to the adapter", async () => {
  let say!: ReturnType<typeof useAnnounce>;
  let focus!: ReturnType<typeof useFocus>;
  let target: unknown;
  const { host } = await mount(() => {
    say = useAnnounce();
    focus = useFocus();
    usePointer({ throttle: 50 });
    return <Box ref={(n: unknown) => (target = n)} />;
  });
  say("Loaded");
  expect(host.spoken).toEqual(["Loaded"]);
  expect(host.pointers).toEqual([{ throttle: 50 }]);
  expect(() => focus(target as object)).not.toThrow();
});

test("under usePointer and a theme, a Focusable's style sheet gets the hover look unless it has its own: the hover ring outside it, or its frame's color", async () => {
  const theme = { colors: { mutedForeground: "#a3a3a3ff", foreground: "#ffffffff", background: "#000000ff" }, focus: { ringWidth: 4, ringOffset: 3, scale: 1 } } as unknown as ThemeTokens;
  const { root } = await mount(() => {
    // The hover look comes with the pointer: an app without one carries none of its code.
    usePointer();
    return (
      <ThemeProvider theme={theme}>
        <Box>
          <Focusable label="A" style={{ color: "#000000ff", $focus: { color: "#ffffffff" } }} />
          <Focusable label="B" style={{ $hover: { alpha: 0.8 } }} />
          <Focusable label="C" />
          <Focusable label="E" style={{ color: "#171717ff", border: { width: 1, color: "#404040ff" } }} />
          <Focusable label="F" style={{ border: { width: 0, color: "#3b82f6ff", offset: 3 }, $focus: { border: { width: 4, color: "#3b82f6ff", offset: 3 } } }} />
        </Box>
      </ThemeProvider>
    );
  });
  const [a, b, c, e, f] = root.children;
  // The hover ring: outside the box at the focus ring's offset, half its width, the foreground at 40%;
  // its base value (width 0) takes it off again.
  const ring = { width: 2, color: "#ffffff66", offset: 3 };
  expect(a!.props.style).toEqual({ color: "#000000ff", border: { ...ring, width: 0 }, $focus: { color: "#ffffffff" }, $hover: { border: ring } });
  expect(b!.props.style).toEqual({ $hover: { alpha: 0.8 } });
  expect(c!.props.style).toBeUndefined();
  // A frame keeps its width and turns muted: nothing thicker, no ring beside it.
  expect(e!.props.style).toMatchObject({ $hover: { border: { width: 1, color: "#a3a3a3ff" } } });
  // An outer ring of its own (the focus ring's base) keeps its base and takes the hover ring.
  expect(f!.props.style).toMatchObject({ border: { width: 0, color: "#3b82f6ff", offset: 3 }, $hover: { border: ring } });
});
