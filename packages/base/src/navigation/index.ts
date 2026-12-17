// What the navigation components (Tabs, Pagination, Stepper, Menu, Sidebar) share: focus within a
// group, style sheets that follow a part's state, and slots of a focus list that never take focus.
import { createComponent, createSignal, merge, type Accessor, type Element } from "solid-js";
import { Focusable, type BoxStyleSheet, type FocusableProps } from "../host";
import { microtask } from "@tv-ui/core";

/** A row that fits what it holds: on every adapter a box without a size of its own may fill its parent. */
export const FIT: BoxStyleSheet = { direction: "row", align: "center" };
const FITS = { style: FIT };

/** A part's look: a fixed style sheet, or one made from the part's state. */
export type StyleFor<S> = BoxStyleSheet | ((state: S) => BoxStyleSheet);

/** The style sheet of a part in `state`. */
export function styleFor<S>(style: StyleFor<S> | undefined, state: S): BoxStyleSheet | undefined {
  return typeof style === "function" ? style(state) : style;
}

/**
 * Whether focus is on any of a group's parts: `[within, onFocusChange]`. Give `onFocusChange` every
 * part's focus changes. Moving between parts does not blink it off: a loss is settled a microtask
 * later, after the next part has taken focus.
 */
export function createFocusWithin(): [within: Accessor<boolean>, onFocusChange: (focused: boolean) => void] {
  const [within, setWithin] = createSignal(false);
  let count = 0;
  return [
    within,
    (focused) => {
      count = Math.max(0, count + (focused ? 1 : -1));
      if (focused) setWithin(true);
      else microtask(() => count === 0 && setWithin(false));
    },
  ];
}

/**
 * A slot of a focus list that never takes focus (a gap, a heading, a line): the arrows and the
 * pointer pass over it on every adapter, while it lays out like the list's other children. Without
 * a `style` it is a row that fits what it holds.
 */
export function Inert(props: Omit<FocusableProps, "disabled" | "label" | "onPress">): Element {
  return createComponent(Focusable, merge(FITS, props, { disabled: true }) as FocusableProps);
}
