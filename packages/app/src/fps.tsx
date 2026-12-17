// The FPS counter: a small panel in a corner of the stage, drawn by the renderer like the rest of the
// app (no page element), with the frames per second over the last second, the lowest rate and the
// longest frame over the last two, and optionally a graph of each interval's longest frame. Opt-in:
// `@tv-ui/app/fps`, so an app that does not import it carries none of it. Renderer-agnostic: it reads
// frames from the adapter (`frames`, the `motion` extension's) or the browser's animation frames, and
// draws with the host's Box and Text, above the app through its Overlay when it has one.
import { Show, createEffect, createSignal, untrack, type Accessor, type Element, type Setter } from "solid-js";
import { Box, Overlay, Text, useHost, useViewport, type Color, type HostAdapter } from "@tv-ui/base";
import { FPS_INTERVAL, FPS_WINDOW, createFrameMeter, type FrameStats, globalScope } from "@tv-ui/core";

/** A corner of the stage. */
export type FpsPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export interface FpsMeterProps {
  /** Shows the counter. Off, it draws nothing and runs no frame loop. Follows the prop. Default `true`. */
  enabled?: boolean;
  /** The corner it sits in. Follows the prop. Default `"top-right"`. */
  position?: FpsPosition;
  /** Space between the panel and the stage's edges, in stage pixels. Default 24. */
  inset?: number;
  /** Adds a graph of each interval's longest frame (one bar per report, swept left to right). Read once. Default `false`. */
  graph?: boolean;
  /** How often the numbers change, in milliseconds. Read once. Default 250 (four times a second). */
  interval?: number;
  /** How far back the lowest rate and the longest frame look, in milliseconds. Read once. Default 2000. */
  window?: number;
  /** Called with each report (the same object, updated in place): to log it or send it somewhere. */
  onReport?: (stats: FrameStats) => void;
}

const WIDTH = 220;
const PAD = 12;
const LINE = 34;
const SMALL = 26;
const BARS = 32;
const GRAPH = 40;
/** The longest frame the graph draws to its top, in milliseconds (a frame at 20 fps). */
const GRAPH_MS = 50;
const PANEL: Color = "#000000cc";
const INK: Color = "#f5f5f5ff";
const GOOD: Color = "#4ade80ff";
const FAIR: Color = "#fbbf24ff";
const POOR: Color = "#f87171ff";

/** The color of a rate: green near 60, amber from 30, red below. */
const rateColor = (fps: number): Color => (fps >= 55 ? GOOD : fps >= 30 ? FAIR : POOR);
/** The color of a frame's length: green within a 60 Hz frame (with slack), amber within two, red past. */
const frameColor = (ms: number): Color => (ms <= 20 ? GOOD : ms <= 34 ? FAIR : POOR);

type Frames = NonNullable<HostAdapter["frames"]>;

/** The browser's animation frames, where the adapter has no frame clock of its own (or a timer in a test). */
const animationFrames: Frames = (callback) => {
  const g = globalScope as { requestAnimationFrame?: (cb: (t: number) => void) => number; cancelAnimationFrame?: (h: number) => void };
  if (!g.requestAnimationFrame) {
    const timer = setInterval(() => callback(Date.now()), 16);
    return () => clearInterval(timer);
  }
  let handle = 0;
  const step = (time: number) => {
    callback(time);
    handle = g.requestAnimationFrame!(step);
  };
  handle = g.requestAnimationFrame(step);
  return () => g.cancelAnimationFrame?.(handle);
};

/** The panel's height for a graph or none. */
export const fpsMeterHeight = (graph: boolean): number => PAD * 2 + LINE + SMALL + (graph ? GRAPH + PAD : 0);
/** The panel's width. */
export const FPS_METER_WIDTH = WIDTH;

/**
 * An FPS counter in a corner of the stage: the frames per second over the last second (green, amber
 * under 55, red under 30), then the lowest rate and the longest frame over the last `window`. The
 * numbers change `interval` apart, four times a second by default, so the counter costs one short text
 * a few times a second and nothing per frame but a few sums; counting a frame allocates nothing. It
 * takes no focus and lets the pointer through. Put it last in the app's frame; `enabled` turns it on
 * and off at runtime (a setting, a URL flag).
 */
export function FpsMeter(props: FpsMeterProps): Element {
  const host = useHost();
  const viewport = useViewport();
  const graph = untrack(() => !!props.graph);
  const options = untrack(() => ({ interval: props.interval ?? FPS_INTERVAL, window: props.window ?? FPS_WINDOW }));
  const [fps, setFps] = createSignal(0);
  const [low, setLow] = createSignal(0);
  const [worst, setWorst] = createSignal(0);
  // The graph's bars, made once; each report sets one, and the one after it is the gap that sweeps.
  const bars: [Accessor<number>, Setter<number>][] = graph ? Array.from({ length: BARS }, () => createSignal(0)) : [];
  let cursor = 0;

  createEffect(
    () => props.enabled !== false,
    (on) => {
      if (!on) return;
      const meter = createFrameMeter(options);
      const frames = host.frames ? host.frames.bind(host) : animationFrames;
      return frames((time) => {
        if (!meter.frame(time)) return;
        const s = meter.stats;
        setFps(Math.round(s.fps));
        setLow(Math.round(s.minFps));
        setWorst(Math.round(s.worstMs * 10) / 10);
        if (graph) {
          bars[cursor]![1](s.lastWorstMs);
          cursor = (cursor + 1) % BARS;
          bars[cursor]![1](0);
        }
        props.onReport?.(s);
      });
    },
  );

  const inset = () => props.inset ?? 24;
  const height = fpsMeterHeight(graph);
  const place = () => {
    const p = props.position ?? "top-right";
    const v = viewport();
    return {
      x: p.endsWith("left") ? inset() : v.width - inset() - WIDTH,
      y: p.startsWith("top") ? inset() : v.height - inset() - height,
    };
  };
  const barWidth = (WIDTH - PAD * 2) / BARS;
  const panel = () => (
    <Box width={WIDTH} height={height} color={PANEL} radius={8} padding={PAD} direction="column">
      <Text fontSize={28} lineHeight={LINE} color={rateColor(fps())}>{`${fps()} fps`}</Text>
      <Text fontSize={20} lineHeight={SMALL} color={INK}>{`min ${low()} · ${worst().toFixed(1)} ms`}</Text>
      {graph ? (
        <Box width={WIDTH - PAD * 2} height={GRAPH + PAD}>
          {bars.map(([ms], i) => {
            const h = () => Math.max(ms() ? 2 : 0, Math.round((Math.min(ms(), GRAPH_MS) / GRAPH_MS) * GRAPH));
            return <Box x={i * barWidth} y={PAD + GRAPH - h()} width={Math.max(1, barWidth - 1)} height={h()} color={frameColor(ms())} />;
          })}
        </Box>
      ) : null}
    </Box>
  );
  return (
    <Show when={props.enabled !== false}>
      {host.Overlay ? (
        <Overlay x={place().x} y={place().y} width={WIDTH} height={height} layer={1000} inert>
          {panel()}
        </Overlay>
      ) : (
        <Box x={place().x} y={place().y} width={WIDTH} height={height}>
          {panel()}
        </Box>
      )}
    </Show>
  );
}

/**
 * Whether the page's address asks for the FPS counter: `?fps` or `?fps=1` (`?fps=0` and `?fps=false`
 * do not), in its query or in a hash route's own query (`#/home?fps=1`). False outside a browser. For
 * a developer's flag: `<FpsMeter enabled={fpsFromUrl() || setting()} />`.
 */
export function fpsFromUrl(href: string = (globalScope as { location?: { href: string } }).location?.href ?? ""): boolean {
  const match = /[?&]fps(?:=([^&#]*))?(?:[&#]|$)/.exec(href);
  return !!match && match[1] !== "0" && match[1] !== "false";
}
