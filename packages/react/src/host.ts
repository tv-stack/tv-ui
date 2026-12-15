// The host: kit nodes on @tv-stack/renderer, remote keys and focus. No framework here: a binding makes
// nodes, gives them props and puts them in place, then calls `commit`; ./reconciler does it for React,
// and another framework's custom renderer can call the same functions.
//
// The focus model is the kit's: a focused node, lists that move it with the arrows along their axis,
// remember the child it was on, and scroll to keep it in view. The key names, the moves and the scroll
// math are @tv-ui/core's.
import { Node, runLayout, type Renderer } from "@tv-stack/renderer";
import { createAnimator, type Animator } from "@tv-stack/renderer/animation";
import { KitNode, contains, startOf } from "@tv-ui/adapter-tvstack/node";
import { listExtent, listOffset, listStep, nextListIndex, toHostKey, type Direction, type HostKeyEvent, type KeyLike, type ListExtent, type Orientation } from "@tv-ui/core";
import type { BoxProps, BoxStyle, FocusableProps, ListProps, TextProps } from "./props";

/** What the host needs of a renderer: a `Renderer`, or a stand-in with these (tests run without WebGL). */
export type Stage = Pick<Renderer, "root" | "width" | "height" | "addTicker" | "requestFrame"> & { readonly canvas?: HTMLCanvasElement };

export type Kind = "box" | "text" | "focusable" | "list";
type Props = BoxProps & FocusableProps & Omit<ListProps, "children"> & Omit<TextProps, "children">;

export interface HostOptions {
  /** The font of a Text without one. Default `sans-serif` at 30. */
  fontFamily?: string;
  fontSize?: number;
  /** Eases a list's scroll. Default `true`, unless the platform asks for less motion. */
  animate?: boolean;
  /** How long a list scrolls to its focused child, in ms. Default 250. */
  scrollDuration?: number;
}

/** A list's content: the row or column that scrolls. A list without a size takes its content's. */
class Content extends Node {
  override setSize(w: number, h: number): void {
    super.setSize(w, h);
    const list = this.parent as TvNode | null;
    if (list) list.setSize(list._userW ? list._w : w, list._userH ? list._h : h);
  }
}

/** A node of the host: what a `ref` gives. Read it freely; change it through its props. */
export class TvNode extends KitNode {
  declare readonly kind: Kind;
  /** The host that made it. */
  declare readonly host: Host;
  declare props: Props;
  /** Holds the focus. */
  declare focused: boolean;
  /** Taken off the screen by its binding, whatever its props say. */
  declare suspended: boolean;
  /** The style last drawn, by key. */
  declare shown: Record<string, unknown>;
  /** A list: the node its children are in. */
  declare content: Content | null;
  /** A list: the child the focus is on or comes back to. */
  declare selected: number;
  declare selectedNode: Node | null;
  /** A list: how far its content is, or is going to be, scrolled. */
  declare offset: number;
  declare vertical: boolean;
  constructor(host: Host, kind: Kind, props: Props) {
    super();
    const self = this as { host: Host; kind: Kind };
    self.host = host;
    self.kind = kind;
    this.props = props;
    this.focused = this.suspended = false;
    this.shown = {};
    this.content = null;
    this.selected = props.selected ?? 0;
    this.selectedNode = null;
    this.offset = 0;
    this.vertical = props.orientation === "vertical";
    if (kind === "list") {
      const content = (this.content = new Content());
      content.layout = this.vertical ? "column" : "row";
      // A translate layer: its scroll moves the children on the GPU without writing their quads again.
      content.layer = true;
      this.insert(content);
    }
  }
  /** Its children, a list's being the ones in its content. The ring of a focus border is not one. */
  get kids(): readonly TvNode[] {
    const all = (this.content ?? this).children;
    return (this.ring?.parent === this ? all.filter((n) => n !== this.ring) : all) as TvNode[];
  }
}

export interface Host {
  /** The node the app goes in. */
  readonly app: TvNode;
  createNode(kind: Kind, props: object): TvNode;
  /** Gives `node` its new props. */
  update(node: TvNode, props: object): void;
  /** Puts `child` in `parent`, at the end or before another child. A child already in the tree moves, and keeps the focus. */
  insert(parent: TvNode, child: TvNode, before?: TvNode | null): void;
  remove(parent: TvNode, child: TvNode): void;
  /** Takes a node off the screen, or puts it back, whatever its props say. */
  suspend(node: TvNode, on: boolean): void;
  /** A batch of changes is in: the lists keep their selected child, and a focus whose node went finds a place. */
  commit(): void;
  /** The focused node. */
  focused(): TvNode | null;
  /** Gives `node` the focus: a list hands it to its selected child, a box to its first focusable. `instant` scrolls without easing. */
  focus(node: TvNode, options?: { instant?: boolean }): boolean;
  /** A key, as the page or a test hands it over. Returns whether something took it. */
  key(event: KeyLike): boolean;
  /** Takes the app off the stage. */
  destroy(): void;
}

const STYLE = ["x", "y", "width", "height", "direction", "gap", "padding", "justify", "align", "grow", "color", "radius", "border", "alpha", "scale", "clip", "hidden"] as const satisfies readonly (keyof BoxStyle)[];
// What a key goes back to when neither the props nor a state set it.
const DEFAULTS: Record<string, unknown> = { direction: null, gap: 0, justify: "start", align: "start", grow: 0, color: 0, radius: 0, alpha: 1, scale: 1, clip: false };
const LINE = new Set(["gap", "padding", "justify", "align"]);
const DIRECTIONS: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

/** A style value that did not change: borders and paddings are often written in place, new on every render. */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  for (const k in x) if (x[k] !== y[k]) return false;
  for (const k in y) if (!(k in x)) return false;
  return true;
}

function sides(value: BoxStyle["padding"]): [number, number, number, number] {
  if (!value || typeof value === "number") return [value || 0, value || 0, value || 0, value || 0];
  return value.length === 2 ? [value[0], value[1], value[0], value[1]] : [value[0], value[1], value[2], value[3]];
}

const textOf = (children: unknown): string => (Array.isArray(children) ? children.map(textOf).join("") : children == null || typeof children === "boolean" ? "" : String(children));

export function createHost(stage: Stage, options: HostOptions = {}): Host {
  let focused: TvNode | null = null;
  // Where to look for a place for the focus when its node went.
  let lost: TvNode | null = null;
  const changed = new Set<TvNode>();

  const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let animator: Animator | undefined;

  // --- style ---

  function draw(node: TvNode): void {
    const { props, shown } = node;
    if (node.kind === "text") return drawText(node);
    const style = props.style;
    const focus = node.focused ? style?.$focus : undefined;
    const disabled = props.disabled ? style?.$disabled : undefined;
    for (const key of STYLE) {
      const value = disabled?.[key] ?? focus?.[key] ?? props[key] ?? style?.[key];
      if (same(value, shown[key])) continue;
      shown[key] = value;
      set(node, key, value);
    }
    const src = props.src ?? null;
    if (src !== node.src) {
      node.src = src;
      // Its color is not its image's background: nothing shows until the image is in.
      node.color = src ? 0 : (props.color ?? style?.color ?? 0);
    }
    const hidden = node.suspended || !!shown.hidden;
    if (hidden !== node.hidden) node.hidden = hidden;
  }

  function set(node: TvNode, key: (typeof STYLE)[number], value: unknown): void {
    switch (key) {
      case "x":
        node.x = node.kitX = (value as number) ?? 0;
        return;
      case "y":
        node.y = node.kitY = (value as number) ?? 0;
        return;
      case "width":
      case "height":
        if (value === undefined) {
          // Its children's size again, once they are laid out.
          if (key === "width") node._userW = false;
          else node._userH = false;
          (node.content ?? node).markLayout();
        } else {
          node[key] = value as number;
          if (node.content) node.content[key] = value as number;
        }
        return;
      case "border":
        node.setBorder((value as BoxStyle["border"]) ?? null);
        return;
      case "hidden":
        return;
      case "color":
        if (node.src) return;
        break;
      case "direction":
        if (node.content) return;
        node.layout = (value as "row" | "column") ?? null;
        return;
    }
    const into = node.content && LINE.has(key) ? node.content : node;
    (into as unknown as Record<string, unknown>)[key] = key === "padding" ? sides(value as BoxStyle["padding"]) : (value ?? DEFAULTS[key]);
  }

  function drawText(node: TvNode): void {
    const p = node.props;
    node.x = node.kitX = p.x ?? 0;
    node.y = node.kitY = p.y ?? 0;
    if (p.width !== undefined) node.w = p.width;
    // Set before the text: each of these lays a text out again once it is on the stage.
    node.fontFamily = p.fontFamily ?? options.fontFamily ?? "sans-serif";
    node.fontSize = p.fontSize ?? options.fontSize ?? 30;
    node.lineHeight = p.lineHeight ?? 0;
    node.maxLines = p.maxLines ?? 0;
    node.color = p.color ?? 0xffffffff;
    node.alpha = p.alpha ?? 1;
    node.hidden = node.suspended;
    node.text = textOf(p.children);
  }

  // --- lists ---

  const size = (n: Node, v: boolean) => (v ? n._h : n._w);
  const listAbove = (n: Node): TvNode | null => {
    for (let p = n.parent; p; p = p.parent) if ((p as TvNode).content) return p as TvNode;
    return null;
  };

  /** Where `node` starts on the stage along `v`, once the lists around it get where they are going. */
  function placeOf(node: Node, v: boolean): number {
    let at = 0;
    for (let n: Node | null = node; n && n !== stage.root; n = n.parent) {
      const list = n.parent as TvNode | null;
      at += list?.content === n && list.vertical === v ? -list.offset : startOf(n, v);
    }
    return at;
  }

  function extentOf(list: TvNode): ListExtent {
    runLayout(stage.root);
    const v = list.vertical;
    const kids = list.content!.children;
    const last = kids[kids.length - 1];
    const origin = placeOf(list, v);
    let clip = list.parent;
    while (clip && !clip._clip) clip = clip.parent;
    const end = clip ? placeOf(clip, v) + size(clip, v) : v ? stage.height : stage.width;
    const length = last ? startOf(last, v) + size(last, v) + list.content!._padding[v ? 2 : 1] : 0;
    // Against the stage, a list leaves after its last child the inset it has before its first.
    return listExtent(size(list, v), kids[0] ? startOf(kids[0], v) : 0, length, origin, end, clip ? 0 : Math.max(0, origin));
  }

  /** Scrolls `list` for `child`: as its arrows do, or (`hiddenOnly`) only when part of it is out of view. */
  function reveal(list: TvNode, child: Node, hiddenOnly: boolean, ease: boolean): void {
    const mode = list.props.scroll ?? "auto";
    if (mode === "none") return;
    const extent = extentOf(list);
    if (extent.view <= 0) return;
    const v = list.vertical;
    const at = startOf(child, v);
    const long = size(child, v);
    if (hiddenOnly && at >= list.offset - 0.5 && at + long <= list.offset + extent.view + 0.5) return;
    const offset = listOffset(mode, list.offset, at, long, child === list.content!.children[0], extent);
    if (offset === list.offset) return;
    list.offset = offset;
    const axis = v ? "y" : "x";
    const content = list.content!;
    if (ease && options.animate !== false && !still && "canvas" in stage) {
      animator = animator || createAnimator(stage as Renderer);
      animator.tween(content, { [axis]: -offset }, { duration: options.scrollDuration ?? 250 });
    } else {
      animator?.stop(content, axis);
      content[axis] = -offset;
    }
  }

  function select(list: TvNode, index: number): void {
    list.selected = index;
    list.selectedNode = list.content!.children[index] ?? null;
  }

  // --- focus ---

  const canTakeFocus = (n: TvNode): boolean => !n._hidden && (n.kind === "focusable" ? !n.props.disabled : n.kind !== "text" && n.kids.some(canTakeFocus));

  /** Where focus given to `node` lands: itself, a list's selected child, a box's first focusable. */
  function entry(node: TvNode): TvNode | null {
    if (!canTakeFocus(node)) return null;
    if (node.kind === "focusable") return node;
    const kids = node.kids;
    const chosen = node.content && kids[node.selected];
    const inside = chosen ? entry(chosen) : null;
    if (inside) return inside;
    for (const kid of kids) {
      const found = entry(kid);
      if (found) return found;
    }
    return null;
  }

  function setFocus(node: TvNode | null, byKey: boolean, ease: boolean): void {
    const previous = focused;
    if (node === previous) return;
    focused = node;
    if (previous) {
      previous.focused = false;
      draw(previous);
    }
    if (node) {
      node.focused = true;
      draw(node);
      // Every list around it selects the child that holds it: the next arrow goes on from there.
      let child: Node = node;
      for (let n: Node | null = node.parent; n; n = n.parent) {
        const list = n.parent as TvNode | null;
        if (list?.content !== n) {
          child = n;
          continue;
        }
        const index = n.children.indexOf(child);
        const moved = index !== list.selected;
        select(list, index);
        if (moved) list.props.onSelectedChange?.(index);
        reveal(list, child, !byKey || !moved, ease);
        child = n = list;
      }
    }
    previous?.props.onFocusChange?.(false);
    node?.props.onFocusChange?.(true);
  }

  function give(node: TvNode, byKey = false, ease = true): boolean {
    const target = entry(node);
    if (target) setFocus(target, byKey, ease);
    return !!target;
  }

  function move(list: TvNode, direction: Direction): boolean {
    const step = listStep(list.vertical ? "vertical" : ("horizontal" satisfies Orientation), direction);
    if (!step) return false;
    const kids = list.kids;
    const at = kids.findIndex((k) => contains(k, focused!));
    const next = nextListIndex({ count: kids.length, from: at >= 0 ? at : list.selected, step, wrap: !!list.props.wrap, enabled: (i) => canTakeFocus(kids[i]!) });
    return next !== null && give(kids[next]!, true);
  }

  function key(e: KeyLike): boolean {
    if (!focused) return false;
    const event: HostKeyEvent = toHostKey(e);
    const { props } = focused;
    if (!props.disabled && props.onKeyDown?.(event) === true) return true;
    if (event.key === "Enter") {
      if (!props.disabled) props.onPress?.();
      return true;
    }
    const direction = DIRECTIONS[event.key];
    if (!direction) return false;
    for (let list = listAbove(focused); list; list = listAbove(list)) if (move(list, direction)) return true;
    return false;
  }

  // --- the tree ---

  const onStage = (node: Node) => contains(app, node);
  const visible = (node: Node) => {
    for (let n: Node | null = node; n; n = n.parent) if (n._hidden) return false;
    return true;
  };

  const host = {
    createNode(kind, props) {
      const node = new TvNode(host, kind, props as Props);
      if (kind !== "text") {
        node.onLoad = (_, size) => node.props.onLoad?.(size);
        node.onError = (_, error) => node.props.onError?.(error);
      }
      draw(node);
      return node;
    },
    update(node, props) {
      const before = node.props;
      node.props = props as Props;
      if (node.content && node.props.selected !== before.selected && node.props.selected !== undefined) select(node, node.props.selected);
      draw(node);
    },
    insert(parent, child, before) {
      // A ring stays first, under the children: an append goes after it, an insert before its own sibling.
      (parent.content ?? parent).insert(child, before);
      if (parent.content) changed.add(parent);
    },
    remove(parent, child) {
      if (focused && contains(child, focused)) lost = parent;
      (parent.content ?? parent).remove(child);
      if (parent.content) changed.add(parent);
    },
    suspend(node, on) {
      node.suspended = on;
      draw(node);
    },
    commit() {
      for (const list of changed) {
        const kids = list.content!.children;
        const at = list.selectedNode ? kids.indexOf(list.selectedNode) : -1;
        if (at >= 0) list.selected = at;
        // Its child went: the one that took its place, or the last.
        else if (list.selectedNode) select(list, Math.max(0, Math.min(list.selected, kids.length - 1)));
        if (focused && contains(list, focused) && onStage(list)) reveal(list, kids[list.selected]!, true, false);
      }
      changed.clear();
      if (focused && (!onStage(focused) || !visible(focused))) {
        // The nearest list or box still on the stage with somewhere to put it.
        let from: Node | null = lost ?? focused.parent;
        while (from && (!onStage(from) || !visible(from) || (from as TvNode).kind === undefined || !give(from as TvNode))) from = from.parent;
        if (!from) setFocus(null, false, false);
      }
      lost = null;
    },
    focused: () => focused,
    focus: (node, opts) => give(node, false, !opts?.instant),
    key,
    destroy() {
      stage.root.remove(app);
      stage.requestFrame();
    },
  } as Host & { app: TvNode };
  const app = (host.app = new TvNode(host, "box", {}));
  stage.root.insert(app);
  return host;
}
