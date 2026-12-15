import { createMemo, createSignal, omit, onCleanup, untrack, type Element } from "solid-js";
import { clampSplitSize, splitPaneLabel, splitPaneSizes, stepSplitSize, type Orientation } from "@tv-ui/core";
import {
  Box,
  Focusable,
  useAnnounce,
  useBounds,
  useCursor,
  useFocusVisible,
  type BoxProps,
  type BoxStyleSheet,
  type HostKeyEvent,
  type HostLayout,
  type HostNode,
  type HostPointerEvent,
  type HostPointerUpEvent,
  type OmitProps,
} from "../host";

/** State passed to a custom split handle renderer. */
export interface SplitPaneHandleState {
  dragging: boolean;
  focused: boolean;
  orientation: Orientation;
}

export interface SplitPaneProps extends OmitProps<BoxProps, "children" | "direction"> {
  /** `"horizontal"` puts panes side by side (col-resize); `"vertical"` stacks them (row-resize). Read once. Default `"horizontal"`. */
  orientation?: Orientation;
  /** Controlled size of the first pane, in stage pixels. */
  size?: number;
  /** Initial size of the first pane when uncontrolled. Default: half the available space. */
  defaultSize?: number;
  /** Called continuously as the divider is dragged or stepped with the keyboard. */
  onSizeChange?: (size: number) => void;
  /** Minimum size of the first pane. Default `0`. */
  minSize?: number;
  /** Maximum size of the first pane. Default `Infinity`. */
  maxSize?: number;
  /** Minimum size kept for the second pane. Default `0`. */
  minSecondSize?: number;
  /** Thickness of the draggable divider, in stage pixels. Default `8`. */
  handleSize?: number;
  /** Pixels moved per arrow key press. Default `16`. */
  step?: number;
  /** Pixels moved per Shift+arrow or Page Up / Page Down press. Default `64`. */
  largeStep?: number;
  /** Disables resizing by pointer and keyboard. */
  disabled?: boolean;
  /** Accessible label for the divider. Default `"Resize pane"`. */
  label?: string;
  /** Content of the first (left or top) pane. */
  first: Element;
  /** Content of the second (right or bottom) pane. */
  second: Element;
  /** Style sheet for the divider focusable. */
  handleStyle?: BoxStyleSheet;
  /** Custom visual inside the divider. */
  handle?: (state: SplitPaneHandleState) => Element;
  /** Takes focus on mount (on the divider). */
  autofocus?: boolean;
}

/**
 * An unstyled two-pane resizable split container. Drag the divider with a pointer (showing
 * `col-resize` or `row-resize`) or focus the divider and resize with the arrow keys, Shift+arrows,
 * Home, and End. Both panes clip their content to their allocated sizes.
 */
export function SplitPane(props: SplitPaneProps): Element {
  const announce = useAnnounce();
  const readBounds = useBounds();
  const holdCursor = useCursor();
  const shown = useFocusVisible();
  const vertical = untrack(() => props.orientation === "vertical");
  const orientation: Orientation = vertical ? "vertical" : "horizontal";
  const cursor = vertical ? "row-resize" : "col-resize";

  const [measured, setMeasured] = createSignal<{ width: number; height: number }>({
    width: untrack(() => props.width ?? props.style?.width ?? 0),
    height: untrack(() => props.height ?? props.style?.height ?? 0),
  });
  const totalWidth = () => props.width ?? props.style?.width ?? measured().width;
  const totalHeight = () => props.height ?? props.style?.height ?? measured().height;
  const total = () => (vertical ? totalHeight() : totalWidth());
  const handleSize = () => props.handleSize ?? 8;

  const bounds = () => ({
    total: total(),
    min: props.minSize,
    max: props.maxSize,
    minSecond: props.minSecondSize,
    handleSize: handleSize(),
  });

  const [ownSize, setOwnSize] = createSignal<number>(
    untrack(() => props.defaultSize ?? Math.round(Math.max(0, total() - handleSize()) / 2)),
  );
  const rawSize = () => (props.size !== undefined ? props.size : ownSize());
  const sizes = createMemo(() => splitPaneSizes(rawSize(), bounds()));

  const [dragging, setDragging] = createSignal(false);
  const [focused, setFocused] = createSignal(false);
  let handleNode: HostNode | undefined;
  let grabOffset = 0;
  let startStagePos: number | null = null;
  let startSize = 0;

  onCleanup(() => {
    if (untrack(dragging)) holdCursor(undefined);
  });

  const commit = (next: number, speak = false) => {
    const clamped = clampSplitSize(next, bounds());
    if (clamped === untrack(sizes).first) return;
    if (untrack(() => props.size) === undefined) setOwnSize(clamped);
    props.onSizeChange?.(clamped);
    if (speak) announce(splitPaneLabel(props.label ?? "Resize pane", clamped, total()), { interrupt: true });
  };

  const onKeyDown = (e: HostKeyEvent): boolean => {
    if (props.disabled) return false;
    const step = e.shift ? (props.largeStep ?? 64) : (props.step ?? 16);
    const large = props.largeStep ?? 64;
    const dec = vertical ? "ArrowUp" : "ArrowLeft";
    const inc = vertical ? "ArrowDown" : "ArrowRight";
    if (e.key === dec) {
      commit(stepSplitSize(sizes().first, -step, bounds()), true);
      return true;
    }
    if (e.key === inc) {
      commit(stepSplitSize(sizes().first, step, bounds()), true);
      return true;
    }
    if (e.key === "PageUp") {
      commit(stepSplitSize(sizes().first, -large, bounds()), true);
      return true;
    }
    if (e.key === "PageDown") {
      commit(stepSplitSize(sizes().first, large, bounds()), true);
      return true;
    }
    if (e.key === "Home") {
      commit(props.minSize ?? 0, true);
      return true;
    }
    if (e.key === "End") {
      commit(props.maxSize ?? total(), true);
      return true;
    }
    return false;
  };

  const onPointerDown = (e: HostPointerEvent): boolean => {
    if (props.disabled) return false;
    const local = vertical ? e.y : e.x;
    grabOffset = local;
    startSize = untrack(sizes).first;
    const b = handleNode ? readBounds(handleNode) : null;
    startStagePos = b ? (vertical ? b.y + local : b.x + local) : null;
    setDragging(true);
    holdCursor(cursor);
    return true;
  };

  const onPointerMove = (e: HostPointerEvent): boolean => {
    if (!untrack(dragging)) return false;
    const local = vertical ? e.y : e.x;
    const b = startStagePos !== null && handleNode ? readBounds(handleNode) : null;
    if (b && startStagePos !== null) {
      const cur = vertical ? b.y + local : b.x + local;
      commit(startSize + (cur - startStagePos));
    } else {
      const delta = local - grabOffset;
      if (delta !== 0) commit(untrack(sizes).first + delta);
    }
    return true;
  };

  const onPointerUp = (_e: HostPointerUpEvent): void => {
    if (!untrack(dragging)) return;
    startStagePos = null;
    setDragging(false);
    holdCursor(undefined);
  };

  const rest = omit(
    props,
    "orientation",
    "size",
    "defaultSize",
    "onSizeChange",
    "minSize",
    "maxSize",
    "minSecondSize",
    "handleSize",
    "step",
    "largeStep",
    "disabled",
    "label",
    "first",
    "second",
    "handleStyle",
    "handle",
    "autofocus",
    "onLayout",
  );

  return (
    <Box
      {...rest}
      direction={vertical ? "column" : "row"}
      onLayout={(l: HostLayout) => {
        setMeasured({ width: l.width, height: l.height });
        props.onLayout?.(l);
      }}
    >
      <Box width={vertical ? totalWidth() : sizes().first} height={vertical ? sizes().first : totalHeight()} clip>
        {props.first}
      </Box>
      <Focusable
        ref={(n: HostNode) => {
          handleNode = n;
        }}
        width={vertical ? totalWidth() : sizes().handle}
        height={vertical ? sizes().handle : totalHeight()}
        direction="row"
        justify="center"
        align="center"
        cursor={props.disabled ? undefined : cursor}
        disabled={props.disabled}
        autofocus={props.autofocus}
        label={splitPaneLabel(props.label ?? "Resize pane", sizes().first, total())}
        style={props.handleStyle}
        states={{ $pressed: dragging() }}
        onFocusChange={setFocused}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        {props.handle?.({
          get dragging() {
            return dragging();
          },
          get focused() {
            return shown() && focused();
          },
          orientation,
        })}
      </Focusable>
      <Box width={vertical ? totalWidth() : sizes().second} height={vertical ? sizes().second : totalHeight()} clip>
        {props.second}
      </Box>
    </Box>
  );
}
