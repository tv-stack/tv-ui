import { describe, expect, test } from "vitest";
import { withAlpha } from "@tv-ui/core";
import { mount } from "@tv-ui/adapter-test";
import { ThemeProvider, darkTheme, lightTheme, toneColors } from "../theme";
import { Highlight, HIGHLIGHT_TYPES } from "./Highlight";

describe("styled Highlight", () => {
  test("applies theme typography, foreground text, translucent ring fill, and radius", async () => {
    const { root } = await mount(() => (
      <Highlight animated={false} size="lg">
        Premiere
      </Highlight>
    ));
    const fill = root.children[0]!;
    const text = root.children[1]!;
    expect(fill.get("color")).toBe(withAlpha(darkTheme.colors.ring, 0.35));
    expect(fill.get("radius")).toBe(darkTheme.radius.sm);
    expect(text.props.fontFamily).toBe(darkTheme.typography.fontFamily);
    expect(text.props.fontSize).toBe(darkTheme.typography.lg.fontSize);
    expect(text.props.lineHeight).toBe(darkTheme.typography.lg.lineHeight);
    expect(text.get("color")).toBe(darkTheme.colors.foreground);
  });

  test("applies solid ring or tone color for stroke types and honors explicit color", async () => {
    const underline = await mount(() => (
      <Highlight type="underline" animated={false}>
        Live
      </Highlight>
    ));
    expect(underline.root.children[1]!.get("color")).toBe(darkTheme.colors.ring);

    const danger = await mount(() => (
      <Highlight type="crossed-off" tone="danger" animated={false}>
        Expired
      </Highlight>
    ));
    expect(danger.host.images[0]!.get("color")).toBe(toneColors(darkTheme, "danger").fill);

    const custom = await mount(() => (
      <Highlight type="box" tone="danger" color="#10b981ff" animated={false}>
        Custom
      </Highlight>
    ));
    expect(custom.root.children[1]!.get("border")).toEqual({ width: 3, color: "#10b981ff" });
  });

  test("reads ThemeProvider (lightTheme and reduced motion)", async () => {
    const { root, host } = await mount(() => (
      <ThemeProvider theme={{ ...lightTheme, motion: { ...lightTheme.motion, reduced: true } }}>
        <Highlight type="underline">Light</Highlight>
      </ThemeProvider>
    ));
    expect(host.frameListeners).toBe(0);
    expect(root.children[0]!.get("color")).toBe(lightTheme.colors.foreground);
    expect(root.children[1]!.get("color")).toBe(lightTheme.colors.ring);
  });

  test("uses theme.motion.duration * 2 by default for draw animation", async () => {
    const { host } = await mount(() => <Highlight type="underline">Animated</Highlight>);
    expect(host.frameListeners).toBe(1);
    host.advance(16);
    // Still running halfway through theme.motion.duration * 2 (400 ms).
    host.advance(darkTheme.motion.duration);
    expect(host.frameListeners).toBe(1);
    host.advance(darkTheme.motion.duration + 16);
    expect(host.frameListeners).toBe(0);
  });

  test("renders all 7 types with darkTheme", async () => {
    for (const type of HIGHLIGHT_TYPES) {
      const { root, dispose } = await mount(() => (
        <Highlight type={type} animated={false}>
          Title
        </Highlight>
      ));
      expect(root.get("width")).toBeGreaterThan(0);
      expect(root.get("height")).toBeGreaterThan(0);
      dispose();
    }
  });
});
