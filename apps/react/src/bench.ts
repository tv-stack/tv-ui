// The key script both apps run: keys held at a steady rate, sent to the document as the page would get
// them, while every frame is timed. No framework. `window.__bench.run()` returns the numbers; with
// `?bench` the page runs it by itself, shows them, posts them to `?report=<url>`, then opens the next
// page of `?queue=<app>:<mode>,…` (scripts/tv.mjs), so one launch on a TV measures every page in turn.
import type { Renderer } from "@tv-stack/renderer";

export interface Part {
  name: string;
  keys: number;
  /** Frames a second over the part, and how many there were. */
  fps: number;
  frames: number;
  /** Frames longer than 25, 50 and 100 ms. */
  over25: number;
  over50: number;
  over100: number;
  p50: number;
  p95: number;
  max: number;
  /** JavaScript of a key: its handler and the microtasks it queued (the framework's update), in ms. */
  keyAvg: number;
  keyP95: number;
  keyMax: number;
  /** The renderer's own work per drawn frame, in ms. */
  drawAvg: number;
  /** The focused card at the end: the same in both apps when they did the same work. */
  focused: string | undefined;
}
export interface Result {
  app: string;
  mode: string;
  interval: number;
  mountMs: number;
  firstFrameMs: number;
  gl: string;
  userAgent: string;
  parts: Part[];
}

const round = (n: number) => Math.round(n * 100) / 100;
const at = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? 0;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
// After the framework's own microtasks, which were queued first.
const settled = () => Promise.resolve().then(() => Promise.resolve()).then(() => Promise.resolve());

/** The keys of the script: along a row and back, down the page and back, then a walk of both. */
const SCRIPT: [name: string, keys: string[]][] = [
  ["right, then left", [...Array<string>(28).fill("ArrowRight"), ...Array<string>(28).fill("ArrowLeft")]],
  ["down, then up", [...Array<string>(18).fill("ArrowDown"), ...Array<string>(18).fill("ArrowUp")]],
  ["down a row, right 6", Array.from({ length: 8 }, () => ["ArrowDown", ...Array<string>(6).fill("ArrowRight")]).reduce((a, b) => a.concat(b), [])],
];
const CODES: Record<string, number> = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };

export function setupBench(app: string, renderer: Renderer, mounted: { focused(): string | undefined; unmount(): void }, started: { mountMs: number; firstFrameMs: number }): void {
  const query = new URLSearchParams(location.search);

  async function part(name: string, keys: string[], interval: number): Promise<Part> {
    const frames: number[] = [];
    const key: number[] = [];
    const draws: number[] = [];
    const off = renderer.onFrame((stats) => void draws.push(stats.frameMs));
    let last = 0;
    let running = true;
    requestAnimationFrame(function tick(now) {
      if (last) frames.push(now - last);
      last = now;
      if (running) requestAnimationFrame(tick);
    });
    const began = performance.now();
    for (let i = 0; i < keys.length; i++) {
      // Each key at its own time: a slow key delays the next ones, it does not stretch the script.
      await wait(Math.max(0, began + i * interval - performance.now()));
      const t = performance.now();
      const event = new KeyboardEvent("keydown", { key: keys[i], bubbles: true, cancelable: true, repeat: i > 0 && keys[i] === keys[i - 1] });
      if (event.key !== keys[i]) Object.defineProperty(event, "keyCode", { value: CODES[keys[i]!] });
      document.dispatchEvent(event);
      await settled();
      key.push(performance.now() - t);
    }
    await wait(300);
    running = false;
    off();
    const f = frames.slice().sort((a, b) => a - b);
    const k = key.slice().sort((a, b) => a - b);
    const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
    return {
      name,
      keys: keys.length,
      fps: round((frames.length * 1000) / sum(frames)),
      frames: frames.length,
      over25: f.filter((x) => x > 25).length,
      over50: f.filter((x) => x > 50).length,
      over100: f.filter((x) => x > 100).length,
      p50: round(at(f, 0.5)),
      p95: round(at(f, 0.95)),
      max: round(f[f.length - 1] ?? 0),
      keyAvg: round(sum(key) / key.length),
      keyP95: round(at(k, 0.95)),
      keyMax: round(k[k.length - 1] ?? 0),
      drawAvg: round(sum(draws) / Math.max(1, draws.length)),
      focused: mounted.focused(),
    };
  }

  async function run(interval = Number(query.get("interval")) || 50): Promise<Result> {
    const parts: Part[] = [];
    for (const [name, keys] of SCRIPT) parts.push(await part(name, keys, interval));
    const info = renderer.canvas.getContext("webgl")!;
    const debug = info.getExtension("WEBGL_debug_renderer_info");
    return {
      app,
      mode: query.get("mode") === "all" ? "all" : "windowed",
      interval,
      mountMs: round(started.mountMs),
      firstFrameMs: round(started.firstFrameMs),
      gl: debug ? String(info.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : "",
      userAgent: navigator.userAgent,
      parts,
    };
  }

  Object.assign(window, { __bench: { run, focused: mounted.focused, unmount: mounted.unmount, renderer } });
  if (!query.has("bench")) return;
  void (async () => {
    // The first images and the engine's first compile are out of the way.
    await wait(3000);
    const result = await run();
    const out = document.createElement("pre");
    out.textContent = JSON.stringify(result, null, 1);
    Object.assign(out.style, { position: "fixed", left: "0", top: "0", margin: "0", padding: "16px", background: "#000", color: "#fff", font: "18px monospace", columnCount: "3" });
    document.body.appendChild(out);
    const report = query.get("report");
    if (!report) return;
    const request = new XMLHttpRequest();
    request.open("POST", report);
    const [next, ...rest] = (query.get("queue") ?? "").split(",");
    request.onloadend = () => {
      if (!next) return;
      const [page, mode] = next.split(":");
      query.set("mode", mode!);
      query.set("queue", rest.join(","));
      location.href = `../${page}/index.html?${query.toString()}`;
    };
    request.send(JSON.stringify(result));
  })();
}
