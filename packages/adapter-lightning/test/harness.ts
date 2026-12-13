// Test harness: the adapter on a headless Lightning stage (without WebGL). Nodes mirror
// @lightningjs/renderer's INode / ITextNode API (including `parent`/`children`, shaders, textures,
// events and `animate`), and the frame clock moves through `advance`.
import { flush, type Element } from "solid-js";
import type { CoreShaderNode, IAnimationController, INode, ITextNode } from "@lightningjs/renderer";
import type { HostAdapterExtension } from "@tv-ui/base";
import { kitChildren, lightning, type LightningAdapter, type LightningOptions, type Stage } from "../src";
import { overlay } from "../src/overlay";
import { focusScope } from "../src/focus-scope";
import { image } from "../src/image";
import { clipboard } from "../src/clipboard";
import { motion } from "../src/motion";
import { hover } from "../src/hover";
import { rightClick } from "../src/right-click";
import { pasteFiles } from "../src/paste-files";
import { reveal } from "../src/reveal";

/** The extensions the conformance suite runs with: every one the kit's specs reach. */
export const ALL: HostAdapterExtension[] = [overlay, focusScope, image, clipboard, motion, hover, rightClick, pasteFiles, reveal];

export interface FakeShader {
  shaderKey: string;
  props: Record<string, unknown>;
}

interface FakeAnim {
  node: FakeNode;
  props: Record<string, number>;
  starts: Record<string, number>;
  duration: number;
  easing: (t: number) => number;
  elapsed: number;
  controller: FakeAnimController;
}

class FakeEmitter {
  private map = new Map<string, Set<(...args: any[]) => void>>();
  on(event: string, fn: (...args: any[]) => void): void {
    let set = this.map.get(event);
    if (!set) {
      set = new Set();
      this.map.set(event, set);
    }
    set.add(fn);
  }
  off(event: string, fn: (...args: any[]) => void): void {
    this.map.get(event)?.delete(fn);
  }
  emit(event: string, ...args: any[]): void {
    const set = this.map.get(event);
    if (!set) return;
    for (const fn of [...set]) fn(this, ...args);
  }
  removeAllListeners(): void {
    this.map.clear();
  }
}

class FakeAnimController extends FakeEmitter {
  state: "scheduled" | "running" | "paused" | "stopped" = "stopped";
  private anim: FakeAnim;
  private list: FakeAnim[];
  constructor(anim: FakeAnim, list: FakeAnim[]) {
    super();
    this.anim = anim;
    this.list = list;
  }
  start() {
    if (this.state !== "running" && this.state !== "scheduled") {
      this.state = "scheduled";
      this.list.push(this.anim);
    }
    return this;
  }
  stop(reset = true) {
    if (this.state === "stopped") return this;
    const i = this.list.indexOf(this.anim);
    if (i >= 0) this.list.splice(i, 1);
    this.state = "stopped";
    if (reset) {
      for (const [k, v] of Object.entries(this.anim.starts)) (this.anim.node as unknown as Record<string, number>)[k] = v;
    }
    this.emit("stopped");
    return this;
  }
  pause() {
    const i = this.list.indexOf(this.anim);
    if (i >= 0) this.list.splice(i, 1);
    this.state = "paused";
    return this;
  }
  restore() {
    for (const [k, v] of Object.entries(this.anim.starts)) (this.anim.node as unknown as Record<string, number>)[k] = v;
    return this;
  }
  waitUntilStopped() {
    return Promise.resolve();
  }
}

export class FakeNode extends FakeEmitter {
  x = 0;
  y = 0;
  w = 0;
  h = 0;
  alpha = 1;
  color = 0xffffffff;
  scaleX = 1;
  scaleY = 1;
  rotation = 0;
  clipping = false;
  clipRadius = 0;
  mountX = 0;
  mountY = 0;
  pivotX = 0.5;
  pivotY = 0.5;
  shader: FakeShader | null = null;
  src: string | null = null;
  imageType: "regular" | "compressed" | "svg" | null = null;
  textureOptions: Record<string, unknown> = {};
  text = "";
  fontFamily = "sans-serif";
  fontSize = 30;
  lineHeight = 0;
  maxLines = 0;
  maxWidth = 0;
  contain: "none" | "width" | "both" = "none";
  destroyed = false;
  readonly children: FakeNode[] = [];
  private _parent: FakeNode | null = null;
  private animList: FakeAnim[];

  constructor(animList: FakeAnim[], props: Record<string, unknown> = {}) {
    super();
    this.animList = animList;
    for (const [k, v] of Object.entries(props)) {
      if (v !== undefined) (this as unknown as Record<string, unknown>)[k] = v;
    }
  }

  get scale(): number | null {
    return this.scaleX === this.scaleY ? this.scaleX : null;
  }
  set scale(v: number | null) {
    if (v === null) return;
    this.scaleX = v;
    this.scaleY = v;
  }
  get mount(): number {
    return this.mountX;
  }
  set mount(v: number) {
    this.mountX = v;
    this.mountY = v;
  }
  get pivot(): number {
    return this.pivotX;
  }
  set pivot(v: number) {
    this.pivotX = v;
    this.pivotY = v;
  }
  get parent(): FakeNode | null {
    return this._parent;
  }
  set parent(next: FakeNode | null) {
    if (this._parent === next) return;
    if (this._parent) {
      const i = this._parent.children.indexOf(this);
      if (i >= 0) this._parent.children.splice(i, 1);
    }
    this._parent = next;
    if (next) next.children.push(this);
  }

  animate(props: Record<string, number>, settings: { duration?: number; easing?: string | ((t: number) => number) } = {}): IAnimationController {
    const starts: Record<string, number> = {};
    for (const k of Object.keys(props)) {
      starts[k] = k === "scale" ? this.scaleX : ((this as unknown as Record<string, number>)[k] ?? 0);
    }
    const anim: FakeAnim = {
      node: this,
      props,
      starts,
      duration: settings.duration ?? 0,
      easing: typeof settings.easing === "function" ? settings.easing : (t) => t,
      elapsed: 0,
      controller: undefined as unknown as FakeAnimController,
    };
    const ctrl = new FakeAnimController(anim, this.animList);
    anim.controller = ctrl;
    return ctrl as unknown as IAnimationController;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.removeAllListeners();
    for (let i = this.children.length - 1; i >= 0; i--) this.children[i]!.destroy();
    this.parent = null;
  }
}

export interface Harness {
  adapter: LightningAdapter;
  /** The first node the UI rendered. */
  root: INode;
  /** The stage the adapter draws on. */
  stage: Stage & { advance(ms: number): void };
  /** The options the adapter reads (it reads `animate` each time it would animate). */
  options: LightningOptions;
  /** Lets `ms` pass on the frame clock, a frame each 16 ms. */
  advance(ms: number): void;
  /** Runs pending updates, microtasks and layout. */
  settle(): Promise<void>;
  dispose(): void;
}

export function headlessStage(): Stage & { advance(ms: number): void; tick(now: number, dt: number): void } {
  const emitter = new FakeEmitter();
  const animList: FakeAnim[] = [];
  const root = new FakeNode(animList, { w: 1920, h: 1080 });
  let now = 0;

  const tick = (time: number, dt: number) => {
    emitter.emit("frameTick", { time, delta: dt });
    for (let i = animList.length - 1; i >= 0; i--) {
      const a = animList[i]!;
      a.elapsed += dt;
      const t = a.duration > 0 ? Math.min(1, a.elapsed / a.duration) : 1;
      const k = a.easing(t);
      for (const [prop, to] of Object.entries(a.props)) {
        const from = a.starts[prop]!;
        const val = from + (to - from) * k;
        if (prop === "scale") a.node.scale = val;
        else (a.node as unknown as Record<string, number>)[prop] = val;
      }
      if (t >= 1) a.controller.stop(false);
    }
    flush();
  };

  return {
    root: root as unknown as INode,
    settings: { appWidth: 1920, appHeight: 1080 },
    createNode: (props) => new FakeNode(animList, props as Record<string, unknown>) as unknown as INode,
    createTextNode: (props) => new FakeNode(animList, props as Record<string, unknown>) as unknown as ITextNode,
    createShader: (type, props = {}) => ({ shaderKey: type, props }) as unknown as CoreShaderNode,
    on: (e, fn) => emitter.on(e, fn),
    off: (e, fn) => emitter.off(e, fn),
    tick,
    advance(ms) {
      for (const end = now + ms; now < end; ) {
        const step = Math.min(16, end - now);
        now += step;
        tick(now, step);
      }
    },
  };
}

/** Renders `ui` with the adapter on a headless stage, with every extension in {@link ALL} unless `options.extensions` names others. */
export async function mount(ui: () => Element, options: LightningOptions = {}): Promise<Harness> {
  const stage = headlessStage();
  const opts: LightningOptions = { animate: false, extensions: ALL, ...options };
  const adapter = lightning(stage, opts);
  const dispose = adapter.render(ui);
  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      flush();
      await Promise.resolve();
      flush();
      adapter.flushLayout();
    }
  };
  await settle();
  const root = kitChildren(adapter.app)[0];
  if (!root) throw new Error("mount: the UI rendered no node");
  return { adapter, root, stage, options: opts, advance: stage.advance, settle, dispose };
}
