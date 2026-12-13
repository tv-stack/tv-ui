// What the adapter's core (./adapter) shares with its opt-in extensions (./scroll, ./image, …):
// the thin Solid 2 universal renderer over @lightningjs/renderer nodes, one-line flex layout,
// the kit's meta of each node, and the internal API an extension reaches through `internalOf`.
// Not a public entry: an app imports the extensions, never this module.
import { createContext, onCleanup, runWithOwner, type Accessor, type Element } from "solid-js";
import { createRenderer as createUniversal } from "@solidjs/universal";
import type { CoreShaderNode, INode, INodeProps, ITextNode, ITextNodeProps } from "@lightningjs/renderer";
import type { Border, BoxProps, HostAdapter, HostAdapterExtension, HostPointerType, PointerOptions } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";

/** Canvas surface the adapter binds pointer listeners to and sets the mouse cursor on. */
export interface CanvasLike {
  style?: Record<string, string> | CSSStyleDeclaration;
  getBoundingClientRect?: () => { left: number; top: number; width: number; height: number };
  setPointerCapture?: (pointerId: number) => void;
  addEventListener?: EventTarget["addEventListener"];
  removeEventListener?: EventTarget["removeEventListener"];
}

/**
 * What the adapter needs of a renderer: a `RendererMain` of `@lightningjs/renderer`, or a headless
 * stand-in with these members (tests run without WebGL).
 */
export interface Stage {
  readonly root: INode;
  readonly canvas?: CanvasLike;
  readonly settings: { readonly appWidth: number; readonly appHeight: number };
  createNode(props: Partial<INodeProps>): INode;
  createTextNode(props: Partial<ITextNodeProps>): ITextNode;
  createShader(type: string, props?: Record<string, unknown>): CoreShaderNode | null;
  on(event: string, listener: (...args: any[]) => void): void;
  off(event: string, listener: (...args: any[]) => void): void;
  readonly stage?: {
    readonly shManager?: { registerShaderType(name: string, type: any): void; shTypes?: Record<string, unknown> };
    readonly renderer?: { readonly mode?: string };
    readonly activeAnimationCount?: number;
    requestRender?(): void;
    requestRenderListUpdate?(): void;
  };
}

export interface LightningOptions {
  /** The font of a Text without one, and of `measureText`. Default `sans-serif` at 30. */
  fontFamily?: string;
  fontSize?: number;
  /** Speaks `announce` messages and focused labels with the browser's speech synthesis. Default `false`. */
  announcer?: boolean;
  /** Animates `transition`s and list scrolls with the renderer's `animate()`. Default `true`. */
  animate?: boolean;
  /** How long a list scrolls to its focused child, in ms. Default 250. */
  scrollDuration?: number;
  /**
   * The adapter's opt-in extensions, each from its own module, applied in order:
   * `render(app, renderer, { extensions: [overlay, focusScope, scroll, dragScroll] })`. An app that
   * uses none pays for none. Read by {@link render}.
   */
  extensions?: HostAdapterExtension[];
}

export type Kind = "box" | "text" | "focusable" | "list" | "scope" | "overlay" | "image";

/** A virtual list's window: the item its first made child shows, and how many items there are. */
export interface VirtualWindow {
  start(): number;
  count(): number;
  /** Makes item `index` (and those around it); returns its child once made. */
  show(index: number): INode | undefined;
}

export const DIRTY_LAYOUT = 1;
export const DIRTY_CHILD = 2;

export interface Meta {
  kind: Kind;
  props: Record<string, any>;
  focused: Accessor<boolean>;
  setFocused(on: boolean): void;
  hovered: Accessor<boolean>;
  setHovered(on: boolean): void;
  /** A list: the node its children are in, the selected child, its scroll and its axis. */
  content?: INode;
  /** True on a list's internal content container node. */
  isListContent?: boolean;
  selected: number;
  /** Where the list's scroll is going: how far its content moves back from its start. */
  offset: number;
  vertical: boolean;
  // --- layout ---
  /** 0 = absolute, 1 = row, 2 = column. */
  layout: 0 | 1 | 2;
  gap: number;
  padding: [number, number, number, number];
  justify: "start" | "center" | "end" | "space-between";
  align: "start" | "center" | "end";
  grow: number;
  /** Kit x/y props (preserved across the line in a flex parent). */
  kitX: number;
  kitY: number;
  /** Placement given by the parent flex container. */
  lx: number;
  ly: number;
  /** Current logical size (tracks node.w/h; for Text nodes holds measured size before GPU layout). */
  w: number;
  h: number;
  /** User-specified base size before `grow` expands it. */
  baseW: number;
  baseH: number;
  /** Whether the kit gave the box a width or a height (a list or flex container without one sizes to its children). */
  userW: boolean;
  userH: boolean;
  dirty: number;
  // --- visual state ---
  hidden: boolean;
  alpha: number;
  clip: boolean;
  radius: number;
  border: Border | null;
  /** True when the box was created with an image `src` prop (default tint white instead of transparent). */
  hasSrc?: boolean;
  /** A list's content took a new size. */
  resized?(): void;
  /** A virtual list's window over its items. */
  virtual?: VirtualWindow;
  /** Takes the list's own padding (a virtual list adds the space of the items it has not made). */
  pad?(padding: [number, number, number, number]): void;
}

export const metas = new WeakMap<INode, Meta>();
/** The kit's meta of a node, for tests and probes. */
export const metaOf = (node: INode) => metas.get(node);

/** The kit children of a node: a list's are in its content node. */
export const kitChildren = (node: INode): INode[] => {
  const host = metas.get(node)?.content ?? node;
  return host.children as unknown as INode[];
};

/** The states a focusable with `forwardStates` hands the boxes inside it. */
export const Forward = createContext<{ focused: Accessor<boolean>; hovered: Accessor<boolean> } | null>(null);

export const isDisabled = (m: Meta) => !!m.props.disabled || !!m.props.states?.$disabled;
// App callbacks run with no owner, as an ordinary event handler does: Solid 2 refuses signal writes under one.
export const call = <T>(fn: () => T): T => runWithOwner(null, fn) as T;

/** Parses a `#rrggbbaa`, `#rrggbb`, or numeric `0xrrggbbaa` color to an unsigned 32-bit RGBA number. */
export function toColor(value: unknown, fallback = 0): number {
  if (typeof value === "number") return value >>> 0;
  if (typeof value === "string") {
    if (/^#[0-9a-fA-F]{8}$/.test(value)) return parseInt(value.slice(1), 16) >>> 0;
    if (/^#[0-9a-fA-F]{6}$/.test(value)) return ((parseInt(value.slice(1), 16) << 8) | 0xff) >>> 0;
  }
  return fallback;
}

/**
 * `src` as an absolute address. Lightning's image worker runs from a blob URL where relative
 * addresses (`/images/a.jpg`, `a.jpg`) cannot resolve, so resolve them against `document.baseURI`.
 */
export function resolveSrc(src: string | undefined): string | null {
  if (!src) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(src) || typeof document === "undefined") return src;
  try {
    return new URL(src, document.baseURI).href;
  } catch {
    return src;
  }
}

// --- Thin Solid 2 universal renderer over @lightningjs/renderer nodes ---

/** A text child created by Solid (kept for sibling walks; kit Text reads `props.children` directly). */
class TextChild {
  value: string;
  parent: INode | undefined;
  constructor(value: string) {
    this.value = value;
  }
}
type Child = INode | TextChild;

const jsxKids = new WeakMap<INode, Child[]>();
const kidsOf = (parent: INode): Child[] => {
  let list = jsxKids.get(parent);
  if (!list) {
    list = [];
    jsxKids.set(parent, list);
  }
  return list;
};

/** Marks `node` as needing flex layout and flags every ancestor so `runLayout` reaches it. */
export function markDirty(node: INode | null | undefined): void {
  if (!node) return;
  const m = metas.get(node);
  if (m) m.dirty |= DIRTY_LAYOUT | DIRTY_CHILD;
  for (let p = node.parent; p; p = p.parent) {
    const pm = metas.get(p);
    if (pm) {
      if (pm.dirty & DIRTY_CHILD) break;
      pm.dirty |= DIRTY_CHILD;
    }
  }
}

/** Attaches `child` to `parent` before `before` (or at the end), preserving draw and layout order. */
export function insertChild(parent: INode, child: INode, before?: INode): void {
  const prev = child.parent;
  if (prev !== parent) {
    if (prev) markDirty(prev);
    child.parent = parent;
  }
  const arr = parent.children as unknown as INode[];
  const idx = arr.indexOf(child);
  if (before && before !== child) {
    const target = arr.indexOf(before);
    if (idx >= 0 && target >= 0 && idx !== target - 1) {
      arr.splice(idx, 1);
      const nextTarget = arr.indexOf(before);
      arr.splice(nextTarget >= 0 ? nextTarget : arr.length, 0, child);
      const st = (parent as unknown as { stage?: { requestRenderListUpdate?(): void; requestRender?(): void } }).stage;
      st?.requestRenderListUpdate?.();
      st?.requestRender?.();
    }
  } else if (!before && idx >= 0 && idx !== arr.length - 1) {
    arr.splice(idx, 1);
    arr.push(child);
    const st = (parent as unknown as { stage?: { requestRenderListUpdate?(): void; requestRender?(): void } }).stage;
    st?.requestRenderListUpdate?.();
    st?.requestRender?.();
  }
  markDirty(parent);
}

/** Detaches `child` from `parent` and marks `parent` dirty for layout. */
export function removeChild(parent: INode, child: INode): void {
  if (child.parent === parent) {
    child.parent = null;
    markDirty(parent);
  }
}

const solid = createUniversal<Child>({
  createElement() {
    throw new Error("@tv-ui/adapter-lightning: host components create nodes directly");
  },
  createTextNode: (value) => new TextChild(value),
  replaceText(t, value) {
    (t as TextChild).value = value;
  },
  isTextNode: (n) => n instanceof TextChild,
  setProperty(node, name, value) {
    if (!(node instanceof TextChild)) (node as unknown as Record<string, unknown>)[name] = value;
  },
  insertNode(parent, child, anchor) {
    const p = parent as INode;
    const list = kidsOf(p);
    const old = list.indexOf(child);
    if (old >= 0) list.splice(old, 1);
    const at = anchor ? list.indexOf(anchor) : -1;
    if (at < 0) list.push(child);
    else list.splice(at, 0, child);
    if (child instanceof TextChild) {
      child.parent = p;
      return;
    }
    let before: INode | undefined;
    for (let i = list.indexOf(child) + 1; i < list.length; i++) {
      const k = list[i]!;
      if (!(k instanceof TextChild) && k.parent === p) {
        before = k;
        break;
      }
    }
    insertChild(p, child, before);
  },
  removeNode(parent, child) {
    const p = parent as INode;
    const list = kidsOf(p);
    const i = list.indexOf(child);
    if (i >= 0) list.splice(i, 1);
    if (child instanceof TextChild) {
      child.parent = undefined;
      return;
    }
    removeChild(p, child);
  },
  getParentNode: (n) => (n instanceof TextChild ? n.parent : ((n as INode).parent ?? undefined)),
  getFirstChild: (n) => (n instanceof TextChild ? undefined : kidsOf(n as INode)[0]),
  getNextSibling(n) {
    const p = n instanceof TextChild ? n.parent : (n as INode).parent;
    if (!p) return undefined;
    const list = kidsOf(p);
    const i = list.indexOf(n);
    return i >= 0 ? list[i + 1] : undefined;
  },
});

export const insert = solid.insert as (parent: INode, accessor: () => unknown) => void;
export const renderInto = (code: () => unknown, node: INode): (() => void) => solid.render(code as () => Child, node);

// --- One-line flex layout ---

/** Where a node starts in its parent's space along the axis. */
export const startOf = (n: INode, vertical: boolean) => (vertical ? n.y : n.x);

/** Current logical size of a node along the axis. */
export const sizeOf = (n: INode, vertical: boolean) => {
  const m = metas.get(n);
  return m ? (vertical ? m.h : m.w) : vertical ? n.h : n.w;
};

/** Sets a node's size, syncs Lightning's `w`/`h` (for non-text nodes), and propagates list content size. */
export function setNodeSize(node: INode, m: Meta, w: number, h: number): void {
  const changed = w !== m.w || h !== m.h;
  m.w = w;
  m.h = h;
  if (m.kind !== "text") {
    node.w = w;
    node.h = h;
  }
  if (m.isListContent && node.parent) {
    const outer = node.parent;
    const om = metas.get(outer);
    if (om) {
      setNodeSize(outer, om, om.userW ? om.w : w, om.userH ? om.h : h);
      if (changed) om.resized?.();
    }
  }
  if (changed && node.parent) {
    const pm = metas.get(node.parent);
    if (pm?.layout) markDirty(node.parent);
  }
}

/** Writes a child's position from flex placement `(lx, ly)` and its own cross-axis offset `(kitX, kitY)`. */
export function placeNode(node: INode, m: Meta, lx: number, ly: number): void {
  m.lx = lx;
  m.ly = ly;
  const pl = node.parent ? (metas.get(node.parent)?.layout ?? 0) : 0;
  node.x = pl === 1 ? lx : pl === 2 ? lx + m.kitX : m.kitX;
  node.y = pl === 2 ? ly : pl === 1 ? ly + m.kitY : m.kitY;
}

/** Lays out the children of a row or column container (`gap`, `padding`, `justify`, `align`, `grow`). */
function layoutChildren(n: INode, m: Meta): void {
  const row = m.layout === 1;
  const pad = m.padding;
  const mainPad0 = row ? pad[3] : pad[0];
  const mainPad1 = row ? pad[1] : pad[2];
  const crossPad0 = row ? pad[0] : pad[3];
  const crossPad1 = row ? pad[2] : pad[1];
  const autoMain = !(row ? m.userW : m.userH);
  const autoCross = !(row ? m.userH : m.userW);
  const gap = m.gap;

  const kids: { node: INode; meta: Meta }[] = [];
  for (const c of n.children as unknown as INode[]) {
    const cm = metas.get(c);
    if (!cm || cm.hidden) continue;
    kids.push({ node: c, meta: cm });
  }
  const baseMain = (cm: Meta) => (row ? (cm.grow > 0 ? (cm.userW ? cm.baseW : 0) : cm.w) : cm.grow > 0 ? (cm.userH ? cm.baseH : 0) : cm.h);
  const mainOf = (cm: Meta) => (row ? cm.w : cm.h);
  const crossOf = (cm: Meta) => (row ? cm.h : cm.w);

  let crossMax = 0;
  for (const k of kids) crossMax = Math.max(crossMax, crossOf(k.meta));
  const cross = autoCross ? crossMax + crossPad0 + crossPad1 : row ? m.h : m.w;
  const inner = cross - crossPad0 - crossPad1;

  let total = 0;
  let grow = 0;
  for (const k of kids) {
    total += baseMain(k.meta);
    grow += k.meta.grow;
  }
  total += gap * Math.max(0, kids.length - 1);
  const main = autoMain ? total + mainPad0 + mainPad1 : row ? m.w : m.h;
  let free = main - mainPad0 - mainPad1 - total;
  if (grow > 0) {
    const extra = Math.max(0, free);
    for (const k of kids) {
      if (!k.meta.grow) continue;
      const target = baseMain(k.meta) + (extra * k.meta.grow) / grow;
      if (row) setNodeSize(k.node, k.meta, target, k.meta.h);
      else setNodeSize(k.node, k.meta, k.meta.w, target);
    }
    free = 0;
  }

  let at = mainPad0;
  let between = gap;
  const count = kids.length;
  if (free > 0 && count > 0) {
    if (m.justify === "center") at += free / 2;
    else if (m.justify === "end") at += free;
    else if (m.justify === "space-between" && count > 1) between += free / (count - 1);
  }

  for (const k of kids) {
    let crossAt = crossPad0;
    const size = crossOf(k.meta);
    if (m.align === "center") crossAt += (inner - size) / 2;
    else if (m.align === "end") crossAt += inner - size;
    if (row) placeNode(k.node, k.meta, at, crossAt);
    else placeNode(k.node, k.meta, crossAt, at);
    at += mainOf(k.meta) + between;
  }

  if (autoMain || autoCross) {
    const w = row ? (autoMain ? main : m.w) : autoCross ? cross : m.w;
    const h = row ? (autoCross ? cross : m.h) : autoMain ? main : m.h;
    setNodeSize(n, m, w, h);
  }
  m.dirty &= ~DIRTY_LAYOUT;
}

function collectDirty(n: INode, depth: number, out: [number, INode, Meta][]): void {
  const m = metas.get(n);
  if (m) {
    if (m.dirty & DIRTY_LAYOUT) {
      if (m.layout) out.push([depth, n, m]);
      else m.dirty &= ~DIRTY_LAYOUT;
    }
    if (!(m.dirty & DIRTY_CHILD)) return;
    m.dirty &= ~DIRTY_CHILD;
  }
  for (const c of n.children as unknown as INode[]) collectDirty(c, depth + 1, out);
}

/** Lays out every dirty flex container under `root`, deepest first, up to `maxPasses`. */
export function runLayout(root: INode, maxPasses = 4): number {
  let count = 0;
  for (let pass = 0; pass < maxPasses; pass++) {
    const dirty: [number, INode, Meta][] = [];
    collectDirty(root, 0, dirty);
    if (!dirty.length) break;
    dirty.sort((a, b) => b[0] - a[0]);
    for (const [, n, m] of dirty) {
      if (!(m.dirty & DIRTY_LAYOUT)) continue;
      m.dirty &= ~DIRTY_LAYOUT;
      layoutChildren(n, m);
      count++;
    }
  }
  return count;
}

/** The node's box on the stage now, from the tree (animations and scale included). */
export function liveRect(n: INode): { x: number; y: number; w: number; h: number } {
  const nm = metas.get(n);
  let x = 0;
  let y = 0;
  let w = nm ? nm.w : n.w;
  let h = nm ? nm.h : n.h;
  for (let k: INode | null = n; k; k = k.parent) {
    const km = metas.get(k);
    const kw = km ? km.w : k.w;
    const kh = km ? km.h : k.h;
    const sx = k.scaleX ?? 1;
    const sy = k.scaleY ?? 1;
    const px = k.pivotX ?? 0.5;
    const py = k.pivotY ?? 0.5;
    x = k.x + kw * (1 - sx) * px + x * sx;
    y = k.y + kh * (1 - sy) * py + y * sy;
    w *= sx;
    h *= sy;
  }
  return { x, y, w, h };
}

/** Syncs a node's Lightning shader (`Rounded`, `Border`, `RoundedWithBorder`, or none) and `clipRadius`. */
export function syncShader(stage: Stage, node: INode, m: Meta): void {
  const b = m.border;
  const hasBorder = !!b && b.width > 0;
  const hasRadius = m.radius > 0;
  node.clipRadius = m.clip && hasRadius ? m.radius : 0;
  if (!hasBorder && !hasRadius) {
    node.shader = null as unknown as CoreShaderNode;
    return;
  }
  if (hasRadius && !hasBorder) {
    node.shader = stage.createShader("Rounded", { radius: m.radius }) as CoreShaderNode;
    return;
  }
  const align = b!.offset === undefined ? "inside" : "outside";
  const gap = b!.offset ?? 0;
  const color = toColor(b!.color, 0xffffffff);
  if (!hasRadius) {
    node.shader = stage.createShader("Border", { w: b!.width, color, align, gap }) as CoreShaderNode;
    return;
  }
  node.shader = stage.createShader("RoundedWithBorder", {
    radius: m.radius,
    "border-w": b!.width,
    "border-color": color,
    "border-align": align,
    "border-gap": gap,
  }) as CoreShaderNode;
}

/** A pointer event at a stage point: what the input layers hear. */
export interface StagePoint {
  /** Stage pixels. */
  x: number;
  y: number;
  /** The page's (CSS) pixels: a finger's slop is counted in them. */
  clientX: number;
  clientY: number;
  type: HostPointerType;
  /** Buttons held (a move with none is a hover). */
  buttons: number;
  shift: boolean;
}

/**
 * One layer of the pointer: the core's presses and clicks are layers, and each extension adds its
 * own. A press, a move or a release goes through them by `order`, lowest first, until one returns
 * `true` (it took it). A layer with nothing to do leaves out the handler.
 */
export interface PointerLayer {
  order: number;
  down?(p: StagePoint): boolean | void;
  move?(p: StagePoint): boolean | void;
  up?(p: StagePoint, canceled: boolean): boolean | void;
  /** The pointer left the stage. */
  leave?(): void;
  wheel?(p: StagePoint, e: WheelLike): boolean | void;
  /** A secondary press (a right click). True takes it: the page's own menu is not shown. */
  menu?(p: StagePoint): boolean | void;
}

/** What a wheel event carries. */
export interface WheelLike {
  deltaX: number;
  deltaY: number;
  deltaMode?: number;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  wheelDeltaX?: number;
  wheelDeltaY?: number;
}

/** A key as the page hands it over: real (from the remote or a keyboard) unless `isTrusted` is false. */
export interface DomKey {
  key: string;
  isTrusted?: boolean;
  preventDefault?(): void;
}

/** The internals of one adapter, which its extensions reach through `internalOf(adapter)`. */
export interface LightningInternal {
  stage: Stage;
  options: LightningOptions;
  app: INode;
  overlayRoot: INode;
  width(): number;
  height(): number;
  // --- focus ---
  focused(): INode | null;
  /** The focused node, reactive. */
  active: Accessor<INode | null>;
  /** A press under way is no click (a drag took it): its release presses nothing. */
  cancelClick(): void;
  /** Set by the extensions: forgets the focus last given, so a layout does not reveal it again (./reveal). */
  settle?(): void;
  /** Set by focus-entry: what the first key after a pointer scroll does first (./scroll). */
  keyEntry?(moved: Set<INode>, e: DomKey): boolean | void;
  focusNode(node: INode, reveal?: Reveal, instant?: boolean): boolean;
  entry(node: INode): INode | null;
  kitParent(node: INode): INode | null;
  canTakeFocus(node: INode): boolean;
  focusLook: Accessor<boolean>;
  setFocusLook(on: boolean): void;
  // --- nodes ---
  createBox(color?: number): INode;
  made(kind: Kind, props: Record<string, any>, node: INode): Meta;
  styleBox(node: INode, m: Meta, props: BoxProps & Record<string, any>): void;
  boxOf(kind: Kind): (props: Record<string, any>) => Element;
  // --- lists ---
  geometry(list: INode): ListGeometry;
  restingOffset(list: INode, child: INode): number | null;
  setOffset(list: INode, offset: number, animate?: boolean): void;
  position(list: INode): number;
  placeOf(node: INode, o: Orientation): number;
  rect(node: INode): { x: number; y: number; w: number; h: number };
  // --- input ---
  addLayer(layer: PointerLayer): () => void;
  addKeyLayer(fn: (e: DomKey) => boolean | void): () => void;
  pressableAt(x: number, y: number): INode | null;
  local(node: INode, x: number, y: number): { x: number; y: number };
  cursor: {
    set(cursor: string): void;
    hold(cursor?: string): void;
    clear(): void;
    area?: (x: number, y: number) => string;
  };
  reduced: Accessor<boolean>;
  animations(): number;
  frames(callback: (time: number) => void): () => void;
  hooks: {
    scrolled?(): void;
    laidOut?(list: INode): void;
    focused?(node: INode | null, byPointer: boolean): void;
    pointer?(options: PointerOptions): void;
  };
}

export type Reveal = "keys" | "show" | "none";

export interface ListGeometry {
  start: number;
  length: number;
  view: number;
  max: number;
  origin: number;
  end: number;
  trail: number;
  cut: boolean;
}

const internals = new WeakMap<object, LightningInternal>();
const KEY = "__lightning";

/** Records the internals of an adapter (the core does, once). */
export function setInternal(adapter: HostAdapter, internal: LightningInternal): void {
  internals.set(adapter, internal);
  (adapter as unknown as Record<string, unknown>)[KEY] = internal;
}

/** The internals of a lightning adapter, however many extensions copied it; throws for another adapter. */
export function internalOf(adapter: HostAdapter): LightningInternal {
  const found = internals.get(adapter) ?? ((adapter as unknown as Record<string, unknown>)[KEY] as LightningInternal | undefined);
  if (!found) throw new Error(`@tv-ui/adapter-lightning: an extension of this package was given the "${adapter.name}" adapter`);
  return found;
}

/** Whether `outer` is `node` or holds it. */
export const contains = (outer: INode, node: INode) => {
  for (let n: INode | null = node; n; n = n.parent) if (n === outer) return true;
  return false;
};

/** Drawn: neither it nor a parent is hidden or transparent. */
export function shown(node: INode): boolean {
  for (let n: INode | null = node; n; n = n.parent) {
    const m = metas.get(n);
    if (m?.hidden || n.alpha === 0) return false;
  }
  return true;
}

/**
 * Runs `start` whenever the adapter's pointer starts (`usePointer`, under its owner, so what it
 * returns is cleaned up with it): how an extension adds listeners of its own beside the canvas's.
 */
export function onPointer(internal: LightningInternal, start: (options: PointerOptions) => (() => void) | void): void {
  const previous = internal.hooks.pointer;
  internal.hooks.pointer = (options) => {
    previous?.(options);
    const stop = start(options);
    if (stop) onCleanup(stop);
  };
}
