// The nodes the kit draws with on @tv-stack/renderer, and what it reads of them. No Solid and no focus:
// `@tv-ui/adapter-tvstack/node` is what a binding for another framework (@tv-ui/react) shares with the
// adapter.
import { Node } from "@tv-stack/renderer";
import type { RingBorder } from "@tv-ui/core";

/** Where a node starts in its parent's space: where its parent's row or column puts it (`_lx`, `_ly`) plus its own `x`, `y`. */
export const startOf = (n: Node, vertical: boolean) => (vertical ? n._y + n._ly : n._x + n._lx);

/**
 * A node the kit made. The renderer's row or column puts a child at `_lx`/`_ly` and adds the
 * child's own `x`/`y` to it. The kit's contract keeps a box's own offset across the line only (a box
 * in a column keeps its `x`, one in a row its `y`); along the line the line alone places it. So the
 * kit's `x` and `y` are kept in `kitX`/`kitY`, and the node's own are set from them for its parent.
 */
export class KitNode extends Node {
  declare kitX: number;
  declare kitY: number;
  /** An outer ring (a border with an `offset`), and the node that draws it outside this one's box. */
  declare outer: RingBorder | null;
  declare ring: Node | null;
  constructor() {
    super();
    this.kitX = this.kitY = 0;
    this.outer = this.ring = null;
  }
  /**
   * Draws a border: inside the box (the renderer's own), or outside it as a ring. The renderer
   * draws borders inside only, so an outer one is a child node outside the layout (`absolute`),
   * its own border drawn inside its box, which reaches `offset + width` past this node's edge. It is
   * not one of Solid's children (they are kept in the binding's own list), so JSX never moves it.
   */
  setBorder(border: RingBorder | null): void {
    const outer = border?.offset !== undefined;
    this.border = outer ? null : (border ?? null);
    this.outer = outer ? border : null;
    if (outer && !this.ring) {
      this.ring = new Node();
      this.ring.absolute = true;
    }
    this.syncRing();
  }
  syncRing(): void {
    const ring = this.ring;
    if (!ring) return;
    const b = this.outer;
    ring.hidden = !b || !b.width;
    if (!b || !b.width) return;
    if (ring.parent !== this) this.insert(ring, this.children[0]);
    const out = b.offset! + b.width;
    ring.x = ring.y = -out;
    ring.setSize(this._w + 2 * out, this._h + 2 * out);
    ring.radius = this._radius ? this._radius + out : 0;
    ring.border = { width: b.width, color: b.color };
  }
  override setSize(w: number, h: number): void {
    super.setSize(w, h);
    if (this.ring) this.syncRing();
  }
  override get radius(): number {
    return this._radius;
  }
  override set radius(v: number) {
    super.radius = v;
    if (this.ring) this.syncRing();
  }
  // In a row or column the node's own offset is the kit's across the line, none along it; elsewhere
  // it is the value set (a transition sets each step).
  override get x(): number {
    return this._x;
  }
  override set x(v: number) {
    const l = this.parent?._layout;
    super.x = l === 1 ? 0 : l === 2 ? this.kitX : v;
  }
  override get y(): number {
    return this._y;
  }
  override set y(v: number) {
    const l = this.parent?._layout;
    super.y = l === 2 ? 0 : l === 1 ? this.kitY : v;
  }
  /** A row or column puts the node (or a parent stops being one): its own offset follows (see `x`, `y`). */
  override place(x: number, y: number): void {
    super.place(x, y);
    this.x = this.kitX;
    this.y = this.kitY;
  }
}

/** Whether `outer` is `node` or holds it. */
export const contains = (outer: Node, node: Node) => {
  for (let n: Node | null = node; n; n = n.parent) if (n === outer) return true;
  return false;
};

/** Drawn: neither it nor a parent is hidden or transparent. */
export function shown(node: Node): boolean {
  for (let n: Node | null = node; n; n = n.parent) if (n._hidden || n._alpha === 0) return false;
  return true;
}
