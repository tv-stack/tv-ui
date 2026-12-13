// Drag to close: a pill at the top of a dialog or a sheet that a finger or the mouse drags down. Opt-in: `drag={dragToClose()}` from `@tv-ui/base/dialog/drag`; a dialog without it ships
// none of it.
import { createSignal, type Element } from "solid-js";
import { focusFill, type Color, type Easing } from "@tv-ui/core";
import { Box, Focusable, useFocusVisible, useHost, type HostNode, type HostPointerEvent, type HostPointerUpEvent, type Padding } from "../../host";
import { useProvidedTheme } from "../../theme";
import type { DialogDrag, DialogDragControl } from "../Dialog";

export interface DragToCloseOptions {
  /**
   * Whether this is a touch screen, where the dialog docks at the bottom with the pill. Default: a
   * coarse main pointer, `(pointer: coarse)`, read once; never the user agent or the window's size.
   */
  touch?: boolean;
  /**
   * Whether a mouse can drag the pill: the dialog stays centered with the pill at its top (a sheet
   * becomes a bottom sheet). Default: a fine pointer, `(any-pointer: fine)`, read once, or `touch`.
   * A TV with only its remote reports none, so nothing changes there.
   */
  pointer?: boolean;
  /** How far down, in stage pixels, a drag closes it when let go. Default 240 (120 CSS pixels on a phone's stage). */
  distance?: number;
  /** What the pill announces; OK on it closes. Default `"Close"`. */
  label?: string;
  /** The pill's color. Default: the theme's `colors.border`, else white at 24%. */
  color?: Color;
  /** The pill's color while it has the focus. Default: the theme's focus fill. */
  focusColor?: Color;
}

/** A move under this many stage pixels is still a tap: it closes, as OK does. */
const SLOP = 16;
/** How far a flick carries: its speed (pixels per millisecond) times this many milliseconds. */
const CARRY = 150;
/** Let go short of the distance: it springs back, quickly and then gently. */
const SPRING = { duration: 250, easing: [0.2, 0.9, 0.3, 1] as Easing };
/** Let go past it: it falls away, gathering speed. */
const FALL = { duration: 220, easing: [0.4, 0, 1, 1] as Easing };
const PILL = { width: 96, height: 14 };
// The strip a finger grabs: the pill sits in its middle, 16 CSS pixels below the panel's top on a phone.
const ROW = 48;

/**
 * Whether a drag let go `distance` pixels down at `speed` (pixels per millisecond, down positive)
 * closes: past `threshold`, or a flick whose carry would take it past 1.6 times that.
 */
export function dragCloses(distance: number, speed: number, threshold = 240): boolean {
  return distance > threshold || distance + Math.max(0, speed) * CARRY > threshold * 1.6;
}

const across = (p: Padding | undefined) => (p === undefined ? 0 : typeof p === "number" ? 2 * p : p.length === 2 ? 2 * p[1] : p[1] + p[3]);
const media = (query: string) => typeof matchMedia === "function" && matchMedia(query).matches;

/**
 * Drag to close. On a touch screen the dialog or sheet it is given to docks at the stage's bottom
 * and slides up from it, with a pill at its top; with a mouse a dialog stays centered with the pill
 * at its top (a sheet is a bottom sheet). The panel follows a finger or the mouse dragging the pill
 * down, closes when let go past `distance` or flicked down fast, and otherwise springs back. A tap
 * or click on the pill, or OK while it has the focus, closes it too, with the reason `"dismiss"`.
 * Under reduced motion it closes and springs back at once. On a TV with only its remote nothing
 * changes.
 */
export function dragToClose(options: DragToCloseOptions = {}): DialogDrag {
  const touch = options.touch ?? media("(pointer: coarse)");
  return {
    touch,
    pointer: options.pointer ?? (touch || media("(any-pointer: fine)")),
    pill: (control) => <Pill control={control} options={options} />,
  };
}

function Pill(props: { control: DialogDragControl; options: DragToCloseOptions }): Element {
  const theme = useProvidedTheme();
  const host = useHost();
  let node: HostNode | undefined;
  const c = props.control;
  const o = props.options;
  // The press: where it started, the panel's offset now, the last point and time, the speed.
  let press: { start: number; at: number; last: number; time: number; speed: number; moved: boolean } | undefined;
  let closing = false;
  const close = () => {
    closing = c.close();
    // Kept open (onBeforeClose): back to its place.
    if (!closing) c.move(0, c.reduced() ? { duration: 0 } : SPRING);
  };
  // The point comes in the pill's own coordinates, and the pill moves with the panel: its place on
  // the stage, read the way the adapter read the point, gives the finger's. Without `bounds`, the
  // offset last asked for stands in for it.
  const top = (at: number) => (host.bounds && node ? host.bounds(node).y : at);
  const down = (e: HostPointerEvent) => {
    if (closing) return false;
    const y = e.y + top(0);
    press = { start: y, at: 0, last: y, time: performance.now(), speed: 0, moved: false };
    return true;
  };
  const move = (e: HostPointerEvent) => {
    if (!press) return false;
    const y = e.y + top(press.at);
    const now = performance.now();
    press.speed = (y - press.last) / Math.max(now - press.time, 16);
    press.last = y;
    press.time = now;
    if (Math.abs(y - press.start) >= SLOP) press.moved = true;
    press.at = Math.max(0, y - press.start);
    c.move(press.at, { duration: 0 });
    return true;
  };
  const up = (e: HostPointerUpEvent) => {
    const p = press;
    press = undefined;
    if (!p) return;
    if (!e.canceled && !p.moved) return close();
    if (!e.canceled && dragCloses(p.at, p.speed, o.distance)) {
      if (!c.reduced()) c.move(p.at, FALL);
      return close();
    }
    c.move(0, c.reduced() ? { duration: 0 } : SPRING);
  };
  // The whole strip across the panel's top is what a finger grabs; focus shows on the pill itself,
  // which takes the focus fill (a control's look), not on the strip.
  const width = () => c.width() - across(c.padding());
  const [focused, setFocused] = createSignal(false);
  const visible = useFocusVisible();
  return (
    <Focusable
      ref={(n: HostNode) => (node = n)}
      label={o.label ?? "Close"}
      width={width()}
      height={ROW}
      onPress={close}
      onFocusChange={setFocused}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
    >
      <Box
        x={Math.round((width() - PILL.width) / 2)}
        y={(ROW - PILL.height) / 2}
        width={PILL.width}
        height={PILL.height}
        radius={PILL.height / 2}
        color={
          focused() && visible()
            ? (o.focusColor ?? (theme ? focusFill(theme).fill : "#ffffffcc"))
            : (o.color ?? theme?.colors.border ?? "#ffffff3d")
        }
      />
    </Focusable>
  );
}
