// The live suite: live textures and a stage that resizes, on each browser adapter's real renderer
// over a WebGL canvas that records its calls (./fake-gl). The headless suites (./conformance,
// ./features) have no GPU to look at.
import { afterEach, describe, expect, test, vi } from "vitest";
import { Show, createSignal, flush, type Element } from "solid-js";
import { Box, Focusable, List, LiveTexture, Marquee, createElapsed, createLiveSource, useHost, useViewport, type Color, type FocusPlace, type HostAdapter, type HostNode, type LiveTextureSource } from "@tv-ui/base";
import { FocusMask } from "@tv-ui/base/list/focus-mask";
import { fakeGl, fakePixels, fakeTextCanvas, type FakeGl } from "./fake-gl";

export interface LiveProbe {
  /** Starts the adapter's renderer on `canvas` with its `liveTexture`, `liveViewport`, `reveal`, `fixedFocus`, `scrollMargin`, `springScroll`, `overlay` and (unless `motion: false`) `motion`, and renders `ui`. */
  mount(ui: () => Element, canvas: HTMLCanvasElement, options?: { motion?: boolean }): { dispose(): void };
  /** Whether text is drawn here: an adapter whose renderer needs a font file first has none to load. */
  text: boolean;
}

/** Registers the suite under `describe("live: <name>")`. */
export function runLive(name: string, probe: LiveProbe): void {
  describe(`live: ${name}`, () => {
    let stop: (() => void) | undefined;
    afterEach(() => {
      stop?.();
      stop = undefined;
      vi.unstubAllGlobals();
    });

    /** Mounts `ui` and lets frames run (and what waits for a frame or a timer). */
    async function mount(ui: () => Element) {
      const gl = fakeGl();
      vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb(performance.now()), 4));
      vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
      const page = Object.assign(new EventTarget(), { hidden: false, baseURI: "http://localhost/", createElement: () => fakePixels(0, 0), getElementById: () => null });
      vi.stubGlobal("document", page);
      vi.stubGlobal("window", new EventTarget());
      const app = probe.mount(ui, gl.canvas);
      stop = () => app.dispose();
      const frames = async (ms = 80) => {
        flush();
        await new Promise((r) => setTimeout(r, ms));
        flush();
      };
      await frames();
      return { gl, frames };
    }

    const uploads = (gl: FakeGl) => gl.whole.length + gl.inPlace.length;

    test("a canvas is uploaded once, then in place at each update, and not between", async () => {
      const canvas = fakePixels(640, 360);
      const live = createLiveSource(canvas);
      const { gl, frames } = await mount(() => <LiveTexture source={live} width={320} height={180} />);
      expect(gl.whole).toHaveLength(1);
      expect(gl.inPlace).toHaveLength(0);
      const made = gl.textures.size;
      await frames();
      expect(uploads(gl)).toBe(1);
      // Several updates before a frame: one upload.
      live.update();
      live.update();
      await frames();
      expect(gl.whole).toHaveLength(1);
      expect(gl.inPlace).toEqual([canvas]);
      expect(gl.textures.size).toBe(made);
    });

    test("one source in two boxes is one texture, freed when the last of them unmounts", async () => {
      const live = createLiveSource(fakePixels(64, 64));
      const [first, setFirst] = createSignal(true);
      const [second, setSecond] = createSignal(true);
      const { gl, frames } = await mount(() => (
        <Box width={400} height={200}>
          <Show when={first()}>
            <LiveTexture source={live} width={100} height={100} />
          </Show>
          <Show when={second()}>
            <LiveTexture source={live} x={200} width={100} height={100} fit="cover" radius={12} />
          </Show>
        </Box>
      ));
      expect(gl.whole).toHaveLength(1);
      const made = gl.textures.size;
      setFirst(false);
      await frames();
      live.update();
      await frames();
      expect(gl.inPlace).toHaveLength(1);
      expect(gl.textures.size).toBe(made);
      setSecond(false);
      await frames(200);
      expect(gl.textures.size).toBe(made - 1);
      // Nothing listens to it any more; shown again, it is uploaded again.
      live.update();
      await frames();
      expect(uploads(gl)).toBe(2);
      setSecond(true);
      await frames();
      expect(gl.whole).toHaveLength(2);
      expect(gl.textures.size).toBe(made);
    });

    test("another source and another size replace the texture; null frees it", async () => {
      const live = createLiveSource(fakePixels(64, 64));
      const { gl, frames } = await mount(() => <LiveTexture source={live} width={100} height={100} />);
      const made = gl.textures.size;
      // The same size: in place. A bitmap is the app's: it is never closed.
      const bitmap = Object.assign(fakePixels(64, 64), { close: vi.fn() }) as unknown as LiveTextureSource;
      live.update(bitmap);
      await frames();
      expect(gl.inPlace).toEqual([bitmap]);
      live.update(fakePixels(128, 32));
      await frames(200);
      expect(gl.whole).toHaveLength(2);
      expect(gl.textures.size).toBe(made);
      live.update(null);
      await frames(200);
      expect(gl.textures.size).toBe(made - 1);
      live.update(bitmap);
      await frames();
      expect(gl.textures.size).toBe(made);
      expect((bitmap as ImageBitmap).close).not.toHaveBeenCalled();
    });

    test("a video draws once it has a frame, and then each frame it presents", async () => {
      let present: (() => void) | undefined;
      const video = Object.assign(new EventTarget(), {
        videoWidth: 0,
        videoHeight: 0,
        width: 0,
        height: 0,
        readyState: 0,
        requestVideoFrameCallback: (cb: () => void) => ((present = cb), 1),
        cancelVideoFrameCallback: () => void (present = undefined),
      });
      const [on, setOn] = createSignal(true);
      const { gl, frames } = await mount(() => (
        <Box width={400} height={200}>
          <Show when={on()}>
            <LiveTexture source={video as unknown as HTMLVideoElement} width={320} height={180} />
          </Show>
        </Box>
      ));
      expect(uploads(gl)).toBe(0);
      const before = gl.textures.size;
      Object.assign(video, { videoWidth: 1280, videoHeight: 720, readyState: 4 });
      video.dispatchEvent(new Event("loadeddata"));
      await frames();
      expect(gl.whole).toHaveLength(1);
      present!();
      await frames();
      expect(gl.inPlace).toEqual([video]);
      setOn(false);
      await frames(200);
      expect(present).toBeUndefined();
      expect(gl.textures.size).toBe(before);
    });

    test("`live` uploads a canvas at every frame with no update call", async () => {
      const { gl, frames } = await mount(() => <LiveTexture source={fakePixels(64, 64)} live width={100} height={100} />);
      await frames(100);
      expect(gl.whole).toHaveLength(1);
      expect(gl.inPlace.length).toBeGreaterThan(3);
    });

    /** An app on the stage's size, with a rounded box (a program of its own) and a live texture. */
    async function resizable() {
      let host!: HostAdapter;
      let size!: () => { width: number; height: number };
      const live = createLiveSource(fakePixels(64, 64));
      const [late, setLate] = createSignal(false);
      const app = await mount(() => {
        host = useHost();
        size = useViewport();
        return (
          <Box width={size().width} height={size().height} color="#101010ff">
            <Box width={200} height={100} radius={20} color="#2060ffff" border={{ width: 4, color: "#ffffffff" }} />
            <LiveTexture source={live} y={200} width={100} height={100} />
            <Show when={late()}>
              <Box y={400} width={200} height={100} radius={20} color="#ff6020ff" />
            </Show>
          </Box>
        );
      });
      return { ...app, host, size, live, setLate };
    }

    test("setViewport resizes the canvas and what is drawn on it, and loses no texture", async () => {
      const { gl, frames, host, size, live, setLate } = await resizable();
      const { canvas } = gl;
      expect([canvas.width, canvas.height]).toEqual([1920, 1080]);
      const textures = [...gl.textures];
      const draws = gl.draws;
      host.setViewport!(1280, 720, { ratio: 1, pixelRatio: 2 });
      await frames();
      expect(size()).toEqual({ width: 1280, height: 720 });
      expect([canvas.width, canvas.height]).toEqual([2560, 1440]);
      expect([canvas.style.width, canvas.style.height]).toEqual(["1280px", "720px"]);
      expect(gl.viewport).toEqual([0, 0, 2560, 1440]);
      expect(gl.draws).toBeGreaterThan(draws);
      for (const t of textures) expect(gl.textures.has(t)).toBe(true);
      expect(uploads(gl)).toBe(1);
      live.update();
      await frames();
      expect(gl.inPlace).toHaveLength(1);
      // No program still draws for the old size, nor one first used now.
      setLate(true);
      await frames();
      expect(gl.sources().filter((s) => /\b(1920|1080)\b/.test(s))).toEqual([]);
    });

    test("later resizes make no program; the scale left out stays; the same size does nothing", async () => {
      const { gl, frames, host } = await resizable();
      host.setViewport!(1600, 900, { ratio: 0.5, pixelRatio: 2 });
      await frames();
      const programs = gl.programs;
      for (let w = 1000; w < 1010; w++) host.setViewport!(w, 500);
      await frames();
      expect(gl.programs).toBe(programs);
      expect([gl.canvas.width, gl.canvas.height]).toEqual([1009, 500]);
      expect(gl.canvas.style.width).toBe("504.5px");
      // Another pixel ratio alone: the stage keeps its size.
      host.setViewport!(1009, 500, { pixelRatio: 4 });
      await frames();
      expect([gl.canvas.width, gl.canvas.height]).toEqual([2018, 1000]);
      expect(gl.canvas.style.width).toBe("504.5px");
      expect(gl.programs).toBe(programs);
      const draws = gl.draws;
      host.setViewport!(1009, 500, { ratio: 0.5, pixelRatio: 4 });
      await frames();
      expect(gl.draws).toBe(draws);
    });

    test("a list that keeps its size in a stage that grows tells what reads its view", async () => {
      let host!: HostAdapter;
      const { frames } = await mount(() => {
        host = useHost();
        return (
          <List orientation="vertical" width={200} height={4000} gap={0}>
            <Box width={200} height={4000} />
          </List>
        );
      });
      const seen = vi.fn();
      const off = host.onScroll!(seen);
      host.setViewport!(1920, 2000);
      await frames();
      expect(seen).toHaveBeenCalled();
      off();
    });

    for (const spring of [true, false]) {
      test(`a focus mask in a page that scrolls its list stays still on the stage in every frame the page glides (${spring ? "springScroll" : "the default ease"})`, async () => {
        let host!: HostAdapter;
        const refs = { page: undefined as HostNode | undefined, mask: undefined as HostNode | undefined, rows: [] as HostNode[] };
        const ui = () => {
          host = useHost();
          const [place, setPlace] = createSignal<FocusPlace | null>(null, { ownedWrite: true });
          return (
            <Box width={1920} height={1080}>
              <List ref={(n) => (refs.page = n)} orientation="vertical" width={1920} height={4300} scroll="edge" scrollMargin={{ start: 96, end: 160, align: "center" }} springScroll={spring}>
                <Box width={1920} height={4300}>
                  <List orientation="vertical" gap={30} width={1920} height={4300} fixedFocus onFocusPlace={setPlace}>
                    {Array.from({ length: 13 }, (_, i) => (
                      <Focusable ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} width={400} height={300} autofocus={i === 0} />
                    ))}
                  </List>
                  <FocusMask ref={(n: HostNode) => (refs.mask = n)} place={place()} />
                </Box>
              </List>
            </Box>
          );
        };
        const { frames } = await mount(ui);
        // Read between two steps of the frame, where the page and the mask stand at the same one.
        const path: { ring: number; page: number }[] = [];
        let reading = false;
        const unwatch = host.frames!(() => {
          if (reading) path.push({ ring: host.bounds!(refs.mask!).y, page: host.bounds!(refs.rows[0]!).y });
        });
        const press = (name: string) => {
          for (const target of [window, document]) {
            const e = Object.assign(new Event("keydown", { cancelable: true }), { key: name, keyCode: name === "ArrowDown" ? 40 : 38 });
            target.dispatchEvent(Object.defineProperty(e, "isTrusted", { value: true }));
          }
          flush();
        };
        for (let i = 0; i < 4; i++) {
          press("ArrowDown");
          await frames(100);
        }
        await frames(900);
        expect(refs.rows.indexOf(host.activeNode!() as HostNode)).toBe(4);
        expect(host.bounds!(refs.mask!).y).toBeCloseTo(390, 0);
        // Down at two paces, then a turn on the way.
        reading = true;
        for (const [name, gap] of [["ArrowDown", 120], ["ArrowDown", 60], ["ArrowDown", 60], ["ArrowUp", 100], ["ArrowUp", 900]] as const) {
          press(name);
          await frames(gap);
        }
        unwatch();
        const moved = new Set(path.map((f) => Math.round(f.page)));
        expect(moved.size).toBeGreaterThan(10);
        for (const f of path) expect(f.ring).toBeCloseTo(390, 1);
        expect(host.bounds!(refs.rows[5]!).y).toBeCloseTo(390, 0);
      });
    }
    describe("motion on every frame", () => {
      const FRAME = 1000 / 60;

      /** Mounts `ui` on animation frames the test steps itself: in the order they were asked for, promises settled after each, as a browser runs them. */
      async function stepped(ui: () => Element, options?: { motion?: boolean }) {
        const gl = fakeGl();
        let queue: [number, (t: number) => void][] = [];
        let id = 0;
        let time = 1000;
        vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => (queue.push([++id, cb]), id));
        vi.stubGlobal("cancelAnimationFrame", (h: number) => void (queue = queue.filter(([i]) => i !== h)));
        vi.stubGlobal("document", Object.assign(new EventTarget(), { hidden: false, baseURI: "http://localhost/", createElement: () => fakeTextCanvas(), getElementById: () => null }));
        vi.stubGlobal("window", new EventTarget());
        const app = probe.mount(ui, gl.canvas, options);
        stop = () => app.dispose();
        flush();
        const frame = async (after: number) => {
          time += after;
          const now = queue;
          queue = [];
          for (const [, cb] of now) {
            cb(time);
            await Promise.resolve();
          }
        };
        /** Runs `count` frames, `after(i)` ms after the one before: how many of them were drawn, and how far each moved the first quad. */
        const frames = async (count: number, after: (i: number) => number = () => FRAME) => {
          const before = gl.frames;
          const at: number[] = [];
          for (let i = 0; i < count; i++) {
            await frame(after(i));
            // Its own vertices, and what a translate layer adds to them.
            at.push(gl.vertices[0]! + (gl.uniforms.get("u_offset")?.[2] ?? 0));
          }
          return { drawn: gl.frames - before, steps: at.slice(1).map((x, i) => at[i]! - x) };
        };
        return { gl, frames };
      }

      // 45 pixels a second at 60 frames: 0.75 a frame, which whole pixels would make 1, 1, 1, 0.
      const SPEED = 45;
      const title = () => (
        <Marquee fontSize={20} lineHeight={30} width={200} x={10.3} speed={SPEED} delay={100}>
          The Hunger Games: Sunrise on the Reaping
        </Marquee>
      );

      for (const motion of [true, false])
        test(`a running Marquee is drawn on every frame, each ${SPEED / 60} px on${motion ? "" : ", without the motion extension too"}`, async () => {
          const { gl, frames } = await stepped(title, { motion });
          await frames(20);
          const made = gl.textures.size;
          const { drawn, steps } = await frames(60);
          expect(drawn).toBe(60);
          if (probe.text) for (const step of steps) expect(step).toBeCloseTo(SPEED / 60, 2);
          expect(gl.textures.size).toBe(made);
        });

      /** What a Marquee does with its line, on a box every adapter draws here. */
      function Mover() {
        const elapsed = createElapsed(() => true);
        return (
          <Box width={400} height={60} clip>
            <Box smooth x={(-elapsed() * SPEED) / 1000} width={900} height={60}>
              <Box width={300} height={30} color={0xff0000ff as unknown as Color} />
            </Box>
          </Box>
        );
      }

      test("a smooth box moves what is in it by even parts of a pixel, on every frame", async () => {
        const { frames } = await stepped(() => <Mover />);
        await frames(10);
        const { drawn, steps } = await frames(60);
        expect(drawn).toBe(60);
        for (const step of steps) expect(step).toBeCloseTo(SPEED / 60, 2);
      });

      test("a frame that comes late is drawn where it belongs at its own time, not one frame later", async () => {
        const { frames } = await stepped(() => <Mover />);
        await frames(10);
        const late = (i: number) => (i % 7 === 3 || i % 11 === 6 ? 2 * FRAME : FRAME);
        const { drawn, steps } = await frames(60, late);
        expect(drawn).toBe(60);
        steps.forEach((step, i) => expect(step, `frame ${i + 1}`).toBeCloseTo((late(i + 1) * SPEED) / 1000, 2));
      });

      test("a screen of 50 pictures a second, told at 60 (16.7, 16.7, 16.7, 16.7, 33.3 ms), gets even steps", async () => {
        const { frames } = await stepped(() => <Mover />);
        const told = (i: number) => (i % 5 === 4 ? 2 * FRAME : FRAME);
        await frames(20, told);
        const { drawn, steps } = await frames(250, told);
        expect(drawn).toBe(250);
        // 20 ms a picture, and at its own speed on the whole.
        for (const step of steps) expect(Math.abs(step - SPEED / 50)).toBeLessThan(0.03);
        expect(steps.reduce((a, b) => a + b) / steps.length).toBeCloseTo(SPEED / 50, 2);
      });

      test("on such a screen a frame told late and a lost picture are drawn in even steps too", async () => {
        const { frames } = await stepped(() => <Mover />);
        const told = (i: number) => (i % 5 === 4 ? 2 * FRAME : FRAME);
        await frames(40, told);
        // Frame 43 comes 15 ms late (the next one 1.7 ms after it); before frame 82 a picture is lost.
        const { steps } = await frames(200, (i) => told(i) + (i === 43 ? 15 : i === 44 ? -15 : i === 82 ? 20 : 0));
        for (const step of steps) expect(Math.abs(step - SPEED / 50)).toBeLessThan(0.05);
      });
    });
  });
}
