// Opt-in live resize: `createRendererWith([liveViewport], options, target)`, from
// `@tv-ui/adapter-solidtv/live-viewport`. `setViewport` gives the stage another size, scale or pixel
// ratio with no page reload, and `viewport()` follows it. `createViewport` (`@tv-ui/app/viewport`)
// calls it as the window changes; a TV app pays nothing for it.
//
// @solidtv/renderer fixes the stage's size when it starts and compiles it into every shader. The first
// resize compiles each program once more with the size and the ratio as a uniform; every later one only
// sets it. Textures, nodes and the focus stay as they are.
import { Config, ElementNode, renderer as current, rootNode } from "@solidtv/solid";
import { createSignal, runWithOwner } from "solid-js";
import type { HostAdapterExtension, ViewportScale } from "@tv-ui/base";
import { viewport, viewportHook } from "./viewport";

// What of @solidtv/renderer a resize reaches: its own fields, not typed for others.
interface Program {
  handle: WebGLProgram;
  name: string;
  table: unknown;
  nodes: unknown;
  time: unknown;
  system: (WebGLUniformLocation | null)[];
  bindSystem(nodes: unknown, time: unknown): void;
}
interface Entry {
  key: string;
  props: string;
}
interface Textures {
  state: ArrayLike<number>;
  wantCount: ArrayLike<number>;
  props: ({ type?: string | null; src?: unknown } | null)[];
  free(id: number): void;
  load(id: number): void;
}
interface Internals {
  canvas: HTMLCanvasElement;
  settings: Record<string, number>;
  view: { w: number; h: number; pixelRatio: number; canvasH: number };
  root: { id: number };
  nodes: { markDirty(id: number, bits: number): void };
  loader?: { settings: { pixelRatio: number }; ctx?: { pixelRatio: number } | null };
  shaders: {
    pixelRatio: number;
    writer: { pixelRatio: number } | null;
    host: { viewport: string };
    users: unknown[];
    cache: Map<string, unknown>;
    entries: Map<unknown, Entry>;
  };
  backend: {
    pixelRatio: number;
    viewport?: string;
    programs?: Program[];
    ctx?: { gl: WebGLRenderingContext; useProgram(handle: WebGLProgram): void };
    registerProgram(...args: unknown[]): number;
  };
  textures: Textures;
  requestRender(): void;
  on(event: "frameTick", listener: () => void): void;
  off(event: "frameTick", listener: () => void): void;
}

// NodeFlags of @solidtv/renderer.
const DIRTY_SHADER = 32;
const DIRTY_INHERITED = 128;
// A texture's state in TextureStore.
const UPLOADED = 4;
// Program.system's order.
const U_RESOLUTION = 5;
const U_PIXEL_RATIO = 6;

/** The stage in every program: its size in device pixels and the device pixels per stage pixel. */
const STAGE = "u_tvuiStage";
const AS_STAGE: Record<string, string> = { PIXEL_RATIO: ".z", RESOLUTION: ".xy", EDGE_WIDTH: ".z", INV_EDGE_WIDTH: ".z" };
/** A shader with the numbers compiled in (`viewportGlsl` and `edgeWidthDefine`) read from {@link STAGE} instead. */
function asUniform(source: string): string {
  // Both shaders of a program open with the same precision, as a uniform they share needs.
  let declare = `uniform vec3 ${STAGE};\n`;
  return source.replace(/#define (PIXEL_RATIO|RESOLUTION|EDGE_WIDTH|INV_EDGE_WIDTH) .*\n/g, (_, name: string) => {
    const value = STAGE + AS_STAGE[name]!;
    const line = `${declare}#define ${name} ${name === "EDGE_WIDTH" ? `(1.0/${value})` : value}\n`;
    declare = "";
    return line;
  });
}

/** Where each program of a renderer has its {@link STAGE}; a program not in it is to be compiled again. */
const compiled = new WeakMap<object, WebGLUniformLocation | null>();

function follow(r: Internals, program: Program): Program {
  const gl = r.backend.ctx!.gl;
  let p = program;
  if (!compiled.has(p)) {
    const shaders = gl.getAttachedShaders(program.handle) ?? [];
    const [vertex, fragment] = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((type) => {
      const shader = shaders.find((s) => gl.getShaderParameter(s, gl.SHADER_TYPE) === type);
      return (shader && gl.getShaderSource(shader)) ?? "";
    });
    const next = [asUniform(vertex!), asUniform(fragment!)];
    if (next[0] !== vertex || next[1] !== fragment) {
      const Made = program.constructor as new (ctx: unknown, vertex: string, fragment: string, name: string) => Program;
      p = new Made(r.backend.ctx, next[0]!, next[1]!, program.name);
      p.table = program.table;
      if (program.nodes) p.bindSystem(program.nodes, program.time);
      gl.deleteProgram(program.handle);
      shaders.forEach((s) => gl.deleteShader(s));
    }
    compiled.set(p, gl.getUniformLocation(p.handle, STAGE));
  }
  const at = compiled.get(p);
  const size = p.system[U_RESOLUTION];
  const ratio = p.system[U_PIXEL_RATIO];
  if (at || size || ratio) {
    const { width, height } = r.canvas;
    r.backend.ctx!.useProgram(p.handle);
    if (at) gl.uniform3f(at, width, height, r.view.pixelRatio);
    if (size) gl.uniform2f(size, width, height);
    if (ratio) gl.uniform1f(ratio, r.view.pixelRatio);
  }
  return p;
}

/** SVGs are drawn for the pixel ratio they load at: those shown load again (from the browser's cache) for the one now. */
function redrawSvgs({ textures }: Internals): void {
  textures.props.forEach((image, id) => {
    if (!image || textures.state[id] !== UPLOADED) return;
    if (image.type !== "svg" && !(typeof image.src === "string" && /\.svg(\?|$)|^data:image\/svg/.test(image.src))) return;
    textures.free(id);
    if (textures.wantCount[id]) textures.load(id);
  });
}

/**
 * A list that kept its own size may show more or less of itself (a page that grew around a grid):
 * each is as if laid out again, for where it stops, the rows it makes and where it rests.
 */
function settleLists(node: ElementNode): void {
  for (const child of [...node.children]) {
    if (!(child instanceof ElementNode)) continue;
    if (child.scroll !== undefined) (child.onLayout as ((node: ElementNode) => void) | undefined)?.call(child, child);
    settleLists(child);
  }
}

let redraw: ReturnType<typeof setTimeout> | undefined;

function resize(r: Internals, width: number, height: number, ratio: number, pixelRatio: number): void {
  const { canvas, view, backend, shaders, nodes } = r;
  const device = ratio * pixelRatio;
  const cw = Math.max(1, Math.round(width * device));
  const ch = Math.max(1, Math.round(height * device));
  const ratioChanged = view.pixelRatio !== device;
  if (!ratioChanged && view.w === width && view.h === height && canvas.width === cw && canvas.height === ch && r.settings.deviceLogicalPixelRatio === ratio) return;
  if (canvas.width !== cw) canvas.width = cw;
  if (canvas.height !== ch) canvas.height = ch;
  if (canvas.style) Object.assign(canvas.style, { width: `${width * ratio}px`, height: `${height * ratio}px` });
  Object.assign(view, { w: width, h: height, pixelRatio: device, canvasH: ch });
  const options = { appWidth: width, appHeight: height, deviceLogicalPixelRatio: ratio, devicePhysicalPixelRatio: pixelRatio };
  Object.assign(r.settings, options);
  // The pointer reads the scale here.
  Config.rendererOptions = { ...Config.rendererOptions, ...options } as typeof Config.rendererOptions;
  // SVGs are drawn at the ratio.
  if (r.loader) {
    r.loader.settings.pixelRatio = device;
    if (r.loader.ctx) r.loader.ctx.pixelRatio = device;
  }
  backend.pixelRatio = shaders.pixelRatio = device;
  if (shaders.writer) shaders.writer.pixelRatio = device;
  // The Canvas2D build has no programs: it draws at `pixelRatio`.
  if (backend.ctx && backend.programs) {
    const programs = backend.programs;
    backend.ctx.gl.viewport(0, 0, cw, ch);
    for (let i = 0; i < programs.length; i++) programs[i] = follow(r, programs[i]!);
    if (!compiled.has(backend)) {
      compiled.set(backend, null);
      // A program first used after this one.
      const register = backend.registerProgram;
      backend.registerProgram = (...args) => {
        const id = register.apply(backend, args);
        programs[id] = follow(r, programs[id]!);
        return id;
      };
    }
  }
  if (ratioChanged) {
    // What shaders were given is worked out for the old ratio: each node's again.
    shaders.cache.clear();
    shaders.entries.forEach((entry) => (entry.key = entry.props = "\0"));
    shaders.users.forEach((user, id) => user && nodes.markDirty(id, DIRTY_SHADER));
    // Once the window holds still: they are gone for a moment as they load.
    clearTimeout(redraw);
    redraw = setTimeout(() => redrawSvgs(r), 200);
  }
  rootNode.width = width;
  rootNode.height = height;
  // Every node's clip and whether it shows, from the new size.
  nodes.markDirty(r.root.id, DIRTY_INHERITED);
  r.requestRender();
  // The next frame: what follows `viewport()` is laid out by then.
  const settled = () => {
    r.off("frameTick", settled);
    settleLists(rootNode);
  };
  r.on("frameTick", settled);
}

/** Adds `setViewport(width, height, scale)`, which resizes the stage at run time, and a `viewport()` that follows it. */
export const liveViewport: HostAdapterExtension = (adapter) => {
  const [size, setSize] = runWithOwner(null, () => createSignal<{ width: number; height: number } | null>(null))!;
  // Subscribes callers on the very first `viewport()` read before any `setViewport()` call.
  viewportHook.read = size;
  return {
    ...adapter,
    viewport,
    setViewport(width: number, height: number, scale: ViewportScale = {}) {
      const r = current as unknown as Internals | undefined;
      const now = Config.rendererOptions;
      if (r?.view && r.backend && r.canvas)
        resize(r, width, height, scale.ratio ?? (now?.deviceLogicalPixelRatio || 1), scale.pixelRatio ?? (r.settings.devicePhysicalPixelRatio || 1));
      runWithOwner(null, () => setSize({ width, height }));
    },
  };
};
