// Where overlays go and when they open: the geometry of dialogs, sheets and anchored popups (a
// popover, a tooltip), their open state, and the tooltip's timing. Plain functions, no Solid and no
// renderer. Opt-in: `@tv-ui/core/overlay`, in an app only when it uses an overlay component.

/** A rectangle on the stage, in stage pixels. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

/** The side of its anchor a popup opens on. */
export type Side = "top" | "bottom" | "left" | "right";

/** How a popup lines up with its anchor along that side: its start edges, centers or end edges. */
export type Align = "start" | "center" | "end";

/** The edge of the screen a sheet slides in from. */
export type SheetSide = "left" | "right" | "top" | "bottom";

/**
 * Why an overlay closes: Back or Escape, a press outside it, a timer, its × button (`"dismiss"`), or
 * the app (a button, `open` turned off).
 */
export type CloseReason = "back" | "outside" | "timeout" | "dismiss" | "close";

const OPPOSITE: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" };

const clamp = (value: number, min: number, max: number) => (max < min ? min : Math.min(max, Math.max(min, value)));

export interface PlaceOptions {
  /** What it opens next to: a trigger's bounds, or a point (a size of 0). */
  anchor: Rect;
  /** The popup's own size. */
  size: Size;
  /** Default `"bottom"`. */
  side?: Side;
  /** Default `"center"`. */
  align?: Align;
  /** Space between the anchor and the popup. Default 0. */
  offset?: number;
  /** The area it must stay inside: the stage, or a pane of it. */
  boundary: Rect;
  /** Space kept from the boundary's edges. Default 0. */
  margin?: number;
  /** Opens on the other side when it does not fit on `side` and fits better there. Default `true`. */
  flip?: boolean;
}

export interface Placement {
  x: number;
  y: number;
  /** The side it opened on, after a flip. */
  side: Side;
  /**
   * Where the anchor's center is along the popup's edge that faces it, from the popup's own start
   * (left or top): where an arrow points from. Kept inside the popup.
   */
  arrow: number;
}

/**
 * Places a popup beside an anchor: on `side`, lined up by `align`, `offset` away. It flips to the
 * opposite side when it does not fit and the other side has more room, then is moved (never
 * resized) to stay inside the boundary.
 */
export function placeAnchored(options: PlaceOptions): Placement {
  const { anchor, size, boundary } = options;
  const offset = options.offset ?? 0;
  const margin = options.margin ?? 0;
  const align = options.align ?? "center";
  let side = options.side ?? "bottom";
  const room = (s: Side) => {
    switch (s) {
      case "top":
        return anchor.y - offset - (boundary.y + margin);
      case "bottom":
        return boundary.y + boundary.height - margin - (anchor.y + anchor.height + offset);
      case "left":
        return anchor.x - offset - (boundary.x + margin);
      case "right":
        return boundary.x + boundary.width - margin - (anchor.x + anchor.width + offset);
    }
  };
  const vertical = (s: Side) => s === "top" || s === "bottom";
  const need = (s: Side) => (vertical(s) ? size.height : size.width);
  if ((options.flip ?? true) && room(side) < need(side) && room(OPPOSITE[side]) > room(side)) side = OPPOSITE[side];

  const lineUp = (start: number, length: number, own: number) =>
    align === "start" ? start : align === "end" ? start + length - own : start + (length - own) / 2;
  let x: number;
  let y: number;
  if (vertical(side)) {
    x = lineUp(anchor.x, anchor.width, size.width);
    y = side === "top" ? anchor.y - offset - size.height : anchor.y + anchor.height + offset;
  } else {
    y = lineUp(anchor.y, anchor.height, size.height);
    x = side === "left" ? anchor.x - offset - size.width : anchor.x + anchor.width + offset;
  }
  x = clamp(x, boundary.x + margin, boundary.x + boundary.width - margin - size.width);
  y = clamp(y, boundary.y + margin, boundary.y + boundary.height - margin - size.height);
  const arrow = vertical(side)
    ? clamp(anchor.x + anchor.width / 2 - x, 0, size.width)
    : clamp(anchor.y + anchor.height / 2 - y, 0, size.height);
  return { x: Math.round(x), y: Math.round(y), side, arrow: Math.round(arrow) };
}

/**
 * A dialog's box on the stage: its size capped to the stage less `margin` on every side, centered,
 * or at `top` from the stage's top when given.
 */
export function centerRect(size: Size, stage: Size, margin = 0, top?: number): Rect {
  const width = Math.min(size.width, Math.max(0, stage.width - 2 * margin));
  const height = Math.min(size.height, Math.max(0, stage.height - 2 * margin - (top === undefined ? 0 : Math.max(0, top - margin))));
  const x = Math.round((stage.width - width) / 2);
  const y = top === undefined ? Math.round((stage.height - height) / 2) : Math.round(Math.max(margin, top));
  return { x, y, width, height };
}

/**
 * A sheet's box: along the whole of `side`'s edge, `size` deep (capped to the stage). `hidden` gives
 * the box just off that edge, where it slides in from.
 */
export function sheetRect(side: SheetSide, size: number, stage: Size, hidden = false): Rect {
  const horizontal = side === "left" || side === "right";
  const depth = Math.min(size, horizontal ? stage.width : stage.height);
  const width = horizontal ? depth : stage.width;
  const height = horizontal ? stage.height : depth;
  let x = side === "right" ? stage.width - depth : 0;
  let y = side === "bottom" ? stage.height - depth : 0;
  if (hidden) {
    if (side === "left") x = -depth;
    else if (side === "right") x = stage.width;
    else if (side === "top") y = -depth;
    else y = stage.height;
  }
  return { x, y, width, height };
}

/** Open state that is controlled when `props.open` is set, else held by the overlay. */
export interface DisclosureProps {
  /** Controlled: the overlay shows while it is true, and changes only through `onOpenChange`. */
  open?: boolean;
  /** Uncontrolled: whether it starts open. */
  defaultOpen?: boolean;
  /** Called with the next state, and why it closes. */
  onOpenChange?: (open: boolean, reason?: CloseReason) => void;
}

/** Where an uncontrolled overlay keeps its state: a signal in Solid, a field elsewhere. */
export interface DisclosureCell {
  get(): boolean;
  set(open: boolean): void;
}

export interface Disclosure {
  open(): boolean;
  /** Reports the change through `onOpenChange`, and keeps it when uncontrolled. Nothing when it is already so. */
  set(open: boolean, reason?: CloseReason): void;
}

/** Open and closed, like {@link toggleState} for toggles: `props` is read live. */
export function disclosureState(props: DisclosureProps, cell: DisclosureCell): Disclosure {
  const open = () => props.open ?? cell.get();
  return {
    open,
    set(next, reason) {
      if (next === open()) return;
      if (props.open === undefined) cell.set(next);
      props.onOpenChange?.(next, next ? undefined : reason);
    },
  };
}

/** Defaults for tooltips: wait before showing, stay a moment after leaving, and skip the wait while moving between triggers. */
export const TOOLTIP_DELAY = 500;
export const TOOLTIP_CLOSE_DELAY = 150;
export const TOOLTIP_SKIP_DELAY = 300;

/**
 * How long a tooltip waits before it shows: `delay`, or nothing when another tooltip closed less
 * than `skipDelay` ago (moving along a row of buttons shows each one's at once).
 */
export function tooltipDelay(now: number, lastClosedAt: number, delay = TOOLTIP_DELAY, skipDelay = TOOLTIP_SKIP_DELAY): number {
  return now >= lastClosedAt && now - lastClosedAt < skipDelay ? 0 : delay;
}
