import { createSignal, flush } from "solid-js";
import { describe, expect, test } from "vitest";
import { createTestHost, mount } from "@tv-ui/adapter-test";
import { Box, Text } from "../host";
import { Highlight, HIGHLIGHT_TYPES } from "./Highlight";

describe("base Highlight", () => {
  test("highlight draws a marker fill behind the text with padding", async () => {
    const { root } = await mount(() => (
      <Highlight type="highlight" animated={false} color="#f59e0b55" textColor="#fafafaff" radius={6} fontSize={30} lineHeight={40}>
        Premiere
      </Highlight>
    ));
    expect(root.kind).toBe("box");
    expect(root.focusable).toBe(false);
    // "Premiere" = 8 chars * 15 = 120; default highlight padding is [2, 8] -> 136 x 44
    expect(root.get("width")).toBe(136);
    expect(root.get("height")).toBe(44);
    expect(root.children.length).toBe(2);
    // Marker fill sits behind (before) the text node.
    expect(root.children[0]!.kind).toBe("box");
    expect(root.children[0]!.get("color")).toBe("#f59e0b55");
    expect(root.children[0]!.get("radius")).toBe(6);
    expect(root.children[1]!.kind).toBe("text");
    expect(root.children[1]!.text).toBe("Premiere");
    expect(root.children[1]!.get("x")).toBe(8);
    expect(root.children[1]!.get("y")).toBe(2);
  });

  test("underline and strike-through draw horizontal bars at the bottom and middle", async () => {
    const under = await mount(() => (
      <Highlight type="underline" animated={false} color="#3b82f6ff" strokeWidth={4} fontSize={30} lineHeight={40}>
        Watch
      </Highlight>
    ));
    const uBar = under.root.children[1]!;
    expect(under.root.children[0]!.kind).toBe("text");
    expect(uBar.kind).toBe("box");
    expect(uBar.get("height")).toBe(4);
    expect(uBar.get("y")).toBe((under.root.get("height") as number) - 4);
    expect(uBar.get("width")).toBe(under.root.get("width"));

    const strike = await mount(() => (
      <Highlight type="strike-through" animated={false} color="#dc2626ff" strokeWidth={4} fontSize={30} lineHeight={40}>
        Old
      </Highlight>
    ));
    const sBar = strike.root.children[1]!;
    expect(sBar.kind).toBe("box");
    expect(sBar.get("height")).toBe(4);
    expect(sBar.get("y")).toBe(Math.round((40 - 4) / 2));
  });

  test("box draws a bordered rectangle at rest and 4 animated edges while drawing", async () => {
    const { root, host } = await mount(() => (
      <Highlight type="box" duration={400} color="#3b82f6ff" strokeWidth={3} radius={6}>
        Featured
      </Highlight>
    ));
    expect(host.frameListeners).toBe(1);
    host.advance(16);
    host.advance(120);
    // Mid-animation: individual edge boxes, no bordered box yet.
    const edges = root.children.filter((n) => n.kind === "box");
    expect(edges.length).toBeGreaterThanOrEqual(1);
    expect(edges.every((n) => n.get("color") === "#3b82f6ff")).toBe(true);

    host.advance(300);
    expect(host.frameListeners).toBe(0);
    const frame = root.children.find((n) => n.kind === "box")!;
    expect(frame.get("border")).toEqual({ width: 3, color: "#3b82f6ff" });
    expect(frame.get("radius")).toBe(6);
  });

  test("bracket draws left, right, or both brackets", async () => {
    const both = await mount(() => (
      <Highlight type="bracket" animated={false} color="#22c55eff">
        Note
      </Highlight>
    ));
    // 3 strokes per bracket -> 6 boxes + 1 text
    expect(both.root.children.filter((n) => n.kind === "box").length).toBe(6);

    const left = await mount(() => (
      <Highlight type="bracket" brackets="left" animated={false} color="#22c55eff">
        Note
      </Highlight>
    ));
    expect(left.root.children.filter((n) => n.kind === "box").length).toBe(3);

    const right = await mount(() => (
      <Highlight type="bracket" brackets="right" animated={false} color="#22c55eff">
        Note
      </Highlight>
    ));
    expect(right.root.children.filter((n) => n.kind === "box").length).toBe(3);
  });

  test("circle and crossed-off render crisp SVG HostImages tinted with color", async () => {
    const circle = await mount(() => (
      <Highlight type="circle" animated={false} color="#f59e0bff" strokeWidth={4}>
        Special
      </Highlight>
    ));
    expect(circle.host.images.length).toBe(1);
    const circleImg = circle.host.images[0]!;
    expect(circleImg.props.svg).toBe(true);
    expect(circleImg.props.fit).toBe("fill");
    expect(circleImg.get("color")).toBe("#f59e0bff");
    expect(String(circleImg.props.src)).toContain("data:image/svg+xml,");

    const cross = await mount(() => (
      <Highlight type="crossed-off" animated={false} color="#dc2626ff" strokeWidth={3}>
        Removed
      </Highlight>
    ));
    expect(cross.host.images.length).toBe(1);
    const crossImg = cross.host.images[0]!;
    expect(crossImg.props.svg).toBe(true);
    expect(crossImg.get("color")).toBe("#dc2626ff");
    expect(decodeURIComponent(String(crossImg.props.src))).toContain("<line ");
  });

  test("circle and crossed-off fall back to plain boxes when the adapter has no images", async () => {
    const host = createTestHost();
    const noImages = { ...host, Image: undefined };
    const circle = await mount(
      () => (
        <Highlight type="circle" animated={false} color="#f59e0bff">
          Oval
        </Highlight>
      ),
      noImages,
    );
    const pill = circle.root.children.find((n) => n.kind === "box")!;
    expect(pill.get("border")).toEqual({ width: 3, color: "#f59e0bff" });
    expect(pill.get("radius")).toBeGreaterThan(0);

    const cross = await mount(
      () => (
        <Highlight type="crossed-off" animated={false} color="#dc2626ff">
          Gone
        </Highlight>
      ),
      noImages,
    );
    const bar = cross.root.children.find((n) => n.kind === "box")!;
    expect(bar.get("color")).toBe("#dc2626ff");
  });

  test("respects delay, duration, reduced motion, and active toggling", async () => {
    const [active, setActive] = createSignal(true);
    const { root, host } = await mount(() => (
      <Highlight type="underline" active={active()} delay={100} duration={200} color="#3b82f6ff">
        Live
      </Highlight>
    ));
    expect(host.frameListeners).toBe(1);
    // During delay: nothing drawn yet.
    host.advance(16);
    host.advance(80);
    expect(root.children.filter((n) => n.kind === "box").length).toBe(0);

    // Halfway through draw: partial width.
    host.advance(120);
    const bar = root.children.find((n) => n.kind === "box")!;
    expect(bar.get("width") as number).toBeGreaterThan(0);
    expect(bar.get("width") as number).toBeLessThan(root.get("width") as number);

    // Finish: full width and clock unsubscribed.
    host.advance(200);
    expect(host.frameListeners).toBe(0);
    expect(root.children.find((n) => n.kind === "box")!.get("width")).toBe(root.get("width"));

    // Turning active off hides the mark.
    setActive(false);
    flush();
    expect(root.children.filter((n) => n.kind === "box").length).toBe(0);

    // Under reduced motion, turning active back on shows immediately with no clock.
    host.setReducedMotion(true);
    setActive(true);
    flush();
    expect(host.frameListeners).toBe(0);
    expect(root.children.find((n) => n.kind === "box")!.get("width")).toBe(root.get("width"));
  });

  test("measures element children from layout and instantiates them once", async () => {
    let created = 0;
    const Custom = () => {
      created++;
      return (
        <Box width={180} height={44}>
          <Text>Badge</Text>
        </Box>
      );
    };
    const { root } = await mount(() => (
      <Highlight type="box" animated={false} padding={[4, 8]} color="#3b82f6ff">
        <Custom />
      </Highlight>
    ));
    expect(created).toBe(1);
    // Simulate layout reporting the element's dimensions.
    const wrapper = root.children[0]!;
    wrapper.layout({ width: 180, height: 44 });
    flush();
    expect(root.get("width")).toBe(196);
    expect(root.get("height")).toBe(52);
    const frame = root.children.find((n) => n.get("border") !== undefined)!;
    expect(frame.get("width")).toBe(196);
    expect(frame.get("height")).toBe(52);
  });

  test("all 7 types animate cleanly and release the frame clock", async () => {
    for (const type of HIGHLIGHT_TYPES) {
      const { host, dispose } = await mount(() => (
        <Highlight type={type} duration={200} color="#3b82f6ff">
          Sample
        </Highlight>
      ));
      expect(host.frameListeners).toBe(1);
      host.advance(16);
      host.advance(100);
      host.advance(200);
      expect(host.frameListeners).toBe(0);
      dispose();
    }
  });
});
