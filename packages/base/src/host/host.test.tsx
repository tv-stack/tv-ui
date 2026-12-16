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

test("under usePointer and a theme, a Focusable's style sheet gets the hover look unless it has its own: a tint or its frame's color, never a ring", async () => {
  const theme = { colors: { mutedForeground: "#a3a3a3ff", foreground: "#ffffffff", background: "#000000ff" }, focus: { ringWidth: 4, scale: 1 } } as unknown as ThemeTokens;
  const { root } = await mount(() => {
    // The hover look comes with the pointer: an app without one carries none of its code.
    usePointer();
    return (
      <ThemeProvider theme={theme}>
        <Box>
          <Focusable label="A" style={{ color: "#000000ff", $focus: { border: { width: 4, color: "#3b82f6ff" } } }} />
          <Focusable label="B" style={{ $hover: { alpha: 0.8 } }} />
          <Focusable label="C" />
          <Focusable label="D" style={{ color: "#00000000" }} />
          <Focusable label="E" style={{ color: "#171717ff", border: { width: 1, color: "#404040ff" } }} />
          <Focusable label="F" style={{ border: { width: 0, color: "#3b82f6ff", offset: 3 } }} />
          <Focusable label="G" style={{ color: "#fafafaff" }} />
        </Box>
      </ThemeProvider>
    );
  });
  const [a, b, c, d, e, f, g] = root.children;
  expect(a!.props.style).toEqual({ color: "#000000ff", $focus: { border: { width: 4, color: "#3b82f6ff" } }, $hover: { color: "#1f1f1fff" } });
  expect(b!.props.style).toEqual({ $hover: { alpha: 0.8 } });
  expect(c!.props.style).toBeUndefined();
  // A transparent fill turns a faint foreground; a light fill darkens.
  expect(d!.props.style).toMatchObject({ $hover: { color: "#ffffff1f" } });
  expect(g!.props.style).toMatchObject({ $hover: { color: "#dcdcdcff" } });
  // A frame keeps its width and turns muted: nothing thicker, no ring beside it.
  expect(e!.props.style).toMatchObject({ $hover: { border: { width: 1, color: "#a3a3a3ff" } } });
  expect(f!.props.style).toEqual({ border: { width: 0, color: "#3b82f6ff", offset: 3 } });
});
