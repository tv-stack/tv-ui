// tv-ui on @lightningjs/renderer. Lightning draws a retained WebGL or Canvas2D scene graph with
// shaders, native rotation, animations, MSDF/Canvas text and image textures, and has no flex layout,
// focus, keys or pointer of its own. This adapter adds a thin Solid 2 universal renderer layer
// (@solidjs/universal), one-line flex layout, and the kit's focus, list and pointer model over
// Lightning's nodes.
//
// This is the core, the same contract as @tv-ui/adapter-solidtv and @tv-ui/adapter-tvstack: Box,
// Text, Focusable, List, VirtualList, the pointer (hover, click, presses, the wheel as arrows),
// focus, text. The rest are opt-in extensions, one module each, with the same subpath names and
// behavior: overlay, focus-scope, image, clipboard, motion, hover, right-click, paste-files, scroll,
// reveal, drag-scroll, touch, focus-entry, focus-visible.
import { createComponent, createRenderEffect, createSignal, flush, mapArray, merge, omit, onCleanup, untrack, useContext, type Element } from "solid-js";
import type { IAnimationController, INode, ITextNode } from "@lightningjs/renderer";
import { Border as WebGlBorder, Rounded as WebGlRounded, RoundedWithBorder as WebGlRoundedWithBorder } from "@lightningjs/renderer/webgl/shaders";
import { Border as CanvasBorder, Rounded as CanvasRounded, RoundedWithBorder as CanvasRoundedWithBorder } from "@lightningjs/renderer/canvas/shaders";
import { easingToFunction, listStep, nextListIndex, type Direction, type Orientation } from "@tv-ui/core";
import {
  HostProvider,
  extendAdapter,
  openTextInput,
  toHostKey,
  type Border,
  type BoxProps,
  type HostAdapter,
  type HostKeyEvent,
  type HostLayout,
  type HostNode,
  type HostPointerType,
  type KeyLike,
  type StateName,
} from "@tv-ui/base";
import {
  Forward,
  call,
  contains,
  insert,
  insertChild,
  isDisabled,
  kitChildren,
  liveRect,
  markDirty,
  metas,
  placeNode,
  removeChild,
  renderInto,
  resolveSrc,
  runLayout,
  setInternal,
  setNodeSize,
  sizeOf,
  startOf,
  syncShader,
  toColor,
  type DomKey,
  type Kind,
  type LightningInternal,
  type LightningOptions,
  type ListGeometry,
  type Meta,
  type PointerLayer,
  type Reveal,
  type Stage,
  type StagePoint,
  type VirtualWindow,
  type WheelLike,
} from "./kit";

export { metaOf, kitChildren, internalOf } from "./kit";
export type { Stage, LightningOptions, LightningInternal, StagePoint, PointerLayer } from "./kit";

/** A point on the stage and what pressed there. */
export interface StagePointer {
  pointerType?: HostPointerType;
  shift?: boolean;
}

/** The adapter, plus what its `render` and its tests drive. */
export interface LightningAdapter extends HostAdapter {
  /** The node the app is rendered into, under the renderer's root. */
  readonly app: INode;
  /** The overlays mounted now, lowest layer first. */
  overlays(): INode[];
  /** A key through the focus engine alone (no extension hears it). Returns whether a component took it. */
  keyDown(event: HostKeyEvent): boolean;
  /**
   * A key as the document hands it over: the extensions hear a real one first (the scroll
   * extension, focus-visible), then the focus engine. Returns whether it was taken.
   */
  handleKey(event: KeyLike & DomKey): boolean;
  /** The pointer, at stage coordinates: what the canvas's pointer events call, through every layer. */
  pointer: {
    down(x: number, y: number, options?: StagePointer): void;
    /** A move: a drag while a press is held, else a hover (at once, without the hover throttle). */
    move(x: number, y: number): void;
    up(x: number, y: number, canceled?: boolean): void;
    /** A move without a press; `null` when the pointer leaves the stage. */
    hover(x: number | null, y?: number): void;
    /** The wheel turned over (x, y). */
    wheel(x: number, y: number, deltaX: number, deltaY: number, deltaMode?: number): void;
    /** A right click. Returns whether a component took it. */
    contextMenu(x: number, y: number): boolean;
  };
  /** Moves focus to `node`; with `instant`, each list around it is placed at once, without a scroll animation. */
  focus(node: HostNode, options?: { instant?: boolean }): void;
  /** The kit node a node is in: a list's item's is the list. Null at the top. */
  parentNode(node: HostNode): HostNode | null;
  /** The kit nodes inside a node: a list's are its items. */
  childNodes(node: HostNode): readonly HostNode[];
  /** Lays out what changed and calls the `onLayout`s whose box moved: before each frame, and in tests. */
  flushLayout(): void;
  /** Renders `code` into {@link app} under `<HostProvider adapter={this}>`; returns the function that removes it and the adapter's nodes. */
  render(code: () => Element): () => void;
}

const STYLE_KEYS = ["x", "y", "width", "height", "direction", "gap", "padding", "justify", "align", "grow", "color", "radius", "border", "alpha", "scale", "rotation", "clip", "hidden"] as const;
type StyleKey = (typeof STYLE_KEYS)[number];
// A later state wins: the focus look over the hover look, disabled over everything.
const STATES: StateName[] = ["$hover", "$focus", "$pressed", "$disabled"];
const DIRECTIONS: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
/** The wheel's events within this many ms come to one arrow, as under adapter-solidtv. */
const WHEEL_THROTTLE = 250;
/** A tap this soon after a touch is the touch's: a long press's `contextmenu` is kept from the page. */
const AFTER_TOUCH = 1000;

function parsePadding(value: unknown): [number, number, number, number] {
  if (!Array.isArray(value)) return [0, 0, 0, 0].fill((value as number | undefined) ?? 0) as [number, number, number, number];
  return value.length === 2 ? [value[0], value[1], value[0], value[1]] : (value as [number, number, number, number]);
}

const same = (a: unknown, b: unknown) =>
  a === b || (!!a && !!b && typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b));

const registeredShaders = new WeakSet<object>();

/** Registers `Rounded`, `Border` and `RoundedWithBorder` on `stage` once if not already registered. */
function ensureShaders(stage: Stage): void {
  const shManager = stage.stage?.shManager;
  if (!shManager || registeredShaders.has(shManager)) return;
  registeredShaders.add(shManager);
  const mode = stage.stage?.renderer?.mode;
  const set =
    mode === "canvas"
      ? [
          ["Rounded", CanvasRounded],
          ["Border", CanvasBorder],
          ["RoundedWithBorder", CanvasRoundedWithBorder],
        ]
      : [
          ["Rounded", WebGlRounded],
          ["Border", WebGlBorder],
          ["RoundedWithBorder", WebGlRoundedWithBorder],
        ];
  const existing = shManager.shTypes ?? {};
  for (const [name, shader] of set) {
    if (!(name as string in existing)) shManager.registerShaderType(name as string, shader);
  }
}

let context2d: CanvasRenderingContext2D | null | undefined;
function measureCanvasText(text: string, fontFamily: string, fontSize: number): number {
  if (text === "") return 0;
  if (context2d === undefined) {
    context2d =
      typeof document !== "undefined" && typeof document.createElement === "function" ? (document.createElement("canvas").getContext?.("2d") ?? null) : null;
  }
  if (context2d) {
    context2d.font = `${fontSize}px ${fontFamily}`;
    return context2d.measureText(text).width;
  }
  return [...text].length * fontSize * 0.5;
}

/**
 * tv-ui on `renderer` (`RendererMain` of `@lightningjs/renderer`): hand it to `<HostProvider>`, or
 * call its `render`. `options.extensions` adds the opt-in extensions. See {@link render} for the
 * usual setup.
 */
export function lightning(stage: Stage, options: LightningOptions = {}): LightningAdapter {
  ensureShaders(stage);
  const fontFamily = options.fontFamily ?? "sans-serif";
  const fontSize = options.fontSize ?? 30;
  const stageWidth = () => stage.settings.appWidth || 1920;
  const stageHeight = () => stage.settings.appHeight || 1080;

  const createBox = (color = 0): INode =>
    stage.createNode({
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      color,
      alpha: 1,
      scale: 1,
      rotation: 0,
      clipping: false,
      mount: 0,
      pivot: 0.5,
    });

  const app = createBox(0);
  const overlayRoot = createBox(0);
  insertChild(stage.root, app);
  insertChild(stage.root, overlayRoot);

  const reducedQuery = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const [reduced, setReduced] = createSignal(!!reducedQuery?.matches, { ownedWrite: true });
  reducedQuery?.addEventListener?.("change", (e) => setReduced(e.matches));
  const [focusLook, setFocusLook] = createSignal(true, { ownedWrite: true });

  const frames = (callback: (time: number) => void) => {
    let on = true;
    const listener = (_target: unknown, payload?: { time?: number }) => {
      if (on) callback(payload?.time ?? performance.now());
    };
    stage.on("frameTick", listener);
    stage.stage?.requestRender?.();
    return () => {
      on = false;
      stage.off("frameTick", listener);
    };
  };

  // --- animations ---

  // An instant focus (focus given back on Back) runs no animation: its lists and its focus look land at once.
  let instant = false;
  const moving = () => !instant && options.animate !== false && !untrack(reduced) && "canvas" in stage;
  const anims = new Map<INode, Map<string, IAnimationController>>();

  const stopAnim = (node: INode, prop: string) => {
    const running = anims.get(node);
    const ctrl = running?.get(prop);
    if (!ctrl) return;
    running!.delete(prop);
    if (running!.size === 0) anims.delete(node);
    // Pass false so Lightning leaves the current value instead of resetting to the start value.
    (ctrl as unknown as { stop(reset?: boolean): void }).stop(false);
  };

  const stopAllAnims = (node: INode) => {
    const running = anims.get(node);
    if (!running) return;
    for (const ctrl of running.values()) (ctrl as unknown as { stop(reset?: boolean): void }).stop(false);
    anims.delete(node);
  };

  const animateProp = (
    node: INode,
    prop: "x" | "y" | "w" | "h" | "scale" | "alpha" | "color" | "rotation",
    value: number,
    duration: number,
    easing?: (t: number) => number,
  ) => {
    stopAnim(node, prop);
    const current = prop === "scale" ? (node.scaleX ?? 1) : (node[prop] as number);
    if (duration <= 0 || !moving() || current === value) {
      if (prop === "scale") node.scale = value;
      else (node as unknown as Record<string, number>)[prop] = value;
      return;
    }
    const ctrl = node.animate({ [prop]: value }, { duration, easing: easing ?? ((t: number) => 1 - (1 - t) ** 3) });
    let running = anims.get(node);
    if (!running) {
      running = new Map();
      anims.set(node, running);
    }
    running.set(prop, ctrl);
    ctrl.on("stopped", () => {
      const map = anims.get(node);
      if (map?.get(prop) === ctrl) {
        map.delete(prop);
        if (map.size === 0) anims.delete(node);
      }
    });
    ctrl.start();
  };

  // --- focus ---

  let focused: INode | null = null;
  const [active, setActive] = createSignal<INode | null>(null, { ownedWrite: true });
  const hooks: LightningInternal["hooks"] = {};

  /** The nearest node above `node` the kit made (a list's content is not). */
  const kitParent = (node: INode): INode | null => {
    for (let p = node.parent; p; p = p.parent) {
      const pm = metas.get(p);
      if (pm && !pm.isListContent) return p;
    }
    return null;
  };
  const canTakeFocus = (node: INode): boolean => {
    const m = metas.get(node);
    if (m?.kind === "focusable") return !isDisabled(m);
    return kitChildren(node).some(canTakeFocus);
  };
  /** Where focus given to `node` lands: itself, a list's selected child, a box's first focusable. */
  const entry = (node: INode, top = true): INode | null => {
    const m = metas.get(node);
    if (m?.kind === "focusable") return node;
    const kids = kitChildren(node);
    if (m?.content) {
      const selected = kids[m.selected];
      const inside = selected && entry(selected, false);
      if (inside) return inside;
    }
    for (const kid of kids) {
      const inside = entry(kid, false);
      if (inside) return inside;
    }
    // A focus scope with nothing focusable inside takes focus itself, to hear Back.
    return top && m?.kind === "scope" ? node : null;
  };

  const scopesOf = (node: INode | null) => {
    const out: INode[] = [];
    for (let n = node; n; n = n.parent) if (metas.get(n)?.kind === "scope") out.push(n);
    return out;
  };

  /** The list's index, as the app counts it: a virtual list's item, else the child. */
  const reported = (m: Meta, index: number) => (m.virtual ? m.virtual.start() + index : index);

  function setFocus(node: INode | null, reveal: Reveal = "keys", isInstant = false): void {
    const previous = focused;
    if (previous === node) return;
    focused = node;
    setActive(() => node);
    if (previous) metas.get(previous)?.setFocused(false);
    if (node) metas.get(node)?.setFocused(true);
    // Each list around the focus selects the child that holds it, so the next arrow goes on from there.
    if (node) {
      let child = node;
      for (let p = kitParent(node); p; child = p, p = kitParent(p)) {
        const m = metas.get(p)!;
        if (!m.content) continue;
        const index = (m.content.children as unknown as INode[]).indexOf(child);
        if (index < 0) continue;
        const changed = index !== m.selected;
        if (changed) {
          m.selected = index;
          call(() => m.props.onSelectedChange?.(reported(m, index)));
        }
        if (reveal === "none") continue;
        const offset = reveal === "keys" && changed ? offsetFor(p, m, child) : restingOffset(p, child);
        if (offset !== null && offset !== m.offset) setOffset(p, offset, !isInstant);
      }
    }
    hooks.focused?.(node, reveal === "none");
    if (previous) call(() => metas.get(previous)?.props.onFocusChange?.(false));
    if (node) {
      const m = metas.get(node)!;
      call(() => m.props.onFocusChange?.(true));
      if (m.props.label && options.announcer) speak(m.props.label, true);
    }
    const before = scopesOf(previous);
    const after = scopesOf(node);
    for (const s of before) if (!after.includes(s)) call(() => metas.get(s)!.props.onFocusWithin?.(false));
    for (const s of after) if (!before.includes(s)) call(() => metas.get(s)!.props.onFocusWithin?.(true));
  }

  function focusNode(node: INode, reveal: Reveal = "keys", isInstant = false): boolean {
    const target = entry(node);
    if (!target) return false;
    setFocus(target, reveal, isInstant);
    return true;
  }

  /** Moves focus one step along `direction` in `list`. False when the list does not move. */
  function move(list: INode, direction: Direction): boolean {
    const m = metas.get(list)!;
    const step = listStep(m.vertical ? "vertical" : "horizontal", direction);
    if (step === 0) return false;
    const kids = m.content!.children as unknown as INode[];
    const virtual = m.virtual;
    const base = virtual ? virtual.start() : 0;
    const at = focused ? kids.findIndex((k) => contains(k, focused!)) : -1;
    const from = (at >= 0 ? at : m.selected) + base;
    const count = virtual ? virtual.count() : kids.length;
    const next = nextListIndex({ count, from, step, wrap: !!m.props.wrap, enabled: (i) => (kids[i - base] ? canTakeFocus(kids[i - base]!) : true) });
    if (next === null) return false;
    const child = virtual ? virtual.show(next) : kids[next];
    return !!child && focusNode(child);
  }

  // --- lists ---

  /** Where `node` starts on the stage along `o`, once the lists around it get where they are going. */
  function placeOf(node: INode, o: Orientation): number {
    const v = o === "vertical";
    let at = 0;
    for (let n: INode | null = node; n && n !== stage.root; n = n.parent) {
      const pm = n.parent && metas.get(n.parent);
      at += pm?.content === n && pm.vertical === v ? -pm.offset : startOf(n, v);
    }
    return at;
  }

  function geometry(list: INode): ListGeometry {
    runLayout(stage.root);
    const m = metas.get(list)!;
    const content = m.content!;
    const cm = metas.get(content)!;
    const v = m.vertical;
    const o: Orientation = v ? "vertical" : "horizontal";
    const kids = content.children as unknown as INode[];
    const first = kids[0];
    const last = kids[kids.length - 1];
    const start = first ? startOf(first, v) : 0;
    const length = last ? startOf(last, v) + sizeOf(last, v) + cm.padding[v ? 2 : 1] : 0;
    const origin = placeOf(list, o);
    let clipper = list.parent;
    while (clipper && !metas.get(clipper)?.clip) clipper = clipper.parent;
    const clip = clipper && clipper !== stage.root ? clipper : null;
    const end = clip ? placeOf(clip, o) + sizeOf(clip, v) : v ? stageHeight() : stageWidth();
    const trail = clip ? 0 : Math.max(0, origin);
    const own = sizeOf(list, v);
    const fits = origin + length <= end + 0.5;
    const cutAt = end - origin - trail;
    const view = fits ? own : Math.min(own, cutAt);
    return { start, length, view, max: Math.max(0, length - view), origin, end, trail, cut: !fits && cutAt <= own };
  }

  /** Where `list` scrolls when its arrows move to `child`, as its `scroll` says; null when it does not scroll. */
  function offsetFor(list: INode, m: Meta, child: INode): number | null {
    const mode = m.props.scroll ?? "auto";
    if (mode === "none") return null;
    const g = geometry(list);
    if (g.view <= 0) return null;
    if (g.length <= g.view + 0.5) return 0;
    const v = m.vertical;
    const at = startOf(child, v);
    const size = sizeOf(child, v);
    let offset = m.offset;
    if (mode === "edge") {
      if (at < offset) offset = child === (m.content!.children as unknown as INode[])[0] ? 0 : at;
      else if (at + size > offset + g.view) offset = at + size - g.view;
      return Math.min(Math.max(0, offset), g.max);
    }
    offset = at - g.start;
    return mode === "auto" ? Math.min(Math.max(0, offset), g.max) : offset;
  }

  /** Where `list` rests for `child` to show where its keys would put it, or null when it shows in full. */
  function restingOffset(list: INode, child: INode): number | null {
    const m = metas.get(list)!;
    if ((m.props.scroll ?? "auto") === "none") return null;
    const g = geometry(list);
    const at = startOf(child, m.vertical);
    if (at >= m.offset - 0.5 && at + sizeOf(child, m.vertical) <= m.offset + g.view + 0.5) return null;
    const next = offsetFor(list, m, child);
    return next === null || Math.abs(next - m.offset) < 0.5 ? null : next;
  }

  function setOffset(list: INode, offset: number, animated = false): void {
    const m = metas.get(list)!;
    m.offset = offset;
    animateProp(m.content!, m.vertical ? "y" : "x", -offset, animated ? (options.scrollDuration ?? 250) : 0);
    hooks.scrolled?.();
  }

  const position = (list: INode) => {
    const m = metas.get(list)!;
    return -startOf(m.content!, m.vertical) || 0;
  };

  function keyDown(event: HostKeyEvent): boolean {
    const current = focused;
    if (!current) return false;
    const m = metas.get(current)!;
    let handled = !isDisabled(m) && call(() => m.props.onKeyDown?.(event)) === true;
    if (!handled && event.key === "Enter" && m.kind === "focusable") {
      press(current);
      handled = true;
    } else if (!handled) {
      const direction = DIRECTIONS[event.key];
      for (let n = kitParent(current); n && !handled; n = kitParent(n)) {
        const p = metas.get(n)!;
        if (direction && p.content && move(n, direction)) handled = true;
        else if (p.kind === "scope") handled = call(() => p.props.onKeyDown?.(event)) === true || (!!direction && !!p.props.trap);
        if (p.kind === "overlay") break;
      }
    }
    return handled;
  }

  const press = (node: INode) => {
    const m = metas.get(node);
    if (m?.kind === "focusable" && !isDisabled(m)) call(() => m.props.onPress?.());
  };

  const keyLayers: ((e: DomKey) => boolean | void)[] = [];
  function handleKey(e: KeyLike & DomKey): boolean {
    let taken = false;
    // Every layer hears a real key, even one an earlier layer took (focus-visible shows the ring again).
    if (e.isTrusted !== false) for (const layer of [...keyLayers]) if (layer(e) === true) taken = true;
    return taken || keyDown(toHostKey(e));
  }

  // --- pointer ---

  const inside = (node: INode, x: number, y: number) => {
    const r = liveRect(node);
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  };
  /** The deepest enabled focusable at (x, y) under `node`; a clipping box cuts its subtree off. */
  const hit = (node: INode, x: number, y: number): INode | null => {
    const m = metas.get(node);
    if (m?.hidden || node.alpha === 0 || (m?.clip && !inside(node, x, y))) return null;
    const children = node.children as unknown as INode[];
    for (let i = children.length - 1; i >= 0; i--) {
      const found = hit(children[i]!, x, y);
      if (found) return found;
    }
    return m?.kind === "focusable" && !isDisabled(m) && inside(node, x, y) ? node : null;
  };
  /** What a press at (x, y) lands on, and the overlay whose box it is in (which keeps it from the app). */
  const target = (x: number, y: number): { node: INode | null; overlay: INode | null } => {
    runLayout(stage.root);
    const overlays = overlayRoot.children as unknown as INode[];
    for (let i = overlays.length - 1; i >= 0; i--) {
      const o = overlays[i]!;
      if (metas.get(o)?.props.inert) continue;
      const node = hit(o, x, y);
      if (node) return { node, overlay: o };
      if (inside(o, x, y)) return { node: null, overlay: o };
    }
    return { node: hit(app, x, y), overlay: null };
  };
  const pressableAt = (x: number, y: number) => target(x, y).node;
  const local = (node: INode, x: number, y: number) => {
    const r = liveRect(node);
    const w = sizeOf(node, false);
    const s = r.w && w ? r.w / w : 1;
    return { x: (x - r.x) / s, y: (y - r.y) / s };
  };

  let shownCursor = "";
  let hoverCursor = "";
  let heldCursor: string | undefined;
  const showCursor = (c: string) => {
    const style = stage.canvas?.style as { cursor: string } | undefined;
    if (!style || c === shownCursor) return;
    shownCursor = c;
    style.cursor = c;
  };
  const cursor: LightningInternal["cursor"] = {
    set(c) {
      hoverCursor = c;
      showCursor(heldCursor ?? c);
    },
    hold(c) {
      heldCursor = c;
      showCursor(c ?? hoverCursor);
    },
    clear() {
      heldCursor = undefined;
      hoverCursor = "";
      showCursor("");
    },
  };

  const layers: PointerLayer[] = [];
  const addLayer = (layer: PointerLayer) => {
    layers.push(layer);
    layers.sort((a, b) => a.order - b.order);
    return () => {
      const i = layers.indexOf(layer);
      if (i >= 0) layers.splice(i, 1);
    };
  };
  const addKeyLayer = (fn: (e: DomKey) => boolean | void) => {
    keyLayers.push(fn);
    return () => {
      const i = keyLayers.indexOf(fn);
      if (i >= 0) keyLayers.splice(i, 1);
    };
  };
  function dispatch<K extends "down" | "move" | "up" | "wheel" | "menu">(kind: K, p: StagePoint, extra?: unknown): boolean {
    for (const layer of [...layers]) {
      const fn = layer[kind] as ((p: StagePoint, extra?: unknown) => boolean | void) | undefined;
      if (fn && fn.call(layer, p, extra) === true) return true;
    }
    return false;
  }

  let lastClick = { node: null as INode | null, time: 0, clicks: 0 };
  let taken: { node: INode; base: { clicks: number; shift: boolean; pointerType: HostPointerType } } | null = null;
  let clicking = false;
  let lastTouch = -Infinity;
  let hovered: INode | null = null;
  let hoverPoint: StagePoint | null = null;
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  let throttle = 100;
  const setHover = (node: INode | null) => {
    if (node === hovered) return;
    if (hovered) metas.get(hovered)?.setHovered(false);
    hovered = node;
    if (node) metas.get(node)?.setHovered(true);
  };
  const hoverNow = () => {
    const p = hoverPoint;
    if (!p) return;
    const node = pressableAt(p.x, p.y);
    setHover(node);
    cursor.set(node ? "pointer" : (cursor.area?.(p.x, p.y) ?? ""));
  };
  const hoverTick = () => {
    hoverTimer = undefined;
    if (!hoverPoint) return;
    hoverNow();
  };
  const leave = () => {
    clearTimeout(hoverTimer);
    hoverTimer = undefined;
    hoverPoint = null;
    setHover(null);
    cursor.clear();
  };

  addLayer({
    order: 5,
    down(p) {
      const { overlay } = target(p.x, p.y);
      for (const o of [...(overlayRoot.children as unknown as INode[])]) {
        if (o === overlay || metas.get(o)?.props.inert) continue;
        call(() => metas.get(o)?.props.onPressOutside?.());
      }
    },
  });
  addLayer({
    order: 20,
    down(p) {
      if (p.type === "touch") lastTouch = Date.now();
      const node = pressableAt(p.x, p.y);
      if (!node) return;
      const m = metas.get(node)!;
      const now = Date.now();
      const clicks = lastClick.node === node && now - lastClick.time < 500 ? Math.min(3, lastClick.clicks + 1) : 1;
      lastClick = { node, time: now, clicks };
      if (!m.props.onPointerDown) return;
      if (focused !== node) focusNode(node, "none");
      const base = { clicks, shift: p.shift, pointerType: p.type };
      if (call(() => m.props.onPointerDown?.({ ...local(node, p.x, p.y), ...base })) !== true) return;
      taken = { node, base };
      return true;
    },
    move(p) {
      if (!taken) return;
      const { node, base } = taken;
      call(() => metas.get(node)?.props.onPointerMove?.({ ...local(node, p.x, p.y), ...base }));
      return true;
    },
    up(p, canceled) {
      const t = taken;
      if (!t) return;
      taken = null;
      clicking = false;
      call(() => metas.get(t.node)?.props.onPointerUp?.({ ...local(t.node, p.x, p.y), ...t.base, ...(canceled ? { canceled: true } : {}) }));
      return true;
    },
  });
  addLayer({
    order: 40,
    down() {
      clicking = true;
    },
    move(p) {
      if (clicking || p.buttons || p.type !== "mouse") return;
      hoverPoint = p;
      hoverTimer ??= setTimeout(hoverTick, throttle);
    },
    up(p, canceled) {
      if (!clicking) return;
      clicking = false;
      if (canceled) return;
      const node = pressableAt(p.x, p.y);
      if (!node) return;
      if (focused !== node) focusNode(node, "none");
      press(node);
    },
    leave,
    menu() {
      return Date.now() - lastTouch < AFTER_TOUCH;
    },
  });
  let wheelEvent: WheelLike | undefined;
  let wheelTimer: ReturnType<typeof setTimeout> | undefined;
  addLayer({
    order: 90,
    wheel(_p, e) {
      wheelEvent = e as WheelLike;
      wheelTimer ??= setTimeout(() => {
        wheelTimer = undefined;
        const w = wheelEvent!;
        const sideways = Math.abs(w.deltaX) > Math.abs(w.deltaY);
        const delta = sideways ? w.deltaX : w.deltaY;
        if (delta === 0) return;
        keyDown({ key: sideways ? (delta < 0 ? "ArrowLeft" : "ArrowRight") : delta < 0 ? "ArrowUp" : "ArrowDown", shift: false, ctrl: false, alt: false, meta: false, repeat: false });
      }, WHEEL_THROTTLE);
    },
  });
  addKeyLayer(() => {
    if (hovered || hoverPoint) leave();
  });

  const point = (x: number, y: number, type: HostPointerType = "mouse", buttons = 0, shift = false): StagePoint => ({ x, y, clientX: x, clientY: y, type, buttons, shift });
  const pointer: LightningAdapter["pointer"] = {
    down: (x, y, opts = {}) => void dispatch("down", point(x, y, opts.pointerType, 1, !!opts.shift)),
    move(x, y) {
      const held = clicking || !!taken;
      dispatch("move", point(x, y, "mouse", held ? 1 : 0));
      if (!held) hoverNow();
    },
    up: (x, y, canceled = false) => void dispatch("up", point(x, y), canceled),
    hover(x, y = 0) {
      if (x === null) {
        for (const layer of [...layers]) layer.leave?.();
        return;
      }
      dispatch("move", point(x, y));
      hoverNow();
    },
    wheel: (x, y, deltaX, deltaY, deltaMode = 0) => void dispatch("wheel", point(x, y), { deltaX, deltaY, deltaMode }),
    contextMenu: (x, y) => dispatch("menu", point(x, y)),
  };

  function usePointer(opts: Parameters<HostAdapter["usePointer"]>[0]): void {
    throttle = opts.throttle ?? 100;
    hooks.pointer?.(opts);
    const canvas = stage.canvas;
    if (!canvas || !canvas.addEventListener) return;
    const enabled = () => (typeof opts.enabled === "function" ? opts.enabled() : opts.enabled !== false);
    const style = canvas.style as Record<string, string> | undefined;
    if (style && style.touchAction !== "none") Object.assign(style, { touchAction: "manipulation", userSelect: "none", webkitUserSelect: "none", webkitTouchCallout: "none" });
    const at = (e: MouseEvent, buttons = e.buttons ?? 0): StagePoint => {
      const r = canvas.getBoundingClientRect?.() ?? { left: 0, top: 0, width: stageWidth(), height: stageHeight() };
      const pe = e as PointerEvent;
      const type: HostPointerType = pe.pointerType === "touch" || pe.pointerType === "pen" ? pe.pointerType : "mouse";
      return {
        x: ((e.clientX - r.left) * stageWidth()) / (r.width || stageWidth()),
        y: ((e.clientY - r.top) * stageHeight()) / (r.height || stageHeight()),
        clientX: e.clientX,
        clientY: e.clientY,
        type,
        buttons,
        shift: !!e.shiftKey,
      };
    };
    const onDown = (e: PointerEvent) => {
      if (!enabled() || (e.button !== undefined && e.button !== 0)) return;
      canvas.setPointerCapture?.(e.pointerId);
      if (dispatch("down", at(e, 1)) && e.cancelable) e.preventDefault();
    };
    const onMove = (e: PointerEvent) => {
      if (enabled()) dispatch("move", at(e));
    };
    const onUp = (e: PointerEvent) => {
      if (enabled()) dispatch("up", at(e, 0), e.type === "pointercancel");
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") for (const layer of [...layers]) layer.leave?.();
    };
    const onWheel = (e: WheelEvent) => {
      if (enabled()) dispatch("wheel", at(e), e);
    };
    const onMenu = (e: MouseEvent) => {
      if (enabled() && dispatch("menu", at(e, 2))) e.preventDefault();
    };
    const events: [string, EventListener, AddEventListenerOptions?][] = [
      ["pointerdown", onDown as EventListener],
      ["pointermove", onMove as EventListener, { passive: true }],
      ["pointerup", onUp as EventListener],
      ["pointercancel", onUp as EventListener],
      ["pointerleave", onLeave as EventListener],
      ["wheel", onWheel as EventListener, { passive: true }],
      ["contextmenu", onMenu as EventListener],
    ];
    for (const [name, fn, o] of events) canvas.addEventListener(name, fn, o);
    onCleanup(() => {
      for (const [name, fn] of events) canvas.removeEventListener?.(name, fn);
      leave();
    });
  }

  // --- layout callbacks ---

  const layoutListeners = new Set<{ node: INode; props: BoxProps; last: string }>();
  function flushLayout(): void {
    runLayout(stage.root);
    for (const l of [...layoutListeners]) {
      const m = metas.get(l.node);
      const layout: HostLayout = { x: l.node.x, y: l.node.y, width: m ? m.w : l.node.w, height: m ? m.h : l.node.h };
      const key = `${layout.x},${layout.y},${layout.width},${layout.height}`;
      if (key === l.last) continue;
      l.last = key;
      call(() => l.props.onLayout?.(layout));
    }
  }
  const onFrameTick = () => flushLayout();
  stage.on("frameTick", onFrameTick);

  // --- nodes ---

  function made(kind: Kind, props: Record<string, any>, node: INode): Meta {
    const [focusedOn, setFocused] = createSignal(false, { ownedWrite: true });
    const [hoveredOn, setHovered] = createSignal(false, { ownedWrite: true });
    const m: Meta = {
      kind,
      props,
      focused: focusedOn,
      setFocused,
      hovered: hoveredOn,
      setHovered,
      selected: 0,
      offset: 0,
      vertical: false,
      layout: 0,
      gap: 0,
      padding: [0, 0, 0, 0],
      justify: "start",
      align: "start",
      grow: 0,
      kitX: 0,
      kitY: 0,
      lx: 0,
      ly: 0,
      w: 0,
      h: 0,
      baseW: 0,
      baseH: 0,
      userW: false,
      userH: false,
      dirty: 0,
      hidden: false,
      alpha: 1,
      clip: false,
      radius: 0,
      border: null,
    };
    metas.set(node, m);
    untrack(() => {
      if (typeof props.ref === "function") props.ref(node);
      if (props.autofocus) queueMicrotask(() => focusNode(node, "show"));
      if (props.onLayout) {
        const listener = { node, props: props as BoxProps, last: "" };
        layoutListeners.add(listener);
        onCleanup(() => layoutListeners.delete(listener));
        queueMicrotask(flushLayout);
      }
    });
    onCleanup(() =>
      queueMicrotask(() => {
        if (focused && contains(node, focused)) setFocus(null);
        if (hovered && contains(node, hovered)) hovered = null;
        stopAllAnims(node);
        if (m.content) {
          stopAllAnims(m.content);
          m.content.destroy?.();
        }
        node.destroy?.();
      }),
    );
    return m;
  }

  /** Keeps `node` in step with a box's props and states; a list's layout goes to its content. */
  function styleBox(node: INode, m: Meta, props: BoxProps & Record<string, any>): void {
    const shown: Partial<Record<StyleKey, unknown>> = {};
    const forwarded = m.kind === "focusable" ? null : useContext(Forward);
    createRenderEffect(
      () => {
        const style = (props.style ?? {}) as Record<string, any>;
        const on: Record<StateName, boolean> = {
          $hover: m.hovered() || !!forwarded?.hovered(),
          $focus: (m.focused() || !!forwarded?.focused()) && focusLook(),
          $pressed: !!props.states?.$pressed,
          $disabled: m.kind === "focusable" && isDisabled(m),
        };
        const out: Partial<Record<StyleKey, unknown>> = {};
        for (const key of STYLE_KEYS) {
          let value = props[key] !== undefined ? props[key] : style[key];
          for (const s of STATES) if (on[s] && style[s]?.[key] !== undefined) value = style[s][key];
          out[key] = value;
        }
        return { out, transition: props.transition };
      },
      ({ out, transition }) => {
        m.userW = out.width !== undefined;
        m.userH = out.height !== undefined;
        for (const key of STYLE_KEYS) {
          const value = out[key];
          if (same(value, shown[key])) continue;
          const first = !(key in shown);
          shown[key] = value;
          applyKey(node, m, key, value, first ? undefined : (transition as BoxProps["transition"]));
        }
      },
    );
  }

  function applyKey(node: INode, m: Meta, key: StyleKey, value: unknown, transition: BoxProps["transition"]): void {
    const content = m.content;
    const targetNode = content ?? node;
    const targetMeta = content ? metas.get(content)! : m;
    const motion = transition?.[key as "x"];
    const duration = motion?.duration ?? 0;
    const easing = motion?.easing === undefined ? undefined : easingToFunction(motion.easing);

    switch (key) {
      case "width":
      case "height": {
        if (value === undefined) return;
        const size = value as number;
        if (key === "width") m.baseW = size;
        else m.baseH = size;
        if (duration > 0 && moving()) {
          if (key === "width") m.w = size;
          else m.h = size;
          animateProp(node, key === "width" ? "w" : "h", size, duration, easing);
          if (m.layout) markDirty(node);
          if (node.parent && metas.get(node.parent)?.layout) markDirty(node.parent);
        } else {
          stopAnim(node, key === "width" ? "w" : "h");
          setNodeSize(node, m, key === "width" ? size : m.w, key === "height" ? size : m.h);
          if (m.layout) markDirty(node);
        }
        if (content) {
          const cm = metas.get(content)!;
          if (key === "width") {
            cm.userW = true;
            cm.baseW = size;
            setNodeSize(content, cm, size, cm.h);
          } else {
            cm.userH = true;
            cm.baseH = size;
            setNodeSize(content, cm, cm.w, size);
          }
          markDirty(content);
        }
        return;
      }
      case "direction":
        if (!content) {
          m.layout = value === "row" ? 1 : value === "column" ? 2 : 0;
          markDirty(node);
        }
        return;
      case "gap":
        targetMeta.gap = (value as number | undefined) ?? 0;
        markDirty(targetNode);
        return;
      case "padding":
        if (m.pad) m.pad(parsePadding(value));
        else {
          targetMeta.padding = parsePadding(value);
          markDirty(targetNode);
        }
        return;
      case "justify":
        targetMeta.justify = (value as Meta["justify"] | undefined) ?? "start";
        markDirty(targetNode);
        return;
      case "align":
        targetMeta.align = (value as Meta["align"] | undefined) ?? "start";
        markDirty(targetNode);
        return;
      case "grow":
        m.grow = (value as number | undefined) ?? 0;
        if (node.parent) markDirty(node.parent);
        return;
      case "color": {
        const fallback = m.kind === "image" || m.hasSrc ? 0xffffffff : 0;
        animateProp(node, "color", toColor(value, fallback), duration, easing);
        return;
      }
      case "radius":
        m.radius = (value as number | undefined) ?? 0;
        syncShader(stage, node, m);
        return;
      case "border":
        m.border = (value as Border | undefined) ?? null;
        syncShader(stage, node, m);
        return;
      case "clip":
        m.clip = !!value;
        node.clipping = m.clip;
        node.clipRadius = m.clip && m.radius > 0 ? m.radius : 0;
        return;
      case "hidden":
        m.hidden = !!value;
        if (m.hidden) {
          stopAnim(node, "alpha");
          node.alpha = 0;
        } else {
          node.alpha = m.alpha;
        }
        if (node.parent) markDirty(node.parent);
        return;
      case "alpha":
        m.alpha = (value as number | undefined) ?? 1;
        if (!m.hidden) animateProp(node, "alpha", m.alpha, duration, easing);
        return;
      case "scale":
        animateProp(node, "scale", (value as number | undefined) ?? 1, duration, easing);
        return;
      case "rotation":
        animateProp(node, "rotation", (value as number | undefined) ?? 0, duration, easing);
        return;
      case "x":
      case "y": {
        const at = (value as number | undefined) ?? 0;
        if (key === "x") m.kitX = at;
        else m.kitY = at;
        const pl = node.parent ? (metas.get(node.parent)?.layout ?? 0) : 0;
        if (pl) {
          placeNode(node, m, m.lx, m.ly);
          return;
        }
        if (value === undefined) return;
        animateProp(node, key, at, duration, easing);
        return;
      }
    }
  }

  function boxOf(kind: Kind) {
    return (props: Record<string, any>): Element =>
      untrack(() => {
        const hasSrc = "src" in props;
        const node = createBox(hasSrc ? 0xffffffff : 0);
        const m = made(kind, props, node);
        m.hasSrc = hasSrc;
        styleBox(node, m, props);
        if (hasSrc) boxImage(node, props);
        const forward = kind === "focusable" ? (props.forwardStates ? { focused: () => m.focused() && focusLook(), hovered: m.hovered } : null) : useContext(Forward);
        insert(node, () =>
          createComponent(Forward, {
            value: forward,
            get children() {
              return props.children;
            },
          }),
        );
        return node as unknown as Element;
      });
  }

  /**
   * @solidtv/solid's image props on a plain box, which the blocks use (a card's artwork, backdrops):
   * `src`, `textureOptions` (`resizeMode: cover`), and `onEvent` (`loaded`, `failed`, `freed`).
   */
  function boxImage(node: INode, props: Record<string, any>): void {
    const onLoaded = (_n: unknown, payload: unknown) => call(() => props.onEvent?.loaded?.(node, payload));
    const onFailed = (_n: unknown, payload: unknown) => call(() => props.onEvent?.failed?.(node, payload));
    const onFreed = (_n: unknown, payload: unknown) => call(() => props.onEvent?.freed?.(node, payload));
    node.on("loaded", onLoaded);
    node.on("failed", onFailed);
    node.on("freed", onFreed);
    onCleanup(() => {
      node.off("loaded", onLoaded);
      node.off("failed", onFailed);
      node.off("freed", onFreed);
    });
    createRenderEffect(
      () => [props.src as string | undefined, props.textureOptions as Record<string, unknown> | undefined] as const,
      ([src, textureOptions]) => {
        if (textureOptions) node.textureOptions = textureOptions;
        node.src = resolveSrc(src);
      },
    );
  }

  function Text(props: Record<string, any>): Element {
    return untrack(() => {
      const node: ITextNode = stage.createTextNode({
        x: 0,
        y: 0,
        text: "",
        fontFamily,
        fontSize,
        color: 0xffffffff,
        alpha: 1,
        contain: "none",
      });
      const m = made("text", props, node as unknown as INode);
      let explicitWidth: number | undefined;
      const syncMetrics = (w: number, h: number) => {
        const finalW = explicitWidth !== undefined ? explicitWidth : w;
        if (finalW !== m.w || h !== m.h) {
          m.w = finalW;
          m.h = h;
          if (node.parent) markDirty(node.parent);
        }
      };
      const onMeasured = (_n: unknown, payload?: { dimensions?: { w: number; h: number } }) => {
        const d = payload?.dimensions;
        if (d) syncMetrics(d.w, d.h);
      };
      node.on("textCalculated", onMeasured);
      node.on("loaded", onMeasured);
      onCleanup(() => {
        node.off("textCalculated", onMeasured);
        node.off("loaded", onMeasured);
      });
      createRenderEffect(
        () => {
          const c = props.children;
          return {
            text: Array.isArray(c) ? c.join("") : c == null || c === false ? "" : String(c),
            x: props.x ?? 0,
            y: props.y ?? 0,
            width: props.width as number | undefined,
            maxLines: (props.maxLines as number | undefined) ?? 0,
            fontFamily: (props.fontFamily as string | undefined) ?? fontFamily,
            fontSize: (props.fontSize as number | undefined) ?? fontSize,
            lineHeight: props.lineHeight as number | undefined,
            color: toColor(props.color, 0xffffffff),
            alpha: (props.alpha as number | undefined) ?? 1,
          };
        },
        (t) => {
          explicitWidth = t.width;
          node.text = t.text;
          node.fontFamily = t.fontFamily;
          node.fontSize = t.fontSize;
          if (t.lineHeight !== undefined) node.lineHeight = t.lineHeight;
          node.maxLines = t.maxLines;
          if (t.width !== undefined) {
            node.contain = "width";
            node.maxWidth = t.width;
          } else {
            node.contain = "none";
            node.maxWidth = 0;
          }
          node.color = t.color;
          node.alpha = t.alpha;
          m.kitX = t.x;
          m.kitY = t.y;
          placeNode(node as unknown as INode, m, m.lx, m.ly);
          // Synchronous estimate so flex layout works before the first GPU text rasterization and in headless tests.
          const measuredW = t.width ?? measureCanvasText(t.text, t.fontFamily, t.fontSize);
          const lh = t.lineHeight ?? Math.round(t.fontSize * 1.2);
          const lines = t.text === "" ? 0 : t.width ? Math.max(1, Math.min(t.maxLines || Infinity, Math.ceil(measureCanvasText(t.text, t.fontFamily, t.fontSize) / Math.max(1, t.width)))) : 1;
          syncMetrics(measuredW, lines * lh);
        },
      );
      return node as unknown as Element;
    });
  }

  function makeList(props: Record<string, any>, children: () => unknown, virtual?: (node: INode, m: Meta) => VirtualWindow): Element {
    return untrack(() => {
      const node = createBox(0);
      const content = createBox(0);
      const m = made("list", props, node);
      const cm = made("box", {}, content);
      cm.isListContent = true;
      m.content = content;
      m.vertical = props.orientation === "vertical";
      m.selected = props.selected ?? 0;
      m.resized = () => hooks.laidOut?.(node);
      cm.layout = m.vertical ? 2 : 1;
      insertChild(node, content);
      if (virtual) m.virtual = virtual(node, m);
      styleBox(node, m, props);
      let first = true;
      createRenderEffect(
        () => props.selected as number | undefined,
        (index) => {
          if (!first && index !== undefined) {
            if (!m.virtual) m.selected = index;
            else {
              const child = m.virtual.show(index);
              if (child) m.selected = (content.children as unknown as INode[]).indexOf(child);
            }
          }
          first = false;
        },
      );
      insert(content, children as () => Element);
      return node as unknown as Element;
    });
  }

  const List = (props: Record<string, any>): Element => makeList(props, () => props.children);

  function VirtualList(props: Record<string, any>): Element {
    return untrack(() => {
      const buffer = () => props.bufferSize ?? 2;
      const span = () => Math.max(1, (props.displaySize ?? 1) + 2 * buffer());
      const all = () => (props.each || []) as readonly unknown[];
      const fit = (s: number) => Math.max(0, Math.min(s, all().length - span()));
      const [start, setStart] = createSignal(fit((props.selected ?? 0) - buffer()), { ownedWrite: true });
      const [stride, setStride] = createSignal(0, { ownedWrite: true });
      const items = mapArray(
        () => all().slice(start(), start() + span()),
        (item, index) => props.children(() => item, () => start() + index()),
      );
      const rest = merge(omit(props, "each", "children", "displaySize", "bufferSize", "scrollIndex", "onEndReached", "onEndReachedThreshold", "onSelectedChange"), {
        onSelectedChange(index: number) {
          props.onSelectedChange?.(index);
          if (props.onEndReached && all().length - 1 - index <= (props.onEndReachedThreshold ?? 0)) props.onEndReached();
        },
      });
      return makeList(
        rest,
        items,
        (_node, m): VirtualWindow => {
          const content = m.content!;
          const cm = metas.get(content)!;
          let own: [number, number, number, number] = [0, 0, 0, 0];
          const place = () => {
            const s = stride();
            const before = start() * s;
            const after = Math.max(0, all().length - start() - content.children.length) * s;
            cm.padding = m.vertical ? [own[0] + before, own[1], own[2] + after, own[3]] : [own[0], own[1] + after, own[2], own[3] + before];
            markDirty(content);
          };
          m.pad = (p) => {
            own = p;
            place();
          };
          const measured = m.resized!;
          m.resized = () => {
            const first = (content.children as unknown as INode[])[0];
            const s = first ? sizeOf(first, m.vertical) + cm.gap : 0;
            if (s > 0 && s !== untrack(stride)) setStride(s);
            measured();
          };
          createRenderEffect(() => [start(), stride(), all().length] as const, place);
          return {
            start,
            count: () => all().length,
            show(index) {
              const s = untrack(start);
              const n = span();
              const b = buffer();
              let next = s;
              if (index < s + Math.min(b, s)) next = fit(index - b - (props.scrollIndex ?? 0));
              else if (index > s + n - 1 - b) next = fit(index - n + 1 + b);
              if (next !== s) {
                const shift = (next - s) * untrack(stride);
                setStart(next);
                flush();
                m.selected = Math.max(0, Math.min(m.selected - (next - s), content.children.length - 1));
                if (shift) runLayout(stage.root);
              }
              return (content.children as unknown as INode[])[index - untrack(start)];
            },
          };
        },
      );
    });
  }

  // --- the rest of the contract ---

  const speak = (message: string, interrupt: boolean) => {
    if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return;
    if (interrupt) speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(message));
  };

  const measure = (text: string, font: { fontFamily?: string; fontSize?: number }): number =>
    measureCanvasText(text, font.fontFamily ?? fontFamily, font.fontSize ?? fontSize);

  const internal: LightningInternal = {
    stage,
    options,
    app,
    overlayRoot,
    width: stageWidth,
    height: stageHeight,
    focused: () => focused,
    active,
    cancelClick() {
      clicking = false;
    },
    focusNode,
    entry: (node) => entry(node),
    kitParent,
    canTakeFocus,
    focusLook,
    setFocusLook,
    createBox,
    made,
    styleBox,
    boxOf,
    geometry,
    restingOffset,
    setOffset,
    position,
    placeOf,
    rect: (node) => {
      runLayout(stage.root);
      return liveRect(node);
    },
    addLayer,
    addKeyLayer,
    pressableAt,
    local,
    cursor,
    reduced,
    frames,
    animations: () => [...anims.values()].reduce((n, t) => n + t.size, 0),
    hooks,
  };

  const adapter: LightningAdapter = {
    name: "lightning",
    app,
    Box: boxOf("box") as HostAdapter["Box"],
    Text: Text as HostAdapter["Text"],
    Focusable: boxOf("focusable") as HostAdapter["Focusable"],
    List: List as HostAdapter["List"],
    VirtualList: VirtualList as HostAdapter["VirtualList"],
    usePointer,
    announce(message, opts) {
      if (options.announcer) speak(message, !!opts?.interrupt);
    },
    focus(node, opts) {
      if (!opts?.instant) return void focusNode(node as INode, "show");
      instant = true;
      try {
        focusNode(node as INode, "show", true);
        flush();
      } finally {
        instant = false;
      }
    },
    measureText: measure,
    openTextInput,
    viewport: () => ({ width: stageWidth(), height: stageHeight() }),
    parentNode: (node) => kitParent(node as INode),
    childNodes: (node) => kitChildren(node as INode),
    overlays: () => [...(overlayRoot.children as unknown as INode[])],
    keyDown,
    handleKey,
    pointer,
    flushLayout,
    render(this: LightningAdapter, code) {
      const provided = this ?? adapter;
      const dispose = renderInto(
        () =>
          createComponent(HostProvider, {
            adapter: provided,
            get children() {
              return code();
            },
          }),
        app,
      );
      stage.stage?.requestRender?.();
      return () => {
        dispose();
        stage.off("frameTick", onFrameTick);
        removeChild(stage.root, app);
        removeChild(stage.root, overlayRoot);
        app.destroy?.();
        overlayRoot.destroy?.();
      };
    },
  };
  setInternal(adapter, internal);
  return (options.extensions?.length ? extendAdapter(adapter, ...options.extensions) : adapter) as LightningAdapter;
}

/**
 * Renders a tv-ui app with `renderer` (`RendererMain` of `@lightningjs/renderer`): the adapter
 * (with `options.extensions`), keys from the document (remote keys included, Back as `"Back"`) and
 * frames that lay out and call `onLayout`. Returns the adapter; `dispose()` it to stop.
 */
export function render(code: () => Element, renderer: Stage, options?: LightningOptions): LightningAdapter & { dispose(): void } {
  const adapter = lightning(renderer, options);
  const stop = adapter.render(code);
  const onKey = (e: KeyboardEvent) => {
    if (adapter.handleKey(e as KeyLike & DomKey)) e.preventDefault();
  };
  document.addEventListener("keydown", onKey);
  return Object.assign(adapter, {
    dispose() {
      document.removeEventListener("keydown", onKey);
      stop();
    },
  });
}
