import { expect, test } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Box } from "@tv-ui/base";
import { FPS_METER_WIDTH, FpsMeter, fpsFromUrl, fpsMeterHeight, type FpsPosition } from "./fps";

const texts = (root: TestNode): string[] => {
  const out: string[] = [];
  const visit = (n: TestNode) => {
    if (n.kind === "text") out.push(n.text);
    n.children.forEach(visit);
  };
  visit(root);
  return out;
};

test("shows the frames per second, the lowest rate and the longest frame, on the adapter's frame clock", async () => {
  const reports: number[] = [];
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <FpsMeter interval={100} onReport={(s) => reports.push(s.fps)} />
    </Box>
  ));
  expect(host.frameListeners).toBe(1);
  host.advance(1000);
  flush();
  // The test adapter's frames are 16 ms apart: 62.5 fps.
  expect(texts(root)).toEqual(["63 fps", "min 63 · 16.0 ms"]);
  // About ten reports a second, not one per frame.
  expect(reports.length).toBeGreaterThanOrEqual(8);
  expect(reports.length).toBeLessThanOrEqual(10);
});

test("sits in the corner it is given, and turns off and on at runtime with no frame loop while off", async () => {
  const [position, setPosition] = createSignal<FpsPosition>("top-right");
  const [enabled, setEnabled] = createSignal(true);
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <FpsMeter position={position()} enabled={enabled()} inset={20} />
    </Box>
  ));
  const overlay = () => root.find((n) => n.kind === "overlay");
  expect(overlay()!.get("x")).toBe(1920 - 20 - FPS_METER_WIDTH);
  expect(overlay()!.get("y")).toBe(20);
  setPosition("bottom-left");
  flush();
  expect(overlay()!.get("x")).toBe(20);
  expect(overlay()!.get("y")).toBe(1080 - 20 - fpsMeterHeight(false));
  setEnabled(false);
  flush();
  expect(overlay()).toBeUndefined();
  expect(host.frameListeners).toBe(0);
  setEnabled(true);
  flush();
  expect(overlay()).toBeDefined();
  expect(host.frameListeners).toBe(1);
});

test("with graph, each report draws one bar and clears the next, so the graph sweeps", async () => {
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <FpsMeter interval={100} graph />
    </Box>
  ));
  const bars = () => {
    const graph = root.find((n) => n.kind === "box" && n.children.length === 32)!;
    return graph.children.map((b) => b.get("height") as number);
  };
  expect(bars().every((h) => h === 0)).toBe(true);
  host.advance(350);
  flush();
  const drawn = bars().filter((h) => h > 0);
  expect(drawn.length).toBe(3);
  // A 16 ms frame is a third of the 50 ms the graph's top stands for.
  expect(drawn[0]).toBe(Math.round((16 / 50) * 40));
});

test("fpsFromUrl reads ?fps, ?fps=1 and a hash route's query; ?fps=0 and other flags do not count", () => {
  expect(fpsFromUrl("https://tv.example/app/?fps=1")).toBe(true);
  expect(fpsFromUrl("https://tv.example/app/?lang=vi&fps")).toBe(true);
  expect(fpsFromUrl("https://tv.example/app/#/home?fps=1")).toBe(true);
  expect(fpsFromUrl("https://tv.example/app/?fps=0")).toBe(false);
  expect(fpsFromUrl("https://tv.example/app/?fps=false")).toBe(false);
  expect(fpsFromUrl("https://tv.example/app/?fpsx=1")).toBe(false);
  expect(fpsFromUrl("https://tv.example/app/")).toBe(false);
});
