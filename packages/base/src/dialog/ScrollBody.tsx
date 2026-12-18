import { createSignal, omit, type Element } from "solid-js";
import type { Color } from "@tv-ui/core";
import { Box, Focusable, type FocusableProps, type HostKeyEvent, type HostLayout, type HostPointerEvent, type OmitProps } from "../host";
import { useRound } from "../theme";

export interface ScrollBodyProps
  extends OmitProps<FocusableProps, "children" | "onKeyDown" | "onPointerDown" | "onPointerMove" | "onPointerUp" | "width" | "height"> {
  width: number;
  /** The visible height; taller content scrolls. */
  height: number;
  /** Pixels per Up or Down. Default 80. */
  step?: number;
  /** A thumb on the right edge shows where the view is, while the content is taller. Default: none. */
  thumbColor?: Color;
  /** Called with the scroll offset, in pixels from the top. */
  onScroll?: (y: number) => void;
  children?: Element;
}

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));

/**
 * A focus stop that scrolls long content (terms, release notes) in a dialog or a sheet: Up and Down
 * scroll it a `step` at a time, and at its top or bottom hand the key on (focus moves to the
 * buttons); the wheel does the same through the pointer; a mouse or a finger drags it.
 */
export function ScrollBody(props: ScrollBodyProps): Element {
  const round = useRound();
  const [y, setY] = createSignal(0);
  const [content, setContent] = createSignal(0);
  const max = () => Math.max(0, content() - props.height);
  const scrollTo = (next: number) => {
    const v = clamp(next, max());
    if (v === y()) return false;
    setY(v);
    props.onScroll?.(v);
    return true;
  };
  let drag: { from: number; start: number } | null = null;
  const onKeyDown = (e: HostKeyEvent) => {
    const step = props.step ?? 80;
    if (e.key === "ArrowDown") return scrollTo(y() + step);
    if (e.key === "ArrowUp") return scrollTo(y() - step);
    if (e.key === "PageDown") return scrollTo(y() + props.height);
    if (e.key === "PageUp") return scrollTo(y() - props.height);
    return false;
  };
  const rest = omit(props, "width", "height", "step", "thumbColor", "onScroll", "children");
  const thumb = () => (max() > 0 ? Math.max(40, (props.height * props.height) / content()) : 0);
  return (
    <Focusable
      clip
      {...rest}
      width={props.width}
      height={props.height}
      onKeyDown={onKeyDown}
      onPointerDown={(e: HostPointerEvent) => {
        drag = { from: e.y, start: y() };
        return max() > 0;
      }}
      onPointerMove={(e: HostPointerEvent) => {
        if (drag) scrollTo(drag.start - (e.y - drag.from));
        return true;
      }}
      onPointerUp={() => (drag = null)}
    >
      <Box direction="column" y={-y()} width={props.width - (props.thumbColor ? 16 : 0)} onLayout={(l: HostLayout) => setContent(l.height)}>
        {props.children}
      </Box>
      {props.thumbColor && max() > 0 && (
        <Box
          x={props.width - 6}
          y={(y() / max()) * (props.height - thumb())}
          width={6}
          height={thumb()}
          radius={round(3)}
          color={props.thumbColor}
        />
      )}
    </Focusable>
  );
}
