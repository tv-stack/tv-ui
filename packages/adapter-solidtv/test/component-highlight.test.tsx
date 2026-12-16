import { describe, expect, test } from "vitest";
import type { ElementNode } from "@solidtv/solid";
import { extendAdapter } from "@tv-ui/base";
import { withAlpha } from "@tv-ui/core";
import { Highlight, HIGHLIGHT_TYPES, darkTheme } from "@tv-ui/component";
import { solidtv } from "../src";
import { image } from "../src/image";
import { hostRoot } from "./harness";

const withImages = extendAdapter(solidtv, image);

describe("adapter-solidtv Highlight", () => {
  test("renders all 7 types with real @solidtv/solid nodes", () => {
    for (const type of HIGHLIGHT_TYPES) {
      const { node, dispose } = hostRoot(
        () => (
          <Highlight type={type} animated={false}>
            Premiere
          </Highlight>
        ),
        withImages,
      );
      expect(node.width).toBeGreaterThan(0);
      expect(node.height).toBeGreaterThan(0);
      expect(node.children.length).toBeGreaterThanOrEqual(2);
      dispose();
    }
  });

  test("highlight draws translucent ring fill behind text", () => {
    const { node, dispose } = hostRoot(() => <Highlight animated={false}>Watch</Highlight>, withImages);
    const [fill, text] = node.children as [ElementNode, ElementNode];
    expect(fill.color).toBe(withAlpha(darkTheme.colors.ring, 0.35));
    expect(fill.borderRadius).toBe(darkTheme.radius.sm);
    expect(text.text).toBe("Watch");
    expect(text.color).toBe(darkTheme.colors.foreground);
    dispose();
  });

  test("circle and crossed-off emit SVG image nodes tinted with color", () => {
    for (const type of ["circle", "crossed-off"] as const) {
      const { node, dispose } = hostRoot(
        () => (
          <Highlight type={type} animated={false} color="#f59e0bff">
            Title
          </Highlight>
        ),
        withImages,
      );
      const img = node.children[1] as ElementNode & { src?: string; imageType?: string };
      expect(img.imageType).toBe("svg");
      expect(String(img.src)).toContain("data:image/svg+xml,");
      expect(img.color).toBe("#f59e0bff");
      expect(img.width).toBe(node.width);
      expect(img.height).toBe(node.height);
      dispose();
    }
  });

  test("box, bracket, underline and strike-through emit expected @solidtv/solid nodes", () => {
    const box = hostRoot(() => <Highlight type="box" animated={false} color="#3b82f6ff">Box</Highlight>, withImages);
    const frame = box.node.children[1] as ElementNode & { border?: { width: number; color: string } };
    expect(frame.border).toMatchObject({ width: 3, color: "#3b82f6ff" });
    box.dispose();

    const bracket = hostRoot(() => <Highlight type="bracket" brackets="both" animated={false}>Bracket</Highlight>, withImages);
    expect(bracket.node.children.length).toBe(7); // 1 text + 6 bracket strokes
    bracket.dispose();

    const under = hostRoot(() => <Highlight type="underline" animated={false} strokeWidth={4}>Under</Highlight>, withImages);
    const uBar = under.node.children[1] as ElementNode;
    expect(uBar.height).toBe(4);
    expect(uBar.y).toBe((under.node.height as number) - 4);
    under.dispose();

    const strike = hostRoot(() => <Highlight type="strike-through" animated={false} strokeWidth={4}>Strike</Highlight>, withImages);
    const sBar = strike.node.children[1] as ElementNode;
    expect(sBar.height).toBe(4);
    strike.dispose();
  });

  test("circle and crossed-off fall back cleanly without the image extension", () => {
    const circle = hostRoot(() => <Highlight type="circle" animated={false}>Fallback</Highlight>, solidtv);
    const pill = circle.node.children[1] as ElementNode & { border?: { width: number; color: string } };
    expect(pill.border).toMatchObject({ width: 3, color: darkTheme.colors.ring });
    circle.dispose();

    const cross = hostRoot(() => <Highlight type="crossed-off" animated={false}>Fallback</Highlight>, solidtv);
    const bar = cross.node.children[1] as ElementNode;
    expect(bar.color).toBe(darkTheme.colors.ring);
    cross.dispose();
  });
});
