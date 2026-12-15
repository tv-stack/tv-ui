// The props of the host's elements: the same names and meanings as @tv-ui/base's Box, Text, Focusable
// and List, for the part of them this package draws. No framework: `C` is what a binding calls children.
import type { Color, HostKeyEvent, ListScroll, Orientation, RingBorder } from "@tv-ui/core";

/** The look of a box. In a row or column (`direction`), `x` and `y` move it across the line only. */
export interface BoxStyle {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  /** Lays its children out in a line. */
  direction?: "row" | "column";
  gap?: number;
  /** One number, `[block, inline]`, or `[top, right, bottom, left]`. */
  padding?: number | readonly [number, number] | readonly [number, number, number, number];
  justify?: "start" | "center" | "end" | "space-between";
  align?: "start" | "center" | "end";
  grow?: number;
  color?: Color;
  radius?: number;
  /** With an `offset` it is a ring outside the box (`focusRing` of @tv-ui/core). */
  border?: RingBorder;
  alpha?: number;
  scale?: number;
  clip?: boolean;
  hidden?: boolean;
}

/** A look, with what changes while the node holds the focus or is disabled. */
export interface StyleSheet extends BoxStyle {
  $focus?: BoxStyle;
  $disabled?: BoxStyle;
}

export interface BoxProps<C = unknown> extends BoxStyle {
  style?: StyleSheet;
  /** An image stretched over the box. Its `color` is then not drawn: nothing shows until the image is in. */
  src?: string;
  /** The image is drawn, with the file's own size. */
  onLoad?: (size: { width: number; height: number }) => void;
  /** The image did not load. */
  onError?: (error: Error) => void;
  children?: C;
}

export interface FocusableProps<C = unknown> extends BoxProps<C> {
  /** Dims the control; the arrows skip it. */
  disabled?: boolean;
  /** Takes the focus when it mounts. */
  autofocus?: boolean;
  /** Names it. Kept on the node: this package announces nothing yet. */
  label?: string;
  /** OK was pressed. */
  onPress?: () => void;
  onFocusChange?: (focused: boolean) => void;
  /** Hears a key before the focus does. Return `true` to keep it. */
  onKeyDown?: (event: HostKeyEvent) => boolean | void;
}

export interface ListProps<C = unknown> extends Omit<BoxProps<C>, "direction" | "src" | "onLoad" | "onError"> {
  /** `horizontal` moves the focus with Left and Right, `vertical` with Up and Down. Read once. Default `horizontal`. */
  orientation?: Orientation;
  /** The child that takes the focus when the list does. Default 0. */
  selected?: number;
  /** Past the last child, goes on at the first, and the other way round. */
  wrap?: boolean;
  /** When the list scrolls to keep the focused child in view. Default `auto`. */
  scroll?: ListScroll;
  /** The focus moved to another child. */
  onSelectedChange?: (index: number) => void;
}

export interface TextProps {
  x?: number;
  y?: number;
  /** The width its lines wrap at. */
  width?: number;
  /** Ends the last line with an ellipsis. */
  maxLines?: number;
  fontFamily?: string;
  fontSize?: number;
  lineHeight?: number;
  color?: Color;
  alpha?: number;
  /** Strings and numbers only, joined. */
  children?: TextChild | readonly TextChild[];
}

export type TextChild = string | number | boolean | null | undefined;
