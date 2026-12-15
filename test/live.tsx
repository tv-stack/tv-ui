// The live suite: live textures and a stage that resizes, on each browser adapter's real renderer
// over a WebGL canvas that records its calls (./fake-gl). The headless suites (./conformance,
// ./features) have no GPU to look at.
import { afterEach, describe, expect, test, vi } from "vitest";
import { Show, createSignal, flush, type Element } from "solid-js";
import { Box, LiveTexture, createLiveSource, type LiveTextureSource } from "@tv-ui/base";
import { fakeGl, fakePixels, type FakeGl } from "./fake-gl";

export interface LiveProbe {
  /** Starts the adapter's renderer on `canvas` with its `liveTexture` and `liveViewport` and renders `ui`. */
  mount(ui: () => Element, canvas: HTMLCanvasElement): { dispose(): void };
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
  });
}
