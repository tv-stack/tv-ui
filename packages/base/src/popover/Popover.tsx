import { children, createMemo, createSignal, omit, untrack, type Element } from "solid-js";
import { placeAnchored, type Align, type CloseReason, type DisclosureProps, type Placement, type Rect, type Side } from "@tv-ui/core/overlay";
import { type OmitProps, useActiveNode, useBounds, useViewport, type HostLayout, type HostNode, type Motion } from "../host";
import { Layer, OverlayProvider, createDisclosure, createPresence, firstHostNode, type LayerProps, type OverlayControl } from "../overlay";
import { microtask } from "@tv-ui/core";

/** What a popover's `trigger` gets. */
export interface PopoverTriggerControl {
  /** Opens it next to the node that has focus (the trigger that was pressed). */
  open(): void;
  close(): void;
  /** Opens it, or closes it when it is open. */
  toggle(): void;
  /** Opens it at a point on the stage (a right click), in place of next to the trigger. */
  openAt(x: number, y: number): void;
  opened(): boolean;
}

export interface PopoverProps
  extends
    DisclosureProps,
    OmitProps<LayerProps, "x" | "y" | "width" | "height" | "autoHeight" | "offset" | "active" | "onBack" | "onPressOutside" | "scrim" | "scrimAlpha" | "scrimTransition" | "children"> {
  /** What opens it, drawn in place: a button that calls `toggle`. */
  trigger?: (control: PopoverTriggerControl) => Element;
  /** The node it opens next to. Default: the node that had focus when it opened (its trigger). */
  anchor?: HostNode;
  /** A stage point to open at, in place of an anchor node. */
  point?: { x: number; y: number };
  /** The side of the anchor it opens on. Default `"bottom"`. */
  side?: Side;
  /** How it lines up with the anchor. Default `"start"`. */
  align?: Align;
  /** Space between the anchor and the popover. Default 12. */
  offset?: number;
  /** Opens on the other side when there is no room. Default `true`. */
  flip?: boolean;
  /** The area it stays inside, on the stage. Default: the whole stage. */
  boundary?: Rect;
  /** Space kept from the boundary's edges. Default 24. */
  margin?: number;
  /** Default 480. */
  width?: number;
  /** Default: its content's. */
  height?: number;
  /** Back or Escape closes it. Default `true`. */
  closeOnBack?: boolean;
  /** A press anywhere outside it closes it. Default `true`. */
  closeOnPressOutside?: boolean;
  /** Return `false` to keep it open. */
  onBeforeClose?: (reason: CloseReason) => boolean | void;
  onClose?: (reason: CloseReason) => void;
  /** Called with where it went: the side it opened on (after a flip) and where an arrow would point. */
  onPlacement?: (placement: Placement) => void;
  /** The arrows cannot leave it. Default `true`. */
  trap?: boolean;
  /** Its fade in and out. Default: none. */
  motion?: Motion;
  children?: Element;
}

// A press outside that closed a popover, and the trigger press right behind it: not a reopen.
const REOPEN_GUARD = 300;

/**
 * An unstyled popover: a panel next to its trigger (or a point), above the app, with no scrim. It
 * takes the remote's focus when it opens (itself, when it has nothing focusable, so Back still
 * reaches it), keeps the arrows inside, and closes on Back, Escape or a press anywhere outside it;
 * focus then goes back to the trigger. It flips to the other side, and moves, to stay on the stage.
 */
export function Popover(props: PopoverProps): Element {
  const viewport = useViewport();
  const bounds = useBounds();
  const activeNode = useActiveNode();
  const disclosure = createDisclosure({
    get open() {
      return props.open;
    },
    get defaultOpen() {
      return props.defaultOpen;
    },
    onOpenChange: (open, reason) => {
      props.onOpenChange?.(open, reason);
      if (!open) props.onClose?.(reason ?? "close");
    },
  });
  const presence = createPresence(disclosure.open, () => props.motion?.duration ?? 0);
  const [anchorRect, setAnchorRect] = createSignal<Rect | null>(null);
  const [height, setHeight] = createSignal(0);
  let closedOutsideAt = -Infinity;

  const measureAnchor = () => {
    const node = props.anchor ?? activeNode();
    const b = node ? bounds(node) : null;
    setAnchorRect(b ?? { x: 0, y: 0, width: 0, height: 0 });
  };
  const open = () => {
    if (Date.now() - closedOutsideAt < REOPEN_GUARD) return;
    if (!props.point) measureAnchor();
    disclosure.set(true);
  };
  const close = (reason: CloseReason = "close") => {
    if (reason === "back" && props.closeOnBack === false) return;
    if (reason === "outside" && props.closeOnPressOutside === false) return;
    if (props.onBeforeClose?.(reason) === false) return;
    if (reason === "outside") closedOutsideAt = Date.now();
    disclosure.set(false, reason);
  };
  const control: OverlayControl = { close };
  // Opened from outside (`open`, `defaultOpen`): measure the anchor as it mounts.
  if (untrack(disclosure.open)) microtask(() => !props.point && untrack(anchorRect) === null && measureAnchor());

  const placement = createMemo(() => {
    const p = props.point;
    const anchor = p ? { x: p.x, y: p.y, width: 0, height: 0 } : (anchorRect() ?? { x: 0, y: 0, width: 0, height: 0 });
    const v = viewport();
    const size = { width: props.width ?? 480, height: props.height ?? height() };
    const placed = placeAnchored({
      anchor,
      size,
      side: props.side ?? "bottom",
      align: props.align ?? "start",
      offset: props.offset ?? 12,
      flip: props.flip ?? true,
      boundary: props.boundary ?? { x: 0, y: 0, width: v.width, height: v.height },
      margin: props.margin ?? 24,
    });
    return { ...placed, ...size };
  });
  const rest = omit(
    props,
    "open",
    "defaultOpen",
    "onOpenChange",
    "trigger",
    "anchor",
    "point",
    "side",
    "align",
    "offset",
    "flip",
    "boundary",
    "margin",
    "width",
    "height",
    "closeOnBack",
    "closeOnPressOutside",
    "onBeforeClose",
    "onClose",
    "onPlacement",
    "returnFocusTo",
    "motion",
    "children",
  );
  const motion = () => props.motion ?? { duration: 0 };
  const trigger = children(() =>
    props.trigger?.({
      open,
      close: () => close(),
      toggle: () => (untrack(disclosure.open) ? close() : open()),
      openAt: (x, y) => {
        setAnchorRect({ x, y, width: 0, height: 0 });
        disclosure.set(true);
      },
      opened: disclosure.open,
    }),
  );
  // Opened with the screen (`defaultOpen`), before anything had focus: focus goes to the anchor or the trigger when it closes.
  const returnFocusTo = () => props.returnFocusTo?.() ?? props.anchor ?? firstHostNode(untrack(trigger));
  return (
    <>
      {trigger()}
      {presence.mounted() && (
        <OverlayProvider control={control}>
          <Layer
            direction="column"
            {...rest}
            x={placement().x}
            y={placement().y}
            width={placement().width}
            height={placement().height}
            autoHeight={props.height === undefined}
            onLayout={(l: HostLayout) => {
              setHeight(l.height);
              props.onPlacement?.(untrack(placement));
              props.onLayout?.(l);
            }}
            active={disclosure.open()}
            returnFocusTo={returnFocusTo}
            trap={props.trap ?? true}
            onBack={() => close("back")}
            onPressOutside={() => close("outside")}
            alpha={!props.motion || presence.shown() ? 1 : 0}
            transition={props.motion ? { alpha: motion(), ...props.transition } : props.transition}
          >
            {props.children}
          </Layer>
        </OverlayProvider>
      )}
    </>
  );
}
