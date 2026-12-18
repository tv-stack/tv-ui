// A canvas whose WebGL context draws nothing and records what the live specs (./live.tsx) read: the
// textures made, uploaded in place or again, and deleted, the viewport, and the sources of the
// programs. Both renderers run on it for real.

export interface FakeGl {
  canvas: HTMLCanvasElement;
  /** Textures that exist now. */
  textures: Set<object>;
  /** Textures deleted so far. */
  deleted: number;
  /** Uploads of a page's own pixels (not bytes), whole (`texImage2D`) and in place (`texSubImage2D`). */
  whole: unknown[];
  inPlace: unknown[];
  viewport: number[];
  /** The shader sources of the programs that exist now. */
  sources(): string[];
  /** Programs made so far. */
  programs: number;
  draws: number;
  /**
   * Draw calls into a framebuffer, quads drawn by `drawArrays` (a backdrop's passes; one whose vertex
   * array has attribute 0 off draws nothing and is not counted) and copies of the canvas into a texture.
   */
  framebufferDraws: number;
  passes: number;
  copies: number;
  /** Framebuffers that exist now. */
  framebuffers: Set<object>;
}

/** A pixel source of `width` by `height`, as a page's canvas is. */
export const fakePixels = (width: number, height: number) => ({ width, height, getContext: () => ({ drawImage() {} }), style: {} }) as unknown as HTMLCanvasElement;

/** `noFramebuffer`: no framebuffer is ever complete (a GPU that cannot draw into a texture). */
export function fakeGl(options: { noFramebuffer?: boolean } = {}): FakeGl {
  // The renderers may use the numbers themselves.
  const ids = new Map<string, number>([["FRAGMENT_SHADER", 0x8b30], ["VERTEX_SHADER", 0x8b31], ["SHADER_TYPE", 0x8b4f]]);
  const live = new Set<{ shaders: { source: string }[] }>();
  const fake: FakeGl = {
    canvas: undefined as never,
    textures: new Set(),
    deleted: 0,
    whole: [],
    inPlace: [],
    viewport: [],
    sources: () => [...live].flatMap((p) => p.shaders.map((s) => s.source)),
    programs: 0,
    draws: 0,
    framebufferDraws: 0,
    passes: 0,
    copies: 0,
    framebuffers: new Set(),
  };
  let framebuffer: unknown = null;
  // The attributes on in each vertex array (null: the default one).
  let vertexArray: unknown = null;
  const attributes = new Map<unknown, Set<number>>();
  const on = () => attributes.get(vertexArray) ?? attributes.set(vertexArray, new Set()).get(vertexArray)!;
  const isPixels = (v: unknown) => !!v && typeof v === "object" && !ArrayBuffer.isView(v);
  const calls: Record<string, (...args: any[]) => unknown> = {
    getParameter: () => 4096,
    getExtension: () => null,
    getShaderParameter: (s, name) => (name === gl.SHADER_TYPE ? s.type : true),
    getProgramParameter: () => true,
    getError: () => 0,
    isContextLost: () => false,
    getContextAttributes: () => ({}),
    getAttribLocation: () => 0,
    getUniformLocation: (_p, name) => ({ name }),
    viewport: (...box) => (fake.viewport = box),
    createTexture() {
      const t = {};
      fake.textures.add(t);
      return t;
    },
    deleteTexture: (t) => void (fake.textures.delete(t) && fake.deleted++),
    texImage2D: (...a) => void (isPixels(a.at(-1)) && fake.whole.push(a.at(-1))),
    texSubImage2D: (...a) => void (isPixels(a.at(-1)) && fake.inPlace.push(a.at(-1))),
    createShader: (type) => ({ source: "", type }),
    shaderSource: (s, source) => void (s.source = source),
    getShaderSource: (s) => s.source,
    createProgram() {
      const p = { shaders: [] };
      live.add(p);
      fake.programs++;
      return p;
    },
    deleteProgram: (p) => void live.delete(p),
    attachShader: (p, s) => void p.shaders.push(s),
    getAttachedShaders: (p) => p.shaders,
    drawElements: () => void (framebuffer ? fake.framebufferDraws++ : fake.draws++),
    createFramebuffer() {
      const f = {};
      fake.framebuffers.add(f);
      return f;
    },
    deleteFramebuffer: (f) => void fake.framebuffers.delete(f),
    bindFramebuffer: (_t, f) => void (framebuffer = f),
    checkFramebufferStatus: () => (options.noFramebuffer ? gl.FRAMEBUFFER_UNSUPPORTED : gl.FRAMEBUFFER_COMPLETE),
    drawArrays: () => void (on().has(0) && fake.passes++),
    enableVertexAttribArray: (i) => void on().add(i),
    disableVertexAttribArray: (i) => void on().delete(i),
    bindVertexArray: (v) => void (vertexArray = v),
    copyTexSubImage2D: () => void fake.copies++,
  };
  const gl: any = new Proxy(
    {},
    {
      get(_, name: string) {
        if (name in calls) return calls[name];
        if (/^[A-Z][A-Z0-9_]+$/.test(name)) {
          if (!ids.has(name)) ids.set(name, ids.size + 1);
          return ids.get(name);
        }
        return () => ({});
      },
    },
  );
  fake.canvas = Object.assign(new EventTarget(), {
    width: 0,
    height: 0,
    style: {} as Record<string, string>,
    parentNode: null,
    getContext: () => gl,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
  }) as unknown as HTMLCanvasElement;
  return fake;
}
