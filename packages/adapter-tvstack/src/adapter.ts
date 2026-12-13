// tv-ui on @tv-stack/renderer. The renderer draws a retained tree of nodes and lays out rows and
// columns; it has no focus, keys or pointer of its own (its Solid binding's focus props are left
// unused). So this adapter keeps the kit's own focus model over the nodes: a focused node, lists
// that move it with the arrows, scopes and overlays that hear the keys left over, as the test
// adapter does. Nodes are made here and filled with Solid's universal renderer of
// @tv-stack/renderer/solid (`insert`), so the app shares that binding's tree.
import { createComponent, createContext, createRenderEffect, createSignal, mapArray, merge, omit, onCleanup, runWithOwner, untrack, useContext, type Accessor, type Element } from "solid-js";
import { Node, runLayout, type Renderer, type TextLayout } from "@tv-stack/renderer";
import { createAnimator, type Animator } from "@tv-stack/renderer/animation";
import { insert, liveRect, renderInto } from "@tv-stack/renderer/solid";
import { easingToFunction, listStep, nextListIndex, type Direction } from "@tv-ui/core";
import {
  HostProvider,
  openTextInput,
  toHostKey,
  type BoxProps,
  type BoxStyle,
  type HostAdapter,
  type HostKeyEvent,
  type HostLayout,
  type HostPointerEvent,
  type HostPointerType,
  type KeyLike,
  type StateName,
} from "@tv-ui/base";

/** What the adapter needs of a renderer: a {@link Renderer}, or a stand-in with these (tests run without WebGL). */
export type Stage = Pick<Renderer, "root" | "width" | "height" | "measureText" | "addTicker" | "onFrame" | "requestFrame"> & {
  readonly canvas?: HTMLCanvasElement;
};

export interface TvStackOptions {
  /** The font of a Text without one, and of `measureText`. Default `sans-serif` at 30. */
  fontFamily?: string;
  fontSize?: number;
  /** Speaks `announce` messages and focused labels with the browser's speech synthesis. Default `false`. */
  announcer?: boolean;
  /** Animates `transition`s and list scrolls with @tv-stack/renderer/animation. Default `true`. */
  animate?: boolean;
  /** How long a list scrolls to its focused child, in ms. Default 250. */
  scrollDuration?: number;
}

/** A point on the stage and what pressed there. */
export interface StagePointer {
  pointerType?: HostPointerType;
  shift?: boolean;
}

/** The adapter, plus what its `render` and its tests drive. */
export interface TvStackAdapter extends HostAdapter {
  /** The node the app is rendered into, under the renderer's root. */
  readonly app: Node;
  /** The overlays mounted now, lowest layer first. */
  overlays(): Node[];
  /** A key, as the document's keydown hands it over. Returns whether a component took it. */
  keyDown(event: HostKeyEvent): boolean;
  /** The pointer, at stage coordinates: what the canvas's pointer events call. */
  pointer: {
    down(x: number, y: number, options?: StagePointer): void;
    move(x: number, y: number): void;
    up(x: number, y: number, canceled?: boolean): void;
    /** A move without a press; `null` when the pointer leaves the stage. */
    hover(x: number | null, y?: number): void;
    contextMenu(x: number, y: number): boolean;
  };
  /** Lays out what changed and calls the `onLayout`s whose box moved: after each frame, and in tests. */
  flushLayout(): void;
  /** Renders `code` into {@link app} under `<HostProvider adapter={this}>`; returns the function that removes it and the adapter's nodes. */
  render(code: () => Element): () => void;
}

type Kind = "box" | "text" | "focusable" | "list" | "scope" | "overlay" | "image";

interface Meta {
  kind: Kind;
  props: Record<string, any>;
  focused: Accessor<boolean>;
  setFocused(on: boolean): void;
  hovered: Accessor<boolean>;
  setHovered(on: boolean): void;
  /** A list: the node its children are in, the selected child, its scroll and its axis. */
  content?: Node;
  selected: number;
  offset: number;
  vertical: boolean;
  /** Whether the kit gave the box a width or a height (a list without one takes its content's). */
  userW: boolean;
  userH: boolean;
}

const metas = new WeakMap<Node, Meta>();
/** The states a focusable with `forwardStates` hands the boxes inside it. */
const Forward = createContext<{ focused: Accessor<boolean>; hovered: Accessor<boolean> } | null>(null);
/** The kit's meta of a node, for tests and probes. */
export const metaOf = (node: Node) => metas.get(node);

/** The kit children of a node: a list's are in its content node. */
export const kitChildren = (node: Node): Node[] => (metas.get(node)?.content ?? node).children;

const STYLE_KEYS = ["x", "y", "width", "height", "direction", "gap", "padding", "justify", "align", "grow", "color", "radius", "border", "alpha", "scale", "rotation", "clip", "hidden"] as const;
type StyleKey = (typeof STYLE_KEYS)[number];
// A later state wins: the focus look over the hover look, disabled over everything.
const STATES: StateName[] = ["$hover", "$focus", "$pressed", "$disabled"];
const LAYOUT_KEYS = new Set<StyleKey>(["gap", "padding", "justify", "align"]);
// What a key goes back to when no prop or state sets it, so leaving a state restores it.
const DEFAULTS: Partial<Record<StyleKey, unknown>> = { color: 0, radius: 0, border: null, alpha: 1, scale: 1, clip: false, hidden: false, gap: 0, padding: 0, justify: "start", align: "start", grow: 0 };
const ANIMATED = new Set(["x", "y", "scale", "alpha"]);

const isDisabled = (m: Meta) => !!m.props.disabled || !!m.props.states?.$disabled;
// App callbacks run with no owner, as an ordinary event handler does: Solid 2 refuses signal writes under one.
const call = <T>(fn: () => T): T => runWithOwner(null, fn) as T;

/**
 * A list's content: a row or column the renderer lays out. A list given no size takes its
 * content's, so the content tells its list each size it takes.
 */
class ListContent extends Node {
  override setSize(w: number, h: number): void {
    super.setSize(w, h);
    const outer = this.parent;
    const m = outer && metas.get(outer);
    if (outer && m) outer.setSize(m.userW ? outer._w : w, m.userH ? outer._h : h);
  }
}

/**
 * A node the kit made. Its own `x` and `y` are kept apart from where a row or column puts it, so a
 * box in a column keeps its `x` (and one in a row its `y`): the renderer's layout puts every child at
 * the line's start across it, where the kit's contract keeps the child's own offset.
 */
class KitNode extends Node {
  declare kitX: number;
  declare kitY: number;
  declare baseX: number;
  declare baseY: number;
  constructor() {
    super();
    this.kitX = this.kitY = this.baseX = this.baseY = 0;
  }
  override get x(): number {
    return this._x;
  }
  override set x(v: number) {
    this.baseX = v;
    super.x = v + (this.parent?._layout === 2 ? this.kitX : 0);
  }
  override get y(): number {
    return this._y;
  }
  override set y(v: number) {
    this.baseY = v;
    super.y = v + (this.parent?._layout === 1 ? this.kitY : 0);
  }
}

/** Loads `src` in the browser to learn its size, or that it fails: the renderer reports neither. */
function probeImage(src: string, loaded: (img: HTMLImageElement) => void, failed: () => void): void {
  if (typeof globalThis.Image !== "function") return;
  const img = new globalThis.Image();
  img.crossOrigin = "anonymous";
  img.addEventListener("load", () => loaded(img), { once: true });
  img.addEventListener("error", failed, { once: true });
  img.src = src;
}

function padding(value: unknown): number | [number, number, number, number] {
  if (!Array.isArray(value)) return (value as number | undefined) ?? 0;
  return value.length === 2 ? [value[0], value[1], value[0], value[1]] : (value as [number, number, number, number]);
}

const same = (a: unknown, b: unknown) =>
  a === b || (!!a && !!b && typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b));

/** tv-ui on `renderer`: hand it to `<HostProvider>`, or call its `render`. See {@link render} for the usual setup. */
export function tvstack(stage: Stage, options: TvStackOptions = {}): TvStackAdapter {
  const fontFamily = options.fontFamily ?? "sans-serif";
  const fontSize = options.fontSize ?? 30;
  const app = new Node();
  const overlayRoot = new Node();
  stage.root.insert(app);
  stage.root.insert(overlayRoot);

  const reducedQuery = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const [reduced, setReduced] = createSignal(!!reducedQuery?.matches, { ownedWrite: true });
  reducedQuery?.addEventListener?.("change", (e) => setReduced(e.matches));

  let animator: Animator | undefined;
  const animate = (node: Node, prop: "x" | "y" | "scale" | "alpha", value: number, duration: number, easing?: (t: number) => number) => {
    if (options.animate === false || duration <= 0 || untrack(reduced) || !("canvas" in stage)) {
      animator?.stop(node, prop);
      node[prop] = value;
      return;
    }
    animator ??= createAnimator(stage as Renderer);
    animator.tween(node, { [prop]: value }, { duration, easing });
  };

  // --- focus ---

  let focused: Node | null = null;
  const [active, setActive] = createSignal<Node | null>(null, { ownedWrite: true });

  /** The nearest node above `node` the kit made (a list's content and an image's picture are not). */
  const kitParent = (node: Node): Node | null => {
    for (let p = node.parent; p; p = p.parent) if (metas.has(p)) return p;
    return null;
  };
  const contains = (outer: Node, node: Node) => {
    for (let n: Node | null = node; n; n = n.parent) if (n === outer) return true;
    return false;
  };
  const canTakeFocus = (node: Node): boolean => {
    const m = metas.get(node);
    if (m?.kind === "focusable") return !isDisabled(m);
    return kitChildren(node).some(canTakeFocus);
  };
  /** Where focus given to `node` lands: itself, a list's selected child, a box's first focusable. */
  const entry = (node: Node, top = true): Node | null => {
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

  const scopesOf = (node: Node | null) => {
    const out: Node[] = [];
    for (let n = node; n; n = n.parent) if (metas.get(n)?.kind === "scope") out.push(n);
    return out;
  };

  function setFocus(node: Node | null, reveal = true): void {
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
        const index = m.content.children.indexOf(child);
        if (index < 0) continue;
        if (index !== m.selected) {
          m.selected = index;
          call(() => m.props.onSelectedChange?.(index));
        }
        if (reveal) scrollTo(p, m, child);
      }
    }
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

  function focusNode(node: Node, reveal = true): boolean {
    const target = entry(node);
    if (!target) return false;
    setFocus(target, reveal);
    return true;
  }

  /** Moves focus one step along `direction` in `list`. False when the list does not move. */
  function move(list: Node, direction: Direction): boolean {
    const m = metas.get(list)!;
    const step = listStep(m.vertical ? "vertical" : "horizontal", direction);
    if (step === 0) return false;
    const kids = m.content!.children;
    const from = focused ? kids.findIndex((k) => contains(k, focused!)) : m.selected;
    const next = nextListIndex({ count: kids.length, from, step, wrap: !!m.props.wrap, enabled: (i) => canTakeFocus(kids[i]!) });
    if (next === null) return false;
    return focusNode(kids[next]!);
  }

  /** Scrolls `list` so `child` shows, as its `scroll` says: at the start (`auto`, `always`), or as little as it takes (`edge`). */
  function scrollTo(list: Node, m: Meta, child: Node): void {
    const mode = m.props.scroll ?? "auto";
    if (mode === "none") return;
    runLayout(stage.root);
    const content = m.content!;
    const v = m.vertical;
    const at = v ? child._y : child._x;
    const size = v ? child._h : child._w;
    const first = content.children[0];
    const start = first ? (v ? first._y : first._x) : 0;
    // How far the children reach (a list given a size keeps it, however far they go), and its end padding.
    const last = content.children[content.children.length - 1];
    const length = last ? (v ? last._y + last._h + content._padding[2] : last._x + last._w + content._padding[1]) : 0;
    // The part that shows: the list's own box. Only when its children reach past the end that cuts
    // it (its nearest clipping ancestor's, else the stage's) is the view cut there, and at the stage's
    // end it leaves the list's inset from the stage's start, as the other adapters do.
    const box = liveRect(list);
    const origin = v ? box.y : box.x;
    const own = v ? list._h : list._w;
    let clipper = list.parent;
    while (clipper && !clipper._clip) clipper = clipper.parent;
    const clip = clipper && clipper !== stage.root ? liveRect(clipper) : null;
    const end = clip ? (v ? clip.y + clip.h : clip.x + clip.w) : v ? stage.height : stage.width;
    const view = origin + length <= end + 0.5 ? own : Math.min(own, end - origin - (clip ? 0 : Math.max(0, origin)));
    if (view <= 0) return;
    const max = Math.max(0, length - view);
    let offset = m.offset;
    if (length <= view + 0.5) offset = 0;
    else if (mode === "edge") {
      if (at < offset) offset = child === first ? 0 : at;
      else if (at + size > offset + view) offset = at + size - view;
      offset = Math.min(Math.max(0, offset), max);
    } else {
      offset = at - start;
      if (mode === "auto") offset = Math.min(Math.max(0, offset), max);
    }
    if (offset === m.offset) return;
    m.offset = offset;
    animate(content, v ? "y" : "x", -offset, options.scrollDuration ?? 250);
  }

  function keyDown(event: HostKeyEvent): boolean {
    const current = focused;
    if (!current) return false;
    const m = metas.get(current)!;
    let handled = !isDisabled(m) && call(() => m.props.onKeyDown?.(event)) === true;
    if (!handled && event.key === "Enter" && m.kind === "focusable") {
      press(current);
      handled = true;
    } else if (!handled) {
      // Up the tree: a list moves along its axis, a focus scope hears what is left (and with `trap`
      // keeps the arrows), and an overlay's content ends there.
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

  const press = (node: Node) => {
    const m = metas.get(node);
    if (m?.kind === "focusable" && !isDisabled(m)) call(() => m.props.onPress?.());
  };

  // --- pointer ---

  const inside = (node: Node, x: number, y: number) => {
    const r = liveRect(node);
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  };
  /** The deepest enabled focusable at (x, y) under `node`; a clipping box cuts its subtree off. */
  const hit = (node: Node, x: number, y: number): Node | null => {
    if (node._hidden || (node._clip && !inside(node, x, y))) return null;
    for (let i = node.children.length - 1; i >= 0; i--) {
      const found = hit(node.children[i]!, x, y);
      if (found) return found;
    }
    const m = metas.get(node);
    return m?.kind === "focusable" && !isDisabled(m) && inside(node, x, y) ? node : null;
  };
  /** What a press at (x, y) lands on, and the overlay whose box it is in (which keeps it from the app). */
  const target = (x: number, y: number): { node: Node | null; overlay: Node | null } => {
    runLayout(stage.root);
    const overlays = overlayRoot.children;
    for (let i = overlays.length - 1; i >= 0; i--) {
      const o = overlays[i]!;
      if (metas.get(o)?.props.inert) continue;
      const node = hit(o, x, y);
      if (node) return { node, overlay: o };
      if (inside(o, x, y)) return { node: null, overlay: o };
    }
    return { node: hit(app, x, y), overlay: null };
  };
  const local = (node: Node, x: number, y: number) => {
    const r = liveRect(node);
    const s = r.w && node._w ? r.w / node._w : 1;
    return { x: (x - r.x) / s, y: (y - r.y) / s };
  };

  let pressed: { node: Node; base: Omit<HostPointerEvent, "x" | "y">; taken: boolean } | null = null;
  let lastClick = { node: null as Node | null, time: 0, clicks: 0 };
  let hovered: Node | null = null;

  const pointer: TvStackAdapter["pointer"] = {
    down(x, y, opts = {}) {
      const { node, overlay } = target(x, y);
      for (const o of [...overlayRoot.children]) {
        if (o === overlay || metas.get(o)?.props.inert) continue;
        call(() => metas.get(o)?.props.onPressOutside?.());
      }
      if (!node) return;
      const now = Date.now();
      const clicks = lastClick.node === node && now - lastClick.time < 500 ? Math.min(3, lastClick.clicks + 1) : 1;
      lastClick = { node, time: now, clicks };
      // A press focuses what it hits, where it is: no list scrolls to it.
      if (focused !== node) focusNode(node, false);
      const m = metas.get(node)!;
      const base = { clicks, shift: !!opts.shift, pointerType: opts.pointerType ?? ("mouse" as const) };
      const taken = call(() => m.props.onPointerDown?.({ ...local(node, x, y), ...base })) === true;
      pressed = { node, base, taken };
    },
    move(x, y) {
      if (!pressed?.taken) return;
      const { node, base } = pressed;
      call(() => metas.get(node)?.props.onPointerMove?.({ ...local(node, x, y), ...base }));
    },
    up(x, y, canceled = false) {
      const p = pressed;
      pressed = null;
      if (!p) return;
      const m = metas.get(p.node);
      if (p.taken) call(() => m?.props.onPointerUp?.({ ...local(p.node, x, y), ...p.base, ...(canceled ? { canceled: true } : {}) }));
      else if (!canceled) press(p.node);
    },
    hover(x, y = 0) {
      const node = x === null ? null : target(x, y).node;
      if (node !== hovered) {
        if (hovered) {
          const m = metas.get(hovered);
          m?.setHovered(false);
          call(() => m?.props.onHover?.(null));
        }
        hovered = node;
        metas.get(node!)?.setHovered(true);
      }
      if (node && x !== null) call(() => metas.get(node)?.props.onHover?.({ ...local(node, x, y), clicks: 0, shift: false, pointerType: "mouse" }));
    },
    contextMenu(x, y) {
      const { node } = target(x, y);
      if (!node) return false;
      if (focused !== node) focusNode(node, false);
      return call(() => metas.get(node)?.props.onContextMenu?.({ ...local(node, x, y), clicks: 1, shift: false, pointerType: "mouse" })) === true;
    },
  };

  function usePointer(opts: Parameters<HostAdapter["usePointer"]>[0]): void {
    const canvas = stage.canvas;
    if (!canvas) return;
    const enabled = () => (typeof opts.enabled === "function" ? opts.enabled() : opts.enabled !== false);
    const at = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) * stage.width) / r.width, ((e.clientY - r.top) * stage.height) / r.height] as const;
    };
    const kind = (e: PointerEvent): HostPointerType => (e.pointerType === "touch" || e.pointerType === "pen" ? e.pointerType : "mouse");
    let lastHover = 0;
    const onDown = (e: PointerEvent) => {
      if (!enabled() || e.button !== 0) return;
      canvas.setPointerCapture?.(e.pointerId);
      pointer.down(...at(e), { pointerType: kind(e), shift: e.shiftKey });
    };
    const onMove = (e: PointerEvent) => {
      if (!enabled()) return;
      if (pressed) return pointer.move(...at(e));
      const now = Date.now();
      if (now - lastHover < (opts.throttle ?? 100)) return;
      lastHover = now;
      pointer.hover(...at(e));
    };
    const onUp = (e: PointerEvent) => enabled() && pointer.up(...at(e), e.type === "pointercancel");
    const onLeave = () => pointer.hover(null);
    const onMenu = (e: MouseEvent) => {
      if (enabled() && pointer.contextMenu(...at(e))) e.preventDefault();
    };
    const events: [string, EventListener][] = [
      ["pointerdown", onDown as EventListener],
      ["pointermove", onMove as EventListener],
      ["pointerup", onUp as EventListener],
      ["pointercancel", onUp as EventListener],
      ["pointerleave", onLeave],
      ["contextmenu", onMenu as EventListener],
    ];
    for (const [name, fn] of events) canvas.addEventListener(name, fn);
    onCleanup(() => {
      for (const [name, fn] of events) canvas.removeEventListener(name, fn);
    });
  }

  // --- layout callbacks ---

  const layoutListeners = new Set<{ node: Node; props: BoxProps; last: string }>();
  function flushLayout(): void {
    runLayout(stage.root);
    for (const l of [...layoutListeners]) {
      const layout: HostLayout = { x: l.node._x, y: l.node._y, width: l.node._w, height: l.node._h };
      const key = `${layout.x},${layout.y},${layout.width},${layout.height}`;
      if (key === l.last) continue;
      l.last = key;
      call(() => l.props.onLayout?.(layout));
    }
  }
  const stopFrames = stage.onFrame(flushLayout);

  // --- nodes ---

  function made(kind: Kind, props: Record<string, any>, node: Node = new Node()): Meta {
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
      userW: false,
      userH: false,
    };
    metas.set(node, m);
    untrack(() => {
      if (typeof props.ref === "function") props.ref(node);
      if (props.autofocus) queueMicrotask(() => focusNode(node));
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
      }),
    );
    return m;
  }

  /** Keeps `node` in step with a box's props and states; a list's layout goes to its content. */
  function styleBox(node: Node, m: Meta, props: BoxProps & Record<string, any>): void {
    const shown: Partial<Record<StyleKey, unknown>> = {};
    const forwarded = m.kind === "focusable" ? null : useContext(Forward);
    createRenderEffect(
      () => {
        const style = (props.style ?? {}) as Record<string, any>;
        const on: Record<StateName, boolean> = { $hover: m.hovered() || !!forwarded?.hovered(), $focus: m.focused() || !!forwarded?.focused(), $pressed: !!props.states?.$pressed, $disabled: m.kind === "focusable" && isDisabled(m) };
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
          shown[key] = value;
          applyKey(node, m, key, value, transition as BoxProps["transition"]);
        }
      },
    );
  }

  function applyKey(node: Node, m: Meta, key: StyleKey, value: unknown, transition: BoxProps["transition"]): void {
    const content = m.content;
    const into = content && LAYOUT_KEYS.has(key) ? content : node;
    switch (key) {
      case "width":
      case "height":
        if (value === undefined) return;
        node[key] = value as number;
        if (content) content[key] = value as number;
        return;
      case "direction":
        if (!content && value !== undefined) node.layout = value as "row" | "column";
        return;
      case "padding":
        into.padding = padding(value);
        return;
      case "rotation":
        // Renderer gap: no rotation. Kept for the probe and ignored by the drawing.
        return;
      case "color":
        if (m.kind === "image") return;
        node.color = (value as string | undefined) ?? 0;
        return;
      case "border":
        node.border = (value as BoxStyle["border"]) ?? null;
        return;
    }
    if (key === "x" || key === "y") {
      const k = node as KitNode;
      const at = (value as number | undefined) ?? 0;
      if (key === "x") k.kitX = at;
      else k.kitY = at;
      // In a row or column the line places it; its own offset is added across the line (see KitNode).
      if (k.parent?._layout) {
        k[key] = key === "x" ? k.baseX : k.baseY;
        return;
      }
    }
    if (ANIMATED.has(key) && value !== undefined) {
      const motion = transition?.[key as "x"];
      animate(node, key as "x", value as number, motion?.duration ?? 0, motion?.easing === undefined ? undefined : easingToFunction(motion.easing));
      return;
    }
    if (value === undefined && (key === "x" || key === "y")) return;
    (into as unknown as Record<string, unknown>)[key] = value ?? DEFAULTS[key];
  }

  function boxOf(kind: Kind) {
    return (props: Record<string, any>): Element =>
      untrack(() => {
        const node = new KitNode();
        const m = made(kind, props, node);
        styleBox(node, m, props);
        if ("src" in props) boxImage(node, props);
        // A focusable's states reach the boxes inside it only with @solidtv/solid's `forwardStates`.
        const forward = kind === "focusable" ? (props.forwardStates ? { focused: m.focused, hovered: m.hovered } : null) : useContext(Forward);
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
   * @solidtv/solid's image props on a plain box, which the blocks use (a card's artwork): `src`
   * drawn over the fill, stretched to the box, and `onEvent.loaded` / `failed` once the browser knows.
   */
  function boxImage(node: Node, props: Record<string, any>): void {
    // The src shown now: a load that ends after the src changed is not reported.
    let current: string | undefined;
    // The handlers are read when the image loads, not in the effect's callback (they are props).
    const events = () => props.onEvent as Record<string, ((...args: unknown[]) => void) | undefined> | undefined;
    createRenderEffect(
      () => props.src as string | undefined,
      (src) => {
        current = src;
        node.src = src || null;
        if (!src) return;
        probeImage(
          src,
          (img) => current === src && call(() => events()?.loaded?.(node, { type: "texture", dimensions: { width: img.naturalWidth, height: img.naturalHeight } })),
          () => current === src && call(() => events()?.failed?.(node, new Error(`image failed to load: ${src}`))),
        );
      },
    );
  }

  function Text(props: Record<string, any>): Element {
    return untrack(() => {
      const node = new KitNode();
      made("text", props, node);
      createRenderEffect(
        () => {
          const c = props.children;
          return {
            text: Array.isArray(c) ? c.join("") : c == null || c === false ? "" : String(c),
            x: props.x ?? 0,
            y: props.y ?? 0,
            w: props.width,
            maxLines: props.maxLines ?? 0,
            fontFamily: props.fontFamily ?? fontFamily,
            fontSize: props.fontSize ?? fontSize,
            lineHeight: props.lineHeight ?? 0,
            color: props.color ?? "#ffffffff",
            alpha: props.alpha ?? 1,
          };
        },
        (t) => {
          const { w, x, y, ...rest } = t;
          if (w !== undefined) node.w = w;
          node.set(rest);
          node.kitX = x;
          node.kitY = y;
          const lay = node.parent?._layout;
          node.x = lay ? node.baseX : x;
          node.y = lay ? node.baseY : y;
        },
      );
      return node as unknown as Element;
    });
  }

  function List(props: Record<string, any>): Element {
    return untrack(() => {
      const node = new KitNode();
      const content = new ListContent();
      const m = made("list", props, node);
      m.content = content;
      m.vertical = props.orientation === "vertical";
      m.selected = props.selected ?? 0;
      content.layout = m.vertical ? "column" : "row";
      // A translate layer: its scroll moves the children on the GPU without writing their quads.
      content.layer = true;
      node.insert(content);
      styleBox(node, m, props);
      let first = true;
      createRenderEffect(
        () => props.selected as number | undefined,
        (index) => {
          if (!first && index !== undefined) m.selected = index;
          first = false;
        },
      );
      insert(content, () => props.children);
      return node as unknown as Element;
    });
  }

  function VirtualList(props: Record<string, any>): Element {
    // Renderer gap (for now): every item is made. @tv-stack/renderer/virtual places items by a fixed size, which kit items do not give.
    const items = mapArray(
      () => props.each || [],
      (item, index) => props.children(() => item, index),
    );
    const rest = omit(props, "each", "children", "displaySize", "bufferSize", "scrollIndex", "onEndReached", "onEndReachedThreshold", "onSelectedChange");
    return createComponent(
      List,
      merge(rest, {
        get children() {
          return items();
        },
        onSelectedChange(index: number) {
          props.onSelectedChange?.(index);
          const count = (props.each || []).length;
          if (props.onEndReached && count - 1 - index <= (props.onEndReachedThreshold ?? 0)) props.onEndReached();
        },
      }),
    );
  }

  function Image(props: Record<string, any>): Element {
    return untrack(() => {
      const node = new KitNode();
      const picture = new Node();
      const m = made("image", props, node);
      node.insert(picture);
      styleBox(node, m, props);
      let natural: { width: number; height: number } | null = null;
      let fitMode: "fill" | "contain" | "cover" = "fill";
      let current: string | undefined;
      const fit = () => {
        // Set by the effect below, which reads `fit` in its compute.
        node.clip = fitMode === "cover";
        picture.radius = node._radius;
        if (!natural || fitMode === "fill") return picture.set({ x: 0, y: 0, w: node._w, h: node._h });
        const s = (fitMode === "contain" ? Math.min : Math.max)(node._w / natural.width, node._h / natural.height);
        const w = natural.width * s;
        const h = natural.height * s;
        picture.set({ x: (node._w - w) / 2, y: (node._h - h) / 2, w, h });
      };
      // Renderer gap: a node's color is a fill drawn under its image, never a tint. The picture keeps
      // no color (a tinted icon would show a square), and a tint is drawn into the bitmap here.
      let loaded: { img: HTMLImageElement; src: string; svg: boolean } | null = null;
      let tint = "#ffffffff";
      const paint = () => {
        if (!loaded) return;
        const { img, src, svg } = loaded;
        const plain = /^#ffffff(ff)?$/i.test(tint);
        if (svg || !plain) picture.src = rasterize(img, svg ? picture._w : img.naturalWidth || picture._w, svg ? picture._h : img.naturalHeight || picture._h, plain ? null : tint) ?? src;
        else picture.src = src;
      };
      createRenderEffect(
        () => [props.src as string | undefined, !!props.svg, props.width ?? props.style?.width, props.height ?? props.style?.height, props.fit ?? "fill"] as const,
        ([src, svg, , , mode]) => {
          current = src;
          fitMode = mode;
          natural = null;
          loaded = null;
          fit();
          picture.src = null;
          if (!src) return;
          const isSvg = svg || /\.svg(\?|#|$)/i.test(src) || src.startsWith("data:image/svg");
          // Renderer gap: no load or error events, and no SVG (its worker decodes bitmaps). The browser
          // loads the image once more for both (from its cache, mostly), and an SVG is drawn to a
          // bitmap at the box's size here.
          if (!isSvg && /^#ffffff(ff)?$/i.test(tint)) picture.src = src;
          probeImage(
            src,
            (img) => {
              if (current !== src) return;
              natural = { width: img.naturalWidth || node._w, height: img.naturalHeight || node._h };
              fit();
              loaded = { img, src, svg: isSvg };
              paint();
              call(() => props.onLoad?.(natural));
            },
            () => current === src && call(() => props.onError?.(new Error(`image failed to load: ${src}`))),
          );
        },
      );
      createRenderEffect(
        () => (props.color ?? props.style?.color ?? "#ffffffff") as string,
        (color) => {
          if (color === tint) return;
          tint = color;
          paint();
        },
      );
      return node as unknown as Element;
    });
  }

  function Overlay(props: Record<string, any>): Element {
    untrack(() => {
      const node = new KitNode();
      const m = made("overlay", props, node);
      styleBox(node, m, props);
      insert(node, () => props.children);
      const layer = props.layer ?? 0;
      const above = overlayRoot.children.find((o) => (metas.get(o)?.props.layer ?? 0) > layer);
      overlayRoot.insert(node, above);
      onCleanup(() => overlayRoot.remove(node));
      if (props.onMount) queueMicrotask(() => call(() => props.onMount()));
    });
    return undefined;
  }

  // --- the rest of the contract ---

  const speak = (message: string, interrupt: boolean) => {
    if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return;
    if (interrupt) speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(message));
  };

  const measure = (text: string, font: { fontFamily?: string; fontSize?: number }): number =>
    text === "" ? 0 : (stage.measureText(text, { fontFamily: font.fontFamily ?? fontFamily, fontSize: font.fontSize ?? fontSize }) as TextLayout).width;

  const adapter: TvStackAdapter = {
    name: "tvstack",
    app,
    Box: boxOf("box") as HostAdapter["Box"],
    Text: Text as HostAdapter["Text"],
    Focusable: boxOf("focusable") as HostAdapter["Focusable"],
    List: List as HostAdapter["List"],
    VirtualList: VirtualList as HostAdapter["VirtualList"],
    Image: Image as HostAdapter["Image"],
    Overlay: Overlay as HostAdapter["Overlay"],
    FocusScope: boxOf("scope") as HostAdapter["FocusScope"],
    usePointer,
    announce(message, opts) {
      if (options.announcer) speak(message, !!opts?.interrupt);
    },
    focus(node) {
      focusNode(node as Node);
    },
    measureText: measure,
    openTextInput,
    viewport: () => ({ width: stage.width, height: stage.height }),
    activeNode: () => active(),
    hasFocusable: (node) => {
      const n = node as Node;
      return metas.get(n)?.kind === "overlay" ? n.children.some(canTakeFocus) : canTakeFocus(n);
    },
    bounds(node) {
      runLayout(stage.root);
      const r = liveRect(node as Node);
      return { x: r.x, y: r.y, width: r.w, height: r.h };
    },
    clipboard: {
      async writeText(text) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch {
          return false;
        }
      },
      async read() {
        try {
          return { text: await navigator.clipboard.readText(), files: [] };
        } catch {
          return null;
        }
      },
    },
    frames(callback) {
      let on = true;
      const stop = stage.addTicker((time) => {
        if (on) callback(time);
        return on;
      });
      return () => {
        on = false;
        stop();
      };
    },
    reducedMotion: () => reduced(),
    overlays: () => [...overlayRoot.children],
    keyDown,
    pointer,
    flushLayout,
    render(code) {
      const dispose = renderInto(
        () =>
          createComponent(HostProvider, {
            adapter,
            get children() {
              return code();
            },
          }),
        app,
      );
      stage.requestFrame();
      return () => {
        dispose();
        stopFrames();
        stage.root.remove(app);
        stage.root.remove(overlayRoot);
      };
    },
  };
  return adapter;
}

const DIRECTIONS: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

/** An SVG image drawn to a bitmap `w` x `h`, as a data URL the renderer's loader takes. */
/**
 * Draws `img` to a bitmap of `w` by `h`, multiplied by `tint` when one is given (its alpha kept), as
 * a data URL. Null when the canvas cannot be read back (a cross-origin image without CORS).
 */
function rasterize(img: HTMLImageElement, w: number, h: number, tint: string | null = null): string | null {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const g = canvas.getContext("2d");
  if (!g) return null;
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  if (tint) {
    // The tint multiplies the colors, then the image's own alpha (times the tint's) cuts it out again.
    g.globalCompositeOperation = "multiply";
    g.fillStyle = cssColor(tint);
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.globalCompositeOperation = "destination-in";
    g.globalAlpha = tintAlpha(tint);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
  }
  try {
    return canvas.toDataURL();
  } catch {
    return null;
  }
}

/** `#rrggbb` of a `#rrggbbaa` (or `#rrggbb`) color, opaque, for a canvas fill. */
const cssColor = (c: string) => (c.length === 9 ? c.slice(0, 7) : c);
/** The alpha of a `#rrggbbaa` color, 0 to 1. */
const tintAlpha = (c: string) => (c.length === 9 ? Number.parseInt(c.slice(7), 16) / 255 : 1);

/**
 * Renders a tv-ui app with `renderer`: the adapter, keys from the document (remote keys included,
 * Back as `"Back"`) and frames that call `onLayout`. Returns the adapter; `dispose()` it to stop.
 */
export function render(code: () => Element, renderer: Stage, options?: TvStackOptions): TvStackAdapter & { dispose(): void } {
  const adapter = tvstack(renderer, options);
  const stop = adapter.render(code);
  const onKey = (e: KeyboardEvent) => {
    if (adapter.keyDown(toHostKey(e as KeyLike))) e.preventDefault();
  };
  document.addEventListener("keydown", onKey);
  return Object.assign(adapter, {
    dispose() {
      document.removeEventListener("keydown", onKey);
      stop();
    },
  });
}
