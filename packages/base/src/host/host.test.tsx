import { expect, test } from "vitest";
import { createRoot } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, Focusable, Text, useAnnounce, useFocus, usePointer, useHost } from "./index";
import { ThemeProvider, type ThemeTokens } from "../theme";
import { hoverFill } from "@tv-ui/core";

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
  // The press look too: the whole control at 0.72 of its alpha, its base value giving it back.
  const press = { alpha: 1, $active: { alpha: 0.72 } };
  expect(a!.props.style).toEqual({ color: "#000000ff", border: { ...ring, width: 0 }, $focus: { color: "#ffffffff" }, $hover: { border: ring }, ...press });
  expect(b!.props.style).toEqual({ $hover: { alpha: 0.8 }, ...press });
  expect(c!.props.style).toBeUndefined();
  // A frame keeps its width and turns muted: nothing thicker, no ring beside it.
  expect(e!.props.style).toMatchObject({ $hover: { border: { width: 1, color: "#a3a3a3ff" } } });
  // An outer ring of its own (the focus ring's base) keeps its base and takes the hover ring.
  expect(f!.props.style).toMatchObject({ border: { width: 0, color: "#3b82f6ff", offset: 3 }, $hover: { border: ring } });
});

test("under a theme with focus.hover hoverFill, the hover look tints a Focusable's fill and draws no ring", async () => {
  const theme = { colors: { mutedForeground: "#a3a3a3ff", foreground: "#ffffffff", background: "#000000ff" }, focus: { ringWidth: 4, ringOffset: 3, scale: 1, hover: hoverFill } } as unknown as ThemeTokens;
  const { root } = await mount(() => {
    usePointer();
    return (
      <ThemeProvider theme={theme}>
        <Box>
          <Focusable label="A" style={{ color: "#000000ff", $focus: { color: "#ffffffff" } }} />
          <Focusable label="B" style={{ color: "#00000000" }} />
          <Focusable label="C" style={{ alpha: 1 }} />
          <Focusable label="E" style={{ color: "#171717ff", border: { width: 1, color: "#404040ff" } }} />
        </Box>
      </ThemeProvider>
    );
  });
  const [a, b, c, e] = root.children;
  // A fill moves 12% toward the foreground; no border is added, so no ring can show.
  expect(a!.props.style).toMatchObject({ $hover: { color: "#1f1f1fff" } });
  expect((a!.props.style as { border?: unknown }).border).toBeUndefined();
  // A clear fill becomes a faint foreground.
  expect(b!.props.style).toMatchObject({ $hover: { color: "#ffffff1f" } });
  // No fill: no hover look at all.
  expect((c!.props.style as { $hover?: unknown }).$hover).toBeUndefined();
  // An inner frame still turns muted at its own width.
  expect(e!.props.style).toMatchObject({ $hover: { border: { width: 1, color: "#a3a3a3ff" } } });
});

test("under usePointer and a theme, a Focusable's press look is the theme's pressAlpha of its own alpha, unless its sheet has its own `$active`", async () => {
  const theme = { colors: { mutedForeground: "#a3a3a3ff", foreground: "#ffffffff", background: "#000000ff", secondary: "#262626ff" }, focus: { ringWidth: 4, ringOffset: 3, scale: 1, pressAlpha: 0.5 } } as unknown as ThemeTokens;
  const { root } = await mount(() => {
    usePointer();
    return (
      <ThemeProvider theme={theme}>
        <Box>
          <Focusable label="A" style={{ alpha: 0.8, $focus: { color: "#ffffffff" } }} />
          <Focusable label="B" alpha={0.6} style={{ color: "#000000ff" }} />
          <Focusable label="C" style={{ $hover: {}, $active: { color: "#111111ff" } }} />
          <Focusable label="D" style={{ color: "#00000000", $focus: { color: "#ffffffff" } }} />
        </Box>
      </ThemeProvider>
    );
  });
  const [a, b, c, d] = root.children;
  expect(a!.props.style).toMatchObject({ alpha: 0.8, $active: { alpha: 0.4 } });
  // No fill of its own (a nav item, a ghost button): the press fill too, `colors.pressed` else `secondary`.
  expect(d!.props.style).toMatchObject({ alpha: 1, $active: { alpha: 0.5, color: "#262626ff" } });
  expect(b!.props.style).toMatchObject({ alpha: 0.6, $active: { alpha: 0.3 } });
  expect(c!.props.style).toEqual({ $hover: {}, $active: { color: "#111111ff" } });
});
